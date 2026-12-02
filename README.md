# Findus Welt

Die nächste Stufe nach [„Funki und die Welt der Lichter“](https://github.com/pDanPos/learn_coding):
Kinder bauen in 2D ihre eigene Welt und laufen danach in 3D mit **Findus**, einem Appenzeller Sennenhund,
hindurch. Immer wieder tauchen **„?“** auf. Läuft Findus hinein, öffnet sich ein Mini-Game: ein Rätsel aus
Funkis Welten, bei dem Findus Knochen ausgräbt. Die Rätsel werden Schritt für Schritt schwerer.

## Stand: erste Version

- **Startseite** mit allen gebauten Welten (Vorschaubild), „Neue Welt bauen“ in drei Größen und der fertigen
  Beispielwelt „Findus’ Dorf“.
- **2D-Bauplatz:** Bausteine antippen und auf das Raster malen (auch mit dem Finger ziehen). 20 Bausteine:
  Wiese, Weg, Wasser, Baum, Tanne, Busch, Blumen, Pilze, Stein, Mauer, Zaun, Haus, Stall, Laterne, Brunnen,
  Bank, Heuballen, Tor, Brücke, Kirche, Gemüsebeet, Berg, die Tiere Kuh, Schaf, Huhn und Ente sowie
  die Freunde Bauer und Funki. Mauern und Zäune verbinden sich mit ihren Nachbarn.
  Mit dem Findus-Baustein stellt man den Startplatz um. Rückgängig, Alles wegräumen, Name der Welt.
- **Drehen:** Haus, Stall, Bank, Heuballen und Brunnen lassen sich drehen. Der Knopf oben neben dem Namen
  dreht den gewählten Baustein, bevor man ihn setzt; mit dem Werkzeug „Drehen“ tippt man schon gesetzte
  Gegenstände an. So stehen sie in 3D genau so wie auf dem Bauplatz.
- **Tiere:** Kühe, Schafe und Hühner laufen in 3D frei herum, grasen und picken. In einem geschlossenen
  Gehege (Zaun oder Mauer rundherum) bleiben sie drin. Ist das Gehege offen oder stehen sie draußen,
  laufen sie durch die ganze Welt. Kommt Findus Schafen oder Hühnern zu nahe oder bellt er, laufen sie
  weg (die Kuh muht nur). So kann Findus sie durch ein **Tor** im Zaun in ein Gehege treiben.
- **Tageszeit und Wetter:** Zwei Knöpfe oben rechts schalten Tag, Abend und Nacht sowie Sonne, Regen und
  Schnee um. Nachts leuchten Laternen und Fenster, Sterne und Mond kommen raus, die Hühner schlafen.
  Bei Regen gibt es Pfützen (Findus platscht hinein), Schnee bleibt eine Weile liegen.
- **Freunde:** Der **Bauer** (in Appenzeller Tracht) gibt Findus Aufgaben, die zur Welt passen: ein Schaf
  ins Gehege treiben, an drei Blumen schnuppern, die Kuh oder die Enten anbellen, über die Brücke laufen,
  zum Brunnen oder zur Kirche gehen, Gemüsebeete besuchen oder ein Rätsel lösen. **Funki** hat seine
  Lichter verloren; Findus sucht sie, Funki fliegt mit und ein Wegweiser zeigt zum nächsten Licht.
- **Enten** schwimmen auf dem Wasser (auch unter Brücken durch). Die Kirchenglocke läutet, wenn Findus
  vorbeikommt.
- **Neue Mini-Games:** Ab dem dritten gelösten Rätsel ist jedes dritte „?“ etwas anderes: **Memory**,
  **Spuren lesen** (wessen Abdrücke sind das?) oder **Zählen** (später mit anderen Tieren dazwischen
  und mit Plus-Aufgaben). Sie werden mit der Zahl der gelösten Rätsel schwerer.
- **Lesen, Vorlesen und Rechnen für die erste Klasse:** Jedes dritte „?“ ist der Reihe nach eine Lese-,
  Rechen- oder Vorlese-Runde, dazu gibt es „📚 Lesen & Rechnen“ auf der Startseite zum Üben. Wer eine
  Runde mit mindestens zwei Sternen schafft, sammelt einen Punkt, zwei Punkte heben auf die nächste Stufe.
  Ganz oben mischen sich die schwersten Stufen. Die Aufgaben werden jedes Mal neu erzeugt.
  - *Lesen (6 Stufen):* Anfangsbuchstaben, Silben klatschen, fehlende Silbe lesen, Wort zum Bild, Bild zum
    Wort (Findus liest das Wort nicht vor), kurze Sätze lesen („Stimmt das?“).
  - *Vorlesen (3 Stufen):* Silben mit 2 Buchstaben (Ma, le), kurze Wörter (Oma, Mal), Wörter mit Silben in
    Blau und Rot (Ma-ma). Das Kind liest laut, ein Erwachsener tippt „Richtig“ oder „Nochmal“ (dann liest
    Findus vor). Das Kind darf auch selbst tippen; nichts wird gesperrt.
  - *Rechnen (6 Stufen):* Zehnerfeld, Plus und Minus bis 10 mit Tieren, Rechnen und Ergänzen bis 10,
    Zahlen bis 20, Plus und Minus bis 20 mit Zehnerübergang. Keine Textaufgaben: über dem Bild steht nur
    die Rechnung („7 + 2 =“), darunter drei Antworten. Nach zwei Fehlversuchen gibt Findus einen Tipp.
- **Elternbereich** (👪 auf der Startseite, mit einer Malaufgabe gesichert): im ABC anhaken, welche
  Buchstaben das Kind schon kennt. Lesen und Vorlesen üben dann nur damit (z. B. M und A: Ma, ma, am,
  Mama). Dazu lassen sich die Stufen direkt einstellen.
- **Album** (📒 auf der Startseite und im Rundgang): Halsbänder und Hüte für Findus (Sennenhut,
  Blumenkranz, Funki-Fühler, Wintermütze, Krone) und 19 Sticker. Freigeschaltet wird durch Rätsel,
  Aufgaben vom Bauern, Funkis Lichter und Erlebnisse wie Pfützenspringen oder Schafe hüten.
- **Knochen:** Nach jedem gelösten Rätsel buddelt Findus seinen Knochen an Ort und Stelle ein.
  Die Knochen bleiben in der Welt liegen.
- **3D-Rundgang** (three.js): Findus mit schwarzem Fell, weißer Blesse, Brust und Pfoten, braunen Abzeichen,
  rotem Halsband und geringelter Rute. Er läuft, wedelt und hüpft beim „Wuff!“. Die Kamera folgt von hinten.
  **Steuerung am unteren Rand:** ein Joystick (Kreis mit großem Punkt). Den Punkt in eine Richtung ziehen,
  und Findus läuft dorthin, so wie man es auf dem Bildschirm sieht; je weiter gezogen, desto schneller.
  Die Kamera dreht sich gemächlich hinter Findus. Dazu der Wuff-Knopf. **Zoomen** mit zwei Fingern
  (auseinander = näher, zusammen = Überblick von oben) oder mit dem Mausrad. Am Computer gehen auch
  Pfeiltasten/WASD und die Leertaste.
- **„?“:** Bis zu drei gleichzeitig, ein neues alle paar Sekunden, am liebsten vor Findus und immer auf einem
  Feld, das er erreichen kann. Ein Wegweiser oben zeigt die Richtung zum nächsten „?“.
- **Mini-Games:** Jedes „?“ öffnet das erste noch ungelöste Rätsel. Reihenfolge:

  | Stufe | Herkunft | Neu dabei |
  | --- | --- | --- |
  | Blumenwiese (5) | Funki-Welt 1 | Reihenfolge planen, Fehler suchen |
  | Wald (6) | Funki-Welt 2 | Wiederhole-Karte (Schleifen) |
  | Höhle (5) | Funki-Welt 3 | Zauberkiste (eigene Befehle) |
  | Bach (5) | Funki-Welt 4 | Wenn-dann-Regeln auf farbigen Steinen |
  | Schreibstube (6) | Funki-Welt 6 | Python mit `for` und Einrücken |
  | Profi (7) | neu | längere Schleifen, mehrere Schleifen, zwei Fehler auf einmal |

  Sind alle 34 gelöst, kommen zufällige Rätsel aus Welt 6 und Profi, also nie leichter als Welt 6.
  Der Knochen-Zähler zählt jedes gelöste Rätsel, auch diese Bonus-Rätsel.
  Hilfe wie bei Funki: Glühbirne zeigt eine Spur, nach zwei Fehlversuchen kommt sie von allein.
  Sterne: 3 beim ersten Versuch ohne Tipp. „Später“ schließt das Rätsel, das „?“ kommt woanders wieder.
- **Eigene Rätsel:** Im Bauplatz öffnet „🧩 Rätsel“ die Rätsel-Werkstatt. Findus, Knochen, Bäume, Steine
  und Blumen auf ein 6×5-Feld setzen; die App prüft, ob es lösbar ist, man kann es ausprobieren und
  speichern. Eigene Rätsel tauchen in dieser Welt als „?“ auf.
- **Welten teilen:** Auf der Startseite hat jede Welt einen Teilen-Knopf mit QR-Code und Link (eigene
  Rätsel kommen mit). Das andere iPad scannt den Code mit der Kamera. Ist die App dort auf dem
  Home-Bildschirm, den Link unter „📥 Welt empfangen“ einfügen (Safari und Home-Bildschirm-App haben auf
  dem iPad getrennte Speicher).
- Findus liest die Aufgaben mit der Sprachausgabe des Geräts vor (Lautsprecher-Knopf schaltet das ab).
- Alles wird im Browser gespeichert (localStorage). Läuft als Web-App und offline.

## Entwickeln

```bash
npm install
npm run dev      # Entwicklungsserver, im WLAN auch vom iPad erreichbar
npm test         # Rätsel lösbar? Welt-Logik (Laufen, „?“-Plätze, Speichern)
npm run check    # Typprüfung
npm run build    # fertige App in dist/
```

### Aufbau

```
src/engine/     Rätsel-Logik aus Funki (Interpreter, Regeln, Python-Zeilen), Level, Reihenfolge,
                Mini-Games (extra.ts) und Lesen/Rechnen (school.ts)
src/world/      Bausteine und Welt-Karte: bauen, Kollision, Plätze für „?“
src/three/      3D: Szene, Findus, Modelle der Bausteine
src/components/ Bildschirme (Start, Bauplatz, Rundgang, Mini-Game) in Svelte 5
src/lib/        Speichern, Geräusche, Sprachausgabe
```

Ein neues Rätsel ist ein Eintrag in `src/engine/levels.ts` (Karte als Text: `S` Findus, `L` Knochen,
`T` Baum, `R` Stein, `F` Blume, `r b y` farbige Steine). Ein neuer Baustein braucht einen Eintrag in
`src/world/elements.ts`, ein Bild in `src/components/ElementIcon.svelte` und ein Modell in `src/three/models.ts`.

## Aufs iPad bringen

1. Unter *Settings → Pages* als Quelle „GitHub Actions“ wählen.
2. Nach jedem Push auf `main` wird die App unter `https://<benutzer>.github.io/findus_welt/` veröffentlicht.
3. Auf dem iPad in Safari öffnen, „Teilen“ → „Zum Home-Bildschirm“.
