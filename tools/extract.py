#!/usr/bin/env python3
"""Liest alle Objekt-Positionen der aktuellen Battle-Royale-Insel über die freie FN Api (https://fn-api.cc).

Schritt 1: python3 tools/extract.py <arbeitsordner> [Kartenname]
Schritt 2: python3 tools/build_data.py <arbeitsordner>

Bleibt absichtlich unter dem Limit der API (240 Anfragen/Minute).
"""
import json, math, os, re, statistics, sys, threading, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

API = "https://prod.fn-api.cc/v1"
WORK = sys.argv[1]
MAP = sys.argv[2] if len(sys.argv) > 2 and not sys.argv[2].startswith("-") else "Vega_Terrain"
RATE = 3.4  # Anfragen pro Sekunde
os.makedirs(WORK, exist_ok=True)
lock = threading.Lock()
next_slot = [time.time()]


def get(url, raw=False):
    for attempt in range(6):
        with lock:
            t = max(time.time(), next_slot[0])
            next_slot[0] = t + 1 / RATE
        time.sleep(max(0, t - time.time()))
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "fortnite-map-extract"})
            with urllib.request.urlopen(req, timeout=60) as r:
                body = r.read()
            return body.decode() if raw else json.loads(body)
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            wait = int(e.headers.get("Retry-After") or 2 ** attempt)
            with lock:
                next_slot[0] = max(next_slot[0], time.time() + wait)
        except Exception:
            time.sleep(2 ** attempt)
    return None


def ref(o):
    """Index des Exports, auf den eine Objekt-Referenz zeigt."""
    try:
        return int(o["ObjectPath"].rsplit(".", 1)[1])
    except Exception:
        return None


def world_pos(exports, comp):
    """Position einer Komponente; Eltern-Komponenten werden mit Drehung (Yaw) eingerechnet."""
    x = y = z = 0.0
    seen = 0
    while comp is not None and seen < 12:
        seen += 1
        p = exports[comp].get("Properties") or {}
        loc = p.get("RelativeLocation") or {}
        yaw = math.radians((p.get("RelativeRotation") or {}).get("Yaw", 0) if seen > 1 else 0)
        s = p.get("RelativeScale3D") or {"X": 1, "Y": 1, "Z": 1}
        if seen > 1:
            x, y, z = x * s["X"], y * s["Y"], z * s["Z"]
            x, y = x * math.cos(yaw) - y * math.sin(yaw), x * math.sin(yaw) + y * math.cos(yaw)
        x += loc.get("X", 0); y += loc.get("Y", 0); z += loc.get("Z", 0)
        comp = ref(p["AttachParent"]) if p.get("AttachParent") else None
    return [round(x), round(y), round(z)]


def cell(path):
    data = get(f"{API}/assets/json?path={urllib.parse.quote(path[:-5], safe='')}")
    if data is None:
        return path, None
    ex = data if isinstance(data, list) else next((v for v in data.values() if isinstance(v, list)), [])
    out = []
    for e in ex:
        p = e.get("Properties") or {}
        if "BlueprintGeneratedClass" not in str(e.get("Class")) or not p.get("RootComponent"):
            continue
        root = ref(p["RootComponent"])
        if root is None or root >= len(ex):
            continue
        loc = (ex[root].get("Properties") or {}).get("RelativeLocation")
        extra = {k: p[k] for k in ("SpawnChance", "ChanceToSpawn", "SearchLootTierGroup", "OverrideLootTierGroup",
                                   "SpawnLootTierGroup", "bAlwaysSpawn", "LootSpawnChance") if k in p}
        out.append([e["Type"], *(world_pos(ex, root) if loc else [None] * 3), extra])
    return path, out


KENNUNG = re.compile(r"(.*)_UAID_([0-9A-F]+)_(?:([0-9a-f]{16})_)?(\d+)$")


def anteil(werte, f):
    werte = sorted(werte)
    return werte[min(len(werte) - 1, int(f * len(werte)))]


