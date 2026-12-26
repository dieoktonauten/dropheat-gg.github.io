# Dropheat

Fortnite-Karten für Cups und Teams: die aktuelle Battle-Royale-Karte und alle 10 Reload-Inseln, mit Loot-Chancen, eigenen Zeichnungen, Notizen und Projekten fürs ganze Team. Reine statische Website, kein Build-Schritt.

## Was die Karten wissen

| Karte | Kisten, Heilung, Fahrzeuge, Floor Loot | Loot-Chancen |
|---|---|---|
| Battle Royale | ja, aus den Spieldateien | ja |
| Springfield Island | ja, aus der Battle-Royale-Version der Insel | ja |
| übrige Reload-Inseln | nein, stehen nicht in den Spieldateien; Teams tragen sie selbst ein | ja |

Spawn-Chancen laut Spieltabellen: Battle Royale 67 % (Truhe) und 75 % (Munitionskiste), Reload jeweils 100 %.

## Konten einschalten

Ohne diesen Schritt läuft die Seite trotzdem, speichert aber nur im Browser.

1. Auf https://console.firebase.google.com ein Projekt anlegen (Tarif „Spark“, kostenlos, Google Analytics aus).
2. **Authentication** öffnen, „E-Mail-Adresse/Passwort“ aktivieren. Unter Einstellungen, „Autorisierte Domains“, `dropheat-gg.github.io` hinzufügen.
3. **Realtime Database** anlegen, Standort Belgien (`europe-west1`), im gesperrten Modus starten. Im Reiter „Regeln“ den Inhalt von `database.rules.json` einfügen und veröffentlichen.
4. In den Projekteinstellungen eine Web-App anlegen und die angezeigte Konfiguration in `js/konfig.js` eintragen: `export const FIREBASE = { apiKey: "…", authDomain: "…", databaseURL: "…", projectId: "…", appId: "…" };`

Die Werte in `konfig.js` sind keine Geheimnisse. Die Daten schützen die Regeln: Ein Projekt sehen und ändern nur Leute, die im Team sind. Veröffentlichte Projekte sind getrennte Kopien, die alle lesen können. Der kostenlose Tarif erlaubt 100 Verbindungen gleichzeitig.

## Owner werden und Ränge vergeben

1. Auf der fertigen Seite ein Konto anlegen.
2. In der Firebase-Konsole unter **Authentication, Nutzer** die eigene **Nutzer-UID** kopieren.
3. In der **Realtime Database, Daten** diesen Eintrag anlegen: `roles` → deine Nutzer-UID → Wert `owner`.

Danach gibt es im Konto-Fenster „Ränge und Meldungen“. Dort vergibt ein Owner Owner, Pro, Creator, Coach und Newcomer und bearbeitet gemeldete Projekte. Den ersten Owner kann nur jemand mit Zugang zur Firebase-Konsole eintragen. Neue Ränge brauchen einen Eintrag in `RAENGE` (`js/daten.js`), im Muster unter `roles` in `database.rules.json` und auf Wunsch einen Effekt in `style.css`.

## Neue Saison oder neue Insel

```
python3 tools/extract.py <ordner-br> Vega_Terrain
python3 tools/extract.py <ordner-springfield> WildEstate_Terrain
python3 tools/build_data.py <ordner-br> <ordner-springfield>
```

Neue Reload-Inseln kommen in die Liste `RELOAD` in `tools/build_data.py`.

## Aufbau

`js/app.js` Projekte, Werkzeuge, Konto-Fenster. `js/ansicht.js` Karte, Spot, Loot. `js/karte.js` Zeichenfläche. `js/projekt.js` Formate, Prüfung, Speicher im Browser. `js/cloud.js` Konten, Teams, Ränge, Veröffentlichen und Folgen. `js/vendor/firebase.js` ist das gebündelte Firebase-SDK (Apache-2.0) und wird nur geladen, wenn Konten eingeschaltet sind.

Lokal mit Firebase-Emulator testen: Seite mit `?emulator` öffnen (nur auf localhost, Datenbank `demo-karte-default-rtdb`).

## Quellen

Spieldaten: [FN Api](https://fn-api.cc) und [Fortnite-API.com](https://fortnite-api.com). Schriften: Barlow (OFL). 

Inoffizielles Fan-Projekt nach der [Fan Content Policy](https://legal.epicgames.com/epicgames/fan-art-policy) von Epic Games. Es muss kostenlos bleiben, ohne Werbung und ohne Verkauf.

Portions of the materials used are trademarks and/or copyrighted works of Epic Games, Inc. All rights reserved by Epic. This material is not official and is not endorsed by Epic.
