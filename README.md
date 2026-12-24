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

Das Lüften-Dashboard wird über Label gesteuert. Bitte nachfolgende acht Label
unter **Einstellungen → Bereiche, Labels & Zonen → Labels → Label** erstellen.

| Label | Wofür | Grenze rel. Feuchte |
|---|---|---|
| Raumklima | Wohnräume | 60 % |
| Kellerklima | Kellerräume | 65 % |
| Badklima | Bäder | 70 % |
| Wandklima | Sensor an einer kalten Außenwand | 70 % |
| Aussenklima | Außensensor (Vergleichswert) | – |
| open2outside | Fenster und Türen nach draußen, die im geöffneten Zustand einen Austausch der Raumluft mit der Außenluft ermöglichen | – |
| Lüfter | elektrische Lüfter, z. B. im Bad | – |
| Entfeuchter | Luftentfeuchter, auch an einer Schaltsteckdose | – |

Die Kennung eines Labels entsteht beim Anlegen aus dem Namen („Raumklima“ wird
`raumklima`). Die Karte erkennt ein Label an dieser Kennung und an seinem
Namen; ein später umbenanntes Label wird also weiter gefunden. Die englischen
Namen (Room climate …) gehen ebenso. Andere Label lassen sich im
Karten-Editor auswählen.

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

**Ohne Außensensor:** Trägt kein Sensor das Label Aussenklima, nimmt die Karte
Feuchte und Temperatur aus einer Wetter-Entität (`weather`), z. B. der von
Met.no. Ohne Einstellung nimmt sie die erste, die beide Werte liefert; eine
bestimmte lässt sich im Karten-Editor wählen. Die Referenz heißt dann
„Referenz draußen (Wetter)“.

**Fenster und Türen nach draußen: open2outside**

Fensterkontakte, Türkontakte, Dachfenster und Fensterantriebe (`cover`).
Hängt das Label an der Entität, zählt sie immer. Hängt es nur am Gerät, zählen
nur Fenster, Tür, Öffnung, Garagentor, Garage und Tor; ein Bewegungsmelder im
selben Gerät zählt nicht. Ist ein Fenster offen, zeigt die Kachel ein
Fenstersymbol mit der Dauer; nach der empfohlenen Lüftdauer (siehe Regeln)
wird es orange.

Rot wird das Fenstersymbol, wenn das Fenster besser zu ist:

- draußen ist die Luft feuchter als drinnen („Schließen: draußen feuchter“), oder
- das Fenster ist länger als die Lüftdauer offen und der Raum ist unter 16 °C
  abgekühlt („Schließen: kühlt aus“, die Temperatur steht in Rot). Kalte Wände
  ziehen sonst Feuchte an. Kurzes Stoßlüften löst das nicht aus, Wandsensoren
  auch nicht (sie sind an der Außenwand immer kälter).

Links steht dann der Kasten „Fenster schließen“ mit dem Grund.

Heizt bei offenem Fenster im selben Bereich ein Thermostat (`climate`, das
gerade heizt; meldet es das nicht, zählt der Modus Heizen), zeigt die Kachel
neben dem Fenster ein Heizkörpersymbol, die Rangliste dazu „Heizung läuft“. Ob
sich das Abdrehen lohnt, entscheidet jeder selbst.
Thermostate brauchen kein Label, nur den Bereich.

Innentüren zwischen zwei Räumen bekommen **kein** Label.

**Elektrische Lüfter: Lüfter**

Lüfter als `fan` oder an einem Schaltaktor, den Home Assistant als `switch`
oder `light` führt (z. B. ein Zigbee-Relais). Hängt das Label an der Entität,
zählt sie, sobald sie eingeschaltet ist. Hängt es nur am Gerät, zählen
`fan`-Entitäten immer, `switch` und `light` nur, wenn das Gerät genau einen
solchen Ausgang hat; bei Aktoren mit mehreren Kanälen gehört das Label an die
Entität des Lüfter-Kanals. Läuft ein Lüfter, zeigt die Kachel ein Lüftersymbol
mit der Laufzeit; ab 30 Minuten wird es orange.

