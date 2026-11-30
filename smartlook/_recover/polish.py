import re
import subprocess
from pathlib import Path

path = Path(r"c:\Users\LMDI.LMDI-100541\Downloads\laundry\_recover\final_views.js")
text = path.read_text(encoding="utf-8")

text = re.sub(
    r"^import\s+(?:[\s\S]*?)\s+from\s+['\"][^'\"]+['\"];?\s*\n?",
    "",
    text,
    flags=re.M,
)

# Fix replacement characters introduced by encoding roundtrips.
# Common originals in this codebase: middle dot · and em dash —
text = text.replace(" \ufffd ", " · ")
text = text.replace("\ufffd", "·")

assert not re.search(r"^import ", text, re.M), "imports remain"
assert "export function" not in text
assert "function viewLogin" in text
assert "function viewOrders" in text
assert "function viewAssignments" in text
assert "const V = {" in text

path.write_text(text, encoding="utf-8")
print("lines", text.count("\n") + 1)
print("chars", len(text))
print("kb", round(len(text) / 1024, 1))

r = subprocess.run(["node", "--check", str(path)], capture_output=True, text=True)
print("node_check", r.returncode)
if r.stderr:
    print(r.stderr[:800])

funcs = re.findall(r"^function (view\w+)\(", text, re.M)
print("func_count", len(funcs))
print("funcs", ", ".join(funcs))
# show V export tail
print("tail:\n", text[-400:])
