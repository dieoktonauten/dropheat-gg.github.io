#!/usr/bin/env python3
"""Baut alle Dateien, die die Website lädt, für jede Karte.

python3 tools/build_data.py <rohdaten-br> <rohdaten-springfield> [--ohne-bilder]
Die Rohdaten kommen aus extract.py (Vega_Terrain und WildEstate_Terrain). Braucht Pillow.

Die übrigen Reload-Inseln sind UEFN-Inseln: In den Spieldateien liegen nur Kartenbild, Ausrichtung und
Ortsnamen, aber keine Kisten. Für sie entstehen deshalb keine Objekt-Dateien.
"""
import datetime, io, json, os, re, sys, urllib.parse, urllib.request
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = "https://prod.fn-api.cc/v1"
UI = "FortniteGame/Plugins/GameFeatures/BlastBerryMapUI/Content/"
BILDER = "--ohne-bilder" not in sys.argv

# id, Name, Bild, Kamera, Ortsliste, Loot-Tabelle (Reload), seit
RELOAD = [
    ("venture", "Venture", "Capture_Iteration_Discovered_BlastBerry", "BlastBerry/BlastBerry_FrontendCameraData", "BlastBerry/BlastBerry_Terrain_FrontEndMapMarkers", "sunflower", "Juni 2024"),
    ("oasis", "Oasis", "Discovered_PunchBerry", "PunchBerry/PunchBerry_FrontendCameraData", "PunchBerry/PunchBerry_Terrain_FrontEndMapMarkers", "punchberry", "November 2024"),
    ("slurp-rush", "Slurp Rush", "Discovered_DashBerry", "DashBerry/DashBerry_FrontendCameraData", "DashBerry/DashBerry_Terrain_FrontEndMapMarkers", "dashberry", "April 2025"),
    ("squid-grounds", "Squid Grounds", "Discovered_TimberStake", "TimberStake/TimberStake_FrontendCameraData", "TimberStake/TimberStake_Terrain_FrontEndMapMarkers", "timberstake", "Juni 2025"),
    ("nitemare-island", "Nitemare Island", "Discovered_SourSpawn", "SourSpawn/SourSpawn_FrontEndCameraData", "SourSpawn/SourSpawn_FrontEndMapMarkers", "sourspawn", "Oktober 2025"),
    ("surf-city", "Surf City", "Discovered_PiperBoot", "PiperBoot/PiperBoot_FrontEndCameraData", "PiperBoot/PiperBoot_FrontEndMapMarkers", "piperboot", "Dezember 2025"),
    ("elite-stronghold", "Elite Stronghold", "Discovered_MatchMist", "MatchMist/MatchMist_FrontEndCameraData", "MatchMist/MatchMist_FrontEndMapMarkers", "matchmist", "April 2026"),
    ("springfield", "Springfield Island", "Discovered_RopeSmile", "RopeSmile/RopeSmile_FrontEndCameraData", "RopeSmile/RopeSmile_FrontEndMapMarkers", "ropesmile", "Juli 2026"),
    ("mini-venture", "Mini-Venture", "Discovered_JumpBear", "JumpBear/JumpBear_FrontEndCameraData", "JumpBear/JumpBear_FrontEndMapMarkers", "blastberry", "2026"),
    ("doomsday-island", "Doomsday Island", "Discovered_OmegaEntrust", "OmegaEntrust/OmegaEntrust_FrontEndCameraData", "OmegaEntrust/OmegaEntrust_FrontEndMapMarkers", "omegaentrust", "Dezember 2026"),
]