**Luftentfeuchter: Entfeuchter**

Entfeuchter als `humidifier` oder an einer Schaltsteckdose (`switch` oder
`light`); für das Label gilt dasselbe wie bei den Lüftern. Ein eingeschalteter
Entfeuchter steht oft still (Tank voll, Zielfeuchte erreicht). Darum zählt er
nur, wenn er wirklich trocknet: ein `humidifier` muss das melden, eine
Steckdose mit Leistungsmessung im selben Gerät muss mindestens 30 W ziehen.
Ohne Leistungsmessung zählt „an“. Trocknet ein Entfeuchter, zeigt die Kachel
ein Entfeuchtersymbol.

## 5. Jedes Gerät gehört in einen Raum

Die Karte ordnet alles über den Bereich zu. **Jeder Klimasensor, jeder
Fenster- oder Türkontakt, jeder Lüfter, jeder Entfeuchter und jedes Thermostat
muss einem Bereich (Raum) zugeordnet sein.**

- Geräte: im Gerätedialog den Bereich wählen.
- Helfer (z. B. ein Template-Sensor, der eine Feuchte oder einen
  Fensterzustand liefert) haben kein Gerät: den Bereich direkt in den
  Einstellungen der Entität wählen.
- Hat eine Entität einen eigenen Bereich, gilt dieser vor dem des Geräts.

Fehlt der Bereich, steht die Kachel unter „Ohne Etage“, Fenster- und
Lüftersymbol fehlen und die Temperatur wird unter Umständen nicht gefunden. Unten in der
Karte steht dann „Ohne Bereich: …“ oder „Ohne Temperatur: …“.

Die Kachel heißt wie der Bereich. Hat ein Bereich mehrere Feuchtesensoren,
trägt jede Kachel den Gerätenamen.

## 6. Karte ins Dashboard setzen

<img src="https://raw.githubusercontent.com/grkpi/lueften-card/main/docs/vorschau-smartphone.png" alt="Lüften Card auf dem Smartphone, helles Theme" width="260" align="right">

Dashboard → **Bearbeiten** → **Karte hinzufügen** → **Lüften Card**. Am
besten wirkt sie allein in einer Ansicht vom Typ **Panel (einzelne Karte)**.
Auf Tablets und in kleinen Fenstern rückt sie von selbst enger zusammen.

**Kompakte Ansicht:** Im Karten-Editor **Kompakte Ansicht (nur das Haus)**
einschalten. Dann zeigt die Karte nur eine Kopfzeile, bei Bedarf die Zeile
„Fenster schließen“ und das Haus mit kleinen Kacheln. So passt sie auch in
eine Ansicht mit Abschnitten: Sie nimmt dort die Breite eines Abschnitts ein.

<img src="https://raw.githubusercontent.com/grkpi/lueften-card/main/docs/vorschau-kompakt.png" alt="Lüften Card, kompakte Ansicht" width="380">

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
- **Fenstersymbol:** ein Fenster nach draußen ist offen; nach der Lüftdauer
  orange.
- **Lüftdauer:** richtet sich nach der Außentemperatur, je kälter, desto
  schneller ist die Luft getauscht: unter 4 °C 5 Minuten, unter 8 °C 10, unter
  12 °C 15, unter 16 °C 20, sonst 25 Minuten. Der Kopftext nennt sie („… Minuten
  Stoßlüften“). Im Karten-Editor lässt sich eine feste Dauer einstellen.
- **Sommer:** Ist es draußen mindestens 3 °C wärmer als in den Räumen, die
  gelüftet werden sollen, ergänzt der Kopftext: Lüften heizt die Räume auf,
  besser morgens oder abends.
- **Fenstersymbol rot:** Fenster schließen, draußen ist die Luft feuchter als
  drinnen oder der Raum ist nach der Lüftdauer unter 16 °C abgekühlt.
- **Heizkörpersymbol:** bei offenem Fenster heizt im Raum ein Thermostat.
- **Pfeil ↑/↓ neben der Feuchte:** sie ist in den letzten 60 Minuten um
  mindestens 3 Punkte gestiegen oder gefallen. Die Karte holt dafür höchstens
  alle 5 Minuten den Wert von vor einer Stunde aus dem Verlauf (Recorder).
