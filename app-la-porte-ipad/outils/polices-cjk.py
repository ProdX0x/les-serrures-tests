"""Polices japonaise et coréenne réduites aux seuls caractères du jeu.

Usage : python3 outils/polices-cjk.py DOSSIER_SOURCES
DOSSIER_SOURCES contient NotoSerifJP[wght].ttf et NotoSerifKR[wght].ttf (Google Fonts, licence OFL).
À relancer après chaque changement de ja.json ou ko.json (sinon les nouveaux caractères manquent).
"""
import json, string, sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset

src = Path(sys.argv[1])
racine = Path(__file__).resolve().parent.parent

def textes(v):
    if isinstance(v, str): yield v
    elif isinstance(v, dict):
        for x in v.values(): yield from textes(x)
    elif isinstance(v, list):
        for x in v: yield from textes(x)

for langue, fichier, nom in [('ja', 'NotoSerifJP[wght].ttf', 'NotoSerifJP'), ('ko', 'NotoSerifKR[wght].ttf', 'NotoSerifKR')]:
    chars = set(string.printable) | set('«»“”‘’…·：、。！？「」')
    for t in textes(json.load(open(racine / 'src/i18n' / f'{langue}.json', encoding='utf-8'))):
        chars |= set(t)
    for poids, suffixe in [(500, 'Medium'), (600, 'SemiBold')]:
        f = instancer.instantiateVariableFont(TTFont(src / fichier), {'wght': poids})
        opts = subset.Options(); opts.layout_features = ['*']; opts.name_IDs = ['*']; opts.notdef_outline = True
        s = subset.Subsetter(opts); s.populate(text=''.join(chars)); s.subset(f)
        sortie = racine / 'assets/fonts' / f'{nom}-{suffixe}.ttf'
        f.save(sortie)
        print(sortie.name, sortie.stat().st_size // 1024, 'Ko', len(chars), 'caractères')