# Ebene -> Klassen in den Spieldateien. Nur, was im Competitive zählt.
LAYERS = {
    "truhe": ["Tiered_Chest_Athena_C"],
    "truhe100": ["AlwaysSpawn_NormalChest_C"],
    "selten": ["AlwaysSpawn_RareChest_C"],
    "schloss": ["B_BrightCalm_LockedChest_Container_C"],
    "tresortruhe": ["BP_ChampionVault_Chest_C"],
    "munition": ["Tiered_Ammo_Athena_C"],
    "automat": ["B_Athena_Spawner_VendingMachine_PocketOnly_C"],
    "feuer": ["BP_BGA_Outdoor_Campfire_A_C", "BP_WE_Gameplay_Campfire_A_C"],
    "schild": ["B_ItemSpawner_shieldbottle_C"],
    "kuehl": ["Tiered_Chest_Apollo_IceBox_C", "BP_WE_Gameplay_IceBox_A_C"],
    "fisch": ["BGA_Athena_FlopperSpawn_World_C", "BGA_BrightCalm_ImmortalPOI_FlopperSpawn_World_C"],
    "pad": ["Floor_Player_Launch_Pad_Child_RF_C", "BP_WE_Gameplay_LaunchPad_A_C"],
    "riss": ["BGA_PermaRift_Athena_C"],
    "geysir": ["B_BrightCalm_Immortal_Geyser_C"],
    "kanone": ["BGA_LootCannon_C", "BGA_LootCannon_Curling_C"],
    "suv": ["LW_BasicSUV_Spawner_C", "LW_BasicSUV_AlwaysSpawner_C"],
    "sport": ["Valet_SportsCar_LWSpawner_C", "Valet_SportsCar_AlwaysSpawn_LWSpawner_C"],
    "tanke": ["ServicePump_AutoRefuel_Repair_B_C", "ServicePump_AutoRefuel_Repair_C_C", "BP_WE_ServicePump_AutoRefuel_Repair_C"],
    "reboot": ["BP_ImmunityCarriage_PointProvider_C"],
    "tresor": ["BP_BrightCalm_Temple_VaultDoor_C"],
}

# Behälter, die im Competitive zählen (gleiche Liste wie KASTEN in js/daten.js)
KASTEN = json.loads(re.search(r"KASTEN = (\[.*?\]);", open(ROOT + "/js/daten.js").read(), re.S)[1])


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "fortnite-map-extract"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def asset(path):
    d = json.loads(fetch(f"{API}/assets/json?path={urllib.parse.quote(path, safe='')}"))
    return d if isinstance(d, list) else next(v for v in d.values() if isinstance(v, list))


def textur(path):
    return Image.open(io.BytesIO(fetch(f"{API}/images?path={urllib.parse.quote(path, safe='')}&format=png")))


def schreibe(name, daten):
    with open(f"{ROOT}/data/{name}.json", "w") as f:
        json.dump(daten, f, ensure_ascii=False, separators=(",", ":"))


def kartenbild(kid, bild, k):
    bild = bild.convert("RGB")
    if bild.width > 2048:
        bild = bild.resize((2048, 2048), Image.LANCZOS)
    bild.save(f"{ROOT}/img/{kid}.webp", quality=80, method=6)
    x, y, w, h = k["box"]
    m = bild.width / k["span"]
    kante = max(w, h)
    mx, my = x + w / 2, y + h / 2
    x0, y0 = (mx - kante / 2 - k["cx"]) * m + bild.width / 2, (my - kante / 2 - k["cy"]) * m + bild.width / 2
    bild.crop((round(x0), round(y0), round(x0 + kante * m), round(y0 + kante * m))).resize((320, 320), Image.LANCZOS).save(f"{ROOT}/img/{kid}-klein.webp", quality=76, method=6)


def rahmen(pois, rand):
    xs, ys = [p[1] for p in pois], [p[2] for p in pois]
    return [min(xs) - rand, min(ys) - rand, max(xs) - min(xs) + 2 * rand, max(ys) - min(ys) + 2 * rand]


def objekte(work, k):
    by_class = {c: e for e, cs in LAYERS.items() for c in cs}
    layers = {}
    innen = lambda x, y: abs(x - k["cx"]) < k["span"] / 2 and abs(y - k["cy"]) < k["span"] / 2
    rows = [a for line in open(f"{work}/actors.jsonl") for a in (json.loads(line)["actors"] or [])] + json.load(open(f"{work}/hidden.json"))
    for name, x, y, z, *_ in rows:
        e = by_class.get(name)
        if e and x is not None and innen(x, y):
            layers.setdefault(e, set()).add((x, y))
    floor = [f for f in json.load(open(f"{work}/floor.json")) if innen(f[0] + f[2] / 2, f[1] + f[2] / 2)]
    boden = sorted((b for b in json.load(open(f"{work}/boden.json")) if innen(b[0], b[1])), key=lambda b: -b[2])  # Große zuerst, kleine liegen obenauf
    return {"layers": {e: sorted(v) for e, v in layers.items()}, "floor": floor, "boden": boden}


def loot(pool):
    pool = json.loads(fetch(f"{API}/lootpool/{pool}"))
    out = {}
    for c in pool.get("data", pool)["containers"]:
        if c["id"] not in KASTEN:
            continue
        out[c["id"]] = {"n": c["name"], "d": [c["drops"]["min"], c["drops"]["max"]], "i": [
            [i["name"], i["rarity"], round(i["chance"], 6), i["count"]["min"], i["count"]["max"], (i.get("images") or {}).get("icon") or "", i["type"]] for i in c["items"]]}
    return out