- **Lüftersymbol:** ein elektrischer Lüfter läuft; ab 30 Minuten orange.
- **Entfeuchtersymbol:** ein Luftentfeuchter trocknet.
- **Tropfen-Thermometer am Wandsensor:** die Wand ist weniger als 3 K wärmer
  als der Taupunkt der Raumluft (Zahl = Abstand); rot heißt, die Wand liegt
  darunter, Tauwasser ist möglich. Die Raumluft kommt von den anderen
  Feuchtesensoren im selben Bereich (der höchste Taupunkt zählt); gibt es dort
  keinen, rechnet die Karte mit dem Wandsensor selbst.
- **„seit 5 h > 70 %“:** der Raum liegt seit mindestens 3 Stunden über
  seiner Grenze, ein Zeichen für dauerhafte Feuchte statt kurzer Spitze (z. B.
  Duschen). Ab 24 Stunden steht die Dauer in Tagen („seit 2 Tagen“). Die Karte
  holt dafür höchstens alle 15 Minuten die Stundenmittel der letzten 7 Tage und
  davor die Tagesmittel bis 90 Tage zurück aus der Langzeitstatistik; der
  Sensor braucht dafür eine `state_class` (bei Feuchtesensoren fast immer
  gesetzt). In der kompakten Ansicht steht stattdessen eine Sanduhr mit der
  Dauer („5 h“, „2 T“).

Tippen auf eine Kachel, eine Zeile der Rangliste oder die Außenreferenz öffnet
den Verlauf des Feuchtesensors.

## Einstellungen in YAML

Alles lässt sich im Editor einstellen. Wer YAML schreibt:

| Schlüssel | Vorgabe |
|---|---|
| `title` | `Lüften` |
| `compact` | `false` (`true` = kompakte Ansicht, nur das Haus) |
| `labels_room` | `raumklima`, `room_climate` |
| `labels_basement` | `kellerklima`, `basement_climate` |
| `labels_bathroom` | `badklima`, `bathroom_climate` |
| `labels_wall` | `wandklima`, `wall_climate` |
| `labels_outdoor` | `aussenklima`, `outdoor_climate` |
| `weather_entity` | – (`weather`, nur ohne Außensensor; leer = automatisch) |
| `labels_opening` | `open2outside` |
| `labels_fan` | `lüfter`, `lufter`, `luefter`, `exhaust_fan` |
| `labels_dehumidifier` | `entfeuchter`, `luftentfeuchter`, `dehumidifier` |
| `limit_room`, `limit_basement`, `limit_bathroom`, `limit_wall` | 60, 65, 70, 70 |
| `urgent_above` | 5 |
| `min_difference` | 1 |
| `min_difference_entity` | – (`input_number`, ersetzt `min_difference`) |
| `airing_enough_minutes` | – (leer = nach Außentemperatur, 5 bis 25) |
| `fan_enough_minutes` | 30 |
| `clearly_drier_above` | 2 |
| `trend_threshold` | 3 (Punkte pro Stunde für den Trendpfeil, 0 = aus) |
| `cool_below` | 16 (°C, „kühlt aus“ nach der Lüftdauer, 0 = aus) |
| `warmer_outside_above` | 3 (°C, Sommerhinweis, 0 = aus) |
| `dew_point_margin` | 3 (K, Taupunkt-Hinweis am Wandsensor, 0 = aus) |
| `humid_hours` | 3 (Stunden, „seit … h über der Grenze“, 0 = aus) |

Sprachen: Deutsch und Englisch, andere Sprachen fallen auf Englisch zurück.
Weitere Sprachen gern als Pull Request von Muttersprachlern; die Texte stehen
in `TEXT` und `EDITOR_TEXT` in `dist/lueften-card.js`.

---

## English

The card shows in which rooms airing out helps right now. It compares the
absolute humidity inside with the outside air. It only recommends airing out
when the air outside is drier. It takes everything from Home Assistant:
floors, areas (rooms) and labels.

