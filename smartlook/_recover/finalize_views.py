import json
import re
from pathlib import Path

recover = Path(r"c:\Users\LMDI.LMDI-100541\Downloads\laundry\_recover")
src = (recover / "replayed.js").read_text(encoding="utf-8")
transcript = Path(
    r"C:\Users\LMDI.LMDI-100541\.cursor\projects\c-Users-LMDI-LMDI-100541-Downloads-laundry\agent-transcripts\3692b552-6e6d-4eac-8bd9-56dfe54a542d\3692b552-6e6d-4eac-8bd9-56dfe54a542d.jsonl"
)

# 1) Demux: strip imports + export keywords
text = re.sub(
    r"^import\s+(?:[\s\S]*?)\s+from\s+['\"][^'\"]+['\"];\s*\n?",
    "",
    src,
    flags=re.M,
)
text = text.replace("export function ", "function ")
text = text.replace("export const ", "const ")

# 2) Pull viewCustomerHistory (+ History button patch) from transcript
hist_fn = None
hist_btn_old = None
hist_btn_new = None
for line in transcript.read_text(encoding="utf-8").splitlines():
    try:
        obj = json.loads(line)
    except Exception:
        continue
    parts = obj.get("message", {}).get("content", [])
    if not isinstance(parts, list):
        continue
    for part in parts:
        if not isinstance(part, dict) or part.get("name") != "StrReplace":
            continue
        inp = part.get("input") or {}
        if "views.js" not in str(inp.get("path", "")):
            continue
        new = inp.get("new_string") or ""
        old = inp.get("old_string") or ""
        if "function viewCustomerHistory" in new and hist_fn is None:
            m = re.search(r"function viewCustomerHistory\([\s\S]*?\n\}(?:\n|$)", new)
            if m:
                hist_fn = m.group(0).rstrip() + "\n"
        if (
            "customer-history" in new
            and "customer-edit" in old
            and "function viewCustomerHistory" not in old
        ):
            # Prefer the replace that only changes the button row (may be same op)
            if "function view" not in old:
                hist_btn_old = old
                # new may include V update + function — take only the button portion
                if "function viewCustomerHistory" in new:
                    # split: everything before "const V" / "viewReceipts" membership is messy.
                    # Use old/new if old is the actions cell only.
                    hist_btn_new = new
                else:
                    hist_btn_new = new

if hist_btn_old and hist_btn_new and hist_btn_old in text:
    # If new_string includes extra V/function content, try to apply only matching prefix
    if hist_btn_old in hist_btn_new or "function viewCustomerHistory" in hist_btn_new:
        # Reconstruct new as: old with History button inserted like in new
        # Safer: extract the actions td from new before any function/V block
        cut = hist_btn_new
        for stopper in ("\nconst V", "\nfunction view", "\n  viewReceipts"):
            if stopper in cut and cut.index(stopper) > 50:
                # only cut if this looks like appended content after the table replace
                pass
        # If this StrReplace's new_string starts similarly to old, apply directly when possible
        if hist_btn_old in text and "customer-history" not in text:
            # Try applying a trimmed new: from start through same structural end as old
            # Fallback: simple string surgery on the Edit button cell
            text2 = text.replace(
                '<button class="btn btn-sm btn-secondary" data-action="customer-edit"',
                '<button class="btn btn-sm btn-secondary" data-action="customer-history" data-id="${c.id}">History</button>\n              <button class="btn btn-sm btn-secondary" data-action="customer-edit"',
                1,
            )
            if text2 != text:
                text = text2
                print("Patched History button into viewCustomers")
            else:
                print("WARN: could not patch History button")
    else:
        text = text.replace(hist_btn_old, hist_btn_new, 1)
        print("Applied History button StrReplace")
elif "customer-history" not in text:
    text2 = text.replace(
        '<button class="btn btn-sm btn-secondary" data-action="customer-edit"',
        '<button class="btn btn-sm btn-secondary" data-action="customer-history" data-id="${c.id}">History</button>\n              <button class="btn btn-sm btn-secondary" data-action="customer-edit"',
        1,
    )
    if text2 != text:
        text = text2
        print("Patched History button (fallback)")
    else:
        print("WARN: History button not patched")

if hist_fn and "function viewCustomerHistory" not in text:
    text = text.rstrip() + "\n\n" + hist_fn
    print("Appended viewCustomerHistory", len(hist_fn), "chars")
elif "function viewCustomerHistory" in text:
    print("viewCustomerHistory already present")
else:
    print("WARN: viewCustomerHistory not found in transcript")

# 3) Replace viewAssignments with the latest truncated-file version (precise bounds)
cur = Path(r"c:\Users\LMDI.LMDI-100541\Downloads\laundry\js\views.js").read_text(
    encoding="utf-8"
)
if "function viewAssignments" in cur and "function viewLogin" not in cur:

    def function_span(src: str, name: str):
        start = src.find(f"function {name}(")
        if start < 0:
            return None
        # find next top-level function or const V after start
        rest = src[start + 1 :]
        nxt = re.search(r"\n(?:function |const V = )", rest)
        if nxt:
            end = start + 1 + nxt.start()
        else:
            end = len(src)
        return start, end

    span_new = function_span(cur, "viewAssignments")
    span_old = function_span(text, "viewAssignments")
    if span_new and span_old:
        new_fn = cur[span_new[0] : span_new[1]].rstrip() + "\n\n"
        text = text[: span_old[0]] + new_fn + text[span_old[1] :]
        print("Swapped viewAssignments from truncated file", len(new_fn), "chars")

# 4) Rebuild const V
text = re.sub(r"\nconst V = \{[\s\S]*?\n\}\s*$", "\n", text)
names = re.findall(r"^function (view\w+)\(", text, flags=re.M)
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
ordered = [n for n in preferred if n in names] + [n for n in names if n not in preferred]
text = text.rstrip() + "\n\nconst V = {\n" + ",\n".join(f"  {n}" for n in ordered) + ",\n}\n"

out = recover / "final_views.js"
out.write_text(text, encoding="utf-8")
print("FINAL", out)
print("chars", len(text), "lines", text.count("\n") + 1)
print("funcs", ordered)
print("import leftover", bool(re.search(r"^import ", text, re.M)))
print("export leftover", "export function" in text)
print("has viewLogin", "function viewLogin" in text)
print("has viewOrders", "function viewOrders" in text)
print("has viewAssignments", "function viewAssignments" in text)
print("has const V", "const V = {" in text)
print("has viewCustomerHistory", "function viewCustomerHistory" in text)
