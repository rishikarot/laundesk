import json
import re
from pathlib import Path

transcript = Path(
    r"C:\Users\LMDI.LMDI-100541\.cursor\projects\c-Users-LMDI-LMDI-100541-Downloads-laundry\agent-transcripts\3692b552-6e6d-4eac-8bd9-56dfe54a542d\3692b552-6e6d-4eac-8bd9-56dfe54a542d.jsonl"
)
lines = transcript.read_text(encoding="utf-8").splitlines()

content = None
applied = 0
failed = []
demux_done = False


def do_demux(text: str) -> str:
    text2 = re.sub(
        r"^import\s+(?:[\s\S]*?)\s+from\s+['\"][^'\"]+['\"];\s*\n?",
        "",
        text,
        flags=re.M,
    )
    text2 = text2.replace("export function ", "function ")
    text2 = text2.replace("export const ", "const ")
    if "const V = {" not in text2:
        names = re.findall(r"^function (view\w+)\(", text2, flags=re.M)
        text2 = (
            text2.rstrip()
            + "\n\nconst V = {\n"
            + ",\n".join(f"  {n}" for n in names)
            + "\n}\n"
        )
    return text2


def apply_one(text, old, new, replace_all=False):
    if not old:
        return text, False, "empty"
    if replace_all:
        if old not in text:
            return text, False, "nf_all"
        return text.replace(old, new), True, "ok"
    idx = text.find(old)
    if idx < 0:
        return text, False, "nf"
    return text[:idx] + new + text[idx + len(old) :], True, "ok"


ops = []
for i, line in enumerate(lines, 1):
    try:
        obj = json.loads(line)
    except Exception:
        continue
    parts = obj.get("message", {}).get("content", [])
    if not isinstance(parts, list):
        continue
    stop = False
    for part in parts:
        if not isinstance(part, dict):
            continue
        name = part.get("name")
        inp = part.get("input") or {}
        path = str(inp.get("path", ""))
        if "views.js" not in path:
            continue
        if name == "Write" and "contents" in inp:
            text = inp["contents"]
            if len(text) < 20000 and "viewLogin" not in text:
                print("destructive write at", i)
                stop = True
                break
            content = text
            demux_done = False
            print("Write", i, len(content))
        elif name == "StrReplace" and content is not None:
            ops.append((i, inp))
    if stop:
        break

for i, inp in ops:
    old = inp.get("old_string", "")
    new = inp.get("new_string", "")
    replace_all = bool(inp.get("replace_all", False))

    if (
        (not demux_done)
        and old.lstrip().startswith("import ")
        and "from './domain.js'" in old
        and "function viewLogin" in new
    ):
        content = do_demux(content)
        demux_done = True
        applied += 1
        print(f"Applied demux at op line {i}")
        continue

    content, ok, reason = apply_one(content, old, new, replace_all)
    if ok:
        applied += 1
        continue

    old2 = old.replace("export function ", "function ")
    new2 = new.replace("export function ", "function ")
    content, ok, reason = apply_one(content, old2, new2, replace_all)
    if ok:
        applied += 1
        continue

    # Recover whole functions embedded in failed V-object updates / large inserts
    recovered = False
    if "function view" in new:
        # Extract any complete top-level function definitions from new_string
        for m in re.finditer(
            r"(?:^|\n)(function view\w+\([\s\S]*?\n\})\s*(?=\n(?:function |const V =)|$)",
            "\n" + new,
        ):
            fn = m.group(1).strip() + "\n"
            name_m = re.match(r"function (view\w+)", fn)
            if not name_m:
                continue
            fname = name_m.group(1)
            if f"function {fname}(" in content:
                continue
            if "const V = {" in content:
                content = content.replace("const V = {", fn + "\nconst V = {", 1)
            else:
                content = content.rstrip() + "\n\n" + fn
            print(f"Recovered {fname} from op {i}")
            recovered = True
            applied += 1

        # Also handle History button row update if customers table fragment present
        if "customer-history" in new and "customer-edit" in old:
            # try smaller unique anchor
            marker = 'data-action="customer-edit"'
            if marker in old and marker in content and "customer-history" not in content:
                # attempt line-based replace of the actions cell pattern
                frag_old = old
                frag_new = new
                # If new also contains viewCustomerHistory function after V, strip that for this attempt
                if "function viewCustomerHistory" in frag_new:
                    # split at V closing update
                    pass
                content2, ok2, _ = apply_one(content, frag_old, frag_new, False)
                if ok2:
                    content = content2
                    recovered = True
                    applied += 1

    if recovered:
        continue

    # Skip pure V membership updates
    if re.fullmatch(
        r"(?:\s*view\w+,?\s*\n)+", old + ("\n" if not old.endswith("\n") else "")
    ) or (
        "viewPrint" in old
        and "viewPrint" in new
        and "function " not in old
        and len(old) < 300
    ):
        failed.append((i, "v-update-skip", old[:80]))
        continue

    failed.append((i, reason, old[:120]))