A room appears on the card through its humidity sensor: as soon as that sensor
carries a label and is assigned to an area, the room shows up on the card. For
the comparison with outside, each room also needs a temperature sensor.

![Lüften Card on a desktop](https://raw.githubusercontent.com/grkpi/lueften-card/main/docs/vorschau-desktop.png)

*Example house, readings made up. The colours follow the Home Assistant theme
(dark at the top, light below in section 6).*

### 1. Install (Home Assistant 2026.11 or later)

1. Open **Settings → Marketplace**.
2. In the menu at the top right (three vertical dots), choose **Custom
   repositories**.
3. Choose the **Add from link** button.
4. Enter `https://github.com/grkpi/lueften-card` as **GitHub link** and choose
   **Add**. If Home Assistant asks for the type: choose **Dashboard** and
   **Add** again.
5. Open the **Lüften Card** page, choose **Install**, check the version,
   **Install** again.
6. Reload the browser (in the app: restart the app).

The card is added as a dashboard resource automatically. Only if you manage
resources in YAML do you add it yourself:
`/local/community/lueften-card/lueften-card.js`, type `module`.

Without the Marketplace: copy `dist/lueften-card.js` to `/config/www/` and add
`/local/lueften-card.js` as a resource of type `module`.

### 2. Create floors and rooms: this builds the house view

The card draws the house in cross-section: each floor a row, each room on it a
tile. For this, Home Assistant needs floors with areas on them.

1. Open **Settings → Areas, labels & zones**.
2. Create a **floor** for each storey and give it a **level**, e.g. basement
   `-1`, ground floor `0`, first floor `1`. The highest level is at the top.
3. Create each room as an **area** and assign it to its floor.

An area without a floor appears under “No floor”.

### 3. Create labels

The card is controlled by labels. Create the following eight labels under
**Settings → Areas, labels & zones → Labels → Create label**.

| Label | Purpose | Limit rel. humidity |
|---|---|---|
| Room climate | living rooms | 60 % |
| Basement climate | basement rooms | 65 % |
| Bathroom climate | bathrooms | 70 % |
| Wall climate | sensor on a cold outer wall | 70 % |
| Outdoor climate | outdoor sensor (reference value) | – |
| open2outside | windows and doors to the outside which, when open, let the room air exchange with the outside air | – |
| Exhaust fan | electric fans, e.g. in the bathroom | – |
| Dehumidifier | dehumidifiers, also on a smart plug | – |

A label's ID is created from its name when you create it (“Room climate”
becomes `room_climate`). The card recognises a label by this ID and by its
name, so a label renamed later is still found. The German names (Raumklima …)
work as well. A label named just “Fan” (`fan`) is not recognised by default.
Other labels can be chosen in the card editor.

### 4. Put labels on devices

A label can be on the **device** or on a single **entity**. On the device:
**Settings → Devices & services → Devices**, open the device, pencil,
**Labels**. On an entity: in the entity's settings dialog (gear).

**Climate sensors (humidity and temperature)**

- in a living room: **Room climate**
- in the basement: **Basement climate**
- in the bathroom: **Bathroom climate**
- on the cold outer wall: **Wall climate** (own tile marked “(wall)”)
- outside: **Outdoor climate** (exactly one)

Each humidity sensor (device class *Humidity*) with one of these labels
becomes a tile. The card takes the temperature from the same device; if it has
none, from a temperature sensor in the same area with the same label. °F is
converted.

**Without an outdoor sensor:** if no sensor carries the Outdoor climate label,
the card takes humidity and temperature from a weather entity (`weather`),
e.g. the one from Met.no. Without a setting it takes the first one that
provides both values; a specific one can be chosen in the card editor. The
reference is then called “Outdoor reference (weather)”.

**Windows and doors to the outside: open2outside**

Window contacts, door contacts, roof windows and window actuators (`cover`).
If the label is on the entity, it always counts. If it is only on the device,
only window, door, opening, garage door, garage and gate count; a motion
sensor in the same device does not. While a window is open, the tile shows a
window icon with the duration; after the recommended airing time (see Rules)
it turns orange.

