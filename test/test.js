// Aufruf: node /home/georg/HA/lueften-card/test/test.js
'use strict';
const path = require('path');
const assert = require('assert');
const card = require(path.join(__dirname, '..', 'dist', 'lueften-card.js'));
const beispiel = require(path.join(__dirname, 'beispiel.js'));

const now = Date.parse('2026-12-21T12:00:00Z');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

const de = card.buildHtml(beispiel('de', now), { min_difference_entity: 'input_number.luften_mindestabstand' }, now);
const tde = text(de);
ok(tde.includes('Lüften'), 'Titel');
ok(tde.includes('Räume jetzt lüften'), 'Mehrzahl de');
ok(tde.includes('Davon 1 dringend'), 'dringend gezaehlt');
ok(/1\. Bad OG/.test(tde), 'Rangliste: Bad zuerst');
ok(tde.includes('24 min'), 'Dachfenster-Dauer');
ok(tde.includes('4 min'), 'Kinderfenster-Dauer');
ok((de.match(/class="win long">\d+ min<ha-icon icon="mdi:window-open-variant"/g) || []).length === 2, 'Fenster ab 10 min orange (Kachel + Zeile)');
ok(!de.includes('300 min') && !de.includes('5 h'), 'Bewegungsmelder zaehlt nicht');
ok(tde.includes('Kinderzimmer') && !tde.includes('Sensor Kinderzimmer'), 'ein Sensor im Bereich: Bereichsname');
ok(tde.includes('Erdgeschoss') && tde.includes('Wohnzimmer') && tde.includes('Küche'), 'Erdgeschoss mit Raeumen');
ok(tde.includes('Keller') && /57 °F/.test(tde), 'Fahrenheit angezeigt');
ok(/1,0 g\/m³/.test(tde), 'Zahlformat de, Helferwert');
ok(!tde.includes('Ohne Temperatur'), 'alle Raeume mit Temperatur');
ok(de.indexOf('Obergeschoss') < de.indexOf('Erdgeschoss') && de.indexOf('Erdgeschoss') < de.indexOf('>Keller<'), 'Etagen nach level absteigend');
ok(!/\$\{|undefined|NaN/.test(de), 'keine offenen Platzhalter');

// Elektrische Luefter
const tile = (html, name) => { const i = html.indexOf('<div class="tname">' + name + '</div>'); return html.slice(i, html.indexOf('\n      </div>', i)); };
const badOG = tile(de, 'Bad OG'), badEG = tile(de, 'Bad');
ok(/7 min<ha-icon icon="mdi:fan">/.test(badOG) && /class="win">7 min/.test(badOG), 'Luefter am Geraet (fan.*): 7 min, blau');
ok(/24 min<ha-icon icon="mdi:window-open-variant">/.test(badOG), 'Fenster und Luefter nebeneinander');
ok(/class="win long">35 min<ha-icon icon="mdi:fan">/.test(badEG), 'Luefter an der Entitaet (switch.*): ab 30 min orange');
ok(!de.includes('100 min') && !de.includes('2 h'), 'switch nur mit Geraete-Label zaehlt nicht');
ok(tde.includes('Lüftersymbol') && tde.includes('ab 30 Minuten wird es orange'), 'Regeltext Luefter');
const h5 = beispiel('de', now);
h5.devices.d12.labels = ['label_7'];
h5.entities['switch.luefter_bad'].labels = ['label_7'];
ok(!card.buildHtml(h5, {}, now).includes('mdi:fan'), 'unbekannte Kennung ohne Namensliste');
ok((card.buildHtml(h5, {}, now, { label_7: 'lüfter' }).match(/mdi:fan/g) || []).length === 3, 'Label „Lüfter“ ueber den Namen gefunden (2 Kacheln + Rangliste)');
ok(!card.buildHtml(beispiel('de', now), { labels_fan: [] }, now).includes('mdi:fan'), 'ohne Luefter-Label kein Symbol');

// Relais als light (z. B. Sonoff 01MINIZB): Label nur am Geraet, ein Ausgang
const h6 = beispiel('de', now);
h6.states['light.luefter_keller'] = { state: 'on', last_changed: new Date(now - 5 * 60000).toISOString(), attributes: {} };
h6.entities['light.luefter_keller'] = { device_id: 'd13', labels: [] };
h6.states['switch.kindersicherung'] = { state: 'on', last_changed: new Date(now - 500 * 60000).toISOString(), attributes: {} };
h6.entities['switch.kindersicherung'] = { device_id: 'd13', labels: [], entity_category: 'config' };
h6.devices.d13 = { area_id: 'keller', labels: ['lufter', 'steckdose'], name: 'Lüfter Wäschekeller' };
const k6 = tile(card.buildHtml(h6, {}, now), 'Keller');
ok(/5 min<ha-icon icon="mdi:fan">/.test(k6), 'light mit Geraete-Label (ein Ausgang) zaehlt');
h6.entities['light.zweiter_kanal'] = { device_id: 'd13', labels: [] };
ok(!/mdi:fan/.test(tile(card.buildHtml(h6, {}, now), 'Keller')), 'Geraet mit zwei Ausgaengen: Label muss an die Entitaet');
h6.entities['light.luefter_keller'].labels = ['lufter'];
ok(/5 min<ha-icon icon="mdi:fan">/.test(tile(card.buildHtml(h6, {}, now), 'Keller')), 'light mit Entitaets-Label zaehlt');

const en = text(card.buildHtml(beispiel('en-GB', now), {}, now));
ok(en.includes('rooms to air out now') && en.includes('Biggest effect first'), 'Texte en');
const fr = text(card.buildHtml(beispiel('fr', now), {}, now));
ok(fr.includes('rooms to air out now'), 'fr faellt auf en zurueck');
ok(/1,0 g\/m³/.test(fr), 'Zahlformat fr');

// Label-Namen: umbenanntes Label wird ueber seinen Namen gefunden
const h2 = beispiel('de', now);
h2.devices.d6.labels = ['alter_name'];
ok(!text(card.buildHtml(h2, {}, now)).includes('Keller 62'), 'ohne Namensliste kein Keller');
ok(text(card.buildHtml(h2, {}, now, { alter_name: 'kellerklima' })).includes('Keller 62'), 'Label ueber Namen gefunden');

// Zweiter Sensor im Bereich (Wandsensor ohne Temperatur): Geraetenamen und Hinweis
const h4 = beispiel('de', now);
h4.states['sensor.wand_h'] = { state: '74', attributes: { device_class: 'humidity' } };
h4.entities['sensor.wand_h'] = { device_id: 'd11', labels: ['wandklima'] };
h4.devices.d11 = { area_id: 'kinder', labels: [], name: 'Wandsensor Kinderzimmer' };
const t4 = text(card.buildHtml(h4, {}, now));
ok(t4.includes('Sensor Kinderzimmer') && t4.includes('Wandsensor Kinderzimmer'), 'zwei Sensoren im Bereich: Geraetename');
ok(t4.includes('Ohne Temperatur: Wandsensor Kinderzimmer'), 'fehlende Temperatur gemeldet');

// Namen werden nicht als HTML gelesen
const h3 = beispiel('de', now);
h3.areas.bad.name = 'Bad <i>OG</i>';
const x3 = card.buildHtml(h3, {}, now);
ok(!x3.includes('<i>') && x3.includes('Bad &lt;i&gt;OG&lt;/i&gt;'), 'Name maskiert');

// Grenze angehoben: niemand mehr zu feucht
const ruhig = text(card.buildHtml(beispiel('de', now), { limit_room: 90, limit_bathroom: 90, limit_basement: 90, limit_wall: 90 }, now));
ok(ruhig.includes('Alles gut') && ruhig.includes('Kein Raum ist zu feucht'), 'Alles gut');

// gestufter Kopftext
const wenig = text(card.buildHtml(beispiel('de', now), { clearly_drier_above: 9 }, now));
ok(wenig.includes('etwas trockener'), 'etwas trockener');
ok(tde.includes('deutlich trockener'), 'deutlich trockener');

// Labels als Komma-Text (YAML) statt Liste
ok(text(card.buildHtml(beispiel('de', now), { labels_bathroom: 'xyz, BADKLIMA' }, now)).includes('Bad OG'), 'Labels als Text');

// Magnus: 20 °C, 50 % -> rund 8,6 g/m³
ok(Math.abs(card.absolute(20, 50) - 8.6) < 0.1, 'Magnus-Formel');

// Wetter-Entitaet als Aussenwert, wenn kein Aussensensor das Label traegt
const w = beispiel('de', now);
w.devices.d3.labels = [];
ok(text(card.buildHtml(w, {}, now)).includes('Kein Feuchtesensor trägt das Außen-Label'), 'ohne Aussensensor und Wetter: Hinweis');
w.states['weather.forecast_home'] = { state: 'rainy', attributes: { temperature: 43, temperature_unit: '°F', humidity: 98 } };
const xw = card.buildHtml(w, {}, now), tw = text(xw);
ok(tw.includes('Referenz draußen (Wetter)') && /43 °F/.test(tw) && /7,\d g\/m³/.test(tw), 'Wetter-Entitaet automatisch, °F umgerechnet');
ok(xw.includes('data-entity="weather.forecast_home"'), 'Tippen auf die Referenz oeffnet die Wetter-Entitaet');
ok(!tw.includes('Kein Feuchtesensor trägt das Außen-Label'), 'mit Wetter kein Hinweis');
ok(text(card.buildHtml(w, { weather_entity: 'weather.gibts_nicht' }, now)).includes('Kein Feuchtesensor trägt das Außen-Label'), 'eingestellte Wetter-Entitaet fehlt: keine stille Ersatzwahl');
ok(!text(card.buildHtml(beispiel('de', now), {}, now)).includes('(Wetter)'), 'Aussensensor geht vor');

// Fenster offen, aber draussen feuchter: Fenster schliessen
const fz = beispiel('de', now);
fz.states['sensor.out_t'].state = '25';
fz.states['sensor.out_h'].state = '90';
const xf = card.buildHtml(fz, {}, now);
ok(/class="win close">4 min<ha-icon icon="mdi:window-open-variant"/.test(tile(xf, 'Kinderzimmer')), 'Fenster rot, wenn draussen feuchter');
ok(text(xf).includes('Fenster schließen') && text(xf).includes('Schließen: draußen feuchter'), 'Hinweis Fenster schliessen');
ok(xf.includes('data-entity="binary_sensor.fenster_kinder"'), 'Zeile oeffnet den Fensterkontakt');
ok(!/class="win close"/.test(tile(xf, 'Schlafzimmer')) && !de.includes('closepanel') && !de.includes('win close'), 'ohne offenes Fenster oder draussen trockener: nichts');

// Fenster offen, Heizung laeuft: nur Hinweis, Symbol bleibt
const hz = beispiel('de', now);
hz.states['climate.kinder'] = { state: 'heat', attributes: { hvac_action: 'heating' } };
hz.entities['climate.kinder'] = { device_id: 'd14', labels: [] };
hz.devices.d14 = { area_id: 'kinder', labels: [], name: 'Thermostat' };
const xh = card.buildHtml(hz, {}, now);
ok(/class="win">4 min/.test(tile(xh, 'Kinderzimmer')) && !xh.includes('win close') && !xh.includes('closepanel'), 'Heizung: Fenstersymbol nicht rot, kein Kasten');
ok(/4 min<ha-icon icon="mdi:window-open-variant"><\/ha-icon><\/span><span class="win heat"[^>]*><ha-icon icon="mdi:radiator">/.test(tile(xh, 'Kinderzimmer')), 'Heizkoerpersymbol neben dem Fenster');
ok((xh.match(/mdi:radiator/g) || []).length === 2 && (xh.match(/class="note">Heizung läuft</g) || []).length === 1, 'Symbol an Kachel und Rangliste, Text nur in der Rangliste');
ok(!/mdi:radiator/.test(tile(xh, 'Bad OG')), 'nur im Bereich mit Thermostat');
hz.states['climate.kinder'].attributes.hvac_action = 'idle';
ok(!card.buildHtml(hz, {}, now).includes('mdi:radiator'), 'Thermostat im Leerlauf zaehlt nicht');
hz.states['climate.kinder'].attributes = {};
ok(card.buildHtml(hz, {}, now).includes('mdi:radiator'), 'ohne hvac_action: Modus heat zaehlt');
const he = text(card.buildHtml(Object.assign(hz, { locale: { language: 'en' } }), {}, now));
ok(he.includes('Heating is on'), 'Text en Heizung');
ok(text(card.buildHtml(Object.assign(fz, { locale: { language: 'en' } }), {}, now)).includes('Close: more humid outside'), 'Text en Schliessen');

// Trendpfeil: Feuchte jetzt gegen vor 60 Minuten
const past = { 'sensor.bad_h': 70, 'sensor.kueche_h': 60, 'sensor.wohn_h': 51 };
const xt = card.buildHtml(beispiel('de', now), {}, now, null, past);
ok(/<span class="trend" title="\+7 Punkte in 60 min">↑<\/span>/.test(tile(xt, 'Bad OG')), 'Pfeil hoch ab 3 Punkten');
ok(/title="−5 Punkte in 60 min">↓</.test(tile(xt, 'Küche')), 'Pfeil runter');
ok(!/class="trend"/.test(tile(xt, 'Wohnzimmer')) && !/class="trend"/.test(tile(xt, 'Keller')), 'kleine Aenderung oder ohne Verlauf: kein Pfeil');
ok(/innen 77 %<span class="trend"[^>]*>↑/.test(xt), 'Pfeil auch in der Rangliste');
ok(text(xt).includes('in den letzten 60 Minuten um mindestens 3 Punkte'), 'Regeltext Trend');
const xt0 = card.buildHtml(beispiel('de', now), { trend_threshold: 0 }, now, null, past);
ok(!xt0.includes('class="trend"') && !text(xt0).includes('letzten 60 Minuten'), 'trend_threshold 0 = aus');
ok(!card.buildHtml(beispiel('de', now), { trend_threshold: 8 }, now, null, past).includes('class="trend"'), 'Schwelle 8: kein Pfeil');
ok(text(card.buildHtml(beispiel('en', now), {}, now, null, past)).includes('risen or fallen by at least 3 points'), 'Regeltext Trend en');

// Luftentfeuchter an einer Schaltsteckdose (Label am Geraet, ein Ausgang)
const ef = beispiel('de', now);
ef.states['switch.entfeuchter'] = { state: 'on', last_changed: new Date(now - 90 * 60000).toISOString(), attributes: {} };
ef.entities['switch.entfeuchter'] = { device_id: 'd15', labels: [] };
ef.devices.d15 = { area_id: 'keller', labels: ['entfeuchter'], name: 'Steckdose Entfeuchter' };
ok(/<ha-icon icon="mdi:air-humidifier">/.test(tile(card.buildHtml(ef, {}, now), 'Keller')), 'Entfeuchter ohne Leistungssensor: an zaehlt');
ok(!/mdi:fan/.test(tile(card.buildHtml(ef, {}, now), 'Keller')), 'Entfeuchter ist kein Luefter');
ef.states['sensor.entfeuchter_w'] = { state: '25', attributes: { device_class: 'power', unit_of_measurement: 'W' } };
ef.entities['sensor.entfeuchter_w'] = { device_id: 'd15', labels: [] };
ok(!/mdi:air-humidifier/.test(card.buildHtml(ef, {}, now)), 'Steckdose an, aber unter 30 W (Display): steht still');
ef.states['sensor.entfeuchter_w'].state = '230';
ok(/mdi:air-humidifier/.test(tile(card.buildHtml(ef, {}, now), 'Keller')), 'ab 30 W: laeuft');
ef.states['switch.entfeuchter'].state = 'off';
ok(!/mdi:air-humidifier/.test(card.buildHtml(ef, {}, now)), 'Steckdose aus: kein Symbol');
// humidifier.* mit action
const eh = beispiel('de', now);
eh.states['humidifier.keller'] = { state: 'on', attributes: { device_class: 'dehumidifier', action: 'idle' } };
eh.entities['humidifier.keller'] = { device_id: 'd16', labels: [] };
eh.devices.d16 = { area_id: 'keller', labels: ['dehumidifier'], name: 'Entfeuchter' };
ok(!/mdi:air-humidifier/.test(card.buildHtml(eh, {}, now)), 'humidifier im Leerlauf: kein Symbol');
eh.states['humidifier.keller'].attributes.action = 'drying';
ok(/mdi:air-humidifier/.test(tile(card.buildHtml(eh, {}, now), 'Keller')), 'humidifier trocknet: Symbol');
ok(!card.buildHtml(eh, { labels_dehumidifier: [] }, now).includes('mdi:air-humidifier'), 'ohne Entfeuchter-Label kein Symbol');

// Lueftdauer nach Aussentemperatur (Beispiel: draussen 6 °C -> 10 min)
ok(tde.includes('10 Minuten Stoßlüften') && tde.includes('ab 10 Minuten wird es orange (je nach Außentemperatur)'), 'Lueftdauer automatisch: 6 °C -> 10 min');
const kalt = beispiel('de', now); kalt.states['sensor.out_t'].state = '-3';
const xk = card.buildHtml(kalt, {}, now);
ok(text(xk).includes('5 Minuten Stoßlüften') && /class="win">4 min/.test(tile(xk, 'Kinderzimmer')) && /class="win long">24 min/.test(tile(xk, 'Bad OG')), 'Frost: 5 min');
const warm = beispiel('de', now); warm.states['sensor.out_t'].state = '18'; warm.states['sensor.out_h'].state = '40';
const xw2 = card.buildHtml(warm, {}, now);
ok(text(xw2).includes('25 Minuten Stoßlüften') && /class="win">24 min/.test(tile(xw2, 'Bad OG')), 'Sommer: 25 min, 24 min noch nicht orange');
const fest = text(card.buildHtml(kalt, { airing_enough_minutes: 12 }, now));
ok(fest.includes('12 Minuten Stoßlüften') && !fest.includes('je nach Außentemperatur'), 'feste Lueftdauer geht vor');
ok(text(card.buildHtml(beispiel('en', now), {}, now)).includes('10 minutes with the windows wide open'), 'Lueftdauer en');

// Raum kuehlt aus: Fenster laenger als die Lueftdauer offen und unter 16 °C
const ka = beispiel('de', now);
ka.states['sensor.bad_t'].state = '15';
const xa = card.buildHtml(ka, {}, now);
ok(/class="win close">24 min/.test(tile(xa, 'Bad OG')) && tile(xa, 'Bad OG').includes('Schließen: kühlt aus'), 'Bad OG 24 min offen, 15 °C: rot, kuehlt aus');
ok(/<span class="cold">15 °C<\/span>/.test(tile(xa, 'Bad OG')), 'Temperatur rot');
ok(text(xa).includes('kühlt aus (15 °C)') && xa.includes('closepanel'), 'Kasten mit Temperatur');
ka.states['sensor.kinder_t'].state = '14';
ok(!/win close/.test(tile(card.buildHtml(ka, {}, now), 'Kinderzimmer')), 'Stosslueften (4 min) unter 16 °C: keine Warnung');
ok(!card.buildHtml(ka, { cool_below: 0 }, now).includes('closepanel'), 'cool_below 0 = aus');
ok(!card.buildHtml(ka, { cool_below: 14 }, now).includes('kühlt aus ('), 'Grenze 14: 15 °C ist warm genug');
ok(text(xa).includes('oder der Raum ist nach der Lüftdauer unter 16 °C abgekühlt'), 'Regeltext kuehlt aus');
const kb = beispiel('de', now); kb.states['sensor.bad_t'].state = '15'; kb.states['sensor.out_t'].state = '25'; kb.states['sensor.out_h'].state = '90';
ok(text(card.buildHtml(kb, { airing_enough_minutes: 10 }, now)).includes('draußen feuchter, kühlt aus (15 °C)'), 'beide Gruende im Kasten');
ok(text(card.buildHtml(Object.assign(ka, { locale: { language: 'en' } }), {}, now)).includes('Close: cooling down'), 'Text en kuehlt aus');

// Sommer: draussen deutlich waermer als in den Raeumen, die lueften sollen
const so = beispiel('de', now);
so.states['sensor.out_t'].state = '28'; so.states['sensor.out_h'].state = '30';
const tso = text(card.buildHtml(so, {}, now));
ok(/Draußen ist es aber \d+ °C wärmer als drinnen: Lüften heizt die Räume auf, besser morgens oder abends\./.test(tso), 'Sommerhinweis');
ok(!text(card.buildHtml(so, { warmer_outside_above: 0 }, now)).includes('wärmer als drinnen'), 'warmer_outside_above 0 = aus');
ok(!tde.includes('wärmer als drinnen'), 'Winter: kein Sommerhinweis');
so.states['sensor.out_t'].state = '82'; so.states['sensor.out_t'].attributes.unit_of_measurement = '°F';
ok(/aber \d+ °F wärmer/.test(text(card.buildHtml(so, {}, now))), 'Sommerhinweis in °F');
const se = beispiel('en', now); se.states['sensor.out_t'].state = '28'; se.states['sensor.out_h'].state = '30';
ok(/But it is \d+ °C warmer outside than inside/.test(text(card.buildHtml(se, {}, now))), 'Sommerhinweis en');

// Regeltext aufklappbar
ok(/<details class="rules"><summary>So entscheidet die Karte<\/summary><div class="rule">Lüften lohnt ab/.test(de), 'Regeltext eingeklappt mit Ueberschrift');
ok(text(card.buildHtml(beispiel('en', now), {}, now)).includes('How the card decides'), 'Ueberschrift en');

// Wandsensor loest "kuehlt aus" nicht aus (sitzt an der kalten Aussenwand)
const ws = beispiel('de', now);
ws.states['sensor.wand_h'] = { state: '66', attributes: { device_class: 'humidity' } };
ws.states['sensor.wand_t'] = { state: '15', attributes: { device_class: 'temperature', unit_of_measurement: '°C' } };
ws.entities['sensor.wand_h'] = { device_id: 'd11', labels: [] };
ws.entities['sensor.wand_t'] = { device_id: 'd11', labels: [] };
ws.devices.d11 = { area_id: 'bad', labels: ['wandklima'], name: 'Sensor Bad Wand' };
const xws = card.buildHtml(ws, {}, now);
ok(!xws.includes('closepanel') && !/kühlt aus/.test(tile(xws, 'Sensor Bad Wand')), 'Wandsensor mit 15 °C bei offenem Fenster: kein kuehlt aus');

console.log('ok', n, 'Pruefungen');
