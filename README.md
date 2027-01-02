# <img src="https://raw.githubusercontent.com/grkpi/lueften-card/main/docs/icon.png" width="64" align="absmiddle" alt=""> Lüften Card

**English:** This card shows which rooms are worth airing out right now, by
comparing the absolute humidity indoors and outdoors.
[Continue in English](#english)

Die Karte zeigt, in welchen Räumen Lüften gerade etwas bringt. Ist es drinnen zu
feucht, vergleicht sie die absolute Feuchte mit der Außenluft und rät nur zum
Lüften, wenn es draußen trockener ist. Mit einem CO₂-Sensor meldet sie auch
verbrauchte Luft, dann unabhängig von der Feuchte.

Räume, Etagen und Messwerte holt sie aus Home Assistant. Sie passt für ein ganzes
Haus, eine Wohnung oder ein einzelnes Zimmer.

Für jeden Raum reicht ein Sensor: entweder einer für Temperatur und Luftfeuchte
oder einer für CO₂. Sobald er ein Label und einen Bereich hat, erscheint der Raum
auf der Karte.

![Lüften Card am Desktop](https://raw.githubusercontent.com/grkpi/lueften-card/main/docs/vorschau-desktop.png)

*Beispielhaus, Messwerte erfunden. Die Farben folgen dem Theme von Home Assistant
(oben dunkel, unten in Abschnitt 6 hell).*

## Schnellstart: der erste Raum in fünf Schritten

Für den ersten Raum reichen **ein Sensor, ein Label und ein Bereich**.

Der Sensor ist ein **Raumsensor für Temperatur und Luftfeuchte**
(Thermo-Hygrometer), wie es ihn günstig für Zigbee, Bluetooth, WLAN oder Matter
gibt. Er muss schon in Home Assistant eingebunden sein und dort beide Werte
liefern: **Temperatur** und **Luftfeuchtigkeit**.

Du hast nur einen CO₂-Sensor? Dann nimm ihn in Schritt 3 statt des Raumsensors.

1. Karte installieren (Abschnitt 1).
2. **Einstellungen → Bereiche, Labels & Zonen → Labels**: das Label
   **Raumklima** anlegen.
3. **Einstellungen → Geräte & Dienste → Geräte**: den Raumsensor öffnen, Stift
   wählen, beim Gerät das Label **Raumklima** und als **Bereich** den Raum
   eintragen, zum Beispiel „Wohnzimmer“.
4. Prüfen, ob es eine Wetter-Entität gibt, z. B. von Met.no. Sie liefert die
   Außenwerte, ein Label braucht sie nicht.
5. Im Dashboard die **Lüften Card** hinzufügen (Abschnitt 6). Einstellungen sind
   nicht nötig.

Der Raum erscheint jetzt als Kachel. Weitere Räume: Schritt 3 wiederholen.

Alles Weitere kannst du später ergänzen: Etagen für die Hausansicht
([Abschnitt 2](#2-etagen-und-räume-anlegen-daraus-entsteht-die-hausansicht)),
eigene Grenzwerte für Bad und Keller ([Abschnitt 3](#3-label-anlegen)) und
weitere Geräte wie Fensterkontakte, Lüfter oder einen CO₂-Sensor
([Übersicht in Abschnitt 4](#4-geräte-mit-label-versehen)).

## 1. Installieren (ab Home Assistant 2026.11)

1. **Einstellungen → Marketplace** öffnen und nach **Lüften Card** suchen.
2. **Lüften Card** öffnen und **Install** wählen.
3. Browser neu laden (in der App: App neu starten).

**Ohne Suchen:** Dieser Knopf öffnet die Seite der Lüften Card im Marketplace. Dort
wählst du nur noch **Install**.

[![Lüften Card im Marketplace von Home Assistant öffnen](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=grkpi&repository=lueften-card&category=plugin)

**Nach einem Update:** die Seite neu laden, in der App: App schließen und wieder
öffnen. Das gilt auch für Wandtablets, auf denen das Dashboard dauerhaft offen ist.

## 2. Etagen und Räume anlegen: daraus entsteht die Hausansicht

Die Karte zeichnet das Haus im Querschnitt: jede Etage eine Zeile, jeder Raum
darin eine Kachel. Dafür braucht es in Home Assistant Etagen und darin
Bereiche.

**Wohnung oder einzelnes Zimmer:** Etagen brauchst du nicht, nur Bereiche. Die Karte
zeigt die Räume dann ohne Dach und ohne Etagennamen.

1. **Einstellungen → Bereiche, Labels & Zonen** öffnen.
2. Für jedes Stockwerk eine **Etage** anlegen und ihr eine **Ebene** geben,
   zum Beispiel Keller `-1`, Erdgeschoss `0`, Obergeschoss `1`. Die höchste Ebene
   steht oben.
3. Jeden Raum als **Bereich** anlegen und seiner Etage zuordnen.

Haben nur manche Räume eine Etage, stehen die übrigen unter „Ohne Etage“.

## 3. Label anlegen

Die Karte wird über Label gesteuert. Es gibt acht; nötig sind nur die, die du
verwenden willst. Anlegen unter **Einstellungen → Bereiche, Labels & Zonen →
Labels → Label erstellen**.

| Label | Wofür | Grenze rel. Feuchte |
|---|---|---|
| Raumklima | Wohnräume | 60 % |
| Kellerklima | Kellerräume | 65 % |
| Badklima | Bäder | 70 % |
| Wandklima | Sensor an einer kalten Außenwand | 70 % |
| Aussenklima | Außensensor (Vergleichswert) | – |
| open2outside | Fenster- und Türkontakte: alles, was nach draußen öffnet | – |
| Lüfter | elektrische Lüfter, z. B. im Bad, und Dunstabzugshauben mit Abluft | – |
| Entfeuchter | Luftentfeuchter, auch an einer Schaltsteckdose | – |

Die Kennung eines Labels entsteht beim Anlegen aus dem Namen („Raumklima“ wird
`raumklima`). Die Karte erkennt ein Label an dieser Kennung und an seinem
Namen; ein später umbenanntes Label wird also weiter gefunden. Die englischen
Namen (Room climate …) gehen ebenso. Andere Label lassen sich im
Karten-Editor auswählen.

## 4. Geräte mit Label versehen

**Das braucht jeder Raum:** einen Raumsensor für Temperatur und Luftfeuchte oder
einen CO₂-Sensor.

**Das kannst du ergänzen, wenn du es hast:**

| Du hast … | Die Karte zeigt dann … | Label |
|---|---|---|
| Außensensor | genauere Werte für draußen | Aussenklima |
| Fenster- oder Türkontakt | wie lange gelüftet wird und wann du schließen kannst | open2outside |
| CO₂-Sensor | wann die Luft verbraucht ist | keins; ohne Raumsensor: Raumklima |
| Lüfter, z. B. im Bad | dass er läuft und wie lange | Lüfter |
| Dunstabzugshaube nach draußen | dass sie läuft und wie lange | Lüfter (am Helfer) |
| Luftentfeuchter | dass er gerade trocknet | Entfeuchter |
| Thermostat | dass bei offenem Fenster die Heizung läuft | keins |

Was du nicht hast, überspringst du einfach.

**So gibst du einem Gerät Label und Bereich:** **Einstellungen → Geräte &
Dienste → Geräte** öffnen, das Gerät wählen, dann den Stift. Dort **Label** und
**Bereich** (den Raum) eintragen. Nur in Sonderfällen gehört das Label an eine
einzelne Entität; das geht in den Einstellungen der Entität (Zahnrad).

### Raumsensor

**Das brauchst du:** einen Sensor, der Temperatur und Luftfeuchtigkeit misst.

**Das tust du:** Bereich eintragen und das Label wählen, das zum Raum passt:

- Wohnraum: **Raumklima**
- Keller: **Kellerklima**
- Bad: **Badklima**
- zusätzlicher Sensor an einer kalten Außenwand: **Wandklima**

**Das siehst du:** eine Kachel mit dem Namen des Raums. Ein zusätzlicher Wandsensor
bekommt eine eigene Kachel; beide Kacheln tragen dann den Namen ihres Geräts.

**Sonderfall:** Misst ein Gerät nur die Feuchte, nimmt die Karte die Temperatur
von einem anderen Sensor im selben Bereich mit demselben Label. °F wird
umgerechnet.

### Außensensor

**Das brauchst du:** einen Sensor für Temperatur und Luftfeuchtigkeit, der
draußen im Schatten hängt. Ohne Außensensor nimmt die Karte die Werte vom
Wetterdienst, z. B. von Met.no.

**Das tust du:** dem Sensor das Label **Aussenklima** geben, und zwar nur einem
einzigen.

**Das siehst du:** oben in der Karte „Referenz draußen“ mit den Werten deines
Sensors. Kommen sie vom Wetterdienst, steht dort „Referenz draußen (Wetter)“. Gibt
es mehrere Wetterdienste, lässt sich im Karten-Editor einer auswählen.

### Fenster- und Türkontakte: open2outside

`open2outside` bedeutet „öffnet nach draußen“. Mit diesem Label sagst du der
Karte, durch welche Fenster und Türen frische Luft hereinkommt.

**Das brauchst du:** einen Kontakt, der in Home Assistant „offen“ und
„geschlossen“ meldet. Ohne Kontakte funktioniert die Karte auch, sie weiß dann nur
nicht, ob ein Fenster offen ist.

**Das tust du:** jedem Fenster und jeder Tür nach draußen das Label
**open2outside** und den Bereich geben, auch der Balkontür. Türen zwischen zwei
Zimmern bekommen das Label **nicht**.

**Das siehst du:** ein Symbol in der Kachel, solange ein Fenster offen ist:

| Symbol | Was es bedeutet |
|---|---|
| Fenster blau, mit Minuten | So lange ist das Fenster schon offen. |
| Fenster orange | Lange genug gelüftet, du kannst schließen. |
| Fenster rot | Besser schließen: Draußen ist die Luft feuchter als drinnen, oder der Raum ist nach der Lüftdauer unter 16 °C abgekühlt. Der Grund steht im Kasten „Fenster schließen“. |

Wie lange „lange genug“ ist, steht unter [Regeln](#regeln).

**Sonderfälle:** Elektrische Dachfenster und andere Fensterantriebe gehen auch.
Meldet ein Gerät mehrere Dinge, zum Beispiel Fenster und Bewegung, zählt nur das
Fenster. Reagiert die Karte auf einen Kontakt nicht, gib das Label direkt seiner
Entität statt dem Gerät.

### CO₂-Sensor

**Das brauchst du:** einen CO₂-Sensor, der in Home Assistant einen Wert in ppm
liefert.

**Das tust du:** den Bereich eintragen. Ob du auch ein Label brauchst, hängt vom
Raum ab:

- Der Raum steht schon durch einen Raumsensor auf der Karte: **kein Label** nötig.
- Der Raum hat keinen Raumsensor: dem CO₂-Sensor das Label **Raumklima** geben.

Ob der Sensor stimmt, zeigt eine Probe an der frischen Luft: Dort sollte er etwa
420 bis 450 ppm anzeigen.

**Das siehst du:** Ist die Luft gut, steht der Wert klein neben der Feuchte. Ab
1000 ppm wird er zur großen Zahl in der Kachel, und die Karte rät zum Lüften.
Ohne Raumsensor ist der CO₂-Wert immer die große Zahl. Mehr dazu unter
[Regeln](#regeln).

**Sonderfälle:** Hat ein Raum mehrere Kacheln, steht der Wert in der Kachel
desselben Geräts, sonst nicht beim Wandsensor. Misst der CO₂-Sensor auch die
Feuchte, bekommt er nur dann eine eigene Kachel, wenn er ein Label wie
**Raumklima** trägt.

### Lüfter

**Das brauchst du:** einen elektrischen Lüfter, den Home Assistant ein- und
ausschalten kann oder dessen Zustand es kennt, zum Beispiel über ein
Zigbee-Relais.

**Das tust du:** dem Lüfter oder dem Relais das Label **Lüfter** und den Bereich
geben.

**Das siehst du:** ein Lüftersymbol mit der Laufzeit. Nach 30 Minuten wird es
orange.

**Sonderfälle:** Schaltet ein Relais mehrere Dinge, zum Beispiel Licht und Lüfter,
gib das Label nur der Entität des Lüfters statt dem Gerät. Auch ein Helfer, der
„Lüfter läuft“ meldet, geht; das Label gehört dann an den Helfer selbst.

### Dunstabzugshaube

Für die Karte ist die Haube ein Lüfter. Weil Licht und Lüfter der Haube oft am
selben Stecker hängen, heißt „an“ aber noch nicht, dass der Lüfter läuft. Das
verrät erst der Stromverbrauch.

**Voraussetzungen, alle drei müssen erfüllt sein:**

- Die Haube leitet die Luft **nach draußen** (Abluft). Eine Umlufthaube filtert
  nur Fett und Geruch, die Feuchte bleibt im Raum.
- Die Haube steckt in einer **Steckdose mit Leistungsmessung**, die in Home
  Assistant eingebunden ist.
- Das **Licht allein** verbraucht weniger Strom als die **kleinste Lüfterstufe ohne
  Licht**. Sonst lassen sich beide nicht unterscheiden. Mit LED-Leuchtmitteln ist
  das sehr wahrscheinlich der Fall.

**Das tust du:** einen Helfer anlegen, der am Verbrauch erkennt, ob der Lüfter
läuft.

1. **Einstellungen → Geräte & Dienste → Helfer → Helfer erstellen →
   Schwellwertsensor** wählen und einen Namen vergeben, z. B. „Dunstabzug
   Lüfter“.
2. Als Eingangssensor die Entität **Leistung** der Steckdose auswählen (in W,
   nicht die Energie in kWh).
3. Den Verbrauch einmal nur mit Licht und einmal nur mit der kleinsten Lüfterstufe
   ablesen. Als Obergrenze einen Wert dazwischen eintragen (Beispiel: Licht allein
   11 W, Obergrenze 15 W). Die Untergrenze bleibt leer.
4. Dem Helfer selbst das Label **Lüfter** geben.

   **Wichtig:** Die Steckdose darf das Label **Lüfter** nicht tragen, weder am
   Gerät noch am Schalter. Sonst zeigt die Karte das Lüftersymbol, sobald die
   Steckdose eingeschaltet ist, auch wenn nur das Licht brennt.
5. Den Bereich übernimmt der Helfer automatisch von der Steckdose. Fehlt das
   Lüftersymbol oder erscheint es im falschen Raum, bei der **Steckdose** den
   richtigen Bereich wählen, z. B. **Küche**.

**Das siehst du:** dasselbe Lüftersymbol wie bei jedem anderen Lüfter.

### Luftentfeuchter

**Das brauchst du:** einen Entfeuchter, der in Home Assistant eingebunden ist oder
an einer schaltbaren Steckdose hängt. Am besten misst die Steckdose auch die
Leistung.

**Das tust du:** dem Entfeuchter oder seiner Steckdose das Label **Entfeuchter**
und den Bereich geben.

**Das siehst du:** ein Entfeuchtersymbol, solange das Gerät wirklich trocknet.
Steht es still, weil der Tank voll oder die Zielfeuchte erreicht ist, verschwindet
das Symbol.

**Sonderfälle:** An einer Steckdose mit Leistungsmessung zählt der Entfeuchter ab
30 W als laufend. Misst die Steckdose keine Leistung oder meldet das Gerät nicht,
ob es trocknet, zählt es, sobald es an ist. Hat die Steckdose mehrere Ausgänge, gib
das Label nur der Entität des richtigen Ausgangs.

### Thermostat

**Das brauchst du:** ein Heizkörper- oder Raumthermostat in Home Assistant und
einen Fensterkontakt im selben Raum.

**Das tust du:** nur den Bereich eintragen, ein Label ist nicht nötig.

**Das siehst du:** ein Heizkörpersymbol neben dem Fenstersymbol, wenn die Heizung
bei offenem Fenster läuft. In der Rangliste steht „Heizung läuft“. Ob sich das
Abdrehen lohnt, entscheidest du selbst.

## 5. Jedes Gerät gehört in einen Raum

Die Karte ordnet alles über den Bereich zu. **Jeder Klimasensor, jeder
Fenster- oder Türkontakt, jeder CO₂-Sensor, jeder Lüfter, jeder Entfeuchter und
jedes Thermostat muss einem Bereich (Raum) zugeordnet sein.**

- Geräte: im Gerätedialog den Bereich wählen.
- Helfer (z. B. ein Template-Sensor, der eine Feuchte oder einen
  Fensterzustand liefert) haben kein Gerät: den Bereich direkt in den
  Einstellungen der Entität wählen.
- Hat eine Entität einen eigenen Bereich, gilt dieser vor dem des Geräts.

Fehlt der Bereich, steht die Kachel in einem Haus unter „Ohne Etage“, Fenster- und
Lüftersymbol fehlen und die Temperatur wird unter Umständen nicht gefunden. Unten in der
Karte steht dann „Ohne Bereich: …“ oder „Ohne Temperatur: …“.

Die Kachel heißt wie der Bereich. Hat ein Bereich mehrere Feuchtesensoren,
trägt jede Kachel den Gerätenamen.

## 6. Karte ins Dashboard setzen

<img src="https://raw.githubusercontent.com/grkpi/lueften-card/main/docs/vorschau-smartphone.png" alt="Lüften Card auf dem Smartphone, helles Theme" width="260" align="right">

Dashboard → **Bearbeiten** → **Karte hinzufügen** → **Lüften Card**. Am
besten wirkt sie allein in einer Ansicht vom Typ **Panel (einzelne Karte)**.
Auf Tablets und in kleinen Fenstern rückt sie von selbst enger zusammen.

**Kompakte Ansicht:** Im Karten-Editor unter **Optik** die **Kompakte Ansicht (nur die Räume)**
einschalten. Dann zeigt die Karte nur eine Kopfzeile, bei Bedarf die Zeile
„Fenster schließen“ und das Haus mit kleinen Kacheln. So passt sie auch in
eine Ansicht mit Abschnitten: Sie nimmt dort die Breite eines Abschnitts ein.

**Haus, Wohnung oder Zimmer:** Die Karte passt sich von selbst an:

| Du hast … | Die Karte zeigt … |
|---|---|
| mehrere Etagen | das Haus mit Dach, Wänden und Etagen |
| eine Etage oder keine | die Räume mit Wänden, ohne Dach |
| nur einen Raum | nur die Kachel, ohne Rahmen und ohne Rangliste |

Auf schmalen Karten, etwa am Handy, entfallen die Wände, damit die Kacheln genug
Platz haben. Willst du es anders, wähle im Karten-Editor unter
**Optik → Rahmen um die Räume** selbst:
**Dach und Wände** (zum Beispiel für einen Bungalow), **Nur Dach** (etwa für kleine
Tablets) oder **Ohne**. Die Auswahl gilt für beide Ansichten.

<img src="https://raw.githubusercontent.com/grkpi/lueften-card/main/docs/vorschau-kompakt.png" alt="Lüften Card, kompakte Ansicht" width="380">

Grenzen, Label und Mindestabstand stehen im Karten-Editor. Der Mindestabstand
kann auch aus einem Helfer vom Typ Zahl (`input_number`) kommen; dieser Helfer
braucht keinen Bereich.

## Regeln

- **Lüften lohnt:** relative Feuchte über der Grenze **und** der Raum ist
  mindestens 1 g/m³ feuchter als die Außenluft.
- **Dringend:** mehr als 5 Punkte über der Grenze.
- **Beobachten:** weniger als 5 Punkte unter der Grenze.
- **Große Zahl:** Räume, in denen noch ein Fenster zu öffnen ist. Ist es schon
  offen, zählt der Raum nicht mehr mit, und der Kopftext ergänzt „1 weiterer
  lüftet schon“. In der Rangliste bleibt er stehen. Ohne Fensterkontakt zählt ein
  Raum immer mit, solange Lüften dort lohnt.
- Der Kopftext sagt „deutlich trockener“ ab 2 g/m³ Abstand, darunter „etwas
  trockener“.
- **„62 % → bis 48 %“ in der Rangliste:** relative Feuchte jetzt und bestenfalls nach
  dem Lüften. Gerechnet ist mit vollständig getauschter Luft, die wieder auf
  Raumtemperatur ist. Wände und Möbel geben danach noch Feuchte ab, der Wert
  kann also schnell wieder deutlich steigen. Dann heizen und noch einmal kurz
  lüften.
- **Fenstersymbol:** ein Fenster nach draußen ist offen; nach der Lüftdauer
  orange.
- **Lüftdauer:** richtet sich nach der Außentemperatur, je kälter, desto
  schneller ist die Luft getauscht: unter 4 °C 5 Minuten, unter 8 °C 10, unter
  12 °C 15, unter 16 °C 20, sonst 25 Minuten. Der Kopftext nennt sie („… Minuten
  Stoßlüften“). Ist der Raum danach noch dringend, etwa das Bad nach dem Duschen,
  wird das Fenstersymbol erst nach der doppelten Zeit orange. Das sind Richtwerte,
  keine Messung: Raumgröße, Fenster und Wände machen viel aus. Im Karten-Editor
  lässt sich die Verdopplung abschalten oder eine feste Dauer einstellen.
- **Sommer:** Ist es draußen mindestens 3 °C wärmer als in den Räumen, die
  gelüftet werden sollen, ergänzt der Kopftext: Lüften heizt die Räume auf,
  besser morgens oder abends.
- **Fenstersymbol rot:** Fenster schließen, draußen ist die Luft feuchter als
  drinnen oder der Raum ist nach der Lüftdauer unter 16 °C abgekühlt. Kalte Wände
  ziehen sonst Feuchte an. Wandsensoren lösen das nicht aus, sie sind immer kälter.
- **„Lüften bringt nichts“ in der Kachel:** Das Fenster ist zu, und der Raum ist
  nicht einmal um den halben Mindestabstand (0,5 g/m³) feuchter als die Außenluft,
  oder draußen ist es sogar feuchter. Auf Tablets und in der kompakten Ansicht
  steht dafür das Symbol mit dem durchgestrichenen Fenster. Gilt es für alle Räume,
  sagt das der Kopftext einmal für alle.
- **CO₂:** Steht in einem Raum ein CO₂-Sensor, lohnt Lüften ab
  1000 ppm, ab 2000 ppm ist es dringend. Zu viel CO₂ geht vor: Der Wert steht groß
  in der Kachel, der Raum steht oben in der Rangliste („CO₂ 1450 → < 800“), und
  die Karte rät zum Lüften, auch wenn es draußen feuchter ist. Ist das Fenster offen, gilt der Raum
  erst unter 800 ppm als gelüftet, vorher rät die Karte dort nicht zum Schließen.
  Ein guter Wert steht klein neben der Feuchte; auf kleinen Tablets, in der
  kompakten Ansicht und in sehr schmalen Kacheln entfällt er. Die blaue Marke am Balken
  steht für die Außenluft, angenommen sind 440 ppm.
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
- **„5 h > 70 %“:** der Raum liegt seit mindestens 3 Stunden über
  seiner Grenze, ein Zeichen für dauerhafte Feuchte statt kurzer Spitze (z. B.
  Duschen). Ab 24 Stunden steht die Dauer in Tagen („2 T > 70 %“). Die Karte
  holt dafür höchstens alle 15 Minuten die Stundenmittel der letzten 7 Tage und
  davor die Tagesmittel bis 90 Tage zurück aus der Langzeitstatistik; der
  Sensor braucht dafür eine `state_class` (bei Feuchtesensoren fast immer
  gesetzt). In der kompakten Ansicht steht stattdessen eine Sanduhr mit der
  Dauer („5 h“, „2 T“).

Tippen auf eine Kachel, eine Zeile der Rangliste oder die Außenreferenz öffnet
den Verlauf des Feuchtesensors. Bei zu viel CO₂ und in Räumen ohne Feuchtesensor
ist es der Verlauf des CO₂-Sensors.

## Einstellungen in YAML

Diesen Abschnitt brauchst du normalerweise nicht: Alles lässt sich im Karten-Editor
einstellen. Richtest du deine Karten lieber in YAML ein, findest du hier alle
Einstellungen mit ihren Standardwerten.

| Einstellung | Standardwert |
|---|---|
| `title` | `Lüften` |
| `compact` | `false` (`true` = kompakte Ansicht, nur die Räume) |
| `show_title` | `true` (`false` = keine Überschrift) |
| `subtitle` | leer = passende Frage für Haus, Wohnung oder Zimmer, sonst dein Text (auf Tablets und in der kompakten Ansicht nicht sichtbar) |
| `show_subtitle` | `true` (`false` = kein Untertitel) |
| `house` | `auto` = nach Etagen und Räumen (`full` = Dach und Wände, `roof` = nur Dach, `none` = ohne) |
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
| `longer_if_urgent` | `true` (doppelte Lüftdauer, solange der Raum dringend ist; gilt nicht bei fester Lüftdauer) |
| `fan_enough_minutes` | 30 |
| `clearly_drier_above` | 2 |
| `trend_threshold` | 3 (Punkte pro Stunde für den Trendpfeil, 0 = aus) |
| `cool_below` | 16 (°C, „kühlt aus“ nach der Lüftdauer, 0 = aus) |
| `warmer_outside_above` | 3 (°C, Sommerhinweis, 0 = aus) |
| `dew_point_margin` | 3 (K, Taupunkt-Hinweis am Wandsensor, 0 = aus) |
| `humid_hours` | 3 (Stunden, „seit … h über der Grenze“, 0 = aus) |
| `co2_above` | 1000 (ppm, Lüften lohnt, 0 = CO₂ nicht beachten) |
| `co2_urgent_above` | 2000 (ppm, dringend) |
| `co2_enough_below` | 800 (ppm, bei offenem Fenster genug gelüftet) |

Sprachen: Deutsch und Englisch, andere Sprachen fallen auf Englisch zurück.
Weitere Sprachen gern als Pull Request von Muttersprachlern; die Texte stehen
in `TEXT` und `EDITOR_TEXT` in `dist/lueften-card.js`.

---

## English

The card shows in which rooms airing out helps right now. If it is too humid
inside, it compares the absolute humidity with the outside air and only recommends
airing out when it is drier outside. With a CO₂ sensor it also reports stale air,
regardless of the humidity.

It takes rooms, floors and readings from Home Assistant. It works for a whole house,
a flat or a single room.

One sensor per room is enough: either one for temperature and humidity or one for
CO₂. As soon as it has a label and an area, the room appears on the card.

![Lüften Card on a desktop](https://raw.githubusercontent.com/grkpi/lueften-card/main/docs/vorschau-desktop.png)

*Example house, readings made up. The colours follow the Home Assistant theme
(dark at the top, light below in section 6).*

### Quick start: the first room in five steps

For the first room, **one sensor, one label and one area** are enough.

The sensor is a **room sensor for temperature and humidity** (thermo-hygrometer),
available at low cost for Zigbee, Bluetooth, Wi-Fi or Matter. It has to be set up
in Home Assistant already and provide both values there: **temperature** and
**humidity**.

You only have a CO₂ sensor? Then use it in step 3 instead of the room sensor.

1. Install the card (section 1).
2. **Settings → Areas, labels & zones → Labels**: create the label **Room
   climate**.
3. **Settings → Devices & services → Devices**: open the room sensor, choose
   the pencil, and on the device enter the label **Room climate** and the room as
   **area**, for example “Living room”.
4. Check that there is a weather entity, e.g. from Met.no. It provides the
   outdoor values and needs no label.
5. Add the **Lüften Card** to the dashboard (section 6). No settings are needed.

The room now appears as a tile. For more rooms, repeat step 3.

You can add everything else later: floors for the house view
([section 2](#2-create-floors-and-rooms-this-builds-the-house-view)), separate
limits for bathroom and basement ([section 3](#3-create-labels)) and more devices
such as window contacts, fans or a CO₂ sensor
([overview in section 4](#4-put-labels-on-devices)).

### 1. Install (Home Assistant 2026.11 or later)

1. Open **Settings → Marketplace** and search for **Lüften Card**.
2. Open **Lüften Card** and choose **Install**.
3. Reload the browser (in the app: restart the app).

**Without searching:** this button opens the page of the Lüften Card in the
Marketplace. There you only have to choose **Install**.

[![Open Lüften Card in the Marketplace of Home Assistant](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=grkpi&repository=lueften-card&category=plugin)

**After an update:** reload the page, in the app: close the app and open it again.
This also applies to wall tablets that keep the dashboard open all the time.

### 2. Create floors and rooms: this builds the house view

The card draws the house in cross-section: each floor a row, each room on it a
tile. For this, Home Assistant needs floors with areas on them.

**Flat or single room:** you do not need floors, only areas. The card then shows the
rooms without a roof and without floor names.

1. Open **Settings → Areas, labels & zones**.
2. Create a **floor** for each storey and give it a **level**, e.g. basement
   `-1`, ground floor `0`, first floor `1`. The highest level is at the top.
3. Create each room as an **area** and assign it to its floor.

If only some rooms have a floor, the others are listed under “No floor”.

### 3. Create labels

The card is controlled by labels. There are eight; you only need the ones you
want to use. Create them under **Settings → Areas, labels & zones → Labels →
Create label**.

| Label | Purpose | Limit rel. humidity |
|---|---|---|
| Room climate | living rooms | 60 % |
| Basement climate | basement rooms | 65 % |
| Bathroom climate | bathrooms | 70 % |
| Wall climate | sensor on a cold outer wall | 70 % |
| Outdoor climate | outdoor sensor (reference value) | – |
| open2outside | window and door contacts: everything that opens to the outside | – |
| Exhaust fan | electric fans, e.g. in the bathroom, and cooker hoods that extract to the outside | – |
| Dehumidifier | dehumidifiers, also on a smart plug | – |

A label's ID is created from its name when you create it (“Room climate”
becomes `room_climate`). The card recognises a label by this ID and by its
name, so a label renamed later is still found. The German names (Raumklima …)
work as well. A label named just “Fan” (`fan`) is not recognised by default.
Other labels can be chosen in the card editor.

### 4. Put labels on devices

**Every room needs:** a room sensor for temperature and humidity, or a CO₂ sensor.

**You can add these if you have them:**

| You have … | The card then shows … | Label |
|---|---|---|
| Outdoor sensor | more accurate outdoor values | Outdoor climate |
| Window or door contact | how long a room has been aired and when you can close the window | open2outside |
| CO₂ sensor | when the air is stale | none; without a room sensor: Room climate |
| Fan, e.g. in the bathroom | that it is running and for how long | Exhaust fan |
| Cooker hood that extracts to the outside | that it is running and for how long | Exhaust fan (on the helper) |
| Dehumidifier | that it is drying right now | Dehumidifier |
| Thermostat | that the heating is on while a window is open | none |

Simply skip what you do not have.

**How to give a device a label and an area:** open **Settings → Devices &
services → Devices**, choose the device, then the pencil. Enter the **label** and
the **area** (the room) there. Only in special cases does the label belong on a
single entity; you do that in the settings of the entity (gear).

#### Room sensor

**What you need:** a sensor that measures temperature and humidity.

**What you do:** enter the area and choose the label that fits the room:

- living room: **Room climate**
- basement: **Basement climate**
- bathroom: **Bathroom climate**
- additional sensor on a cold outer wall: **Wall climate**

**What you see:** a tile with the name of the room. An additional wall sensor gets a
tile of its own; both tiles then carry the name of their device.

**Special case:** if a device only measures humidity, the card takes the
temperature from another sensor in the same area with the same label. °F is
converted.

#### Outdoor sensor

**What you need:** a sensor for temperature and humidity that hangs outside in the
shade. Without an outdoor sensor the card takes the values from the weather
service, e.g. from Met.no.

**What you do:** give the sensor the label **Outdoor climate**, and only this one
sensor.

**What you see:** “Outdoor reference” at the top of the card with the values of
your sensor. If they come from the weather service, it says “Outdoor reference
(weather)”. If there are several weather services, you can choose one in the card
editor.

#### Window and door contacts: open2outside

`open2outside` means “opens to the outside”. With this label you tell the card
which windows and doors let fresh air in.

**What you need:** a contact that reports “open” and “closed” in Home Assistant.
The card also works without contacts, it just does not know whether a window is
open.

**What you do:** give every window and every door to the outside the label
**open2outside** and the area, including the balcony door. Doors between two rooms
do **not** get the label.

**What you see:** an icon on the tile while a window is open:

| Icon | What it means |
|---|---|
| Blue window with minutes | This is how long the window has been open. |
| Orange window | Aired long enough, you can close it. |
| Red window | Better close it: the air outside is more humid than inside, or the room has cooled below 16 °C after the airing time. The reason is shown in the box “Close windows”. |

How long “long enough” is, is explained under [Rules](#rules).

**Special cases:** electric roof windows and other window actuators work as well.
If a device reports several things, for example window and motion, only the window
counts. If the card does not react to a contact, put the label directly on its
entity instead of on the device.

#### CO₂ sensor

**What you need:** a CO₂ sensor that provides a value in ppm in Home Assistant.

**What you do:** enter the area. Whether you also need a label depends on the room:

- The room is already on the card through a room sensor: **no label** needed.
- The room has no room sensor: give the CO₂ sensor the label **Room climate**.

A test in fresh air shows whether the sensor is right: there it should read about
420 to 450 ppm.

**What you see:** if the air is good, the value appears small next to the humidity.
From 1000 ppm it becomes the big number on the tile, and the card recommends
airing. Without a room sensor the CO₂ value is always the big number. More about
this under [Rules](#rules).

**Special cases:** if a room has several tiles, the value appears on the tile of
the same device, otherwise not on the wall sensor. If the CO₂ sensor also measures
humidity, it only gets a tile of its own if it carries a label such as **Room
climate**.

#### Fan

**What you need:** an electric fan that Home Assistant can switch on and off or
whose state it knows, for example through a Zigbee relay.

**What you do:** give the fan or the relay the label **Exhaust fan** and the area.

**What you see:** a fan icon with the runtime. After 30 minutes it turns orange.

**Special cases:** if a relay switches several things, for example light and fan,
put the label only on the entity of the fan instead of on the device. A helper that
reports “fan is running” works as well; the label then belongs on the helper itself.

#### Cooker hood

For the card, the hood is a fan. But because light and fan of the hood often share
one plug, “on” does not yet mean that the fan is running. Only the power
consumption tells.

**Requirements, all three must be met:**

- The hood extracts the air **to the outside**. A recirculating hood only
  filters grease and smells, the humidity stays in the room.
- The hood is plugged into a **smart plug with power metering** that is set up in
  Home Assistant.
- The **light alone** uses less power than the **lowest fan speed without the
  light**. Otherwise the two cannot be told apart. With LED bulbs this is very
  likely the case.

**What you do:** create a helper that uses the power consumption to detect whether
the fan is running.

1. Choose **Settings → Devices & services → Helpers → Create helper →
   Threshold sensor** and enter a name, e.g. “Cooker hood fan”.
2. As input sensor, select the **Power** entity of the smart plug (in W, not the
   energy in kWh).
3. Read the power once with only the light on and once with only the lowest fan
   speed. As upper limit, enter a value in between (example: light alone 11 W, upper
   limit 15 W). Leave the lower limit empty.
4. Put the label **Exhaust fan** on the helper itself.

   **Important:** the smart plug must not carry the label **Exhaust fan**,
   neither on the device nor on its switch. Otherwise the card shows the fan icon
   as soon as the smart plug is switched on, even if only the light is on.
5. The helper takes over the area from the smart plug automatically. If the fan
   icon is missing or appears in the wrong room, choose the right area for the
   **smart plug**, e.g. **Kitchen**.

**What you see:** the same fan icon as for any other fan.

#### Dehumidifier

**What you need:** a dehumidifier that is set up in Home Assistant or plugged into
a smart plug. Ideally the smart plug also measures the power.

**What you do:** give the dehumidifier or its smart plug the label **Dehumidifier**
and the area.

**What you see:** a dehumidifier icon while the device is really drying. If it
stands still because the tank is full or the target humidity is reached, the icon
disappears.

**Special cases:** on a smart plug with power metering, the dehumidifier counts as
running from 30 W. If the smart plug does not measure power, or the device does not
report whether it is drying, it counts as soon as it is on.
If the smart plug has several outlets, put the label only on the entity of the right
outlet.

#### Thermostat

**What you need:** a radiator or room thermostat in Home Assistant and a window
contact in the same room.

**What you do:** only enter the area, no label is needed.

**What you see:** a radiator icon next to the window icon if the heating is on while
the window is open. The ranking says “Heating is on”. Whether turning it down is
worth it is up to you.

### 5. Every device belongs to a room

The card sorts everything by area. **Every climate sensor, every window or
door contact, every CO₂ sensor, every fan, every dehumidifier and every thermostat
must be assigned to an area (room).**

- Devices: choose the area in the device dialog.
- Helpers (e.g. a template sensor that provides a humidity or a window state)
  have no device: choose the area directly in the entity's settings.
- If an entity has its own area, it takes precedence over the device's area.

If the area is missing, the tile of a house is listed under “No floor”, the window and
fan icons are missing and the temperature may not be found. At the bottom of
the card it then says “Without area: …” or “Without temperature: …”.

The tile is named after the area. If an area has several humidity sensors,
each tile carries the device name.

### 6. Add the card to a dashboard

<img src="https://raw.githubusercontent.com/grkpi/lueften-card/main/docs/vorschau-smartphone.png" alt="Lüften Card on a smartphone, light theme" width="260" align="right">

Dashboard → **Edit** → **Add card** → **Lüften Card**. It looks best on its
own in a view of type **Panel (single card)**. On tablets and in small windows
it switches to a denser layout by itself.

**Compact view:** in the card editor, switch on **Compact view (rooms only)** under
**Appearance**.
The card then shows only a header line, the “Close windows” line when needed,
and the house with small tiles. That way it also fits into a view with
sections, where it takes the width of one section.

**House, flat or room:** the card adapts by itself:

| You have … | The card shows … |
|---|---|
| several floors | the house with roof, walls and floors |
| one floor or none | the rooms with walls, without a roof |
| only one room | only the tile, without a frame and without the ranking |

On narrow cards, for example on a phone, the walls are left out, so that the tiles
have enough space. If you want it differently, choose yourself in the card editor
under **Appearance → Frame around the rooms**: **Roof and walls** (for example for a bungalow), **Roof only** (for
example for small tablets) or **None**. The choice applies to both views.

<img src="https://raw.githubusercontent.com/grkpi/lueften-card/main/docs/vorschau-kompakt.png" alt="Lüften Card, compact view" width="380">

Limits, labels and the minimum difference are set in the card editor. The
minimum difference can also come from a helper of type Number
(`input_number`); this helper needs no area.

### Rules

- **Worth airing:** relative humidity above the limit **and** the room holds
  at least 1 g/m³ more moisture than the outside air.
- **Urgent:** more than 5 points above the limit.
- **Watch:** less than 5 points below the limit.
- **Big number:** rooms where a window still has to be opened. If it is open
  already, the room no longer counts, and the headline adds “1 more already
  airing”. It stays in the ranking. Without a window contact a room always counts
  as long as airing is worthwhile there.
- The headline says “clearly drier” from a difference of 2 g/m³, below that
  “slightly drier”.
- **“62% → min. 48%” in the ranking:** relative humidity now and at best after
  airing. This assumes that all the air has been exchanged and is back at room
  temperature. Walls and furniture still release moisture afterwards, so the
  value can quickly rise again considerably. In that case, heat the room and air
  it out briefly once more.
- **Window icon:** a window to the outside is open; orange after the airing
  time.
- **Airing time:** depends on the outdoor temperature, the colder, the faster
  the air is exchanged: below 4 °C 5 minutes, below 8 °C 10, below 12 °C 15,
  below 16 °C 20, otherwise 25 minutes. The headline names it (“… minutes with
  the windows wide open”). If the room is still urgent after that, for example the
  bathroom after a shower, the window icon only turns orange after twice the time.
  These are guide values, not a measurement: room size, windows and walls make a
  big difference. In the card editor you can switch the doubling off or set a
  fixed time.
- **Summer:** if it is at least 3 °C warmer outside than in the rooms to be
  aired, the headline adds: airing heats the rooms up, better in the morning or
  evening.
- **Window icon red:** close the window, the air outside holds more moisture
  than inside or the room has cooled below 16 °C after the airing time. Cold
  walls would otherwise attract moisture. Wall sensors do not trigger this, they
  are always colder.
- **“airing won’t help” on a tile:** the window is closed, and the room holds less
  than half the minimum difference (0.5 g/m³) more moisture than the outside air,
  or it is even more humid outside. On tablets and in the compact view, the icon
  with the crossed-out window says the same. If it applies to every room, the text at
  the top says so once for all.
- **CO₂:** if a room has a CO₂ sensor, airing is worthwhile from
  1000 ppm and urgent from 2000 ppm. Too much CO₂ comes first: the value is the
  big number in the tile, the room is at the top of the ranking (“CO₂ 1450 → < 800”), and the card
  recommends airing even if it is more humid outside. With the window open, the
  room counts as aired only below 800 ppm; until then the card does not advise
  closing the window there. A good value appears small next to the humidity; on small
  tablets, in the compact view and in very narrow tiles it is left out. The blue mark on the bar
  stands for the outside air, assumed to be 440 ppm.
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
  hours on the duration is shown in days (“2 d > 70%”). For this the card fetches
  the hourly means of the last 7 days and, before that, the daily means up to
  90 days back from the long-term statistics, at most every 15 minutes; the
  sensor needs a `state_class` (almost always set for humidity sensors). The
  compact view shows an hourglass with the duration instead (“5 h”, “2 d”).

Tapping a tile, a row of the ranking or the outdoor reference opens the
history of the humidity sensor. If there is too much CO₂, and in rooms without a
humidity sensor, it is the history of the CO₂ sensor.

### Settings in YAML

You normally do not need this section: everything can be set in the card editor. If
you prefer to set up your cards in YAML, here are all settings with their default
values.

| Setting | Default value |
|---|---|
| `title` | `Lüften` |
| `compact` | `false` (`true` = compact view, rooms only) |
| `show_title` | `true` (`false` = no title) |
| `subtitle` | empty = matching question for house, flat or room, otherwise your text (not visible on tablets and in the compact view) |
| `show_subtitle` | `true` (`false` = no subtitle) |
| `house` | `auto` = by floors and rooms (`full` = roof and walls, `roof` = roof only, `none` = none) |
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
| `longer_if_urgent` | `true` (twice the airing time while the room is urgent; not with a fixed airing time) |
| `fan_enough_minutes` | 30 |
| `clearly_drier_above` | 2 |
| `trend_threshold` | 3 (points per hour for the trend arrow, 0 = off) |
| `cool_below` | 16 (°C, “cooling down” after the airing time, 0 = off) |
| `warmer_outside_above` | 3 (°C, summer note, 0 = off) |
| `dew_point_margin` | 3 (K, dew point note on wall sensors, 0 = off) |
| `humid_hours` | 3 (hours, “… h above the limit”, 0 = off) |
| `co2_above` | 1000 (ppm, airing worthwhile, 0 = ignore CO₂) |
| `co2_urgent_above` | 2000 (ppm, urgent) |
| `co2_enough_below` | 800 (ppm, aired enough with the window open) |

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