def kreis(objekte):
    """Mitte (Median) und Radius einer Gruppe von Objekten. 1,5-mal die 80-%-Streuung, mindestens 12 m:
    An Kisten mit bekanntem Platz geprüft, siehe probe()."""
    x, y = statistics.median(o[2] for o in objekte), statistics.median(o[3] for o in objekte)
    return x, y, max(1200, 1.5 * anteil([math.hypot(o[2] - x, o[3] - y) for o in objekte], .8))


MAX_RADIUS = 6000  # Ungenauer als 60 m: dann lieber ehrlich nur das Feld zeigen


def kennungen(path):
    """Kennung und Platz aller Objekte einer Zelle: (Gruppe, Ort, x, y, Klasse)"""
    ex = get(f"{API}/assets/json?path={urllib.parse.quote(path[:-5], safe='')}") or []
    out = []
    for e in ex if isinstance(ex, list) else []:
        p, m = e.get("Properties") or {}, KENNUNG.match(e.get("Name", ""))
        root = ref(p["RootComponent"]) if m and p.get("RootComponent") else None
        if root is not None and root < len(ex) and (ex[root].get("Properties") or {}).get("RelativeLocation"):
            x, y, _ = world_pos(ex, root)
            out.append(((m[2], m[3]), m[3], x, y, m[1]))
    return out


def stelle(gruppe, ort, objekte, ohne=None):
    """Schätzt den Platz: erst über Objekte mit derselben Kennung, sonst über den ganzen Ort."""
    for i, wert in ((0, gruppe), (1, ort)):
        g = [o for o in objekte if o[i] == wert and o is not ohne] if wert else []
        if g:
            k = kreis(g)
            if k[2] <= MAX_RADIUS:
                return k
    return None


def probe(zellen):
    """Misst die Genauigkeit an Kisten, deren Platz bekannt ist."""
    ab, drin, alle = [], 0, 0
    for objekte in zellen.values():
        for o in objekte:
            if o[4].startswith("Tiered_") and "Warmup" not in o[4]:
                alle += 1
                k = stelle(o[0], o[1], objekte, o)
                if k:
                    d = math.hypot(k[0] - o[2], k[1] - o[3])
                    ab.append(d); drin += d <= k[2]
    if ab:
        print(f"Probe: {len(ab)} von {alle} Kisten, Abstand Median {anteil(ab, .5) / 100:.0f} m, 80 %: {anteil(ab, .8) / 100:.0f} m, im Kreis {drin / len(ab):.0%}", flush=True)


def floor_loot(main_path, cells):
    """Floor Loot liegt nicht als Position in den Dateien. Bekannt sind nur die Kartenzelle (128 m) und die Kennung
    des Punkts. Objekte mit derselben Kennung stehen dicht beieinander, daraus ergibt sich der ungefähre Platz.
    boden.json: [x, y, Radius, Anzahl], floor.json: der Rest als [x, y, Feldgröße, Anzahl]."""
    d = get(f"{API}/assets/json?path={urllib.parse.quote(main_path[:-5], safe='')}")
    bounds, remap = {}, []
    for e in d or []:
        if e["Type"] == "WorldPartitionRuntimeCellDataHashSet":
            bounds[e["Outer"]["ObjectName"].rstrip("'").split(".")[-1]] = e["Properties"].get("CellBounds")
        elif e["Type"] == "WorldPartitionLevelStreamingPolicy":
            remap += e["Properties"].get("SubObjectsToCellRemapping", [])
    punkte = {}
    for r in remap:
        if "FloorLoot" in r["Key"] and "Warmup" not in r["Key"] and bounds.get(r["Value"]):
            punkte.setdefault(r["Value"], []).append(KENNUNG.match(r["Key"]))
    # Eine Zelle kann mehrere Dateien haben (Zusätze einzelner Spielmodi)
    da = [(c.split("/")[-1][:-5], c) for c in cells if c.split("/")[-1][:-5] in punkte]
    zellen = {}
    with ThreadPoolExecutor(8) as pool:
        for (z, _), objekte in zip(da, pool.map(lambda e: kennungen(e[1]), da)):
            zellen.setdefault(z, []).extend(objekte)
    probe(zellen)
    stellen, felder = {}, {}
    for z, ms in punkte.items():
        b = bounds[z]
        x0, y0, size = round(b["Min"]["X"]), round(b["Min"]["Y"]), round(b["Max"]["X"] - b["Min"]["X"])
        for m in ms:
            k = stelle((m[2], m[3]), m[3], zellen.get(z, [])) if m else None
            if k:
                k = (round(min(max(k[0], x0), x0 + size)), round(min(max(k[1], y0), y0 + size)), round(k[2]))
                stellen[k] = stellen.get(k, 0) + 1
            else:
                felder[x0, y0, size] = felder.get((x0, y0, size), 0) + 1
    for name, werte in (("boden", stellen), ("floor", felder)):
        with open(os.path.join(WORK, name + ".json"), "w") as f:
            json.dump([[*k, n] for k, n in werte.items()], f)
    print(sum(stellen.values()), "Floor-Loot-Punkte an", len(stellen), "Stellen,", sum(felder.values()), "nur als Feld", flush=True)