if content and not demux_done:
    content = do_demux(content)
    demux_done = True
    print("Late demux")

# Ensure viewCustomerHistory exists — pull full new_string from op that added it
if content and "function viewCustomerHistory" not in content:
    for i, inp in ops:
        new = inp.get("new_string", "")
        if "function viewCustomerHistory" in new:
            m = re.search(
                r"function viewCustomerHistory\([\s\S]*?\n\}",
                new,
            )
            if m:
                fn = m.group(0) + "\n"
                if "const V = {" in content:
                    content = content.replace("const V = {", fn + "\nconst V = {", 1)
                else:
                    content += "\n" + fn
                print(f"Force-inserted viewCustomerHistory from op {i}")
                break

# Rebuild V object
if content:
    content = re.sub(r"\nconst V = \{[\s\S]*?\n\}\s*$", "\n", content)
    names = re.findall(r"^function (view\w+)\(", content, flags=re.M)
    preferred = [
        "viewLogin",
        "viewDashboard",
        "viewCustomerHome",
        "viewOrders",
        "viewOrderDetail",
        "viewPickupAssignPage",
        "viewPickupCollectPage",
        "viewPickupReceivePage",
        "viewInProgressPage",
        "viewOutForDeliveryPage",
        "viewDeliveredPage",
        "viewCounterOrder",
        "viewPickupRequest",
        "viewCustomers",
        "viewCustomerHistory",
        "viewStaff",
        "viewProcessing",
        "viewAssignments",
        "viewStops",
        "viewCollect",
        "viewHandover",
        "viewReports",
        "viewNotifications",
        "viewAccount",
        "viewSetupBusiness",
        "viewSetupCatalog",
        "viewSetupRates",
        "viewSetupDiscounts",
        "viewSetupWorkflow",
        "viewSetupSystem",
        "viewReceipts",
        "viewPrint",
        "viewStageMovePage",
    ]
    ordered = [n for n in preferred if n in names] + [
        n for n in names if n not in preferred
    ]
    content = (
        content.rstrip()
        + "\n\nconst V = {\n"
        + ",\n".join(f"  {n}" for n in ordered)
        + ",\n}\n"
    )

# Swap in latest viewAssignments from the truncated current file if present
cur_path = Path(r"c:\Users\LMDI.LMDI-100541\Downloads\laundry\js\views.js")
if cur_path.exists() and content:
    cur = cur_path.read_text(encoding="utf-8")
    if (
        "function viewAssignments" in cur
        and "function viewLogin" not in cur
        and len(cur) < 20000
    ):
        m_new = re.search(
            r"function viewAssignments\([\s\S]*?\n\}(?=\n(?:function |const V =)|$)",
            cur,
        )
        m_old = re.search(
            r"function viewAssignments\([\s\S]*?\n\}(?=\n(?:function |const V =)|$)",
            content,
        )
        if m_new and m_old:
            content = content[: m_old.start()] + m_new.group(0) + content[m_old.end() :]
            print(
                "Replaced viewAssignments with latest truncated-file version",
                len(m_new.group(0)),
                "chars",
            )

out = Path(r"c:\Users\LMDI.LMDI-100541\Downloads\laundry\_recover\replayed2.js")
out.write_text(content, encoding="utf-8")
funcs = re.findall(r"^function (view\w+)", content, re.M)
print("RESULT", len(content), "chars", content.count("\n") + 1, "lines")
print("funcs", funcs)
print("applied", applied, "failed", len(failed))
print("viewCustomerHistory", "function viewCustomerHistory" in content)
print(
    "export leftover",
    "export function" in content,
    "import leftover",
    bool(re.search(r"^import ", content, re.M)),
)
print("failures:")
for f in failed:
    print(f)
