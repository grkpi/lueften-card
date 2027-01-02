// Run with: node test/test.js
'use strict';
const path = require('path');
const assert = require('assert');
const card = require(path.join(__dirname, '..', 'dist', 'lueften-card.js'));
const sampleData = require(path.join(__dirname, 'beispiel.js'));

const now = Date.parse('2026-12-21T12:00:00Z');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const html = card.buildHtml(sampleData('de', now), { min_difference_entity: 'input_number.luften_mindestabstand' }, now);
const htmlText = text(html);
ok(htmlText.includes('Lüften'), 'title');
// The big number counts what is left to do; rooms with an open window are airing already
const hero = (h) => text(h.slice(h.indexOf('<div class="hero '), h.indexOf('<div class="caps', h.indexOf('<div class="hero '))));
const withClosed = (language, ...ids) => { const h = sampleData(language, now); ids.forEach((id) => { h.states[id].state = id.startsWith('cover') ? 'closed' : 'off'; }); return h; };
const allClosed = (home) => { const h = JSON.parse(JSON.stringify(home)); h.states['cover.dachfenster'].state = 'closed'; h.states['binary_sensor.fenster_kinder'].state = 'off'; return h; };
const bathCover = 'cover.dachfenster', childContact = 'binary_sensor.fenster_kinder';
ok(/^2 Räume lüften gerade Kein weiterer Raum muss jetzt gelüftet werden\. /.test(hero(html)) && html.includes('class="hero ok"'), 'both rooms airing: nothing else to do');
ok(!htmlText.includes('Davon 1 dringend') && /2\. Kinderzimmer/.test(htmlText), 'both rooms airing: not urgent, the ranking stays');
const bathToAir = card.buildHtml(withClosed('de', bathCover), {}, now);
ok(/^1 Raum jetzt lüften Davon 1 dringend\. 1 weiterer lüftet schon\. Draußen/.test(hero(bathToAir)) && bathToAir.includes('class="hero urgent"'), 'one to air, one airing');
const childToAir = card.buildHtml(withClosed('de', childContact), {}, now);
ok(/^1 Raum jetzt lüften 1 weiterer lüftet schon\. Draußen/.test(hero(childToAir)) && childToAir.includes('class="hero warn"'), 'an urgent room that is airing does not make the header urgent');
ok(/^2 Räume jetzt lüften Davon 1 dringend\. Draußen/.test(hero(card.buildHtml(withClosed('de', bathCover, childContact), {}, now))), 'all windows closed: both counted');
ok(/^1 room to air out now 1 of them urgent\. 1 more already airing\. /.test(hero(card.buildHtml(withClosed('en', bathCover), {}, now))), 'en: one to air, one airing');
ok(/^2 rooms to air out now /.test(hero(card.buildHtml(withClosed('en', bathCover, childContact), {}, now))), 'plural en');
ok(/1\. Bad OG/.test(htmlText), 'ranking: bathroom first');
ok(htmlText.includes('24 min'), 'roof window duration');
ok(htmlText.includes('4 min'), 'child\'s window duration');
ok((html.match(/class="win long">\d+ min<ha-icon icon="mdi:window-open-variant"/g) || []).length === 2, 'window orange from 10 min (tile + line)');
ok(!html.includes('300 min') && !html.includes('5 h'), 'motion sensor does not count');
ok(htmlText.includes('Kinderzimmer') && !htmlText.includes('Sensor Kinderzimmer'), 'one sensor in the area: area name');
ok(htmlText.includes('Erdgeschoss') && htmlText.includes('Wohnzimmer') && htmlText.includes('Küche'), 'ground floor with rooms');
ok(htmlText.includes('Keller') && /57 °F/.test(htmlText), 'Fahrenheit shown');
ok(/1,0 g\/m³/.test(htmlText), 'number format de, helper value');
ok(!htmlText.includes('Ohne Temperatur'), 'all rooms with temperature');
ok(html.indexOf('Obergeschoss') < html.indexOf('Erdgeschoss') && html.indexOf('Erdgeschoss') < html.indexOf('>Keller<'), 'floors by level, top first');
ok(!/\$\{|undefined|NaN/.test(html), 'no open placeholders');

// Electric fans
const tile = (html, name) => { const i = html.indexOf('<div class="tname">' + name + '</div>'); return html.slice(i, html.indexOf('\n      </div>', i)); };
const upperBath = tile(html, 'Bad OG'), groundBath = tile(html, 'Bad');
ok(/7 min<ha-icon icon="mdi:fan">/.test(upperBath) && /class="win">7 min/.test(upperBath), 'fan on the device (fan.*): 7 min, blue');
ok(/24 min<ha-icon icon="mdi:window-open-variant">/.test(upperBath), 'window and fan side by side');
ok(/class="win long">35 min<ha-icon icon="mdi:fan">/.test(groundBath), 'fan on the entity (switch.*): orange from 30 min');
ok(!html.includes('100 min') && !html.includes('2 h'), 'switch with device label only does not count');
ok(htmlText.includes('Lüftersymbol') && htmlText.includes('ab 30 Minuten wird es orange'), 'rules text fan');
const renamedFan = sampleData('de', now);
renamedFan.devices.d12.labels = ['label_7'];
renamedFan.entities['switch.luefter_bad'].labels = ['label_7'];
ok(!card.buildHtml(renamedFan, {}, now).includes('mdi:fan'), 'unknown label id without name list');
ok((card.buildHtml(renamedFan, {}, now, { label_7: 'lüfter' }).match(/mdi:fan/g) || []).length === 3, 'label "Lüfter" found by name (2 tiles + ranking)');
ok(!card.buildHtml(sampleData('de', now), { labels_fan: [] }, now).includes('mdi:fan'), 'no fan label, no icon');

// Relay as light (e.g. Sonoff 01MINIZB): label only on the device, one output
const relayHome = sampleData('de', now);
relayHome.states['light.luefter_keller'] = { state: 'on', last_changed: new Date(now - 5 * 60000).toISOString(), attributes: {} };
relayHome.entities['light.luefter_keller'] = { device_id: 'd13', labels: [] };
relayHome.states['switch.kindersicherung'] = { state: 'on', last_changed: new Date(now - 500 * 60000).toISOString(), attributes: {} };
relayHome.entities['switch.kindersicherung'] = { device_id: 'd13', labels: [], entity_category: 'config' };
relayHome.devices.d13 = { area_id: 'keller', labels: ['lufter', 'steckdose'], name: 'Lüfter Wäschekeller' };
const relayTile = tile(card.buildHtml(relayHome, {}, now), 'Keller');
ok(/5 min<ha-icon icon="mdi:fan">/.test(relayTile), 'light with device label (one output) counts');
relayHome.entities['light.zweiter_kanal'] = { device_id: 'd13', labels: [] };
ok(!/mdi:fan/.test(tile(card.buildHtml(relayHome, {}, now), 'Keller')), 'device with two outputs: label has to be on the entity');
relayHome.entities['light.luefter_keller'].labels = ['lufter'];
ok(/5 min<ha-icon icon="mdi:fan">/.test(tile(card.buildHtml(relayHome, {}, now), 'Keller')), 'light with entity label counts');

const english = text(card.buildHtml(sampleData('en-GB', now), {}, now));
ok(english.includes('rooms are airing now') && english.includes('Biggest effect first'), 'texts en');
const french = text(card.buildHtml(sampleData('fr', now), {}, now));
ok(french.includes('rooms are airing now'), 'fr falls back to en');
ok(/1,0 g\/m³/.test(french), 'number format fr');

// Label names: a renamed label is found by its name
const renamedLabel = sampleData('de', now);
renamedLabel.devices.d6.labels = ['alter_name'];
ok(!text(card.buildHtml(renamedLabel, {}, now)).includes('Keller 62'), 'no basement without name list');
ok(text(card.buildHtml(renamedLabel, {}, now, { alter_name: 'kellerklima' })).includes('Keller 62'), 'label found by name');

// Second sensor in the area (wall sensor without temperature): device names and note
const twoSensors = sampleData('de', now);
twoSensors.states['sensor.wand_h'] = { state: '74', attributes: { device_class: 'humidity' } };
twoSensors.entities['sensor.wand_h'] = { device_id: 'd11', labels: ['wandklima'] };
twoSensors.devices.d11 = { area_id: 'kinder', labels: [], name: 'Wandsensor Kinderzimmer' };
const twoSensorsText = text(card.buildHtml(twoSensors, {}, now));
ok(twoSensorsText.includes('Sensor Kinderzimmer') && twoSensorsText.includes('Wandsensor Kinderzimmer'), 'two sensors in the area: device name');
ok(twoSensorsText.includes('Ohne Temperatur: Wandsensor Kinderzimmer'), 'missing temperature reported');

// Names are not read as HTML
const escapedName = sampleData('de', now);
escapedName.areas.bad.name = 'Bad <i>OG</i>';
const escapedHtml = card.buildHtml(escapedName, {}, now);
ok(!escapedHtml.includes('<i>') && escapedHtml.includes('Bad &lt;i&gt;OG&lt;/i&gt;'), 'name escaped');

// Limit raised: no room too humid any more
const calm = text(card.buildHtml(sampleData('de', now), { limit_room: 90, limit_bathroom: 90, limit_basement: 90, limit_wall: 90 }, now));
ok(calm.includes('Alles gut') && calm.includes('Kein Raum ist zu feucht'), 'all good');

// Graded header text
const slightlyDrier = text(card.buildHtml(withClosed('de', bathCover), { clearly_drier_above: 9 }, now));
ok(slightlyDrier.includes('etwas trockener'), 'slightly drier');
ok(text(bathToAir).includes('deutlich trockener'), 'clearly drier');

// Labels as comma separated text (YAML) instead of a list
ok(text(card.buildHtml(sampleData('de', now), { labels_bathroom: 'xyz, BADKLIMA' }, now)).includes('Bad OG'), 'labels as text');

// Humidity after airing: outside air (absolute) warmed to room temperature
const rankingHtml = card.buildHtml(sampleData('de', now), {}, now);
const afterModel = card.buildModel(sampleData('de', now), {}, now);
afterModel.ranking.forEach((room) => {
  const check = card.absoluteHumidity(room.temperature.celsius, room.humidityAfter);
  ok(Math.abs(check - afterModel.outdoor.absolute) < 1e-9 && room.humidityAfter < room.humidity, 'after airing: as much water as outside, ' + room.name);
});
ok(/class="gain s3" title="[^"]+">\d+ % → bis \d+ %</.test(rankingHtml), 'ranking: relative humidity now and after airing');
ok(/ g\/m³ \([−-]\d+,\d möglich\)/.test(text(rankingHtml)), 'ranking: possible drop in g/m³');
ok(/class="gain s3" title="[^"]+">\d+% → min\. \d+%</.test(card.buildHtml(sampleData('en', now), {}, now)), 'after airing en');
// Magnus: 20 °C, 50 % -> about 8.6 g/m³
ok(Math.abs(card.absoluteHumidity(20, 50) - 8.6) < 0.1, 'Magnus formula');

// Weather entity as outdoor value if no outdoor sensor carries the label
const weatherHome = sampleData('de', now);
weatherHome.devices.d3.labels = [];
ok(text(card.buildHtml(weatherHome, {}, now)).includes('Kein Feuchtesensor trägt das Außen-Label'), 'no outdoor sensor and no weather: note');
weatherHome.states['weather.forecast_home'] = { state: 'rainy', attributes: { temperature: 43, temperature_unit: '°F', humidity: 98 } };
const weatherHtml = card.buildHtml(weatherHome, {}, now), weatherText = text(weatherHtml);
ok(weatherText.includes('Referenz draußen (Wetter)') && /43 °F/.test(weatherText) && /7,\d g\/m³/.test(weatherText), 'weather entity picked automatically, °F converted');
ok(weatherHtml.includes('data-entity="weather.forecast_home"'), 'tapping the reference opens the weather entity');
ok(!weatherText.includes('Kein Feuchtesensor trägt das Außen-Label'), 'no note with weather');
ok(text(card.buildHtml(weatherHome, { weather_entity: 'weather.gibts_nicht' }, now)).includes('Kein Feuchtesensor trägt das Außen-Label'), 'configured weather entity missing: no silent replacement');
ok(!text(card.buildHtml(sampleData('de', now), {}, now)).includes('(Wetter)'), 'outdoor sensor takes precedence');

// Window open, but more humid outside: close the window
const humidOutside = sampleData('de', now);
humidOutside.states['sensor.out_t'].state = '25';
humidOutside.states['sensor.out_h'].state = '90';
const humidOutsideHtml = card.buildHtml(humidOutside, {}, now);
ok(/class="win close">4 min<ha-icon icon="mdi:window-open-variant"/.test(tile(humidOutsideHtml, 'Kinderzimmer')), 'window red when more humid outside');
ok(text(humidOutsideHtml).includes('Fenster schließen') && text(humidOutsideHtml).includes('Schließen: draußen feuchter'), 'note close windows');
ok(humidOutsideHtml.includes('data-entity="binary_sensor.fenster_kinder"'), 'line opens the window contact');
ok(!/class="win close"/.test(tile(humidOutsideHtml, 'Schlafzimmer')) && !html.includes('closepanel') && !html.includes('win close'), 'no open window or drier outside: nothing');

// Window open, heating on: only a note, the icon stays
const heatingHome = sampleData('de', now);
heatingHome.states['climate.kinder'] = { state: 'heat', attributes: { hvac_action: 'heating' } };
heatingHome.entities['climate.kinder'] = { device_id: 'd14', labels: [] };
heatingHome.devices.d14 = { area_id: 'kinder', labels: [], name: 'Thermostat' };
const heatingHtml = card.buildHtml(heatingHome, {}, now);
ok(/class="win">4 min/.test(tile(heatingHtml, 'Kinderzimmer')) && !heatingHtml.includes('win close') && !heatingHtml.includes('closepanel'), 'heating: window icon not red, no panel');
ok(/4 min<ha-icon icon="mdi:window-open-variant"><\/ha-icon><\/span><span class="win heat"[^>]*><ha-icon icon="mdi:radiator">/.test(tile(heatingHtml, 'Kinderzimmer')), 'radiator icon next to the window');
ok((heatingHtml.match(/mdi:radiator/g) || []).length === 2 && (heatingHtml.match(/class="note">Heizung läuft</g) || []).length === 1, 'icon on tile and ranking, text only in the ranking');
ok(!/mdi:radiator/.test(tile(heatingHtml, 'Bad OG')), 'only in the area with the thermostat');
heatingHome.states['climate.kinder'].attributes.hvac_action = 'idle';
ok(!card.buildHtml(heatingHome, {}, now).includes('mdi:radiator'), 'idle thermostat does not count');
heatingHome.states['climate.kinder'].attributes = {};
ok(card.buildHtml(heatingHome, {}, now).includes('mdi:radiator'), 'without hvac_action: mode heat counts');
const heatingEnglish = text(card.buildHtml(Object.assign(heatingHome, { locale: { language: 'en' } }), {}, now));
ok(heatingEnglish.includes('Heating is on'), 'text en heating');
ok(text(card.buildHtml(Object.assign(humidOutside, { locale: { language: 'en' } }), {}, now)).includes('Close: more humid outside'), 'text en close');

// Trend arrow: humidity now compared with 60 minutes ago
const past = { 'sensor.bad_h': 70, 'sensor.kueche_h': 60, 'sensor.wohn_h': 51 };
const trendHtml = card.buildHtml(sampleData('de', now), {}, now, null, past);
ok(/<span class="trend" title="\+7 Punkte in 60 min">↑<\/span>/.test(tile(trendHtml, 'Bad OG')), 'arrow up from 3 points');
ok(/title="−5 Punkte in 60 min">↓</.test(tile(trendHtml, 'Küche')), 'arrow down');
ok(!/class="trend"/.test(tile(trendHtml, 'Wohnzimmer')) && !/class="trend"/.test(tile(trendHtml, 'Keller')), 'small change or no history: no arrow');
ok(/innen 77 %<span class="trend"[^>]*>↑/.test(trendHtml), 'arrow in the ranking too');
ok(text(trendHtml).includes('in den letzten 60 Minuten um mindestens 3 Punkte'), 'rules text trend');
const trendOff = card.buildHtml(sampleData('de', now), { trend_threshold: 0 }, now, null, past);
ok(!trendOff.includes('class="trend"') && !text(trendOff).includes('letzten 60 Minuten'), 'trend_threshold 0 = off');
ok(!card.buildHtml(sampleData('de', now), { trend_threshold: 8 }, now, null, past).includes('class="trend"'), 'threshold 8: no arrow');
ok(text(card.buildHtml(sampleData('en', now), {}, now, null, past)).includes('risen or fallen by at least 3 points'), 'rules text trend en');

// Cooker hood: a threshold helper (binary_sensor) says whether the fan is running
const hoodHome = sampleData('de', now);
hoodHome.devices.hood = { area_id: 'keller', labels: [], name: 'Dunstabzug' };
hoodHome.states['switch.hood'] = { state: 'on', last_changed: new Date(now - 50 * 60000).toISOString(), attributes: {} };
hoodHome.entities['switch.hood'] = { device_id: 'hood', labels: [] };
hoodHome.states['binary_sensor.hood_fan'] = { state: 'on', last_changed: new Date(now - 6 * 60000).toISOString(), attributes: {} };
hoodHome.entities['binary_sensor.hood_fan'] = { device_id: 'hood', labels: ['lufter'] };
const hoodTile = () => tile(card.buildHtml(hoodHome, {}, now), 'Keller');
ok(/6 min<ha-icon icon="mdi:fan">/.test(hoodTile()), 'binary_sensor with fan label: runtime of the helper, not of the switch');
ok(!/mdi:window-open/.test(hoodTile()), 'binary_sensor with fan label is not a window');
ok(card.buildModel(hoodHome, {}, now).watched.includes('binary_sensor.hood_fan'), 'watched: fan helper');
hoodHome.states['binary_sensor.hood_fan'].state = 'off';
ok(!/mdi:fan/.test(hoodTile()), 'only the light of the hood is on: no fan');
hoodHome.states['binary_sensor.hood_fan'].state = 'on';
hoodHome.entities['binary_sensor.hood_fan'] = { labels: ['lufter'], area_id: 'keller' };
ok(/6 min<ha-icon icon="mdi:fan">/.test(hoodTile()), 'fan helper without device: area of the entity');
hoodHome.entities['binary_sensor.hood_fan'] = { device_id: 'hood', labels: [] };
hoodHome.entities['switch.hood'] = { device_id: 'hood', labels: [], entity_category: 'config' };
hoodHome.devices.hood.labels = ['lufter'];
ok(!/mdi:fan/.test(hoodTile()), 'binary_sensor with the label only on the device does not count');

// Hardly drier outside, or more humid: airing is pointless. Limit: half the minimum difference
const pointless = /note pointless|class="shut"/;
const mildHome = sampleData('de', now);
const cellarAt = (difference, config) => {
  const outside = card.buildModel(mildHome, {}, now).outdoor.absolute;
  const cellar = card.buildModel(mildHome, {}, now).rooms.find((room) => room.name === 'Keller');
  mildHome.states['sensor.keller_h'].state = String(cellar.humidity * (outside + difference) / cellar.absolute);
  return card.buildHtml(mildHome, config || {}, now);
};
ok(/class="note pointless">Lüften bringt nichts</.test(tile(cellarAt(-0.3), 'Keller')) && /class="shut"/.test(tile(cellarAt(-0.3), 'Keller')), 'more humid outside: note and icon in the tile');
ok(pointless.test(tile(cellarAt(0.45), 'Keller')), 'less than half the minimum difference: note');
ok(!pointless.test(tile(cellarAt(0.55), 'Keller')), 'more than half the minimum difference: no note');
ok(pointless.test(tile(cellarAt(0.55, { min_difference: 2 }), 'Keller')), 'the limit follows the minimum difference');
ok(text(cellarAt(0.55, { min_difference: 2 })).includes('nicht einmal 1,0 g/m³'), 'rules text names half the minimum difference');
ok((cellarAt(0.1).match(/class="note pointless"/g) || []).length === 1, 'only this room gets the note');
ok(/class="shut"/.test(card.buildHtml(mildHome, { compact: true }, now)), 'compact view: icon');
const childAt = (difference) => {
  const home = sampleData('de', now);
  const model = card.buildModel(home, {}, now);
  const child = model.rooms.find((room) => room.name === 'Kinderzimmer');
  home.states['sensor.kinder_h'].state = String(child.humidity * (model.outdoor.absolute + difference) / child.absolute);
  return tile(card.buildHtml(home, {}, now), 'Kinderzimmer');
};
ok(/Schließen: draußen feuchter/.test(childAt(-0.3)) && !pointless.test(childAt(-0.3)), 'window open, more humid outside: only the request to close it');
ok(!/Schließen/.test(childAt(0.2)) && !pointless.test(childAt(0.2)), 'window open, nearly aired out: neither note nor request to close');
const muggyHome = sampleData('de', now);
Object.keys(muggyHome.states).filter((id) => /_h$/.test(id) && id !== 'sensor.out_h').forEach((id) => { muggyHome.states[id].state = '20'; });
const muggyHtml = card.buildHtml(muggyHome, {}, now);
ok(muggyHtml.includes('Lüften bringt gerade nichts') && !pointless.test(muggyHtml), 'pointless in all rooms: said once');
ok(/class="shut"/.test(card.buildHtml(muggyHome, { compact: true }, now)), 'compact view has no text, so the icons stay');
muggyHome.states['sensor.out_h'].state = 'unavailable';
ok(!/note pointless|class="shut"|bringt gerade nichts/.test(card.buildHtml(muggyHome, {}, now)), 'no outdoor value, no note');

// Dehumidifier on a smart plug (label on the device, one output)
const plugHome = sampleData('de', now);
plugHome.states['switch.entfeuchter'] = { state: 'on', last_changed: new Date(now - 90 * 60000).toISOString(), attributes: {} };
plugHome.entities['switch.entfeuchter'] = { device_id: 'd15', labels: [] };
plugHome.devices.d15 = { area_id: 'keller', labels: ['entfeuchter'], name: 'Steckdose Entfeuchter' };
ok(/<ha-icon icon="mdi:air-humidifier">/.test(tile(card.buildHtml(plugHome, {}, now), 'Keller')), 'dehumidifier without power sensor: on counts');
ok(!/mdi:fan/.test(tile(card.buildHtml(plugHome, {}, now), 'Keller')), 'dehumidifier is not a fan');
plugHome.states['sensor.entfeuchter_w'] = { state: '25', attributes: { device_class: 'power', unit_of_measurement: 'W' } };
plugHome.entities['sensor.entfeuchter_w'] = { device_id: 'd15', labels: [] };
ok(!/mdi:air-humidifier/.test(card.buildHtml(plugHome, {}, now)), 'plug on, but below 30 W (display): not running');
plugHome.states['sensor.entfeuchter_w'].state = '230';
ok(/mdi:air-humidifier/.test(tile(card.buildHtml(plugHome, {}, now), 'Keller')), 'from 30 W: running');
plugHome.states['switch.entfeuchter'].state = 'off';
ok(!/mdi:air-humidifier/.test(card.buildHtml(plugHome, {}, now)), 'plug off: no icon');
// humidifier.* with action
const humidifierHome = sampleData('de', now);
humidifierHome.states['humidifier.keller'] = { state: 'on', attributes: { device_class: 'dehumidifier', action: 'idle' } };
humidifierHome.entities['humidifier.keller'] = { device_id: 'd16', labels: [] };
humidifierHome.devices.d16 = { area_id: 'keller', labels: ['dehumidifier'], name: 'Entfeuchter' };
ok(!/mdi:air-humidifier/.test(card.buildHtml(humidifierHome, {}, now)), 'idle humidifier: no icon');
humidifierHome.states['humidifier.keller'].attributes.action = 'drying';
ok(/mdi:air-humidifier/.test(tile(card.buildHtml(humidifierHome, {}, now), 'Keller')), 'drying humidifier: icon');
ok(!card.buildHtml(humidifierHome, { labels_dehumidifier: [] }, now).includes('mdi:air-humidifier'), 'no dehumidifier label, no icon');

// Airing time by outdoor temperature (example: 6 °C outside -> 10 min)
ok(text(bathToAir).includes('10 Minuten Stoßlüften') && htmlText.includes('ab 10 Minuten wird es orange (je nach Außentemperatur)'), 'airing time automatic: 6 °C -> 10 min');
const coldHome = sampleData('de', now); coldHome.states['sensor.out_t'].state = '-3';
const coldHtml = card.buildHtml(coldHome, {}, now);
ok(text(card.buildHtml(allClosed(coldHome), {}, now)).includes('5 Minuten Stoßlüften') && /class="win">4 min/.test(tile(coldHtml, 'Kinderzimmer')) && /class="win long">24 min/.test(tile(coldHtml, 'Bad OG')), 'frost: 5 min');
const warmHome = sampleData('de', now); warmHome.states['sensor.out_t'].state = '18'; warmHome.states['sensor.out_h'].state = '40';
const warmHtml = card.buildHtml(warmHome, {}, now);
ok(text(card.buildHtml(allClosed(warmHome), {}, now)).includes('25 Minuten Stoßlüften') && /class="win">24 min/.test(tile(warmHtml, 'Bad OG')), 'summer: 25 min, 24 min not orange yet');
const fixedTime = text(card.buildHtml(allClosed(coldHome), { airing_enough_minutes: 12 }, now));
ok(fixedTime.includes('12 Minuten Stoßlüften') && !fixedTime.includes('je nach Außentemperatur'), 'fixed airing time takes precedence');
ok(text(card.buildHtml(withClosed('en', bathCover), {}, now)).includes('10 minutes with the windows wide open'), 'airing time en');

// Still urgent after the airing time: orange only after twice the time
const showerHome = (minutes, humidity) => {
  const home = sampleData('de', now);
  home.states['cover.dachfenster'].last_changed = new Date(now - minutes * 60000).toISOString();
  home.states['sensor.bad_h'].state = String(humidity);
  return home;
};
const bathWindow = (minutes, humidity, config) => (/class="win( long| close)?">\d+ min<ha-icon icon="mdi:window/.exec(tile(card.buildHtml(showerHome(minutes, humidity), config || {}, now), 'Bad OG')) || [])[1];
ok(bathWindow(9, 88) === undefined && bathWindow(10, 88) === undefined && bathWindow(19, 88) === undefined && bathWindow(20, 88) === ' long', 'urgent: orange from 20 instead of 10 min');
ok(bathWindow(9, 74) === undefined && bathWindow(10, 74) === ' long', 'too humid, but not urgent: orange from 10 min');
ok(bathWindow(12, 88, { longer_if_urgent: false }) === ' long', 'longer_if_urgent false = off');
ok(bathWindow(12, 88, { airing_enough_minutes: 10 }) === ' long', 'a fixed airing time is not doubled');
const coldShower = showerHome(12, 88); coldShower.states['sensor.bad_t'].state = '15';
ok(/win close">12 min/.test(tile(card.buildHtml(coldShower, {}, now), 'Bad OG')), 'urgent, but cooling down: red after the normal airing time');
ok(htmlText.includes('in einem dringenden Raum erst ab 20.') && !text(card.buildHtml(sampleData('de', now), { longer_if_urgent: false }, now)).includes('in einem dringenden Raum'), 'rules text twice the airing time');
ok(text(card.buildHtml(sampleData('en', now), {}, now)).includes('in an urgent room only after 20.'), 'rules text twice the airing time en');
ok(card.mergeEditorValue({}, { longer_if_urgent: false }).longer_if_urgent === false && !('longer_if_urgent' in card.mergeEditorValue({}, { longer_if_urgent: true })), 'editor: switch off is saved, on is the default');

// Room cools down: window open longer than the airing time and below 16 °C
const coolingHome = sampleData('de', now);
coolingHome.states['sensor.bad_t'].state = '15';
const coolingHtml = card.buildHtml(coolingHome, {}, now);
ok(/class="win close">24 min/.test(tile(coolingHtml, 'Bad OG')) && tile(coolingHtml, 'Bad OG').includes('Schließen: kühlt aus'), 'bathroom open 24 min, 15 °C: red, cooling down');
ok(/<span class="cold">15 °C<\/span>/.test(tile(coolingHtml, 'Bad OG')), 'temperature red');
ok(text(coolingHtml).includes('kühlt aus (15 °C)') && coolingHtml.includes('closepanel'), 'panel with temperature');
coolingHome.states['sensor.kinder_t'].state = '14';
ok(!/win close/.test(tile(card.buildHtml(coolingHome, {}, now), 'Kinderzimmer')), 'short airing (4 min) below 16 °C: no warning');
ok(!card.buildHtml(coolingHome, { cool_below: 0 }, now).includes('closepanel'), 'cool_below 0 = off');
ok(!card.buildHtml(coolingHome, { cool_below: 14 }, now).includes('kühlt aus ('), 'limit 14: 15 °C is warm enough');
ok(text(coolingHtml).includes('oder der Raum ist nach der Lüftdauer unter 16 °C abgekühlt'), 'rules text cooling down');
const bothReasons = sampleData('de', now); bothReasons.states['sensor.bad_t'].state = '15'; bothReasons.states['sensor.out_t'].state = '25'; bothReasons.states['sensor.out_h'].state = '90';
ok(text(card.buildHtml(bothReasons, { airing_enough_minutes: 10 }, now)).includes('draußen feuchter, kühlt aus (15 °C)'), 'both reasons in the panel');
ok(text(card.buildHtml(Object.assign(coolingHome, { locale: { language: 'en' } }), {}, now)).includes('Close: cooling down'), 'text en cooling down');

// Summer: clearly warmer outside than in the rooms to air
const summerHome = sampleData('de', now);
summerHome.states['sensor.out_t'].state = '28'; summerHome.states['sensor.out_h'].state = '30';
const summerText = text(card.buildHtml(summerHome, {}, now));
ok(/Draußen ist es aber \d+ °C wärmer als drinnen: Lüften heizt die Räume auf, besser morgens oder abends\./.test(summerText), 'summer note');
ok(!text(card.buildHtml(summerHome, { warmer_outside_above: 0 }, now)).includes('wärmer als drinnen'), 'warmer_outside_above 0 = off');
ok(!htmlText.includes('wärmer als drinnen'), 'winter: no summer note');
summerHome.states['sensor.out_t'].state = '82'; summerHome.states['sensor.out_t'].attributes.unit_of_measurement = '°F';
ok(/aber \d+ °F wärmer/.test(text(card.buildHtml(summerHome, {}, now))), 'summer note in °F');
const summerEnglish = sampleData('en', now); summerEnglish.states['sensor.out_t'].state = '28'; summerEnglish.states['sensor.out_h'].state = '30';
ok(/But it is \d+ °C warmer outside than inside/.test(text(card.buildHtml(summerEnglish, {}, now))), 'summer note en');

// Rules text can be folded
ok(/<details class="rules"><summary>So entscheidet die Karte<\/summary><div class="rule">Lüften lohnt ab/.test(html), 'rules text folded with heading');
ok(text(card.buildHtml(sampleData('en', now), {}, now)).includes('How the card decides'), 'heading en');
ok((html.match(/<details class="rules/g) || []).length === 2 && html.includes('<details class="rules aside">'), 'rules text also in the left column (tablet)');

// A wall sensor does not trigger "cooling down" (it sits on the cold outer wall)
const wallHome = sampleData('de', now);
wallHome.states['sensor.wand_h'] = { state: '66', attributes: { device_class: 'humidity' } };
wallHome.states['sensor.wand_t'] = { state: '15', attributes: { device_class: 'temperature', unit_of_measurement: '°C' } };
wallHome.entities['sensor.wand_h'] = { device_id: 'd11', labels: [] };
wallHome.entities['sensor.wand_t'] = { device_id: 'd11', labels: [] };
wallHome.devices.d11 = { area_id: 'bad', labels: ['wandklima'], name: 'Sensor Bad Wand' };
const wallHtml = card.buildHtml(wallHome, {}, now);
ok(!wallHtml.includes('closepanel') && !/kühlt aus/.test(tile(wallHtml, 'Sensor Bad Wand')), 'wall sensor at 15 °C with open window: not cooling down');

// Title and house can be switched off
const untitled = card.buildHtml(sampleData('de', now), { show_title: false, show_subtitle: false, title: 'Mein Haus' }, now);
ok(html.includes('class="title"') && !untitled.includes('class="title"') && !untitled.includes('class="subtitle"') && untitled.includes('head untitled') && !untitled.includes('Mein Haus'), 'title: on by default, title and subtitle can both be hidden');
ok(untitled.includes('class="outside"'), 'title off: the outdoor reference stays');
const untitledCompact = card.buildHtml(sampleData('de', now), { compact: true, show_title: false, title: 'Mein Haus' }, now);
ok(!untitledCompact.includes('Mein Haus') && untitledCompact.includes('class="cpill'), 'compact: title off, the pill stays');
ok(card.mergeEditorValue({}, { show_title: false }).show_title === false && !('show_title' in card.mergeEditorValue({}, { show_title: true })), 'editor: title off is saved, on is the default');
const noSubtitle = card.buildHtml(sampleData('de', now), { show_subtitle: false, title: 'Mein Haus' }, now);
ok(html.includes('class="subtitle"') && noSubtitle.includes('Mein Haus') && !noSubtitle.includes('class="subtitle"'), 'subtitle: on by default, show_subtitle false hides only the subtitle');
const onlySubtitle = card.buildHtml(sampleData('de', now), { show_title: false, subtitle: 'Fenster <auf>?' }, now);
ok(onlySubtitle.includes('class="subtitle">Fenster &lt;auf&gt;?<') && !onlySubtitle.includes('class="title"') && !onlySubtitle.includes('untitled') && !onlySubtitle.includes('Welche Zimmer'), 'subtitle: own text, escaped, also without the title');
ok(html.includes('Welche Zimmer') && card.buildHtml(sampleData('de', now), { subtitle: '' }, now) === card.buildHtml(sampleData('de', now), {}, now), 'subtitle: empty means automatic');
ok(card.mergeEditorValue({}, { subtitle: 'Hallo' }).subtitle === 'Hallo' && !('subtitle' in card.mergeEditorValue({ subtitle: 'Hallo' }, { subtitle: '' })), 'editor: own subtitle is saved, an empty one is removed');
ok(card.mergeEditorValue({}, { show_subtitle: false }).show_subtitle === false && !('show_subtitle' in card.mergeEditorValue({}, { show_subtitle: true })), 'editor: subtitle off is saved, on is the default');
const lookSection = (lang) => card.editorSchema(card.EDITOR_TEXT[lang])[0];
['de', 'en'].forEach((lang) => ok(lookSection(lang).name === 'sec_look' && lookSection(lang).expanded === true && lookSection(lang).flatten === true && card.editorSchema(card.EDITOR_TEXT[lang]).slice(1).every((entry) => entry.expanded === false), 'editor: the look comes first and is the only open section (' + lang + ')'));
['de', 'en'].forEach((lang) => ok(lookSection(lang).schema.some((entry) => entry.name === 'show_subtitle') && card.EDITOR_TEXT[lang].show_subtitle, 'editor: switch for the subtitle (' + lang + ')'));
const withHouse = (house, extra) => card.buildHtml(sampleData('de', now), Object.assign({ house: house }, extra), now);
ok(html.includes('class="roof"') && html.includes('class="frame roofed outlined"'), 'house: roof and walls by default');
ok(withHouse('roof').includes('class="roof"') && withHouse('roof').includes('class="frame roofed"') && !withHouse('roof').includes('outlined'), 'house: roof only, without walls');
ok(!withHouse('none').includes('class="roof"') && withHouse('none').includes('class="frame"'), 'house: none hides roof and walls');
ok(withHouse('castle') === withHouse('full'), 'house: unknown value counts as the default');
ok(card.mergeEditorValue({}, { house: 'roof' }).house === 'roof' && card.mergeEditorValue({}, { house: 'full' }).house === 'full' && !('house' in card.mergeEditorValue({}, { house: 'auto' })), 'editor: roof only and roof and walls are saved, automatic is the default');
['de', 'en'].forEach((lang) => {
  const field = lookSection(lang).schema.find((entry) => entry.name === 'house');
  ok(field.selector.select.options.length === 4 && field.selector.select.options.every((option) => option.label), 'editor: all house options have a label (' + lang + ')');
});

// Automatic: a house has several floors, a flat one or none, or there is just one room
const homeWith = (areaIds, floorId) => {
  const home = sampleData('de', now);
  Object.values(home.areas).forEach((area) => { area.floor_id = floorId || null; });
  const drop = (entry, areaId) => { if (areaId && !areaIds.includes(areaId) && areaId !== 'garten') entry.labels = []; };
  Object.values(home.devices).forEach((device) => drop(device, device.area_id));
  Object.values(home.entities).forEach((entity) => drop(entity, entity.area_id || (home.devices[entity.device_id] || {}).area_id));
  return home;
};
const flatHome = homeWith(['kinder', 'bad', 'wohn', 'kueche']);
const flat = card.buildHtml(flatHome, {}, now);
ok(card.buildModel(flatHome, {}, now).rooms.length === 4, 'flat: four rooms in the sample');
ok(flat.includes('class="frame outlined walls unnamed"') && !flat.includes('class="roof"'), 'flat: walls without a roof');
ok(flat.includes('Die Räume') && !flat.includes('Querschnitt') && !flat.includes('Ohne Etage'), 'flat: heading without a house, no floor name');
ok(flat.includes('panel ranking') && flat.includes('Welche Zimmer haben eine zu hohe Luftfeuchtigkeit?') && !flat.includes('class="goal"'), 'flat: ranking and subtitle stay');
const anyFloor = Object.keys(sampleData('de', now).floors)[0];
const oneFloor = card.buildHtml(homeWith(['kinder', 'bad', 'wohn', 'kueche'], anyFloor), {}, now);
ok(oneFloor === flat, 'flat: one floor looks the same as no floor');
const bungalow = card.buildHtml(flatHome, { house: 'full' }, now);
ok(bungalow.includes('class="roof"') && bungalow.includes('class="frame roofed outlined unnamed"') && bungalow.includes('Querschnitt'), 'bungalow: roof and heading from the setting');
const oneRoomHome = homeWith(['bad']);
const oneRoom = card.buildHtml(oneRoomHome, {}, now);
ok(card.buildModel(oneRoomHome, {}, now).rooms.length === 1 && oneRoom.includes('class="frame unnamed"') && !oneRoom.includes('class="roof"'), 'one room: no frame');
ok(!oneRoom.includes('panel ranking') && /class="goal">.*→ bis/.test(oneRoom), 'one room: no ranking, the tile shows what airing can achieve');
ok(oneRoom.includes('Lohnt sich Lüften gerade?') && !oneRoom.includes('Die Räume') && !oneRoom.includes('Querschnitt'), 'one room: own subtitle, no heading');
const flatCompact = card.buildHtml(flatHome, { compact: true }, now);
ok(flatCompact.includes('frame outlined walls unnamed') && !flatCompact.includes('class="caps"') && !flatCompact.includes('class="roof"'), 'flat compact: walls, no floor name');
const mixedHome = sampleData('de', now);
mixedHome.areas.wohn.floor_id = null;
ok(card.buildHtml(mixedHome, {}, now).includes('Ohne Etage'), 'house: a room without a floor is still pointed out');
ok(html.includes('Querschnitt') && !html.includes('unnamed') && !html.includes('class="goal"'), 'house: unchanged with several floors');
ok(card.buildHtml({ locale: { language: 'de' }, states: {}, entities: {}, devices: {}, areas: {}, floors: {} }, {}, now).includes('class="hint"'), 'no rooms: the hint still appears');

// CO₂: limits and assignment to the rooms
const co2Home = (value, device, area) => {
  const h = sampleData('de', now);
  h.states['sensor.co2'] = { state: String(value), attributes: { device_class: 'carbon_dioxide', unit_of_measurement: 'ppm' } };
  h.entities['sensor.co2'] = { device_id: device || null, area_id: area || null, labels: [] };
  return h;
};
const co2Rooms = (home, config) => card.buildModel(home, config || {}, now).rooms.filter((room) => room.co2);
const co2Level = (value, config, area) => co2Rooms(co2Home(value, null, area || 'wohn'), config)[0].co2.level;
ok(co2Rooms(sampleData('de', now)).length === 0, 'co2: no sensor, no value');
ok(co2Rooms(co2Home(1450, null, 'wohn')).map((room) => room.name + room.co2.value).join() === 'Wohnzimmer1450', 'co2: sensor counts for its area without a label');
ok([999, 1000, 1999, 2000].map((value) => co2Level(value)).join() === '0,2,2,3', 'co2: default limits 1000 and 2000 ppm');
ok([700, 1200].map((value) => co2Level(value, { co2_above: 700, co2_urgent_above: 1200 })).join() === '2,3', 'co2: own limits');
ok(co2Level(900) === 0 && co2Level(900, {}, 'kinder') === 2 && co2Level(799, {}, 'kinder') === 0, 'co2: with the window open, airing goes on down to 800 ppm');
ok(co2Level(750, { co2_above: 700, co2_enough_below: 900 }, 'kinder') === 2 && co2Level(650, { co2_above: 700, co2_enough_below: 900 }, 'kinder') === 0, 'co2: the lower limit never exceeds the upper one');
ok(co2Rooms(co2Home(3000, null, 'wohn'), { co2_above: 0 }).length === 0, 'co2: 0 switches it off');
ok(co2Rooms(co2Home('unavailable', null, 'wohn')).length === 0 && co2Rooms(co2Home(3000, null, 'garten')).length === 0, 'co2: no value or area without a tile is ignored');
ok(card.buildModel(co2Home('unavailable', null, 'wohn'), {}, now).watched.includes('sensor.co2'), 'co2: sensor is watched even without a value');
const twoTiles = co2Home(1450, null, 'wohn');
twoTiles.states = Object.assign({ 'sensor.wand_h': { state: '60', attributes: { device_class: 'humidity' } } }, twoTiles.states);
twoTiles.entities['sensor.wand_h'] = { area_id: 'wohn', labels: ['wandklima'] };
ok(co2Rooms(twoTiles).map((room) => room.id).join() === 'sensor.wohn_h', 'co2: room sensor before wall sensor');

// A room with only a CO₂ sensor: needs a climate label, no humidity sensor
const co2Only = (value, options) => {
  const o = options || {};
  const home = co2Home(value, o.device ? 'dco2' : null, o.area === undefined ? 'garten' : o.area);
  home.entities['sensor.co2'].labels = o.labels || ['raumklima'];
  if (o.device) {
    home.devices.dco2 = { area_id: 'garten', labels: [], name: 'CO₂-Sensor' };
    home.states['sensor.co2_t'] = { state: String(o.device), attributes: { device_class: 'temperature', unit_of_measurement: '°C' } };
    home.entities['sensor.co2_t'] = { device_id: 'dco2', labels: [] };
  }
  return home;
};
const co2OnlyRooms = (home, config) => card.buildModel(home, config || {}, now).rooms.filter((room) => room.isCo2Only);
const gardenName = sampleData('de', now).areas.garten.name;
ok(co2OnlyRooms(co2Only(1450)).map((room) => room.name + room.level).join() === gardenName + '2', 'co2 only: a labelled sensor makes its own room');
ok(co2OnlyRooms(co2Only(1450, { labels: [] })).length === 0 && co2OnlyRooms(co2Only(1450, { labels: ['wandklima'] })).length === 0, 'co2 only: no tile without a room label');
ok(co2OnlyRooms(co2Only(1450, { area: 'wohn' })).length === 0 && co2Rooms(co2Only(1450, { area: 'wohn' })).length === 1, 'co2 only: a humidity sensor in the area keeps its tile, no second one');
ok(co2OnlyRooms(co2Only(1450), { co2_above: 0 }).length === 0, 'co2 only: 0 switches it off');
ok([700, 1450, 2300].map((value) => co2OnlyRooms(co2Only(value))[0].level).join() === '0,2,3', 'co2 only: same limits');
const secondCo2 = co2Only(900);
secondCo2.states['sensor.co2b'] = { state: '1700', attributes: { device_class: 'carbon_dioxide' } };
secondCo2.entities['sensor.co2b'] = { area_id: 'garten', labels: ['raumklima'] };
ok(co2OnlyRooms(secondCo2).length === 1 && co2OnlyRooms(secondCo2)[0].co2.value === 1700, 'co2 only: two sensors in one area share a tile, the highest value counts');
const co2OnlyTile = (home) => tile(card.buildHtml(home, {}, now), gardenName);
ok(co2OnlyTile(co2Only(700)).includes('700<span class="ppm">') && !/%|g\/m³|–|NaN|bringt nichts/.test(co2OnlyTile(co2Only(700))), 'co2 only: a good value is the big number, no empty humidity');
ok(co2OnlyTile(co2Only(700, { device: 21 })).includes('21 °C'), 'co2 only: temperature from the same device');
ok(co2OnlyTile(co2Only('unavailable')).includes('–<span class="ppm">'), 'co2 only: a dash without a value');
const co2OnlyHtml = card.buildHtml(co2Only(1450), {}, now);
ok(co2OnlyHtml.includes('CO₂ 1450 → &lt; 800') && !co2OnlyHtml.includes('NaN') && !/Ohne Temperatur/.test(co2OnlyHtml), 'co2 only: in the ranking, no complaint about the temperature');
ok(!card.buildHtml(co2Only(1450), { compact: true }, now).includes('NaN') && card.buildHtml(co2Only(1450), { compact: true }, now).includes('1450<span class="ppm">'), 'co2 only: compact view');
const noArea = co2OnlyRooms(co2Only(1450, { area: null }));
ok(noArea.length === 1 && noArea[0].co2.value === 1450 && /Ohne Bereich/.test(card.buildHtml(co2Only(1450, { area: null }), {}, now)), 'co2 only: without an area it is shown and pointed out');
// Humidity and CO₂ in one labelled device that has no area yet
const combined = co2Only(1450, { area: null, labels: [] });
combined.devices.dcombi = { area_id: null, labels: ['raumklima'], name: 'Combi' };
combined.entities['sensor.co2'].device_id = 'dcombi';
combined.states['sensor.combi_h'] = { state: '50', attributes: { device_class: 'humidity' } };
combined.entities['sensor.combi_h'] = { device_id: 'dcombi', labels: [] };
const combinedRooms = () => card.buildModel(combined, {}, now).rooms.filter((room) => room.name === 'Combi');
ok(combinedRooms().length === 1 && !combinedRooms()[0].isCo2Only && combinedRooms()[0].co2.value === 1450, 'co2: a combined sensor without an area keeps one tile with both values');
combined.states['sensor.other_co2'] = { state: '2500', attributes: { device_class: 'carbon_dioxide' } };
combined.entities['sensor.other_co2'] = { area_id: null, labels: ['raumklima'] };
ok(combinedRooms()[0].co2.value === 1450 && co2OnlyRooms(combined).length === 1, 'co2: without an area, sensors of different devices stay apart');
const justCo2 = co2Only(1450);
Object.values(justCo2.devices).forEach((device) => { if (!device.labels.includes('aussenklima')) device.labels = []; });
Object.entries(justCo2.entities).forEach(([id, entity]) => { if (id !== 'sensor.co2') entity.labels = []; });
ok(card.buildModel(justCo2, {}, now).rooms.length === 1 && card.buildHtml(justCo2, {}, now).includes('Lohnt sich Lüften gerade?') && !card.buildHtml(justCo2, {}, now).includes('NaN'), 'co2 only: works as the only room');

// CO₂ in the card: good value small, too much CO₂ is the big number and comes first
const co2Html = (value, area, config) => card.buildHtml(co2Home(value, null, area), config || {}, now);
const goodAir = co2Html(780, 'wohn');
ok(/<div class="tval withco2">52<.*class="airq"[^>]*data-entity="sensor\.co2">780 ppm</.test(tile(goodAir, 'Wohnzimmer')), 'co2: good value next to the humidity');
const besideHouse = (h) => text(h.slice(h.indexOf('class="hero'), h.indexOf('class="floors')).replace(/<details[^]*?<\/details>/g, ''));
ok(besideHouse(goodAir) === besideHouse(html), 'co2: a good value changes neither header nor ranking');
const badAir = co2Html(1450, 'wohn');
ok(/^<div class="tname">Wohnzimmer<\/div>\s*<div class="tval">1450</.test(tile(badAir, 'Wohnzimmer')) && /52 % · 9,\d g\/m³ · 21 °C/.test(text(tile(badAir, 'Wohnzimmer')).replace(/\s+/g, ' ')), 'co2: big number, both humidities together below');
ok(badAir.includes('class="tile s2 byco2" data-entity="sensor.co2"') && co2Html(2150, 'wohn').includes('class="tile s3 byco2"'), 'co2: colour by level, tap shows its history');
ok(/1\. Wohnzimmer CO₂ 1450 → &lt; 800 .*2\. Bad OG/.test(text(badAir)) && badAir.includes('Blaue Marke = Wert draußen'), 'co2: first in the ranking, before humidity');
ok(/^1 Raum jetzt lüften 2 weitere lüften schon\. Zu viel CO₂: Wohnzimmer\. 10 Minuten Stoßlüften helfen am meisten\. /.test(hero(badAir)), 'co2: named in the header, no word about drier air');
ok(/Davon 1 dringend\./.test(hero(co2Html(2150, 'wohn'))), 'co2: urgent counted');
ok(/Zu viel CO₂: Wohnzimmer\. Draußen ist die Luft deutlich trockener/.test(hero(card.buildHtml((() => { const h = co2Home(1450, null, 'wohn'); h.states[bathCover].state = 'closed'; return h; })(), {}, now))), 'co2: together with humidity in another room');
const co2HumidOutside = (value, area) => { const h = co2Home(value, null, area); h.states['sensor.out_t'].state = '24'; h.states['sensor.out_h'].state = '90'; return h; };
const co2Room = (home) => card.buildModel(home, {}, now).rooms.find((room) => room.co2);
ok(co2Room(co2HumidOutside(1450, 'wohn')).isAiringPointless === false && co2Room(co2HumidOutside(780, 'wohn')).isAiringPointless === true, 'co2: comes before "airing won’t help"');
ok(co2Room(co2HumidOutside(900, 'kinder')).isTooHumidOutside === false && co2Room(co2HumidOutside(700, 'kinder')).isTooHumidOutside === true, 'co2: close the window only below 800 ppm');
ok(/Das geht vor, auch wenn es draußen feuchter ist\./.test(hero(card.buildHtml(co2HumidOutside(1450, 'wohn'), {}, now))), 'co2: header says that it comes first');
const coolRoom = (value) => { const h = co2Home(value, null, 'bad'); h.states['sensor.bad_t'].state = '14'; return co2Room(h).isCoolingDown; };
ok(coolRoom(1450) === false && coolRoom(700) === true, 'co2: comes before "cooling down"');
const wallToo = co2HumidOutside(1450, 'wohn');
wallToo.states['sensor.wand_h'] = { state: '60', attributes: { device_class: 'humidity' } };
wallToo.states['sensor.wand_t'] = { state: '15', attributes: { device_class: 'temperature', unit_of_measurement: '°C' } };
wallToo.entities['sensor.wand_h'] = wallToo.entities['sensor.wand_t'] = { area_id: 'wohn', labels: ['wandklima'] };
ok(card.buildModel(wallToo, {}, now).rooms.filter((room) => room.area === 'wohn').every((room) => !room.isAiringPointless), 'co2: counts for all tiles of the area');
const co2Compact = co2Html(1450, 'wohn', { compact: true });
ok(/<div class="tval">1450<span class="ppm"> ppm/.test(co2Compact) && /<div class="small">52 %/.test(co2Compact) && !co2Html(780, 'wohn', { compact: true }).includes('780'), 'co2 compact: only too much CO₂, humidity below');
ok(badAir.includes('dringend ab 2000 ppm') && !html.includes('CO₂'), 'co2: rules text only with a sensor');
const co2English = card.buildHtml(Object.assign(co2Home(1450, null, 'wohn'), { locale: { language: 'en' } }), {}, now);
ok(/CO₂ 1450 → &lt; 800/.test(text(co2English)) && /Too much CO₂: Wohnzimmer\. 10 minutes/.test(text(co2English)), 'co2 en');
ok(!/undefined|NaN|Infinity/.test(badAir + co2English + co2Compact + co2Html(1450, 'kinder')), 'co2: no open placeholders');
['de', 'en'].forEach((lang) => {
  const flat = (fields) => fields.reduce((list, field) => list.concat(field, field.schema ? flat(field.schema) : []), []);
  ok(flat(card.editorSchema(card.EDITOR_TEXT[lang])).every((field) => !field.name || card.EDITOR_TEXT[lang][field.name]), 'editor: every field has a label (' + lang + ')');
});

// Compact view
const compactHtml = card.buildHtml(sampleData('de', now), { compact: true }, now);
const compactText = text(compactHtml);
ok(compactHtml.includes('class="cwrap"') && !compactHtml.includes('class="hero') && !compactHtml.includes('details class="rules"') && compactHtml.includes('class="roof"'), 'compact: only header line and house with roof');
ok(!withHouse('none', { compact: true }).includes('class="roof"') && withHouse('roof', { compact: true }).includes('class="frame roofed"'), 'compact: same house setting');
ok(/<span class="cpill ok">2 Räume lüften gerade<\/span>/.test(compactHtml), 'compact: number of rooms in the header line');
ok(/draußen 7,\d g\/m³ · 6 °C/.test(compactText), 'compact: outdoor value');
ok(/24<ha-icon icon="mdi:window-open-variant">/.test(compactHtml) && !/24 min/.test(compactHtml), 'compact: minutes without "min"');
ok(compactText.includes('Obergeschoss') && compactText.includes('Keller') && compactText.includes('Bad OG'), 'compact: floors and rooms');
const compactClose = sampleData('de', now); compactClose.states['sensor.bad_t'].state = '15';
ok(text(card.buildHtml(compactClose, { compact: true }, now)).includes('Fenster schließen: Bad OG (kühlt aus, 15 °C)'), 'compact: line close windows');
ok(!card.buildHtml(sampleData('de', now), { compact: true }, now).includes('class="cclose"'), 'compact: no red line without a reason');
ok(text(card.buildHtml(sampleData('en', now), { compact: true }, now)).includes('2 rooms are airing now'), 'compact en');

// Dew point at the wall sensor
const wallTile = (wallTemperature) => {
  const x = sampleData('de', now);
  x.states['sensor.wand_h'] = { state: '66', attributes: { device_class: 'humidity' } };
  x.states['sensor.wand_t'] = { state: String(wallTemperature), attributes: { device_class: 'temperature', unit_of_measurement: '°C' } };
  x.entities['sensor.wand_h'] = { device_id: 'd11', labels: [] };
  x.entities['sensor.wand_t'] = { device_id: 'd11', labels: [] };
  x.devices.d11 = { area_id: 'bad', labels: ['wandklima'], name: 'Sensor Bad Wand' };
  return tile(card.buildHtml(x, {}, now), 'Sensor Bad Wand');
};
// Room air in the bathroom 20 °C / 77 % -> dew point 15.8 °C
ok(/class="win long" title="Taupunkt der Raumluft 16 °C, die Wand ist nur 2,2 K wärmer">2,2 K<ha-icon icon="mdi:water-thermometer">/.test(wallTile(18)), 'wall 18 °C: orange, 2.2 K');
ok(/class="win close" title="Wand unter dem Taupunkt der Raumluft \(16 °C\): Tauwasser möglich">[−-]0,8 K/.test(wallTile(15)), 'wall 15 °C: red, below the dew point');
ok(!wallTile(20).includes('water-thermometer'), 'wall 20 °C: no note');
ok(!/water-thermometer/.test(card.buildHtml(sampleData('de', now), {}, now)), 'no dew point without wall sensor');

// Time above the limit from hourly means
const hourlyMeans = (hours, mean) => Array.from({ length: 168 }, (_, i) => ({ start: now - (168 - i) * 3600000, value: i >= 168 - hours ? mean : 60 }));
const bathTile = (h, cfg) => tile(card.buildHtml(sampleData('de', now), cfg || {}, now, null, null, { 'sensor.bad_h': h }), 'Bad OG');
ok(bathTile(hourlyMeans(5, 80)).includes('<span class="badges"><span class="note since" title="seit 5 h > 70 %">5 h > 70 %</span><span class="symbols"><span class="win'), '5 h above 70 %, in one line with the symbols');
ok(!bathTile(hourlyMeans(2, 80)).includes('since'), 'no note below 3 h');
ok(!bathTile(hourlyMeans(5, 80), { humid_hours: 0 }).includes('since'), 'humid_hours 0 switches it off');
ok(bathTile(hourlyMeans(168, 80)).includes('>7 T > 70 %<'), 'whole week: 7 days, without "über"');
const withDailyMeans = (days) => Array.from({ length: 10 }, (_, i) => ({ start: now - 168 * 3600000 - (10 - i) * 86400000, value: i >= 10 - days ? 75 : 60 })).concat(hourlyMeans(168, 80));
ok(bathTile(withDailyMeans(1)).includes('>8 T > 70 %<'), 'daily means before: 8 days');
ok(bathTile(withDailyMeans(10)).includes('>17 T > 70 %<'), 'daily means before: 17 days');
ok(bathTile(hourlyMeans(23, 80)).includes('>23 h > 70 %<'), 'below 24 h in hours');
ok(bathTile(hourlyMeans(30, 80)).includes('>1 T > 70 %<'), '30 h = 1 day');
ok(bathTile(hourlyMeans(47, 80)).includes('>2 T > 70 %<'), '47 h = 2 days');
ok(/title="seit 2 Tagen > 70 %">2 T<ha-icon/.test(card.buildHtml(sampleData('de', now), { compact: true }, now, null, null, { 'sensor.bad_h': hourlyMeans(47, 80) })), 'compact: 2 T');
ok(text(card.buildHtml(sampleData('en', now), {}, now, null, null, { 'sensor.bad_h': hourlyMeans(30, 80) })).includes('1 d > 70%'), 'en: 1 day');
ok(!bathTile(hourlyMeans(5, 69)).includes('since'), 'mean below the limit does not count');
ok(/<span class="win long" title="seit 5 h > 70 %">5 h<ha-icon icon="mdi:timer-sand">/.test(card.buildHtml(sampleData('de', now), { compact: true }, now, null, null, { 'sensor.bad_h': hourlyMeans(5, 80) })), 'compact: hourglass with 5 h');
ok(text(card.buildHtml(sampleData('en', now), {}, now, null, null, { 'sensor.bad_h': hourlyMeans(5, 80) })).includes('5 h > 70%'), 'en: 5 h above');

// An area id that is also the name of an object method must not get in the way
const oddNames = sampleData('de', now);
oddNames.areas.constructor = oddNames.areas.bad;
delete oddNames.areas.bad;
Object.keys(oddNames.devices).forEach((id) => { if (oddNames.devices[id].area_id === 'bad') oddNames.devices[id].area_id = 'constructor'; });
oddNames.entities['cover.dachfenster'].area_id = 'constructor';
oddNames.states['sensor.bad_t'].state = '15';
ok(text(card.buildHtml(oddNames, {}, now)).includes('kühlt aus (15 °C)'), 'area id "constructor" works like any other');

// Language tags that Intl rejects
ok(text(card.buildHtml(sampleData('de_DE', now), {}, now)).includes('Räume lüften gerade'), 'de_DE is read as de-DE');
ok(text(card.buildHtml(sampleData('x_', now), {}, now)).includes('rooms are airing now'), 'invalid language: English instead of an error');

// Entities the card depends on
const watched = card.buildModel(sampleData('de', now), { min_difference_entity: 'input_number.luften_mindestabstand' }, now).watched;
ok(['sensor.bad_h', 'sensor.bad_t', 'sensor.out_h', 'sensor.out_t', 'binary_sensor.fenster_kinder', 'cover.dachfenster', 'fan.badluefter_og', 'input_number.luften_mindestabstand'].every((id) => watched.includes(id)), 'watched: everything that is shown');
ok(!watched.includes('binary_sensor.bewegung'), 'watched: not the motion sensor');

// Editor: defaults are dropped, settings of Home Assistant stay
const saved = card.mergeEditorValue({ type: 'custom:lueften-card', grid_options: { columns: 9 }, visibility: [], limit_room: 55 }, { limit_room: 60, limit_wall: 75, title: '', compact: true, sec_rules: {} });
assert.deepStrictEqual(saved, { type: 'custom:lueften-card', grid_options: { columns: 9 }, visibility: [], limit_wall: 75, compact: true }); checks++;

// The element itself, with a clock and a Home Assistant made for the test
const loadElements = () => {
  const vm = require('vm');
  const source = require('fs').readFileSync(path.join(__dirname, '..', 'dist', 'lueften-card.js'), 'utf8');
  const elements = {};
  const clock = { time: now };
  const logged = { warnings: 0, errors: 0 };
  class TestDate extends Date { static now() { return clock.time; } }
  const page = {
    HTMLElement: class {},
    customElements: { get: (name) => elements[name], define: (name, element) => { elements[name] = element; } },
    console: { info() {}, warn() { logged.warnings++; }, error() { logged.errors++; } },
    Date: TestDate,
    setInterval: () => 1,
    clearInterval() {}
  };
  page.window = page;
  vm.runInNewContext(source, page);
  const element = new elements['lueften-card']();
  element._content = { innerHTML: '', querySelectorAll: () => [] };
  return { element: element, clock: clock, logged: logged };
};
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
const HISTORY = 'history/history_during_period';
const STATISTICS = 'recorder/statistics_during_period';
const LABELS = 'config/label_registry/list';

async function testRequests() {
  const { element, clock, logged } = loadElements();
  element.setConfig({ compact: true });
  assert.strictEqual(element.getGridOptions().columns, 12, 'compact: full width of a section'); checks++;
  element.setConfig({});
  assert.strictEqual(element.getGridOptions().columns, 'full', 'normal: full width'); checks++;
  let failing = true;
  let calls = {};
  let requested = [];
  const hass = sampleData('de', now);
  hass.callWS = (message) => {
    calls[message.type] = (calls[message.type] || 0) + 1;
    if (message.entity_ids) requested = message.entity_ids;
    if (failing) return Promise.reject(new Error('gone'));
    return Promise.resolve(message.type === LABELS ? [] : {});
  };
  const callsAt = async (seconds) => {
    calls = {};
    clock.time = now + seconds * 1000;
    element._schedule();
    await settle();
    // Statistics are asked twice per run (hours and days)
    return [calls[HISTORY] || 0, calls[STATISTICS] || 0, calls[LABELS] || 0].join('/');
  };
  const expect = async (seconds, expected, message) => { assert.strictEqual(await callsAt(seconds), expected, message); checks++; };
  element.hass = hass;
  await settle();
  assert.strictEqual(requested.length, 7, 'only the sensors of the rooms are requested, not the outdoor sensor'); checks++;
  await expect(10, '0/0/0', 'failed: not again at once');
  await expect(30, '1/2/1', 'failed: again after 30 s');
  await expect(60, '0/0/0', 'failed twice: longer pause');
  await expect(90, '1/2/1', 'failed twice: again after 50 s');
  assert.strictEqual(logged.warnings, 3, 'one warning per kind of data'); checks++;
  failing = false;
  await expect(210, '1/2/1', 'third retry succeeds');
  await expect(480, '0/0/0', 'success: 270 s of rest');
  element.setConfig({ title: 'Typing in the editor' });
  await expect(490, '0/0/0', 'a changed setting does not request again');
  await expect(511, '1/0/0', 'success: trend after 5 min');
  await expect(1111, '1/2/0', 'success: time above the limit after 15 min');
  hass.callWS = () => { throw new Error('broken'); };
  await expect(3000, '0/0/0', 'an error thrown at once is caught');
  assert.ok(element._content.innerHTML.includes('Bad OG'), 'and the card still shows the house'); checks++;
}

async function testUpdates() {
  const { element, logged } = loadElements();
  let renders = 0;
  const render = element._render;
  element._render = function () { renders++; render.call(this); };
  element.setConfig({});
  const hass = sampleData('de', now);
  element.hass = hass;
  await settle();
  const update = async (id, state) => {
    renders = 0;
    const states = Object.assign({}, element._hass.states, { [id]: { state: state, attributes: (element._hass.states[id] || {}).attributes || {} } });
    element.hass = Object.assign({}, element._hass, { states: states });
    await settle();
    return renders;
  };
  assert.strictEqual(await update('binary_sensor.bewegung', 'off'), 0, 'other entities do not cause a render'); checks++;
  assert.strictEqual(await update('sensor.bad_h', '81'), 1, 'a room sensor does'); checks++;
  assert.ok(element._content.innerHTML.includes('>81<'), 'new value shown'); checks++;
  assert.strictEqual(await update('sensor.bad_t', 'unavailable'), 1, 'temperature lost'); checks++;
  assert.strictEqual(await update('sensor.bad_t', '20'), 1, 'temperature back'); checks++;
  element.hass = Object.assign({}, element._hass, { areas: Object.assign({}, hass.areas, { bad: { name: 'Neues Bad', floor_id: 'og' } }) });
  await settle();
  assert.ok(element._content.innerHTML.includes('Neues Bad'), 'renamed area shown at once'); checks++;

  // Broken data: a note instead of an empty card, logged once
  const broken = Object.assign({}, element._hass, { states: { 'sensor.broken': null } });
  element.hass = broken;
  element.hass = Object.assign({}, broken, { states: { 'sensor.broken': null } });
  await settle();
  element._schedule();
  await settle();
  assert.ok(element._content.innerHTML.includes('konnte nicht aufgebaut werden'), 'note after an error'); checks++;
  assert.strictEqual(logged.errors, 1, 'error logged once'); checks++;
  element.hass = hass;
  await settle();
  assert.ok(element._content.innerHTML.includes('Bad OG'), 'recovers'); checks++;
}

Promise.all([testRequests(), testUpdates()])
  .then(() => console.log('ok', checks, 'checks'))
  .catch((err) => { console.error(err); process.exit(1); });