HIDDEN = ("Spawner_VendingMachine", "SpriteChest_Spawner")


def hidden_objects():
    """Automaten und Sprite-Truhen stehen nicht in den Zellen selbst. Ihr Platz ergibt sich aus dem
    Umriss (ContentBounds) der Zelle, in der fast immer genau ein solches Objekt liegt."""
    out = []
    for plugin in ("VendingMachine", "SpriteChest_Variants"):
        listing = get(f"{API}/assets/paths?extension=uasset&limit=0&format=text&path=" + plugin, raw=True) or ""
        hits = {l.strip() for l in listing.splitlines()
                if f"/{plugin}/" in l and f"/{MAP}/_Generated_/StreamingObject_" in l}
        for path in sorted(hits):
            box, names = {}, {}
            for e in get(f"{API}/assets/json?path={urllib.parse.quote(path[:-7], safe='')}") or []:
                p = e.get("Properties") or {}
                if e["Type"] == "WorldPartitionRuntimeCellDataHashSet":
                    box[e["Outer"]["ObjectName"].rstrip("'").split(":")[-1].split(".")[-1]] = p.get("ContentBounds")
                for r in p.get("SubObjectsToCellRemapping") or []:
                    if any(h in r["Key"] for h in HIDDEN):
                        names.setdefault(r["Value"], []).append(r["Key"].split("_UAID_")[0])
            for cell_name, keys in names.items():
                b = box.get(cell_name)
                if b:
                    mid = [round((b["Min"][a] + b["Max"][a]) / 2) for a in "XYZ"]
                    out += [[k, *mid, {"ungefaehr": True} if len(keys) > 1 else {}] for k in keys]
    with open(os.path.join(WORK, "hidden.json"), "w") as f:
        json.dump(out, f)
    print(len(out), "Automaten/Sprite-Truhen", flush=True)


def main():
    listing = get(f"{API}/assets/paths?extension=umap&limit=0&format=text", raw=True)
    cells = sorted({l.strip() for l in listing.splitlines() if f"/{MAP}/_Generated_/" in l})
    print(len(cells), "Zellen", flush=True)
    floor_loot(next(l.strip() for l in listing.splitlines() if l.strip().endswith(f"/Content/Maps/{MAP}.umap") and "/EDL/" not in l), cells)
    if "--nur-floor" in sys.argv:
        return
    hidden_objects()
    done = 0
    with open(os.path.join(WORK, "actors.jsonl"), "w") as f, ThreadPoolExecutor(8) as pool:
        for path, actors in pool.map(cell, cells):
            f.write(json.dumps({"cell": path, "actors": actors}) + "\n")
            done += 1
            if done % 100 == 0:
                print(done, flush=True); f.flush()


main()