def main():
    for d in ("data", "img"):
        os.makedirs(f"{ROOT}/{d}", exist_ok=True)
    build = json.loads(fetch(f"{API}/version"))["cleanBuild"]
    ids = {p["id"] for p in (lambda d: d if isinstance(d, list) else d.get("pools") or d.get("data"))(json.loads(fetch(f"{API}/lootpool")).get("data"))}
    api = json.loads(fetch("https://fortnite-api.com/v1/map?language=de"))["data"]
    br = {"id": "battle-royale", "name": "Battle Royale", "art": "br", "cx": 8500, "cy": 508, "span": 299926, "box": [-116000, -134000, 214000, 256000],
          "pois": [[p["name"], round(p["location"]["x"]), round(p["location"]["y"]), 0 if "UnNamed" in p["id"] else 1] for p in api["pois"]],
          "pools": [["Rangliste und Cups", "ranked-athenacompositelp-showdown"], ["Rangliste ohne Bauen", "ranked-athenacompositelp-nobuildbr-showdown"], ["Öffentliche Runde", "br-athenacompositelp"]], "objekte": True}
    karten = [br]
    if BILDER:
        kartenbild(br["id"], Image.open(io.BytesIO(fetch(api["images"]["blank"]))), br)
    for kid, name, bild, kamera, orte, code, seit in RELOAD:
        cam = asset(UI + kamera)[0]["Properties"]
        o, dreh = cam.get("WorldOffset", {"X": 0, "Y": 0}), cam.get("Rotation", 0)
        # Spielwelt so drehen, dass x nach rechts und y nach unten zeigt wie im Kartenbild
        um = {0: lambda x, y: (x, y), -90: lambda x, y: (y, -x), 90: lambda x, y: (-y, x)}[round(dreh)]
        pois = []
        for v in asset(UI + orte)[0]["Rows"].values():
            x, y = um(v["WorldLocation"]["X"] - o["X"], v["WorldLocation"]["Y"] - o["Y"])
            n = re.sub(r"\s+", " ", v["Text"].get("SourceString", "")).strip()
            gross = n.isupper() or kid in ("slurp-rush", "doomsday-island", "mini-venture")
            n = n.replace("LIL'LOOT", "LIL' LOOT")
            pois.append([re.sub(r"(^|[\s-])(\w)", lambda m: m[1] + m[2].upper(), n.lower()), round(x), round(y), 1 if gross else 0])
        k = {"id": kid, "name": name, "art": "reload", "seit": seit, "cx": 0, "cy": 0, "span": round(cam["OrthoWidth"]), "pois": pois, "box": rahmen(pois, 15000)}
        if kid == "springfield":  # gleiche Koordinaten wie die Battle-Royale-Insel
            k["cx"], k["cy"] = o["X"], o["Y"]
            k["pois"] = [[n, x + round(o["X"]), y + round(o["Y"]), g] for n, x, y, g in pois]
            k["box"] = rahmen(k["pois"], 15000); k["objekte"] = True
        mitte = "-" if f"reload-{code}-composite-lp-habanero" in ids else ""
        k["pools"] = [[n, p] for n, p in (("Rangliste und Cups", f"reload-{code}{mitte}composite-lp-habanero"), ("Rangliste ohne Bauen", f"reload-{code}{mitte}composite-lp-nobuild-habanero"),
                                          ("Öffentliche Runde", f"reload-{code}composite-lp"), ("Öffentliche Runde ohne Bauen", f"reload-{code}composite-lp-nobuild")) if p in ids]
        assert k["pools"], kid
        karten.append(k)
        if BILDER:
            kartenbild(kid, textur(UI + "Minimap/" + bild), k)
    for k in karten:
        schreibe("loot-" + k["id"], {"build": build, "pool": k["pools"][0][1], "containers": loot(k["pools"][0][1])})
    for k, work in zip((br, next(k for k in karten if k["id"] == "springfield")), sys.argv[1:3]):
        if os.path.exists(f"{work}/actors.jsonl"):
            o = objekte(work, k); schreibe(k["id"], o)
            print(k["name"], {e: len(v) for e, v in o["layers"].items()}, sum(f[3] for f in o["floor"] + o["boden"]), "Floor-Loot-Punkte")
    schreibe("karten", {"build": build, "stand": datetime.date.today().isoformat(), "karten": karten})
    print([(k["id"], len(k["pois"]), [p[1] for p in k["pools"]]) for k in karten])


main()