The window icon turns red when the window had better be closed:

- the air outside holds more moisture than inside (“Close: more humid
  outside”), or
- the window has been open longer than the airing time and the room has cooled
  below 16 °C (“Close: cooling down”, the temperature shows in red). Cold walls
  attract moisture. A short burst of airing does not trigger this, nor do wall
  sensors (on the outer wall they are always colder).

The box “Close windows” then appears on the left with the reason.

If a thermostat in the same area is heating while a window is open (`climate`
that is heating right now; if it does not report that, the heat mode counts),
the tile shows a radiator icon next to the window, the ranking adds “Heating
is on”. Whether turning it off is worth it is up to you. Thermostats need no label, only the area.

Interior doors between two rooms get **no** label.

**Electric fans: Exhaust fan**

Fans as `fan`, or on a switching actuator that Home Assistant lists as
`switch` or `light` (e.g. a Zigbee relay). If the label is on the entity, it
counts as soon as it is switched on. If it is only on the device, `fan`
entities always count, `switch` and `light` only if the device has exactly one
such output; on actuators with several channels, put the label on the entity
of the fan channel. While a fan is running, the tile shows a fan icon with the
runtime; after 30 minutes it turns orange.

**Dehumidifiers: Dehumidifier**

Dehumidifiers as `humidifier` or on a smart plug (`switch` or `light`); the
label works the same way as for fans. A dehumidifier that is switched on often
stands still (tank full, target humidity reached). So it only counts while it
is really drying: a `humidifier` has to report that, a smart plug with power
metering in the same device has to draw at least 30 W. Without power metering,
“on” counts. While a dehumidifier is drying, the tile shows a dehumidifier
icon.

### 5. Every device belongs to a room

The card sorts everything by area. **Every climate sensor, every window or
door contact, every fan, every dehumidifier and every thermostat must be
assigned to an area (room).**

- Devices: choose the area in the device dialog.
- Helpers (e.g. a template sensor that provides a humidity or a window state)
  have no device: choose the area directly in the entity's settings.
- If an entity has its own area, it takes precedence over the device's area.

If the area is missing, the tile is listed under “No floor”, the window and
fan icons are missing and the temperature may not be found. At the bottom of
the card it then says “Without area: …” or “Without temperature: …”.

The tile is named after the area. If an area has several humidity sensors,
each tile carries the device name.

### 6. Add the card to a dashboard

<img src="https://raw.githubusercontent.com/grkpi/lueften-card/main/docs/vorschau-smartphone.png" alt="Lüften Card on a smartphone, light theme" width="260" align="right">

Dashboard → **Edit** → **Add card** → **Lüften Card**. It looks best on its
own in a view of type **Panel (single card)**. On tablets and in small windows
it switches to a denser layout by itself.

**Compact view:** switch on **Compact view (house only)** in the card editor.
The card then shows only a header line, the “Close windows” line when needed,
and the house with small tiles. That way it also fits into a view with
sections, where it takes the width of one section.

<img src="https://raw.githubusercontent.com/grkpi/lueften-card/main/docs/vorschau-kompakt.png" alt="Lüften Card, compact view" width="380">

Limits, labels and the minimum difference are set in the card editor. The
minimum difference can also come from a helper of type Number
(`input_number`); this helper needs no area.

### Rules

- **Worth airing:** relative humidity above the limit **and** the room holds
  at least 1 g/m³ more moisture than the outside air.
- **Urgent:** more than 5 points above the limit.
- **Watch:** less than 5 points below the limit.
- The headline says “clearly drier” from a difference of 2 g/m³, below that
  “slightly drier”.
- **Window icon:** a window to the outside is open; orange after the airing
  time.
- **Airing time:** depends on the outdoor temperature, the colder, the faster
  the air is exchanged: below 4 °C 5 minutes, below 8 °C 10, below 12 °C 15,
  below 16 °C 20, otherwise 25 minutes. The headline names it (“… minutes with
  the windows wide open”). A fixed time can be set in the card editor.
