/*
 * Lüften Card for Home Assistant
 * https://github.com/grkpi/lueften-card
 *
 * Shows in which rooms airing out helps right now: compares the absolute
 * humidity inside with the outside air. Rooms, floors, sensors and window
 * contacts are taken from Home Assistant (areas, floors, labels, devices).
 * No external libraries.
 */
(function () {
  'use strict';

  const VERSION = '0.1.3';
  const CARD = 'lueften-card';
  const EDITOR = 'lueften-card-editor';

  const DEFAULTS = {
    title: '',
    labels_room: ['raumklima', 'room_climate'],
    labels_basement: ['kellerklima', 'basement_climate'],
    labels_bathroom: ['badklima', 'bathroom_climate'],
    labels_wall: ['wandklima', 'wall_climate'],
    labels_outdoor: ['aussenklima', 'outdoor_climate'],
    labels_opening: ['open2outside'],
    labels_fan: ['lüfter', 'lufter', 'luefter', 'exhaust_fan'],
    labels_dehumidifier: ['entfeuchter', 'luftentfeuchter', 'dehumidifier'],
    limit_room: 60,
    limit_basement: 65,
    limit_bathroom: 70,
    limit_wall: 70,
    urgent_above: 5,
    min_difference: 1,
    min_difference_entity: '',
    weather_entity: '',
    airing_enough_minutes: '',
    fan_enough_minutes: 30,
    clearly_drier_above: 2,
    trend_threshold: 3,
    cool_below: 16,
    warmer_outside_above: 3
  };
  // Trend: humidity now compared with this many minutes ago.
  const TREND_MINUTES = 60;

  const TEXT = {
    de: {
      title: 'Lüften',
      subtitle: 'Wo steckt gerade zu viel Feuchtigkeit im Haus?',
      outside: 'Referenz draußen',
      outsideWeather: 'Referenz draußen (Wetter)',
      closeTitle: 'Fenster schließen',
      close: 'Schließen',
      whyHumid: 'draußen feuchter',
      whyCool: 'kühlt aus',
      rulesTitle: 'So entscheidet die Karte',
      warmText: (d) => ` Draußen ist es aber ${d} wärmer als drinnen: Lüften heizt die Räume auf, besser morgens oder abends.`,
      heatOn: 'Heizung läuft',
      dryOn: 'Luftentfeuchter läuft',
      trend: (d, m) => `${d > 0 ? '+' : '−'}${Math.abs(d)} Punkte in ${m} min`,
      ruleTrend: (t, m) => ` Der Pfeil neben der Feuchte zeigt, dass sie in den letzten ${m} Minuten um mindestens ${t} Punkte gestiegen oder gefallen ist.`,
      ok: 'Alles gut',
      one: 'Raum jetzt lüften',
      many: 'Räume jetzt lüften',
      okText: 'Kein Raum ist zu feucht, oder draußen ist die Luft gerade nicht trockener.',
      urgentCount: (n) => `Davon ${n} dringend. `,
      airText: (m) => `Draußen ist die Luft deutlich trockener. ${m} Minuten Stoßlüften helfen am meisten.`,
      airLow: 'Draußen ist die Luft etwas trockener. Lüften hilft, wirkt aber langsam.',
      ranking: 'Größter Effekt zuerst',
      urgent: 'dringend',
      possible: 'möglich',
      inside: 'innen',
      marker: 'Blaue Marke = Feuchte draußen',
      house: 'Das Haus im Querschnitt',
      st3: 'Dringend',
      st2: 'Lüften lohnt',
      st1: 'Beobachten',
      st0: 'Alles gut',
      noFloor: 'Ohne Etage',
      wall: 'Wand',
      pct: (n) => `${n} %`,
      pctSign: ' %',
      rule: (p) => `Lüften lohnt ab ${p.raum} % relativer Feuchte (Keller ${p.keller} %, Bäder ${p.bad} %, Wandsensoren ${p.wand} %), wenn der Raum mindestens ${p.m} g/m³ feuchter ist als die Außenluft. Dringend ab ${p.dr} Punkten darüber. Tippen auf einen Raum zeigt den Verlauf. Das Fenstersymbol zeigt, wie lange dort schon gelüftet wird; ab ${p.lr} Minuten wird es orange${p.auto ? ' (je nach Außentemperatur)' : ''}. Das Lüftersymbol zeigt, wie lange ein elektrischer Lüfter läuft; ab ${p.fr} Minuten wird es orange. Rot heißt: Fenster schließen, draußen ist die Luft feuchter als drinnen${p.cb > 0 ? ` oder der Raum ist nach der Lüftdauer unter ${p.cb} °C abgekühlt` : ''}. Das Heizkörpersymbol zeigt: Bei offenem Fenster läuft im Raum die Heizung. Das Entfeuchtersymbol zeigt einen laufenden Luftentfeuchter.`,
      eNoRooms: 'Kein Feuchtesensor trägt eines der Klima-Labels.',
      eNoOutside: 'Kein Feuchtesensor trägt das Außen-Label, und keine Wetter-Entität liefert Feuchte und Temperatur.',
      eNoOutsideTemp: 'Zum Außensensor wurde keine Temperatur gefunden.',
      eNoArea: 'Ohne Bereich',
      eNoTemp: 'Ohne Temperatur'
    },
    en: {
      title: 'Lüften',
      subtitle: 'Where is there too much moisture in the house right now?',
      outside: 'Outdoor reference',
      outsideWeather: 'Outdoor reference (weather)',
      closeTitle: 'Close windows',
      close: 'Close',
      whyHumid: 'more humid outside',
      whyCool: 'cooling down',
      rulesTitle: 'How the card decides',
      warmText: (d) => ` But it is ${d} warmer outside than inside: airing heats the rooms up, better in the morning or evening.`,
      heatOn: 'Heating is on',
      dryOn: 'Dehumidifier is running',
      trend: (d, m) => `${d > 0 ? '+' : '−'}${Math.abs(d)} points in ${m} min`,
      ruleTrend: (t, m) => ` The arrow next to the humidity shows that it has risen or fallen by at least ${t} points in the last ${m} minutes.`,
      ok: 'All good',
      one: 'room to air out now',
      many: 'rooms to air out now',
      okText: 'No room is too humid, or the air outside is not drier right now.',
      urgentCount: (n) => `${n} of them urgent. `,
      airText: (m) => `The air outside is clearly drier. ${m} minutes with the windows wide open helps most.`,
      airLow: 'The air outside is slightly drier. Airing out helps, but slowly.',
      ranking: 'Biggest effect first',
      urgent: 'urgent',
      possible: 'possible',
      inside: 'inside',
      marker: 'Blue mark = humidity outside',
      house: 'The house in cross-section',
      st3: 'Urgent',
      st2: 'Worth airing',
      st1: 'Watch',
      st0: 'All good',
      noFloor: 'No floor',
      wall: 'wall',
      pct: (n) => `${n}%`,
      pctSign: '%',
      rule: (p) => `Airing out is worthwhile above ${p.raum}% relative humidity (basement ${p.keller}%, bathrooms ${p.bad}%, wall sensors ${p.wand}%) if the room holds at least ${p.m} g/m³ more moisture than the outside air. Urgent from ${p.dr} points above that. Tap a room to see its history. The window icon shows how long the room has been aired; it turns orange after ${p.lr} minutes${p.auto ? ' (depending on the outdoor temperature)' : ''}. The fan icon shows how long an electric fan has been running; it turns orange after ${p.fr} minutes. Red means: close the window, the air outside holds more moisture than inside${p.cb > 0 ? ` or the room has cooled below ${p.cb} °C after the airing time` : ''}. The radiator icon shows that the heating in the room is on while a window is open. The dehumidifier icon shows a running dehumidifier.`,
      eNoRooms: 'No humidity sensor carries one of the climate labels.',
      eNoOutside: 'No humidity sensor carries the outdoor label, and no weather entity provides humidity and temperature.',
      eNoOutsideTemp: 'No temperature was found for the outdoor sensor.',
      eNoArea: 'Without area',
      eNoTemp: 'Without temperature'
    }
  };

  const EDITOR_TEXT = {
    de: {
      title: 'Überschrift (leer = „Lüften“)',
      sec_labels: 'Labels',
      sec_limits: 'Grenzen relative Feuchte',
      sec_rules: 'Regeln',
      labels_room: 'Wohnräume',
      labels_basement: 'Keller',
      labels_bathroom: 'Bäder',
      labels_wall: 'Wandsensoren (kalte Außenwand)',
      labels_outdoor: 'Außensensor',
      weather_entity: 'Wetter-Entität, falls kein Außensensor (leer = automatisch)',
      labels_opening: 'Fenster und Türen nach draußen',
      labels_fan: 'Elektrische Lüfter',
      labels_dehumidifier: 'Luftentfeuchter',
      limit_room: 'Wohnräume',
      limit_basement: 'Keller',
      limit_bathroom: 'Bäder',
      limit_wall: 'Wandsensoren',
      urgent_above: 'Dringend ab Punkten über der Grenze',
      min_difference: 'Mindestabstand innen zu außen (g/m³)',
      min_difference_entity: 'Mindestabstand aus Helfer (statt fester Zahl)',
      airing_enough_minutes: 'Lüftdauer, Fenstersymbol orange ab Minuten (leer = nach Außentemperatur)',
      fan_enough_minutes: 'Lüftersymbol orange ab Minuten',
      clearly_drier_above: '„Deutlich trockener“ ab Abstand (g/m³)',
      trend_threshold: 'Trendpfeil ab Punkten pro Stunde (0 = aus)',
      cool_below: 'Raum kühlt aus unter (°C, 0 = aus)',
      warmer_outside_above: 'Sommerhinweis, wenn draußen wärmer um (°C, 0 = aus)'
    },
    en: {
      title: 'Title (empty = “Lüften”)',
      sec_labels: 'Labels',
      sec_limits: 'Relative humidity limits',
      sec_rules: 'Rules',
      labels_room: 'Living rooms',
      labels_basement: 'Basement',
      labels_bathroom: 'Bathrooms',
      labels_wall: 'Wall sensors (cold outer wall)',
      labels_outdoor: 'Outdoor sensor',
      weather_entity: 'Weather entity if there is no outdoor sensor (empty = automatic)',
      labels_opening: 'Windows and doors to the outside',
      labels_fan: 'Electric fans',
      labels_dehumidifier: 'Dehumidifiers',
      limit_room: 'Living rooms',
      limit_basement: 'Basement',
      limit_bathroom: 'Bathrooms',
      limit_wall: 'Wall sensors',
      urgent_above: 'Urgent from points above the limit',
      min_difference: 'Minimum difference inside to outside (g/m³)',
      min_difference_entity: 'Minimum difference from helper (instead of fixed number)',
      airing_enough_minutes: 'Airing time, window icon orange after minutes (empty = by outdoor temperature)',
      fan_enough_minutes: 'Fan icon orange after minutes',
      clearly_drier_above: '“Clearly drier” from difference (g/m³)',
      trend_threshold: 'Trend arrow from points per hour (0 = off)',
      cool_below: 'Room cooling down below (°C, 0 = off)',
      warmer_outside_above: 'Summer note when warmer outside by (°C, 0 = off)'
    }
  };

  const LABEL_KEYS = ['labels_room', 'labels_basement', 'labels_bathroom', 'labels_wall', 'labels_outdoor', 'labels_opening', 'labels_fan', 'labels_dehumidifier'];
  const OPENING_CLASSES = ['window', 'door', 'opening', 'garage_door', 'garage', 'gate'];

  const low = (s) => String(s == null ? '' : s).toLowerCase();
  const num = (x, d) => (x === '' || x === null || x === undefined || isNaN(parseFloat(x)) ? d : parseFloat(x));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const langOf = (hass) => String((hass && hass.locale && hass.locale.language) || (hass && hass.language) || 'en');
  const pick = (table, lang) => table[low(lang).split('-')[0]] || table.en;

  /** Label list from config: array or comma separated string, lower case. */
  const labelList = (x) => {
    const a = Array.isArray(x) ? x : String(x == null ? '' : x).split(',');
    return a.map((s) => low(String(s).trim())).filter(Boolean);
  };

  /** Absolute humidity in g/m³ (Magnus formula). */
  const absolute = (t, h) => 216.7 * (h / 100 * 6.112 * Math.exp(17.62 * t / (243.12 + t))) / (273.15 + t);

  /**
   * Builds the card content as HTML. Pure function of hass, config and time,
   * so it can be tested outside the browser.
   * labelNames: optional map label_id -> name (lower case), to match
   * configured labels by name as well as by id.
   * past: optional map entity_id -> humidity TREND_MINUTES ago, for the
   * trend arrow.
   */
  function buildHtml(hass, config, now, labelNames, past) {
    const H = hass || {};
    const S = H.states || {};
    const reg = H.entities || {};
    const dev = H.devices || {};
    const areas = H.areas || {};
    const floors = H.floors || {};
    const names = labelNames || {};
    const C = Object.assign({}, DEFAULTS, config || {});
    const lang = langOf(H);
    const T = pick(TEXT, lang);
    now = now || Date.now();

    let nf1 = null;
    try { nf1 = new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }); } catch (e) { nf1 = null; }
    const f1 = (x) => (isNaN(x) ? '–' : (nf1 ? nf1.format(x) : x.toFixed(1)));
    const rd = (x) => (isNaN(x) ? '–' : Math.round(x));
    const info = (id) => (id ? ` data-entity="${esc(id)}"` : '');

    const device = (id) => {
      const e = reg[id];
      return (e && e.device_id && dev[e.device_id]) ? dev[e.device_id] : null;
    };
    const areaOf = (id) => {
      const e = reg[id];
      if (!e) return null;
      if (e.area_id) return e.area_id;
      const d = device(id);
      return (d && d.area_id) ? d.area_id : null;
    };
    // Each label counts with its id and, if known, its current name.
    const expand = (ids) => {
      const out = [];
      ids.forEach((l) => { const k = low(l); out.push(k); if (names[k]) out.push(names[k]); });
      return out;
    };
    const ownLabels = (id) => expand((reg[id] && reg[id].labels) || []);
    const deviceLabels = (id) => { const d = device(id); return expand((d && d.labels) || []); };
    const labelsOf = (id) => ownLabels(id).concat(deviceLabels(id));
    const has = (id, list) => labelsOf(id).some((l) => list.includes(l));
    const isClass = (id, c) => id.startsWith('sensor.') && S[id].attributes && S[id].attributes.device_class === c;

    const gRoom = num(C.limit_room, DEFAULTS.limit_room);
    const gBasement = num(C.limit_basement, DEFAULTS.limit_basement);
    const gBath = num(C.limit_bathroom, DEFAULTS.limit_bathroom);
    const gWall = num(C.limit_wall, DEFAULTS.limit_wall);
    const types = [
      { l: labelList(C.labels_wall), g: gWall, wall: true },
      { l: labelList(C.labels_bathroom), g: gBath },
      { l: labelList(C.labels_basement), g: gBasement },
      { l: labelList(C.labels_room), g: gRoom }
    ];
    const LA = labelList(C.labels_outdoor);
    const LL = labelList(C.labels_opening);
    const DR = num(C.urgent_above, DEFAULTS.urgent_above);
    const LF = labelList(C.labels_fan);
    const FR = num(C.fan_enough_minutes, DEFAULTS.fan_enough_minutes);
    const LD = labelList(C.labels_dehumidifier);
    const helper = C.min_difference_entity ? S[C.min_difference_entity] : null;
    const M = num(helper ? helper.state : null, num(C.min_difference, DEFAULTS.min_difference));
    const CLEAR = num(C.clearly_drier_above, DEFAULTS.clearly_drier_above);
    const TH = num(C.trend_threshold, DEFAULTS.trend_threshold);
    const CB = num(C.cool_below, DEFAULTS.cool_below);
    const WA = num(C.warmer_outside_above, DEFAULTS.warmer_outside_above);
    const P = past || {};

    const tempByDevice = {};
    const temps = [];
    Object.keys(S).forEach((k) => {
      if (!isClass(k, 'temperature') || isNaN(parseFloat(S[k].state))) return;
      temps.push(k);
      const d = reg[k] ? reg[k].device_id : null;
      if (d && !tempByDevice[d]) tempByDevice[d] = k;
    });
    const tempOf = (id) => {
      const e = reg[id];
      let k = (e && e.device_id) ? tempByDevice[e.device_id] : null;
      if (!k) {
        const a = areaOf(id);
        const own = labelsOf(id);
        k = a ? temps.find((x) => areaOf(x) === a && labelsOf(x).some((l) => own.includes(l))) : null;
      }
      if (!k) return { c: NaN, value: NaN, unit: '' };
      const value = parseFloat(S[k].state);
      const unit = (S[k].attributes && S[k].attributes.unit_of_measurement) || '°C';
      const c = /F/i.test(unit) ? (value - 32) * 5 / 9 : value;
      return { c: c, value: value, unit: unit };
    };
    const tempText = (t) => (isNaN(t.value) ? '–' : rd(t.value) + ' ' + esc(t.unit));

    const outId = LA.length ? Object.keys(S).find((k) => isClass(k, 'humidity') && has(k, LA) && !isNaN(parseFloat(S[k].state))) : null;
    // Without an outdoor sensor: a weather entity (the configured one, otherwise
    // the first that provides humidity and temperature).
    const weatherOk = (k) => !!(k && k.startsWith('weather.') && S[k] && S[k].attributes &&
      !isNaN(parseFloat(S[k].attributes.humidity)) && !isNaN(parseFloat(S[k].attributes.temperature)));
    const wId = outId ? null : (C.weather_entity ? (weatherOk(C.weather_entity) ? C.weather_entity : null) : (Object.keys(S).sort().find(weatherOk) || null));
    const refId = outId || wId;
    let gH = NaN;
    let gT = { c: NaN, value: NaN, unit: '' };
    if (outId) {
      gH = parseFloat(S[outId].state);
      gT = tempOf(outId);
    } else if (wId) {
      const wa = S[wId].attributes;
      const value = parseFloat(wa.temperature);
      const unit = wa.temperature_unit || '°C';
      gH = parseFloat(wa.humidity);
      gT = { c: /F/i.test(unit) ? (value - 32) * 5 / 9 : value, value: value, unit: unit };
    }
    const G = absolute(gT.c, gH);

    // Airing time: fixed in the config, otherwise by outdoor temperature
    // (the colder, the faster the air is exchanged).
    const autoMinutes = (t) => (isNaN(t) ? 10 : t < 4 ? 5 : t < 8 ? 10 : t < 12 ? 15 : t < 16 ? 20 : 25);
    const LR_AUTO = isNaN(num(C.airing_enough_minutes, NaN));
    const LR = LR_AUTO ? autoMinutes(gT.c) : num(C.airing_enough_minutes, 10);

    const isOpen = (k) => {
      if (k.startsWith('binary_sensor.')) return S[k].state === 'on';
      if (k.startsWith('cover.')) return ['open', 'opening', 'closing'].includes(S[k].state);
      return false;
    };
    const airs = (k) => {
      if (ownLabels(k).some((l) => LL.includes(l))) return true;
      if (!deviceLabels(k).some((l) => LL.includes(l))) return false;
      return OPENING_CLASSES.includes(S[k].attributes && S[k].attributes.device_class);
    };
    const openSince = {};
    const openId = {};
    if (LL.length) {
      Object.keys(S).filter((k) => isOpen(k) && airs(k)).forEach((k) => {
        const a = areaOf(k);
        const since = Date.parse(S[k].last_changed) || now;
        if (a && !(openSince[a] <= since)) { openSince[a] = since; openId[a] = k; }
      });
    }

    // Heating in the area: a thermostat (climate.*) that is heating right now;
    // without hvac_action, one in mode heat.
    const heating = {};
    Object.keys(S).forEach((k) => {
      if (!k.startsWith('climate.')) return;
      const at = S[k].attributes || {};
      const on = at.hvac_action ? ['heating', 'preheating'].includes(at.hvac_action) : S[k].state === 'heat';
      const a = areaOf(k);
      if (on && a) heating[a] = true;
    });

    // Electric fans and dehumidifiers: fan.* / humidifier.*, or switch.* or
    // light.* (relays and smart plugs often show up as light) that is on.
    // Label on the entity counts always. Label only on the device counts for
    // fan.* / humidifier.*, and for switch.*/light.* if the device has exactly
    // one such output (config entities like a child lock do not count).
    const OUT_DOMAINS = ['fan', 'humidifier', 'switch', 'light'];
    const domainOf = (k) => k.split('.')[0];
    const outputs = {};
    Object.keys(reg).forEach((k) => {
      const e = reg[k];
      if (!e || !e.device_id || e.entity_category || !OUT_DOMAINS.includes(domainOf(k))) return;
      outputs[e.device_id] = (outputs[e.device_id] || 0) + 1;
    });
    const switchedOn = (k, L, native) => {
      const d = domainOf(k);
      if (![native, 'switch', 'light'].includes(d) || S[k].state !== 'on') return false;
      if (reg[k] && reg[k].entity_category) return false;
      if (ownLabels(k).some((l) => L.includes(l))) return true;
      if (!deviceLabels(k).some((l) => L.includes(l))) return false;
      if (d === native) return true;
      const e = reg[k];
      return !!(e && e.device_id && outputs[e.device_id] === 1);
    };
    const fanSince = {};
    if (LF.length) {
      Object.keys(S).filter((k) => switchedOn(k, LF, 'fan')).forEach((k) => {
        const a = areaOf(k);
        const since = Date.parse(S[k].last_changed) || now;
        if (a) fanSince[a] = Math.min(fanSince[a] || since, since);
      });
    }

    // Dehumidifiers: on is not enough, it has to be drying. humidifier.*
    // reports that as action; a smart plug with a power sensor in the same
    // device counts from DRYING_WATT, without a power sensor "on" counts.
    const DRYING_WATT = 30;
    const powerByDevice = {};
    Object.keys(S).forEach((k) => {
      if (!isClass(k, 'power')) return;
      const d = reg[k] ? reg[k].device_id : null;
      let w = parseFloat(S[k].state);
      if (!d || isNaN(w)) return;
      if (/^kW$/i.test((S[k].attributes && S[k].attributes.unit_of_measurement) || '')) w *= 1000;
      powerByDevice[d] = Math.max(powerByDevice[d] || 0, w);
    });
    const drying = {};
    if (LD.length) {
      Object.keys(S).filter((k) => switchedOn(k, LD, 'humidifier')).forEach((k) => {
        const at = S[k].attributes || {};
        if (domainOf(k) === 'humidifier' && at.action && at.action !== 'drying') return;
        const d = reg[k] ? reg[k].device_id : null;
        if (domainOf(k) !== 'humidifier' && d && powerByDevice[d] !== undefined && powerByDevice[d] < DRYING_WATT) return;
        const a = areaOf(k);
        if (a) drying[a] = true;
      });
    }
    const minutesSince = (map, area) => ((area && map[area]) ? Math.max(0, Math.floor((now - map[area]) / 60000)) : null);

    const deviceName = (k) => {
      const d = device(k);
      const n = d ? (d.name_by_user || d.name) : null;
      return String(n || (S[k].attributes && S[k].attributes.friendly_name) || k).trim();
    };

    const raw = Object.keys(S)
      .filter((k) => isClass(k, 'humidity'))
      .map((k) => ({ k: k, type: types.find((x) => x.l.length && has(k, x.l)) }))
      .filter((r) => r.type);
    const perArea = {};
    raw.forEach((r) => { const a = areaOf(r.k) || ''; perArea[a] = (perArea[a] || 0) + 1; });

    const rooms = raw.map((r) => {
      const k = r.k;
      const h = parseFloat(S[k].state);
      const t = tempOf(k);
      const v = absolute(t.c, h);
      const area = areaOf(k);
      const a = area ? areas[area] : null;
      const worth = v - G >= M;
      let st = 0;
      if (h > r.type.g + DR && worth) st = 3;
      else if (h > r.type.g && worth) st = 2;
      else if (h > r.type.g - DR) st = 1;
      const name = (a && perArea[area] === 1)
        ? a.name + (r.type.wall ? ' (' + T.wall + ')' : '')
        : deviceName(k);
      const open = minutesSince(openSince, area);
      const close = [];
      if (open !== null && !isNaN(G) && !isNaN(v) && G > v) close.push(T.whyHumid);
      // Window open longer than the airing time and the room below CB:
      // the walls cool down, moisture would settle on them. Not for wall
      // sensors: they sit on the cold outer wall and are always colder.
      const cool = !r.type.wall && open !== null && open >= LR && CB > 0 && !isNaN(t.c) && t.c < CB;
      if (cool) close.push(T.whyCool);
      const heat = open !== null && !!heating[area];
      const was = P[k];
      const delta = (TH > 0 && typeof was === 'number' && !isNaN(h)) ? Math.round(h - was) : 0;
      const trend = (TH > 0 && Math.abs(delta) >= TH) ? delta : 0;
      return { k: k, area: area, floor: a ? (a.floor_id || null) : null, open: open, close: close, cool: cool, heat: heat, trend: trend, fan: minutesSince(fanSince, area), dry: !!(area && drying[area]), v: v, h: h, t: t, st: st, name: name };
    }).sort((x, y) => x.name.localeCompare(y.name, lang));

    const top = rooms.filter((r) => r.st >= 2).sort((a, b) => b.v - a.v);
    const count = top.length;
    const urgent = top.filter((r) => r.st === 3).length;
    const max = Math.max(14, isNaN(G) ? 0 : G, ...rooms.map((r) => r.v).filter((x) => !isNaN(x)));
    const gx = (isNaN(G) ? 0 : G / max * 100).toFixed(1);

    const badge = (min, limit, icon, close) => {
      if (min === null) return '';
      const dur = min < 90 ? min + ' min' : Math.round(min / 60) + ' h';
      return `<span class="win${close ? ' close' : (min >= limit ? ' long' : '')}">${dur}<ha-icon icon="${icon}"></ha-icon></span>`;
    };
    const tempHtml = (r) => (r.cool ? `<span class="cold">${tempText(r.t)}</span>` : tempText(r.t));
    const arrow = (r) => (r.trend ? `<span class="trend" title="${T.trend(r.trend, TREND_MINUTES)}">${r.trend > 0 ? '↑' : '↓'}</span>` : '');
    const badges = (r) => {
      const heat = r.heat ? `<span class="win heat" title="${T.heatOn}"><ha-icon icon="mdi:radiator"></ha-icon></span>` : '';
      const dry = r.dry ? `<span class="win" title="${T.dryOn}"><ha-icon icon="mdi:air-humidifier"></ha-icon></span>` : '';
      const b = badge(r.open, LR, 'mdi:window-open-variant', r.close.length > 0) + heat + badge(r.fan, FR, 'mdi:fan') + dry;
      return b ? `<span class="badges">${b}</span>` : '';
    };

    const heroClass = count === 0 ? 'ok' : (urgent > 0 ? 'urgent' : 'warn');
    const heroTitle = count === 0 ? T.ok : (count === 1 ? T.one : T.many);
    // Summer: outside clearly warmer than the rooms to air, airing heats up.
    const topTemps = top.map((r) => r.t.c).filter((x) => !isNaN(x));
    const inside = topTemps.length ? topTemps.reduce((a, b) => a + b, 0) / topTemps.length : NaN;
    const warmer = gT.c - inside;
    const fahrenheit = /F/i.test(gT.unit || '');
    const warmNote = (WA > 0 && !isNaN(warmer) && warmer >= WA)
      ? T.warmText(Math.round(fahrenheit ? warmer * 9 / 5 : warmer) + (fahrenheit ? ' °F' : ' °C'))
      : '';
    const heroText = count === 0
      ? T.okText
      : (urgent > 0 ? T.urgentCount(urgent) : '') + (top[0].v - G >= CLEAR ? T.airText(LR) : T.airLow) + warmNote;

    const head = `
      <div class="head">
        <div>
          <div class="title">${esc(C.title || T.title)}</div>
          <div class="subtitle">${T.subtitle}</div>
        </div>
        <div class="outside"${info(refId)}>
          <div class="caps">${wId ? T.outsideWeather : T.outside}</div>
          <div class="outval">${f1(G)} g/m³ <span>· ${tempText(gT)} · ${T.pct(rd(gH))}</span></div>
        </div>
      </div>`;

    const hero = `
      <div class="hero ${heroClass}">
        <div class="count">${count}</div>
        <div>
          <div class="herotitle">${heroTitle}</div>
          <div class="herotext">${heroText}</div>
        </div>
      </div>`;

    const lines = top.map((r, i) => `
      <div class="line"${info(r.k)}>
        <div class="lhead">
          <span class="lname">${i + 1}. ${esc(r.name)} ${badges(r)}${r.st === 3 ? ` <span class="tag">${T.urgent}</span>` : ''}</span>
          <span class="gain s${r.st}">−${f1(r.v - G)} g/m³ ${T.possible}</span>
        </div>
        <div class="bar"><div class="fill s${r.st}" style="width:${(r.v / max * 100).toFixed(1)}%"></div><div class="mark" style="left:${gx}%"></div></div>
        <div class="small">${T.inside} ${T.pct(rd(r.h))}${arrow(r)} · ${f1(r.v)} g/m³ · ${tempHtml(r)}${r.heat ? ` · <span class="note">${T.heatOn}</span>` : ''}</div>
      </div>`).join('');

    const closeSeen = {};
    const closeRooms = rooms.filter((r) => {
      if (!r.close.length || closeSeen[r.area]) return false;
      closeSeen[r.area] = true;
      return true;
    });
    const closePanel = closeRooms.length === 0 ? '' : `
      <div class="panel closepanel">
        <div class="ptitle">${T.closeTitle}</div>
        ${closeRooms.map((r) => `
        <div class="line"${info(openId[r.area])}>
          <div class="lhead">
            <span class="lname">${esc(areas[r.area] ? areas[r.area].name : r.name)} ${badges(r)}</span>
            <span class="why">${r.close.map((x) => (x === T.whyCool ? `${x} (${tempText(r.t)})` : x)).join(', ')}</span>
          </div>
        </div>`).join('')}
      </div>`;

    const ranking = count === 0 ? '' : `
      <div class="panel">
        <div class="ptitle">${T.ranking}</div>
        ${lines}
        <div class="legend"><span class="markkey"></span>${T.marker}</div>
      </div>`;

    const tile = (r) => `
      <div class="tile s${r.st}"${info(r.k)}>
        <div class="tname">${esc(r.name)}</div>
        <div class="tval">${rd(r.h)}<span>${T.pctSign}</span>${arrow(r)}</div>
        <div class="small">${f1(r.v)} g/m³ · ${tempHtml(r)}</div>${r.close.length ? `
        <div class="why">${T.close}: ${r.close.join(', ')}</div>` : ''}${badges(r)}
      </div>`;

    const level = (f) => {
      const x = f ? floors[f] : null;
      return (x && x.level !== null && x.level !== undefined) ? x.level : -999;
    };
    const floorIds = Array.from(new Set(rooms.map((r) => r.floor))).sort((a, b) => level(b) - level(a));
    const floorHtml = floorIds.map((f) => {
      const label = (f && floors[f]) ? floors[f].name : T.noFloor;
      return `
        <div class="floor">
          <div class="caps">${esc(label)}</div>
          <div class="tiles">${rooms.filter((r) => r.floor === f).map(tile).join('')}</div>
        </div>`;
    }).join('');

    const chip = (i, t) => `<span class="chip"><span class="dot s${i}"></span>${t}</span>`;

    const problems = [];
    if (rooms.length === 0) problems.push(T.eNoRooms);
    if (!refId) problems.push(T.eNoOutside);
    else if (isNaN(gT.c)) problems.push(T.eNoOutsideTemp);
    const noArea = rooms.filter((r) => !r.area).map((r) => esc(r.name));
    if (noArea.length) problems.push(T.eNoArea + ': ' + noArea.join(', ') + '.');
    const noTemp = rooms.filter((r) => isNaN(r.t.c)).map((r) => esc(r.name));
    if (noTemp.length) problems.push(T.eNoTemp + ': ' + noTemp.join(', ') + '.');
    const hint = problems.length === 0 ? '' : `<div class="hint">${problems.join(' ')}</div>`;

    const rule = T.rule({ raum: gRoom, keller: gBasement, bad: gBath, wand: gWall, m: f1(M), dr: DR, lr: LR, auto: LR_AUTO, fr: FR, cb: CB }) + (TH > 0 ? T.ruleTrend(TH, TREND_MINUTES) : '');

    const house = `
      <div class="panel">
        <div class="phead">
          <div class="ptitle">${T.house}</div>
          <div class="chips">${chip(3, T.st3)}${chip(2, T.st2)}${chip(1, T.st1)}${chip(0, T.st0)}</div>
        </div>
        <svg viewBox="0 0 600 46" preserveAspectRatio="none" class="roof"><path d="M4 44 L300 4 L596 44" fill="none" stroke-width="2.5" stroke-linejoin="round"/></svg>
        ${floorHtml}
        <details class="rules"><summary>${T.rulesTitle}</summary><div class="rule">${rule}</div></details>${hint}
      </div>`;

    return `
      <div class="wrap">
        ${head}
        <div class="cols">
          <div class="left">${hero}${closePanel}${ranking}</div>
          <div class="right">${house}</div>
        </div>
      </div>`;
  }

  const STYLE = `
    :host {
      /* Farben folgen dem Theme: Grund, Schrift und Linien aus Home Assistant,
         die vier Ampelfarben werden je nach Theme heller oder dunkler gemischt. */
      --lc-bg: var(--ha-card-background, var(--card-background-color, #fff));
      --lc-text: var(--primary-text-color, #212121);
      --lc-muted: var(--secondary-text-color, #727272);
      --lc-soft: color-mix(in srgb, var(--lc-text) 55%, var(--lc-muted));
      --lc-line: var(--divider-color, rgba(127, 127, 127, 0.25));
      --lc-panel: color-mix(in srgb, var(--lc-text) 4%, var(--lc-bg));
      --lc-roof: color-mix(in srgb, var(--lc-text) 30%, var(--lc-bg));
      --lc-c-blue: #4aa3e8; --lc-c-grey: #6f8ea3; --lc-c-yellow: #d9a93a; --lc-c-orange: #ff9f43;
      --lc-blue: color-mix(in srgb, var(--lc-c-blue) 55%, var(--lc-text));
      --lc-blue-bg: color-mix(in srgb, var(--lc-c-blue) 12%, var(--lc-bg));
      --lc-blue-bd: color-mix(in srgb, var(--lc-c-blue) 55%, var(--lc-bg));
      --lc-orange: color-mix(in srgb, var(--lc-c-orange) 55%, var(--lc-text));
      --lc-c-red: #e5534b;
      --lc-red: color-mix(in srgb, var(--lc-c-red) 70%, var(--lc-text));
      --lc-red-bd: color-mix(in srgb, var(--lc-c-red) 60%, var(--lc-bg));
      --lc-s0-bg: var(--lc-panel); --lc-s0-bd: var(--lc-line); --lc-s0-fg: var(--lc-muted);
      --lc-s1-bg: color-mix(in srgb, var(--lc-c-grey) 14%, var(--lc-bg)); --lc-s1-bd: var(--lc-c-grey); --lc-s1-fg: color-mix(in srgb, var(--lc-c-grey) 35%, var(--lc-text));
      --lc-s2-bg: color-mix(in srgb, var(--lc-c-yellow) 16%, var(--lc-bg)); --lc-s2-bd: var(--lc-c-yellow); --lc-s2-fg: color-mix(in srgb, var(--lc-c-yellow) 55%, var(--lc-text));
      --lc-s3-bg: color-mix(in srgb, var(--lc-c-orange) 18%, var(--lc-bg)); --lc-s3-bd: var(--lc-c-orange); --lc-s3-fg: color-mix(in srgb, var(--lc-c-orange) 55%, var(--lc-text));
      display: block;
    }
    ha-card { display: block; color: var(--lc-text); padding: 28px; box-sizing: border-box; overflow: hidden; }
    .wrap { max-width: 1216px; margin: 0 auto; display: flex; flex-direction: column; gap: 28px; }
    .head { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: flex-end; }
    .title { font-size: 38px; font-weight: 700; letter-spacing: -0.5px; line-height: 1.1; }
    .subtitle { font-size: 15px; color: var(--lc-muted); margin-top: 6px; }
    .caps { font-size: 12px; letter-spacing: 0.6px; text-transform: uppercase; color: var(--lc-muted); }
    .outside { cursor: pointer; background: var(--lc-blue-bg); border: 1px solid var(--lc-blue-bd); border-radius: 14px; padding: 12px 18px; }
    .outval { font-size: 17px; font-weight: 600; color: var(--lc-blue); margin-top: 2px; }
    .outval span { font-weight: 400; color: var(--lc-soft); }
    .cols { display: flex; flex-wrap: wrap; gap: 24px; align-items: flex-start; }
    .left { flex: 1 1 340px; min-width: 0; display: flex; flex-direction: column; gap: 20px; }
    .right { flex: 2 1 520px; min-width: 0; }
    .hero { border-radius: 20px; padding: 24px; display: flex; gap: 20px; align-items: center; border: 1px solid; }
    .hero.ok { background: var(--lc-blue-bg); border-color: var(--lc-blue-bd); --fg: var(--lc-blue); }
    .hero.warn { background: var(--lc-s2-bg); border-color: var(--lc-s2-bd); --fg: var(--lc-s2-fg); }
    .hero.urgent { background: var(--lc-s3-bg); border-color: var(--lc-s3-bd); --fg: var(--lc-s3-fg); }
    .count { font-size: 92px; font-weight: 700; line-height: 0.9; color: var(--fg); }
    .herotitle { font-size: 24px; font-weight: 700; color: var(--lc-text); }
    .herotext { font-size: 14px; line-height: 1.45; color: var(--lc-soft); margin-top: 6px; }
    .panel { background: var(--lc-panel); border: 1px solid var(--lc-line); border-radius: 20px; padding: 22px; display: flex; flex-direction: column; gap: 18px; }
    .ptitle { font-size: 18px; font-weight: 700; }
    .phead { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; }
    .line { cursor: pointer; display: flex; flex-direction: column; gap: 7px; }
    .lhead { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
    .lname { font-size: 15px; font-weight: 600; }
    .gain { font-size: 14px; font-weight: 600; white-space: nowrap; }
    .tag { font-size: 11px; font-weight: 600; color: var(--lc-orange); border: 1px solid var(--lc-s3-bd); border-radius: 8px; padding: 1px 7px; margin-left: 6px; }
    .bar { position: relative; height: 10px; border-radius: 5px; background: var(--lc-line); }
    .fill { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 5px; }
    .mark { position: absolute; top: -4px; bottom: -4px; width: 3px; border-radius: 2px; background: var(--lc-blue); }
    .small { font-size: 12px; color: var(--lc-muted); }
    .legend { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--lc-muted); }
    .markkey { width: 3px; height: 14px; border-radius: 2px; background: var(--lc-blue); }
    .chips { display: flex; flex-wrap: wrap; gap: 14px; font-size: 12px; color: var(--lc-soft); }
    .chip { display: flex; align-items: center; gap: 6px; }
    .dot { width: 12px; height: 12px; border-radius: 4px; border: 1px solid; }
    .roof { width: 100%; height: 46px; display: block; }
    .roof path { stroke: var(--lc-roof); }
    .floor { display: flex; flex-direction: column; gap: 8px; padding-bottom: 14px; border-bottom: 1px solid var(--lc-line); }
    .tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px; }
    .tile { cursor: pointer; border-radius: 14px; padding: 14px; border: 1px solid; }
    .tname { font-size: 13px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .tval { font-size: 28px; font-weight: 700; line-height: 1.2; }
    .tval span { font-size: 13px; font-weight: 500; }
    .tval .trend { font-size: 20px; font-weight: 700; margin-left: 6px; color: var(--lc-soft); }
    .small .trend { font-weight: 700; margin-left: 3px; color: var(--lc-soft); }
    .rule { font-size: 12px; line-height: 1.5; color: var(--lc-muted); margin-top: 8px; }
    .rules summary { font-size: 12px; color: var(--lc-muted); cursor: pointer; }
    .hint { font-size: 12px; line-height: 1.5; color: var(--lc-s2-fg); }
    .badges { display: inline-flex; align-items: center; gap: 10px; margin-left: auto; flex: none; vertical-align: middle; }
    .win { display: inline-flex; align-items: center; gap: 4px; flex: none; vertical-align: middle; white-space: nowrap; font-size: 12px; font-weight: 600; color: var(--lc-blue); }
    .win.long { color: var(--lc-orange); }
    .win.close { color: var(--lc-red); }
    .why { font-size: 12px; font-weight: 600; color: var(--lc-red); }
    .note { font-size: 12px; font-weight: 600; color: var(--lc-soft); }
    .tile .why { margin-top: 4px; }
    .cold { font-weight: 600; color: var(--lc-red); }
    .win.heat { color: var(--lc-orange); }
    .tile .badges { display: flex; flex-wrap: wrap; gap: 4px 12px; margin: 8px 0 0; }
    .closepanel { border-color: var(--lc-red-bd); }
    .win ha-icon { --mdc-icon-size: 18px; width: 18px; height: 18px; margin: 0; color: inherit; }
    .s0 { --bg: var(--lc-s0-bg); --bd: var(--lc-s0-bd); --fg: var(--lc-s0-fg); }
    .s1 { --bg: var(--lc-s1-bg); --bd: var(--lc-s1-bd); --fg: var(--lc-s1-fg); }
    .s2 { --bg: var(--lc-s2-bg); --bd: var(--lc-s2-bd); --fg: var(--lc-s2-fg); }
    .s3 { --bg: var(--lc-s3-bg); --bd: var(--lc-s3-bd); --fg: var(--lc-s3-fg); }
    .tile, .dot { background: var(--bg); border-color: var(--bd); }
    .tval, .gain { color: var(--fg); }
    .fill { background: var(--bd); }
    @media (max-width: 600px) { ha-card { padding: 16px; } .title { font-size: 30px; } .count { font-size: 64px; } }
  `;

  const Base = typeof HTMLElement !== 'undefined' ? HTMLElement : class {};

  class LueftenCard extends Base {
    static getConfigElement() { return document.createElement(EDITOR); }
    static getStubConfig() { return {}; }

    setConfig(config) {
      if (!config || typeof config !== 'object') throw new Error('Invalid configuration');
      this._config = config;
      this._last = null;
      this._histAt = 0;
      this._schedule();
    }

    set hass(hass) {
      this._hass = hass;
      if (!this._labelsAsked && hass && typeof hass.callWS === 'function') {
        this._labelsAsked = true;
        hass.callWS({ type: 'config/label_registry/list' }).then((list) => {
          const m = {};
          (list || []).forEach((l) => { if (l && l.label_id) m[low(l.label_id)] = low(l.name); });
          this._labelNames = m;
          this._last = null;
          this._schedule();
        }).catch(() => { /* names stay unknown, ids still work */ });
      }
      this._schedule();
    }

    connectedCallback() {
      this._schedule();
      if (!this._timer) this._timer = setInterval(() => this._schedule(), 30000);
    }

    disconnectedCallback() {
      if (this._timer) { clearInterval(this._timer); this._timer = null; }
    }

    getCardSize() { return 12; }
    getGridOptions() { return { columns: 'full' }; }

    _schedule() {
      if (this._pending) return;
      this._pending = true;
      Promise.resolve().then(() => { this._pending = false; this._render(); });
    }

    // Humidity TREND_MINUTES ago, for the trend arrow: one small history
    // request for the humidity sensors, at most every 5 minutes.
    _history() {
      const H = this._hass;
      if (!H || typeof H.callWS !== 'function' || this._histBusy) return;
      if (num(this._config.trend_threshold, DEFAULTS.trend_threshold) <= 0) return;
      const now = Date.now();
      if (this._histAt && now - this._histAt < 5 * 60000) return;
      const S = H.states || {};
      const ids = Object.keys(S).filter((k) => k.startsWith('sensor.') && S[k].attributes && S[k].attributes.device_class === 'humidity');
      if (!ids.length) return;
      this._histBusy = true;
      this._histAt = now;
      const start = new Date(now - TREND_MINUTES * 60000);
      H.callWS({
        type: 'history/history_during_period',
        start_time: start.toISOString(),
        end_time: new Date(start.getTime() + 60000).toISOString(),
        entity_ids: ids,
        minimal_response: true,
        no_attributes: true,
        significant_changes_only: false
      }).then((res) => {
        const m = {};
        Object.keys(res || {}).forEach((k) => {
          const e = res[k] && res[k][0];
          const v = e ? parseFloat(e.s !== undefined ? e.s : e.state) : NaN;
          if (!isNaN(v)) m[k] = v;
        });
        this._past = m;
      }).catch(() => { this._past = null; }).then(() => {
        this._histBusy = false;
        this._last = null;
        this._schedule();
      });
    }

    _render() {
      if (!this._hass || !this._config) return;
      this._history();
      if (!this._root) {
        this._root = this.attachShadow({ mode: 'open' });
        this._root.innerHTML = `<style>${STYLE}</style><ha-card><div class="content"></div></ha-card>`;
        this._content = this._root.querySelector('.content');
        // The rules text is folded; keep it open across re-renders.
        this._root.addEventListener('toggle', (ev) => {
          if (ev.target && ev.target.classList && ev.target.classList.contains('rules')) this._rulesOpen = ev.target.open;
        }, true);
        this._root.addEventListener('click', (ev) => {
          const el = ev.target && ev.target.closest ? ev.target.closest('[data-entity]') : null;
          if (!el) return;
          this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId: el.getAttribute('data-entity') } }));
        });
      }
      const html = buildHtml(this._hass, this._config, Date.now(), this._labelNames, this._past);
      if (html === this._last) return;
      this._last = html;
      this._content.innerHTML = html;
      const rules = this._content.querySelector('details.rules');
      if (rules && this._rulesOpen) rules.open = true;
    }
  }

  class LueftenCardEditor extends Base {
    setConfig(config) {
      this._config = Object.assign({}, config);
      this._render();
    }

    set hass(hass) {
      this._hass = hass;
      if (this._form) this._form.hass = hass;
      this._render();
    }

    _schema() {
      const pct = { number: { min: 0, max: 100, step: 1, mode: 'box', unit_of_measurement: '%' } };
      const label = { label: { multiple: true } };
      return [
        { name: 'title', selector: { text: {} } },
        { name: 'sec_labels', type: 'expandable', flatten: true, expanded: false, schema: [
          { name: 'labels_room', selector: label },
          { name: 'labels_basement', selector: label },
          { name: 'labels_bathroom', selector: label },
          { name: 'labels_wall', selector: label },
          { name: 'labels_outdoor', selector: label },
          { name: 'weather_entity', selector: { entity: { domain: 'weather' } } },
          { name: 'labels_opening', selector: label },
          { name: 'labels_fan', selector: label },
          { name: 'labels_dehumidifier', selector: label }
        ] },
        { name: 'sec_limits', type: 'expandable', flatten: true, expanded: false, schema: [
          { name: '', type: 'grid', schema: [
            { name: 'limit_room', selector: pct },
            { name: 'limit_basement', selector: pct },
            { name: 'limit_bathroom', selector: pct },
            { name: 'limit_wall', selector: pct }
          ] }
        ] },
        { name: 'sec_rules', type: 'expandable', flatten: true, expanded: false, schema: [
          { name: 'urgent_above', selector: { number: { min: 0, max: 50, step: 1, mode: 'box' } } },
          { name: 'min_difference', selector: { number: { min: 0, max: 10, step: 0.1, mode: 'box', unit_of_measurement: 'g/m³' } } },
          { name: 'min_difference_entity', selector: { entity: { domain: 'input_number' } } },
          { name: 'airing_enough_minutes', selector: { number: { min: 0, max: 240, step: 1, mode: 'box', unit_of_measurement: 'min' } } },
          { name: 'fan_enough_minutes', selector: { number: { min: 0, max: 240, step: 1, mode: 'box', unit_of_measurement: 'min' } } },
          { name: 'clearly_drier_above', selector: { number: { min: 0, max: 10, step: 0.1, mode: 'box', unit_of_measurement: 'g/m³' } } },
          { name: 'trend_threshold', selector: { number: { min: 0, max: 50, step: 1, mode: 'box' } } },
          { name: 'cool_below', selector: { number: { min: 0, max: 25, step: 0.5, mode: 'box', unit_of_measurement: '°C' } } },
          { name: 'warmer_outside_above', selector: { number: { min: 0, max: 20, step: 0.5, mode: 'box', unit_of_measurement: '°C' } } }
        ] }
      ];
    }

    _render() {
      if (!this._hass || !this._config) return;
      const t = pick(EDITOR_TEXT, langOf(this._hass));
      if (!this._form) {
        this._form = document.createElement('ha-form');
        this._form.computeLabel = (s) => t[s.name] || s.name;
        this._form.addEventListener('value-changed', (ev) => this._changed(ev));
        this.appendChild(this._form);
      }
      const data = Object.assign({}, DEFAULTS, this._config);
      LABEL_KEYS.forEach((k) => { data[k] = labelList(data[k]); });
      this._form.hass = this._hass;
      this._form.data = data;
      this._form.schema = this._schema();
    }

    _changed(ev) {
      ev.stopPropagation();
      const value = Object.assign({}, ev.detail.value);
      const config = { type: (this._config && this._config.type) || 'custom:' + CARD };
      Object.keys(value).forEach((k) => {
        if (!(k in DEFAULTS)) return;
        const v = value[k];
        if (v === '' || v === null || v === undefined) return;
        if (JSON.stringify(v) === JSON.stringify(DEFAULTS[k])) return;
        config[k] = v;
      });
      this._config = config;
      this.dispatchEvent(new CustomEvent('config-changed', { bubbles: true, composed: true, detail: { config: config } }));
    }
  }

  if (typeof customElements !== 'undefined') {
    if (!customElements.get(CARD)) customElements.define(CARD, LueftenCard);
    if (!customElements.get(EDITOR)) customElements.define(EDITOR, LueftenCardEditor);
    window.customCards = window.customCards || [];
    if (!window.customCards.some((c) => c.type === CARD)) {
      window.customCards.push({
        type: CARD,
        name: 'Lüften Card',
        description: 'Shows in which rooms airing out helps right now.',
        preview: false,
        documentationURL: 'https://github.com/grkpi/lueften-card'
      });
    }
    console.info('%c LÜFTEN-CARD %c ' + VERSION + ' ', 'background:#4aa3e8;color:#fff;font-weight:700', '');
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { buildHtml: buildHtml, DEFAULTS: DEFAULTS, TEXT: TEXT, absolute: absolute, VERSION: VERSION };
  }
})();
