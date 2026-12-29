# Finds the page of every heading/caption in the rendered PDF -> pages.json (second pass fills TOC/LOF/LOT)
import json, subprocess, sys, re
pdf = sys.argv[1]
n = int(re.search(r"Pages:\s+(\d+)", subprocess.run(["pdfinfo", pdf], capture_output=True, text=True).stdout).group(1))
pages = [subprocess.run(["pdftotext", "-f", str(i), "-l", str(i), pdf, "-"], capture_output=True, text=True).stdout for i in range(1, n + 1)]
lines = [[l.strip() for l in p.splitlines()] for p in pages]
front = next(i for i, L in enumerate(lines) if "CHAPTER 1" in L)
keys = json.load(open("report_keys.json"))
def roman(k):
    r = ""; 
    for v, s in ((10, "x"), (9, "ix"), (5, "v"), (4, "iv"), (1, "i")):
        while k >= v: r += s; k -= v
    return r
out = {}
for key, title in (("ABS", "ABSTRACT"), ("LOF", "LIST OF FIGURES"), ("LOT", "LIST OF TABLES"), ("ABBR", "LIST OF ABBREVIATIONS")):
    for i in range(front):
        if title in lines[i]: out[key] = roman(i + 1); break
def find(pred):
    for i in range(front, n):
        if any(pred(l) for l in lines[i]): return i - front + 1
    return None
missing = []
for e in keys["toc"]:
    if e["key"].startswith("CH"): p = find(lambda l, k=e["key"]: l == "CHAPTER " + k[2:])
    elif e["level"] == 1: p = find(lambda l, t=e["text"].upper(): l == t)
    else: p = find(lambda l, t=e["text"]: re.sub(r"\s+", " ", l) == t)
    if p is None: missing.append(e["text"])
    else: out[e["key"]] = p
for c in keys["lof"] + keys["lot"]:
    k = c.split(":")[0]
    p = find(lambda l, k=k: l.startswith(k + ":"))
    if p is None: missing.append(k)
    else: out[k] = p
json.dump(out, open("pages.json", "w"), indent=0)
print("pdf pages", n, "front", front, "main", n - front, "found", len(out), "missing", missing)