- **Summer:** if it is at least 3 °C warmer outside than in the rooms to be
  aired, the headline adds: airing heats the rooms up, better in the morning or
  evening.
- **Window icon red:** close the window, the air outside holds more moisture
  than inside or the room has cooled below 16 °C after the airing time.
- **Radiator icon:** a thermostat in the room is heating while a window is
  open.
- **Arrow ↑/↓ next to the humidity:** it has risen or fallen by at least
  3 points in the last 60 minutes. For this the card fetches the value from an
  hour ago from the history (recorder), at most every 5 minutes.
- **Fan icon:** an electric fan is running; orange after 30 minutes.
- **Dehumidifier icon:** a dehumidifier is drying.
- **Drop thermometer on a wall sensor:** the wall is less than 3 K warmer than
  the dew point of the room air (number = difference); red means the wall is
  below it, condensation is possible. The room air comes from the other
  humidity sensors in the same area (the highest dew point counts); if there
  is none, the card uses the wall sensor itself.
- **“5 h > 70%”:** the room has been above its limit for at least 3 hours,
  a sign of lasting humidity rather than a short peak (e.g. a shower). From 24
  hours on the duration is shown in days (“2 days”). For this the card fetches
  the hourly means of the last 7 days and, before that, the daily means up to
  90 days back from the long-term statistics, at most every 15 minutes; the
  sensor needs a `state_class` (almost always set for humidity sensors). The
  compact view shows an hourglass with the duration instead (“5 h”, “2 d”).

Tapping a tile, a row of the ranking or the outdoor reference opens the
history of the humidity sensor.

### Settings in YAML

Everything can be set in the editor. For those who write YAML:

| Key | Default |
|---|---|
| `title` | `Lüften` |
| `compact` | `false` (`true` = compact view, house only) |
| `labels_room` | `raumklima`, `room_climate` |
| `labels_basement` | `kellerklima`, `basement_climate` |
| `labels_bathroom` | `badklima`, `bathroom_climate` |
| `labels_wall` | `wandklima`, `wall_climate` |
| `labels_outdoor` | `aussenklima`, `outdoor_climate` |
| `weather_entity` | – (`weather`, only without an outdoor sensor; empty = automatic) |
| `labels_opening` | `open2outside` |
| `labels_fan` | `lüfter`, `lufter`, `luefter`, `exhaust_fan` |
| `labels_dehumidifier` | `entfeuchter`, `luftentfeuchter`, `dehumidifier` |
| `limit_room`, `limit_basement`, `limit_bathroom`, `limit_wall` | 60, 65, 70, 70 |
| `urgent_above` | 5 |
| `min_difference` | 1 |
| `min_difference_entity` | – (`input_number`, replaces `min_difference`) |
| `airing_enough_minutes` | – (empty = by outdoor temperature, 5 to 25) |
| `fan_enough_minutes` | 30 |
| `clearly_drier_above` | 2 |
| `trend_threshold` | 3 (points per hour for the trend arrow, 0 = off) |
| `cool_below` | 16 (°C, “cooling down” after the airing time, 0 = off) |
| `warmer_outside_above` | 3 (°C, summer note, 0 = off) |
| `dew_point_margin` | 3 (K, dew point note on wall sensors, 0 = off) |
| `humid_hours` | 3 (hours, “… h above the limit”, 0 = off) |

Languages: German and English; other languages fall back to English.
More languages are welcome as a pull request from native speakers; the texts
are in `TEXT` and `EDITOR_TEXT` in `dist/lueften-card.js`.

<!-- ha-marketplace:exclude-start -->
## Entwicklung

`node test/test.js` prüft die Karte mit erfundenen Beispieldaten (de, en, fr).
`test/vorschau.html` zeigt sie im Browser (über einen lokalen Webserver
öffnen), `test/vorschau.html?haus` mit dem Beispielhaus der Vorschaubilder in
`docs/`, `?haus-hell` dasselbe im hellen Theme, `?haus-kompakt` die kompakte
Ansicht, `?neu` mit Wetter-Entität und laufender Heizung bei offenem Fenster.
<!-- ha-marketplace:exclude-end -->

## Lizenz

MIT
