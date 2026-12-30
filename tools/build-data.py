"""Собирает data/*.json из клона Pokerole-Data.
Запуск: python3 tools/build-data.py /путь/к/Pokerole-Data"""
import json, sys, pathlib
src = pathlib.Path(sys.argv[1]) / "v3.0"
out = pathlib.Path(__file__).resolve().parent.parent / "data"
RANKS = ["Starter", "Rookie", "Standard", "Advanced", "Expert", "Ace", "Master", "Champion"]
ATTRS = ["Strength", "Dexterity", "Vitality", "Special", "Insight"]
FIX = {"FIre Blast": "Fire Blast"}

def load(d):
    return [json.loads(p.read_text("utf-8")) for p in sorted((src / d).glob("*.json"))]

def dump(name, obj):
    (out / name).write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), "utf-8")

dump("pokedex.json", [{
    "n": p["Name"], "num": p["Number"], "t": [t for t in (p["Type1"], p["Type2"]) if t],
    "hp": p["BaseHP"], "a": [p[a] for a in ATTRS], "m": [p["Max" + a] for a in ATTRS],
    "ab": [x for x in (p["Ability1"], p["Ability2"], p["HiddenAbility"], p["EventAbilities"]) if x],
    "r": RANKS.index(p["RecommendedRank"]), "img": p["Image"],
    "mv": [[RANKS.index(m["Learned"]), FIX.get(m["Name"], m["Name"])] for m in p["Moves"]],
} for p in sorted(load("Pokedex"), key=lambda p: (p["Number"], p["DexID"]))])
moves = {}
for m in load("Moves"):
    d = {"t": m["Type"], "c": m["Category"], "p": m["Power"], "d": m["Damage1"], "a1": m["Accuracy1"],
         "a2": m["Accuracy2"], "tg": m["Target"], "e": m["Effect"], "x": m.get("Attributes", {})}
    moves[m["Name"].strip()] = {k: v for k, v in d.items() if v not in ("", {}, None)}
# На случай, если движения нет в датасете (книга, с. 518)
moves.setdefault("Strength", {"t": "Normal", "c": "Physical", "p": 3, "d": "Strength", "a1": "Strength", "a2": "Brawl",
                              "tg": "Foe", "e": "Single Target. Out of battle, double the Pokémon's lifting capacity."})
dump("moves.json", moves)
dump("abilities.json", {a["Name"]: a["Effect"] for a in load("Abilities")})
dump("natures.json", {n["Name"]: n["Confidence"] for n in load("Natures")})
