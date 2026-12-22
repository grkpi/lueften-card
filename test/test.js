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

console.log('ok', n, 'Pruefungen');
