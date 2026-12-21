# Lüften Card

Die Karte zeigt, in welchen Räumen Lüften gerade etwas bringt. Sie vergleicht
die absolute Feuchte innen mit der Außenluft. Lüften empfiehlt sie nur, wenn
draußen trockenere Luft ist. Alle Angaben holt sie aus Home Assistant: Etagen,
Bereiche (Räume) und Label.

Ein Raum erscheint in der Übersicht durch seinen Feuchtesensor: Sobald dieser
ein Label trägt und einem Bereich zugeordnet ist, erscheint der Raum in der Karte.
Für den Vergleich mit draußen braucht jeder Raum außerdem einen
Temperatursensor.

![Lüften Card am Desktop](https://raw.githubusercontent.com/grkpi/lueften-card/main/docs/vorschau-desktop.png)

*Beispielhaus, Messwerte erfunden. Die Farben folgen dem Theme von Home Assistant
(oben dunkel, unten in Abschnitt 6 hell).*

*English: see below.*

## 1. Installieren (ab Home Assistant 2026.11)

1. **Einstellungen → Marketplace** öffnen.
2. Oben rechts im Menü (drei vertikale Punkte) **Benutzerdefinierte Repositorys**
   wählen.
3. Den Button **Über Link hinzufügen** wählen.
4. Bei **GitHub-Link** `https://github.com/grkpi/lueften-card` eintragen und
   **Hinzufügen** wählen. Fragt Home Assistant nach dem Typ: **Dashboard** wählen und
   noch einmal **Hinzufügen**.
5. Die Seite **Lüften Card** öffnen, **Install** wählen, Version prüfen,
   noch einmal **Install**.
6. Browser neu laden (in der App: App neu starten).

Die Karte wird von selbst als Dashboard-Ressource eingetragen. Nur wer die
Ressourcen in YAML pflegt, trägt sie selbst ein:
`/local/community/lueften-card/lueften-card.js`, Typ `module`.

Ohne Marketplace: `dist/lueften-card.js` nach `/config/www/` kopieren und
`/local/lueften-card.js` als Ressource vom Typ `module` eintragen.

## 2. Etagen und Räume anlegen: daraus entsteht die Hausansicht

Die Karte zeichnet das Haus im Querschnitt: jede Etage eine Zeile, jeder Raum
darin eine Kachel. Dafür braucht es in Home Assistant Etagen und darin
Bereiche.

1. **Einstellungen → Bereiche, Labels & Zonen** öffnen.
2. Für jedes Stockwerk eine **Etage** anlegen und ihr eine **Ebene** geben,
   z. B. Keller `-1`, Erdgeschoss `0`, Obergeschoss `1`. Die höchste Ebene
   steht oben.
3. Jeden Raum als **Bereich** anlegen und seiner Etage zuordnen.

Ein Bereich ohne Etage erscheint unter „Ohne Etage“.

## 3. Label anlegen

Das Lüften-Dashboard wird über Label gesteuert. Bitte nachfolgende sechs Label
unter **Einstellungen → Bereiche, Labels & Zonen → Labels → Label** erstellen.

| Label | Wofür | Grenze rel. Feuchte |
|---|---|---|
| Raumklima | Wohnräume | 60 % |
| Kellerklima | Kellerräume | 65 % |
| Badklima | Bäder | 70 % |
| Wandklima | Sensor an einer kalten Außenwand | 70 % |
| Aussenklima | Außensensor (Vergleichswert) | – |
| open2outside | Fenster und Türen nach draußen, die im geöffneten Zustand einen Austausch der Raumluft mit der Außenluft ermöglichen | – |

Die Kennung eines Labels entsteht beim Anlegen aus dem Namen („Raumklima“ wird
`raumklima`). Die Karte erkennt ein Label an dieser Kennung und an seinem
Namen; ein später umbenanntes Label wird also weiter gefunden. Andere Label
lassen sich im Karten-Editor auswählen.

## 4. Geräte mit Label versehen

Ein Label kann am **Gerät** hängen oder an einer einzelnen **Entität**.
Am Gerät: **Einstellungen → Geräte & Dienste → Geräte**, Gerät öffnen,
Stift, **Labels**. An einer Entität: im Einstellungsdialog der Entität
(Zahnrad).

**Klimasensoren (Feuchte und Temperatur)**

- im Wohnraum: **Raumklima**
- im Keller: **Kellerklima**
- im Bad: **Badklima**
- an der kalten Außenwand: **Wandklima** (eigene Kachel mit „(Wand)“)
- draußen: **Aussenklima** (genau einer)

Eine Kachel entsteht aus jedem Feuchtesensor (Geräteklasse *Feuchtigkeit*)
mit einem dieser Label. Die Temperatur nimmt die Karte vom selben Gerät; hat
es keine, einen Temperatursensor im selben Bereich mit demselben Label. °F
wird umgerechnet.

**Fenster und Türen nach draußen: open2outside**

Fensterkontakte, Türkontakte und Dachfenster oder Rollläden (`cover`).
Hängt das Label an der Entität, zählt sie immer. Hängt es nur am Gerät, zählen
nur Fenster, Tür, Öffnung, Garagentor, Garage und Tor; ein Bewegungsmelder im
selben Gerät zählt nicht. Ist ein Fenster offen, zeigt die Kachel ein
Fenstersymbol mit der Dauer; ab 10 Minuten wird es orange.

Innentüren zwischen zwei Räumen bekommen **kein** Label.

## 5. Jedes Gerät gehört in einen Raum

Die Karte ordnet alles über den Bereich zu. **Jeder Klimasensor und jeder
Fenster- oder Türkontakt muss einem Bereich (Raum) zugeordnet sein.**

- Geräte: im Gerätedialog den Bereich wählen.
- Helfer (z. B. ein Template-Sensor, der eine Feuchte oder einen
  Fensterzustand liefert) haben kein Gerät: den Bereich direkt in den
  Einstellungen der Entität wählen.
- Hat eine Entität einen eigenen Bereich, gilt dieser vor dem des Geräts.

Fehlt der Bereich, steht die Kachel unter „Ohne Etage“, das Fenstersymbol
fehlt und die Temperatur wird unter Umständen nicht gefunden. Unten in der
Karte steht dann „Ohne Bereich: …“ oder „Ohne Temperatur: …“.

Die Kachel heißt wie der Bereich. Hat ein Bereich mehrere Feuchtesensoren,
trägt jede Kachel den Gerätenamen.

## 6. Karte ins Dashboard setzen

<img src="https://raw.githubusercontent.com/grkpi/lueften-card/main/docs/vorschau-smartphone.png" alt="Lüften Card auf dem Smartphone, helles Theme" width="260" align="right">

Dashboard → **Bearbeiten** → **Karte hinzufügen** → **Lüften Card**. Am
besten wirkt sie allein in einer Ansicht vom Typ **Panel (einzelne Karte)**.

Grenzen, Label und Mindestabstand stehen im Karten-Editor. Der Mindestabstand
kann auch aus einem Helfer vom Typ Zahl (`input_number`) kommen; dieser Helfer
braucht keinen Bereich.

## Regeln

- **Lüften lohnt:** relative Feuchte über der Grenze **und** der Raum ist
  mindestens 1 g/m³ feuchter als die Außenluft.
- **Dringend:** mehr als 5 Punkte über der Grenze.
- **Beobachten:** weniger als 5 Punkte unter der Grenze.
- Der Kopftext sagt „deutlich trockener“ ab 2 g/m³ Abstand, darunter „etwas
  trockener“.

Tippen auf eine Kachel, eine Zeile der Rangliste oder die Außenreferenz öffnet
den Verlauf des Feuchtesensors.

## Einstellungen in YAML

Alles lässt sich im Editor einstellen. Wer YAML schreibt:

| Schlüssel | Vorgabe |
|---|---|
| `title` | `Lüften` |
| `labels_room` | `raumklima`, `room_climate` |
| `labels_basement` | `kellerklima`, `basement_climate` |
| `labels_bathroom` | `badklima`, `bathroom_climate` |
| `labels_wall` | `wandklima`, `wall_climate` |
| `labels_outdoor` | `aussenklima`, `outdoor_climate` |
| `labels_opening` | `open2outside` |
| `limit_room`, `limit_basement`, `limit_bathroom`, `limit_wall` | 60, 65, 70, 70 |
| `urgent_above` | 5 |
| `min_difference` | 1 |
| `min_difference_entity` | – (`input_number`, ersetzt `min_difference`) |
| `airing_enough_minutes` | 10 |
| `clearly_drier_above` | 2 |

Sprachen: Deutsch und Englisch, andere Sprachen fallen auf Englisch zurück.

---

## English

The card shows in which rooms airing out helps right now. It compares the
absolute humidity inside with the outside air and only recommends airing when
the outside air is drier. Everything comes from Home Assistant: floors, areas
(rooms) and labels. A room appears through its humidity sensor as soon as that
sensor carries a label and is assigned to an area. Each room also needs a
temperature sensor for the comparison with outside.

**Install (Home Assistant 2026.11+):** Settings → Marketplace → Add from link
→ `https://github.com/grkpi/lueften-card`, type Dashboard → Install. Reload
the browser.

**Set up:**

1. Create floors (with level) and areas assigned to them; this builds the
   house view.
2. Create labels (default IDs in the YAML table above; the English IDs
   `room_climate`, `basement_climate`, `bathroom_climate`, `wall_climate`,
   `outdoor_climate` work as well).
3. Put them on the humidity/temperature sensors (device or entity) and
   `open2outside` on windows/doors to the outside.
4. Assign every sensor and contact to an area; helpers without a device get
   the area on the entity.
5. Add the card; all options are in the visual editor.

<!-- ha-marketplace:exclude-start -->
## Entwicklung

`node test/test.js` prüft die Karte mit erfundenen Beispieldaten (de, en, fr).
`test/vorschau.html` zeigt sie im Browser (über einen lokalen Webserver
öffnen), `test/vorschau.html?haus` mit dem Beispielhaus der Vorschaubilder in
`docs/`, `?haus-hell` dasselbe im hellen Theme.
<!-- ha-marketplace:exclude-end -->

## Lizenz

MIT
