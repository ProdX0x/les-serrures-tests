# Choisit le simulateur : nom exact (APPAREIL) sinon un iPhone du runtime iOS le plus récent
# (iPhone 16 de préférence, pour garder les mêmes captures qu'avant).
import json, os, re, sys
a = os.environ.get("APPAREIL", "")
d = json.load(sys.stdin)["devices"]
def ver(r):
    m = re.search(r"iOS-(\d+)-(\d+)", r)
    return (int(m.group(1)), int(m.group(2))) if m else (0, 0)
runtimes = sorted((r for r in d if "iOS" in r and d[r]), key=ver, reverse=True)
if a:
    choix = [x for r in runtimes for x in d[r] if x["name"] == a]
    if not choix:  # nom partiel (ex. « iPad Pro 13 ») : premier appareil du runtime le plus récent qui commence ainsi
        choix = [x for x in d[runtimes[0]] if x["name"].startswith(a)] or [x for x in d[runtimes[0]] if a in x["name"]]
else:
    rt = runtimes[0]
    iphones = [x for x in d[rt] if x["name"].startswith("iPhone")]
    choix = [x for x in iphones if x["name"].startswith("iPhone 16")] + [x for x in iphones if "Pro" not in x["name"]] + iphones
print("Simulateur :", choix[0]["name"], file=sys.stderr)
print(choix[0]["udid"])
