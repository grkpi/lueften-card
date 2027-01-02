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

  const VERSION = '0.3.1';
  const CARD = 'lueften-card';
  const EDITOR = 'lueften-card-editor';

  const DEFAULTS = {
    title: '',
    show_title: true,
    subtitle: '',
    show_subtitle: true,
    compact: false,
    house: 'auto',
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
    longer_if_urgent: true,
    fan_enough_minutes: 30,
    clearly_drier_above: 2,
    trend_threshold: 3,
    cool_below: 16,
    warmer_outside_above: 3,
    dew_point_margin: 3,
    humid_hours: 3,
    co2_above: 1000,
    co2_urgent_above: 2000,
    co2_enough_below: 800
  };
  // House around the rooms: by the number of floors and rooms, roof and walls,
  // roof only, or nothing.
  const HOUSE_MODES = ['auto', 'full', 'roof', 'none'];
  const MINUTE = 60000;
  const DAY = 86400000;
  // Trend: humidity now compared with this many minutes ago.
  const TREND_MINUTES = 60;
  // Time above the limit: hourly means for the last days, daily means before.
  const HOURLY_MEANS_DAYS = 7;
  const DAILY_MEANS_DAYS = 90;
  // A smart plug with a dehumidifier counts as drying from this power.
  const DRYING_WATT = 30;
  // CO₂ of the outside air in ppm; there is hardly ever a sensor for it.
  const OUTDOOR_CO2 = 440;
  // The card checks itself this often, without any state change.
  const TICK = 30000;
  const PAST_INTERVAL = 5 * MINUTE;
  const MEANS_INTERVAL = 15 * MINUTE;
  // First retry after a failed request (just below TICK), doubled each time.
  const FIRST_RETRY = 25000;
  const MAX_RETRY = 15 * MINUTE;
  // Ask again if a request was never answered.
  const REQUEST_TIMEOUT = MINUTE;

  const TEXT = {
    de: {
      title: 'Lüften',
      subtitle: 'Welche Zimmer haben eine zu hohe Luftfeuchtigkeit?',
      subtitleRoom: 'Lohnt sich Lüften gerade?',
      outside: 'Referenz draußen',
      outsideWeather: 'Referenz draußen (Wetter)',
      closeTitle: 'Fenster schließen',
      close: 'Schließen',
      whyHumid: 'draußen feuchter',
      whyCool: 'kühlt aus',
      outShort: 'draußen',
      outShortWeather: 'draußen (Wetter)',
      rulesTitle: 'So entscheidet die Karte',
      warmText: (d) => ` Draußen ist es aber ${d} wärmer als drinnen: Lüften heizt die Räume auf, besser morgens oder abends.`,
      heatOn: 'Heizung läuft',
      dryOn: 'Luftentfeuchter läuft',
      dewTitle: (td, gap, below) => (below ? `Wand unter dem Taupunkt der Raumluft (${td}): Tauwasser möglich` : `Taupunkt der Raumluft ${td}, die Wand ist nur ${gap} wärmer`),
      since: (h, g) => `seit ${h < 24 ? h + ' h' : (Math.round(h / 24) === 1 ? '1 Tag' : Math.round(h / 24) + ' Tagen')} > ${g} %`,
      sinceShort: (h) => (h < 24 ? h + ' h' : Math.round(h / 24) + ' T'),
      ruleDew: (d) => ` Das Tropfen-Thermometer an einem Wandsensor zeigt, wie viel wärmer die Wand noch ist als der Taupunkt der Raumluft, sobald es weniger als ${d} K sind; rot heißt: Tauwasser möglich.`,
      ruleSince: (h) => ` „… h > … %“ zeigt, dass ein Raum schon mindestens ${h} Stunden über seiner Grenze liegt.`,
      trend: (d, m) => `${d > 0 ? '+' : '−'}${Math.abs(d)} Punkte in ${m} min`,
      ruleTrend: (t, m) => ` Der Pfeil neben der Feuchte zeigt, dass sie in den letzten ${m} Minuten um mindestens ${t} Punkte gestiegen oder gefallen ist.`,
      ok: 'Alles gut',
      one: 'Raum jetzt lüften',
      many: 'Räume jetzt lüften',
      okText: 'Kein Raum ist zu feucht, oder draußen ist die Luft gerade nicht trockener.',
      allPointlessText: 'Draußen ist die Luft kaum trockener als drinnen. Lüften bringt gerade nichts.',
      pointless: 'Lüften bringt nichts',
      rulePointless: (d) => ` „Lüften bringt nichts“ (oder das Symbol mit dem durchgestrichenen Fenster) heißt: Der Raum ist nicht einmal ${d} g/m³ feuchter als die Außenluft, oder draußen ist es sogar feuchter.`,
      urgentCount: (n) => `Davon ${n} dringend. `,
      alreadyAiring: (n) => (n === 1 ? '1 weiterer lüftet schon. ' : `${n} weitere lüften schon. `),
      oneAiring: 'Raum lüftet gerade',
      manyAiring: 'Räume lüften gerade',
      nothingElse: 'Kein weiterer Raum muss jetzt gelüftet werden.',
      airText: (m) => `Draußen ist die Luft deutlich trockener. ${m} Minuten Stoßlüften helfen am meisten.`,
      airLow: 'Draußen ist die Luft etwas trockener. Lüften hilft, wirkt aber langsam.',
      ranking: 'Größter Effekt zuerst',
      urgent: 'dringend',
      possible: 'möglich',
      downTo: 'bis',
      afterTitle: 'Relative Feuchte jetzt → bestenfalls nach dem Lüften (Luft ganz getauscht und wieder auf Raumtemperatur)',
      ruleAfter: ' „62 % → bis 48 %“ in der Rangliste heißt: relative Feuchte jetzt und bestenfalls nach dem Lüften, wenn die Luft ganz getauscht und wieder auf Raumtemperatur ist. Wände und Möbel geben danach noch Feuchte ab.',
      inside: 'innen',
      markerBoth: 'Blaue Marke = Wert draußen',
      co2Goal: 'CO₂ jetzt → Ziel beim Lüften',
      co2Names: (names) => `Zu viel CO₂: ${names}. `,
      co2Rooms: (n) => `Zu viel CO₂ in ${n} Räumen. `,
      co2First: 'Das geht vor, auch wenn es draußen feuchter ist. ',
      co2Air: (m) => `${m} Minuten Stoßlüften helfen am meisten.`,
      ruleCo2: (p) => ` CO₂: Lüften lohnt ab ${p.above} ppm, dringend ab ${p.urgentAbove} ppm; bei offenem Fenster reicht es unter ${p.enoughBelow} ppm. Zu viel CO₂ geht vor: Der Wert steht dann groß in der Kachel, und die Karte rät erst wieder zum Schließen, wenn er niedrig genug ist.`,
      marker: 'Blaue Marke = Feuchte draußen',
      house: 'Das Haus im Querschnitt',
      flat: 'Die Räume',
      st3: 'Dringend',
      st2: 'Lüften lohnt',
      st1: 'Beobachten',
      st0: 'Alles gut',
      noFloor: 'Ohne Etage',
      wall: 'Wand',
      pct: (n) => `${n} %`,
      pctSign: ' %',
      rule: (p) => `Lüften lohnt ab ${p.room} % relativer Feuchte (Keller ${p.basement} %, Bäder ${p.bathroom} %, Wandsensoren ${p.wall} %), wenn der Raum mindestens ${p.minDifference} g/m³ feuchter ist als die Außenluft. Dringend ab ${p.urgentAbove} Punkten darüber. Tippen auf einen Raum zeigt den Verlauf. Das Fenstersymbol zeigt, wie lange dort schon gelüftet wird; ab ${p.airingMinutes} Minuten wird es orange${p.airingIsAutomatic ? ' (je nach Außentemperatur)' : ''}${p.longMinutes ? `, in einem dringenden Raum erst ab ${p.longMinutes}` : ''}. Das Lüftersymbol zeigt, wie lange ein elektrischer Lüfter läuft; ab ${p.fanMinutes} Minuten wird es orange. Rot heißt: Fenster schließen, draußen ist die Luft feuchter als drinnen${p.coolBelow > 0 ? ` oder der Raum ist nach der Lüftdauer unter ${p.coolBelow} °C abgekühlt` : ''}. Das Heizkörpersymbol zeigt: Bei offenem Fenster läuft im Raum die Heizung. Das Entfeuchtersymbol zeigt einen laufenden Luftentfeuchter.`,
      eNoRooms: 'Kein Feuchte- oder CO₂-Sensor trägt eines der Klima-Labels.',
      eNoOutside: 'Kein Feuchtesensor trägt das Außen-Label, und keine Wetter-Entität liefert Feuchte und Temperatur.',
      eNoOutsideTemp: 'Zum Außensensor wurde keine Temperatur gefunden.',
      eNoArea: 'Ohne Bereich',
      eNoTemp: 'Ohne Temperatur',
      eInternal: 'Die Karte konnte nicht aufgebaut werden. Die Ursache steht in der Browser-Konsole.'
    },
    en: {
      title: 'Lüften',
      subtitle: 'Which rooms are too humid right now?',
      subtitleRoom: 'Is it worth airing right now?',
      outside: 'Outdoor reference',
      outsideWeather: 'Outdoor reference (weather)',
      closeTitle: 'Close windows',
      close: 'Close',
      whyHumid: 'more humid outside',
      whyCool: 'cooling down',
      outShort: 'outside',
      outShortWeather: 'outside (weather)',
      rulesTitle: 'How the card decides',
      warmText: (d) => ` But it is ${d} warmer outside than inside: airing heats the rooms up, better in the morning or evening.`,
      heatOn: 'Heating is on',
      dryOn: 'Dehumidifier is running',
      dewTitle: (td, gap, below) => (below ? `Wall below the dew point of the room air (${td}): condensation possible` : `Dew point of the room air ${td}, the wall is only ${gap} warmer`),
      since: (h, g) => `${h < 24 ? h + ' h' : (Math.round(h / 24) === 1 ? '1 day' : Math.round(h / 24) + ' days')} > ${g}%`,
      sinceShort: (h) => (h < 24 ? h + ' h' : Math.round(h / 24) + ' d'),
      ruleDew: (d) => ` The drop thermometer on a wall sensor shows how much warmer the wall still is than the dew point of the room air, once it is less than ${d} K; red means: condensation possible.`,
      ruleSince: (h) => ` “… h > …%” shows that a room has been above its limit for at least ${h} hours.`,
      trend: (d, m) => `${d > 0 ? '+' : '−'}${Math.abs(d)} points in ${m} min`,
      ruleTrend: (t, m) => ` The arrow next to the humidity shows that it has risen or fallen by at least ${t} points in the last ${m} minutes.`,
      ok: 'All good',
      one: 'room to air out now',
      many: 'rooms to air out now',
      okText: 'No room is too humid, or the air outside is not drier right now.',
      allPointlessText: 'The air outside is hardly drier than inside. Airing won’t help right now.',
      pointless: 'airing won’t help',
      rulePointless: (d) => ` “airing won’t help” (or the icon with the crossed-out window) means: the room holds less than ${d} g/m³ more moisture than the outside air, or it is even more humid outside.`,
      urgentCount: (n) => `${n} of them urgent. `,
      alreadyAiring: (n) => `${n} more already airing. `,
      oneAiring: 'room is airing now',
      manyAiring: 'rooms are airing now',
      nothingElse: 'No other room needs airing right now.',
      airText: (m) => `The air outside is clearly drier. ${m} minutes with the windows wide open helps most.`,
      airLow: 'The air outside is slightly drier. Airing out helps, but slowly.',
      ranking: 'Biggest effect first',
      urgent: 'urgent',
      possible: 'possible',
      downTo: 'min.',
      afterTitle: 'Relative humidity now → at best after airing (all air exchanged and back at room temperature)',
      ruleAfter: ' “62% → min. 48%” in the ranking means: relative humidity now and at best after airing, once all the air has been exchanged and is back at room temperature. Walls and furniture still release moisture afterwards.',
      inside: 'inside',
      markerBoth: 'Blue mark = value outside',
      co2Goal: 'CO₂ now → goal when airing',
      co2Names: (names) => `Too much CO₂: ${names}. `,
      co2Rooms: (n) => `Too much CO₂ in ${n} rooms. `,
      co2First: 'This comes first, even if it is more humid outside. ',
      co2Air: (m) => `${m} minutes with the windows wide open helps most.`,
      ruleCo2: (p) => ` CO₂: airing is worthwhile from ${p.above} ppm, urgent from ${p.urgentAbove} ppm; with the window open, below ${p.enoughBelow} ppm is enough. Too much CO₂ comes first: the value is then the big number in the tile, and the card advises closing the window only once it is low enough.`,
      marker: 'Blue mark = humidity outside',
      house: 'The house in cross-section',
      flat: 'The rooms',
      st3: 'Urgent',
      st2: 'Worth airing',
      st1: 'Watch',
      st0: 'All good',
      noFloor: 'No floor',
      wall: 'wall',
      pct: (n) => `${n}%`,
      pctSign: '%',
      rule: (p) => `Airing out is worthwhile above ${p.room}% relative humidity (basement ${p.basement}%, bathrooms ${p.bathroom}%, wall sensors ${p.wall}%) if the room holds at least ${p.minDifference} g/m³ more moisture than the outside air. Urgent from ${p.urgentAbove} points above that. Tap a room to see its history. The window icon shows how long the room has been aired; it turns orange after ${p.airingMinutes} minutes${p.airingIsAutomatic ? ' (depending on the outdoor temperature)' : ''}${p.longMinutes ? `, in an urgent room only after ${p.longMinutes}` : ''}. The fan icon shows how long an electric fan has been running; it turns orange after ${p.fanMinutes} minutes. Red means: close the window, the air outside holds more moisture than inside${p.coolBelow > 0 ? ` or the room has cooled below ${p.coolBelow} °C after the airing time` : ''}. The radiator icon shows that the heating in the room is on while a window is open. The dehumidifier icon shows a running dehumidifier.`,
      eNoRooms: 'No humidity or CO₂ sensor carries one of the climate labels.',
      eNoOutside: 'No humidity sensor carries the outdoor label, and no weather entity provides humidity and temperature.',
      eNoOutsideTemp: 'No temperature was found for the outdoor sensor.',
      eNoArea: 'Without area',
      eNoTemp: 'Without temperature',
      eInternal: 'The card could not be built. The browser console shows the cause.'
    }
  };

  const EDITOR_TEXT = {
    de: {
      title: 'Überschrift (leer = „Lüften“)',
      show_title: 'Überschrift anzeigen',
      subtitle: 'Untertitel (leer = automatisch; nicht auf Tablets und in der kompakten Ansicht)',
      show_subtitle: 'Untertitel anzeigen',
      compact: 'Kompakte Ansicht (nur die Räume)',
      house: 'Rahmen um die Räume',
      house_auto: 'Automatisch (nach Etagen und Räumen)',
      house_full: 'Dach und Wände',
      house_roof: 'Nur Dach',
      house_none: 'Ohne',
      sec_look: 'Optik',
      sec_labels: 'Labels',
      sec_limits: 'Grenzen relative Feuchte',
      sec_rules: 'Regeln',
      sec_co2: 'CO₂',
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
      longer_if_urgent: 'Lüftdauer verdoppeln, solange der Raum dringend ist (nur ohne feste Lüftdauer)',
      fan_enough_minutes: 'Lüftersymbol orange ab Minuten',
      clearly_drier_above: '„Deutlich trockener“ ab Abstand (g/m³)',
      trend_threshold: 'Trendpfeil ab Punkten pro Stunde (0 = aus)',
      cool_below: 'Raum kühlt aus unter (°C, 0 = aus)',
      warmer_outside_above: 'Sommerhinweis, wenn draußen wärmer um (°C, 0 = aus)',
      dew_point_margin: 'Wandsensor: Hinweis, wenn Wand weniger über dem Taupunkt als (K, 0 = aus)',
      humid_hours: '„Seit … h über der Grenze“ ab Stunden (0 = aus)',
      co2_above: 'Lüften lohnt ab (ppm, 0 = CO₂ nicht beachten)',
      co2_urgent_above: 'Dringend ab (ppm)',
      co2_enough_below: 'Bei offenem Fenster genug gelüftet unter (ppm)'
    },
    en: {
      title: 'Title (empty = “Lüften”)',
      show_title: 'Show the title',
      subtitle: 'Subtitle (empty = automatic; not on tablets and in the compact view)',
      show_subtitle: 'Show the subtitle',
      compact: 'Compact view (rooms only)',
      house: 'Frame around the rooms',
      house_auto: 'Automatic (by floors and rooms)',
      house_full: 'Roof and walls',
      house_roof: 'Roof only',
      house_none: 'None',
      sec_look: 'Appearance',
      sec_labels: 'Labels',
      sec_limits: 'Relative humidity limits',
      sec_rules: 'Rules',
      sec_co2: 'CO₂',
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
      longer_if_urgent: 'Double the airing time while the room is urgent (only without a fixed airing time)',
      fan_enough_minutes: 'Fan icon orange after minutes',
      clearly_drier_above: '“Clearly drier” from difference (g/m³)',
      trend_threshold: 'Trend arrow from points per hour (0 = off)',
      cool_below: 'Room cooling down below (°C, 0 = off)',
      warmer_outside_above: 'Summer note when warmer outside by (°C, 0 = off)',
      dew_point_margin: 'Wall sensor: note when the wall is less above the dew point than (K, 0 = off)',
      humid_hours: '“… h above the limit” from hours (0 = off)',
      co2_above: 'Airing worthwhile from (ppm, 0 = ignore CO₂)',
      co2_urgent_above: 'Urgent from (ppm)',
      co2_enough_below: 'With the window open, aired enough below (ppm)'
    }
  };

  const LABEL_KEYS = ['labels_room', 'labels_basement', 'labels_bathroom', 'labels_wall', 'labels_outdoor', 'labels_opening', 'labels_fan', 'labels_dehumidifier'];
  const OPENING_CLASSES = ['window', 'door', 'opening', 'garage_door', 'garage', 'gate'];
  const OUTPUT_DOMAINS = ['fan', 'humidifier', 'switch', 'light'];

  // Room levels, also used as CSS classes s0 to s3.
  const LEVEL_OK = 0;
  const LEVEL_WATCH = 1;
  const LEVEL_AIR = 2;
  const LEVEL_URGENT = 3;

  const lower = (text) => String(text == null ? '' : text).toLowerCase();
  const toNumber = (value, fallback) => { const n = parseFloat(value); return isNaN(n) ? fallback : n; };
  const escapeHtml = (text) => String(text == null ? '' : text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  const domainOf = (id) => id.slice(0, id.indexOf('.'));
  const isFahrenheit = (unit) => /F/i.test(unit || '');
  const toCelsius = (value, unit) => (isFahrenheit(unit) ? (value - 32) * 5 / 9 : value);
  const pickTexts = (table, language) => table[lower(language).split('-')[0]] || table.en;

  /** Language of the user as a tag that Intl accepts; an invalid one would throw. */
  const languageOf = (hass) => {
    const wanted = String((hass && hass.locale && hass.locale.language) || (hass && hass.language) || 'en').replace(/_/g, '-');
    try { return Intl.getCanonicalLocales(wanted)[0] || 'en'; } catch (err) { return 'en'; }
  };

  /** Number format and sort order per language; creating them is slow, so keep them. */
  const intlCache = new Map();
  const intlFor = (language) => {
    let entry = intlCache.get(language);
    if (!entry) {
      entry = {
        oneDecimal: new Intl.NumberFormat(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
        collator: new Intl.Collator(language)
      };
      intlCache.set(language, entry);
    }
    return entry;
  };

  /** Label list from config: array or comma separated string, lower case. */
  const labelList = (value) => {
    const list = Array.isArray(value) ? value : String(value == null ? '' : value).split(',');
    return list.map((label) => lower(label).trim()).filter(Boolean);
  };

  /** Absolute humidity in g/m³ (Magnus formula), temperature in °C. */
  const absoluteHumidity = (celsius, humidity) => 216.7 * (humidity / 100 * 6.112 * Math.exp(17.62 * celsius / (243.12 + celsius))) / (273.15 + celsius);

  /** Dew point in °C (same constants as absoluteHumidity). */
  const dewPoint = (celsius, humidity) => {
    const gamma = Math.log(humidity / 100) + 17.62 * celsius / (243.12 + celsius);
    return 243.12 * gamma / (17.62 - gamma);
  };

  /** Airing time by outdoor temperature: the colder, the faster the air is exchanged. */
  const autoAiringMinutes = (celsius) => (isNaN(celsius) ? 10 : celsius < 4 ? 5 : celsius < 8 ? 10 : celsius < 12 ? 15 : celsius < 16 ? 20 : 25);

  /**
   * Full hours a sensor has been above the limit without a break, from its
   * mean values; null if it is not above or shorter than minHours.
   */
  function hoursAboveLimit(means, humidity, limit, minHours, now) {
    if (!(minHours > 0) || !means || !(humidity > limit)) return null;
    let lastBelow = -Infinity;
    means.forEach((mean) => { if (!(mean.value > limit) && mean.start > lastBelow) lastBelow = mean.start; });
    let since = Infinity;
    means.forEach((mean) => { if (mean.start > lastBelow && mean.start < since) since = mean.start; });
    if (since === Infinity) return null;
    const hours = Math.floor((now - since) / 3600000);
    return hours >= minHours ? hours : null;
  }

  /** Config values as numbers and label lists, with defaults filled in. */
  function readSettings(config, states) {
    const merged = Object.assign({}, DEFAULTS, config || {});
    const number = (key) => toNumber(merged[key], DEFAULTS[key]);
    const helper = merged.min_difference_entity ? states[merged.min_difference_entity] : null;
    return {
      title: merged.title,
      showTitle: merged.show_title !== false,
      subtitle: merged.subtitle,
      showSubtitle: merged.show_subtitle !== false,
      compact: merged.compact,
      house: HOUSE_MODES.includes(merged.house) ? merged.house : DEFAULTS.house,
      weatherEntity: merged.weather_entity,
      helperEntity: merged.min_difference_entity,
      labels: {
        room: labelList(merged.labels_room),
        basement: labelList(merged.labels_basement),
        bathroom: labelList(merged.labels_bathroom),
        wall: labelList(merged.labels_wall),
        outdoor: labelList(merged.labels_outdoor),
        opening: labelList(merged.labels_opening),
        fan: labelList(merged.labels_fan),
        dehumidifier: labelList(merged.labels_dehumidifier)
      },
      limits: {
        room: number('limit_room'),
        basement: number('limit_basement'),
        bathroom: number('limit_bathroom'),
        wall: number('limit_wall')
      },
      urgentAbove: number('urgent_above'),
      minDifference: toNumber(helper ? helper.state : null, number('min_difference')),
      airingMinutes: toNumber(merged.airing_enough_minutes, null),
      longerIfUrgent: merged.longer_if_urgent !== false,
      fanMinutes: number('fan_enough_minutes'),
      clearlyDrierAbove: number('clearly_drier_above'),
      trendThreshold: number('trend_threshold'),
      coolBelow: number('cool_below'),
      warmerOutsideAbove: number('warmer_outside_above'),
      dewPointMargin: number('dew_point_margin'),
      humidHours: number('humid_hours'),
      co2: { above: number('co2_above'), urgentAbove: number('co2_urgent_above'), enoughBelow: number('co2_enough_below') }
    };
  }

  /** Lookups in the registries of Home Assistant: device, area and labels of an entity. */
  function createRegistry(hass, labelNames) {
    const entities = hass.entities || {};
    const devices = hass.devices || {};
    const names = labelNames || {};
    const cache = new Map();

    // Each label counts with its id and, if known, its current name.
    const expandLabels = (ids) => {
      const labels = [];
      (ids || []).forEach((id) => {
        const key = lower(id);
        labels.push(key);
        if (hasOwn(names, key) && names[key]) labels.push(names[key]);
      });
      return labels;
    };

    const lookUp = (id) => {
      let entry = cache.get(id);
      if (!entry) {
        const entity = entities[id] || null;
        const deviceId = (entity && entity.device_id) || null;
        const device = (deviceId && devices[deviceId]) || null;
        entry = {
          deviceId: deviceId,
          device: device,
          area: (entity && (entity.area_id || (device && device.area_id))) || null,
          isConfig: !!(entity && entity.entity_category),
          ownLabels: expandLabels(entity && entity.labels),
          deviceLabels: expandLabels(device && device.labels)
        };
        cache.set(id, entry);
      }
      return entry;
    };

    // Number of switchable outputs per device, only counted when needed.
    let outputCounts = null;
    const outputCount = (deviceId) => {
      if (!outputCounts) {
        outputCounts = new Map();
        Object.keys(entities).forEach((id) => {
          const entity = entities[id];
          if (!entity || !entity.device_id || entity.entity_category || !OUTPUT_DOMAINS.includes(domainOf(id))) return;
          outputCounts.set(entity.device_id, (outputCounts.get(entity.device_id) || 0) + 1);
        });
      }
      return outputCounts.get(deviceId) || 0;
    };

    const hasOwnLabel = (id, labels) => lookUp(id).ownLabels.some((label) => labels.includes(label));
    const hasDeviceLabel = (id, labels) => lookUp(id).deviceLabels.some((label) => labels.includes(label));
    return {
      lookUp: lookUp,
      areaOf: (id) => lookUp(id).area,
      deviceIdOf: (id) => lookUp(id).deviceId,
      outputCount: outputCount,
      hasOwnLabel: hasOwnLabel,
      hasDeviceLabel: hasDeviceLabel,
      hasLabel: (id, labels) => hasOwnLabel(id, labels) || hasDeviceLabel(id, labels),
      allLabels: (id) => lookUp(id).ownLabels.concat(lookUp(id).deviceLabels)
    };
  }

  /** Sorts the entities the card can use by kind, in one pass over all states. */
  function groupEntities(states) {
    const groups = { humidity: [], temperature: [], power: [], co2: [], openings: [], thermostats: [], outputs: [], weather: [] };
    Object.keys(states).forEach((id) => {
      const domain = domainOf(id);
      if (domain === 'sensor') {
        const deviceClass = (states[id].attributes || {}).device_class;
        if (deviceClass === 'humidity' || deviceClass === 'temperature' || deviceClass === 'power') groups[deviceClass].push(id);
        else if (deviceClass === 'carbon_dioxide') groups.co2.push(id);
      } else if (domain === 'binary_sensor' || domain === 'cover') groups.openings.push(id);
      else if (domain === 'climate') groups.thermostats.push(id);
      else if (domain === 'weather') groups.weather.push(id);
      else if (OUTPUT_DOMAINS.includes(domain)) groups.outputs.push(id);
    });
    return groups;
  }

  /**
   * Evaluates the states: everything the card shows, still without HTML.
   * Pure function of its arguments; see buildHtml for them.
   * watched lists the entities the result depends on, so the card can ignore
   * the state changes of all others.
   */
  function buildModel(hass, config, now, labelNames, past, means) {
    const states = hass.states || {};
    const areas = hass.areas || {};
    const floors = hass.floors || {};
    const settings = readSettings(config, states);
    const registry = createRegistry(hass, labelNames);
    const language = languageOf(hass);
    const texts = pickTexts(TEXT, language);
    const groups = groupEntities(states);
    const watched = new Set();
    if (settings.helperEntity) watched.add(settings.helperEntity);

    const attributesOf = (id) => states[id].attributes || {};
    const stateNumber = (id) => parseFloat(states[id].state);
    const changedAt = (id) => Date.parse(states[id].last_changed) || now;
    const minutesSince = (map, area) => (map.has(area) ? Math.max(0, Math.floor((now - map.get(area)) / 60000)) : null);

    // --- Temperatures: same device first, else same area with a common label ---
    const noTemperature = { celsius: NaN, value: NaN, unit: '' };
    const temperatureByDevice = new Map();
    const usableTemperatures = groups.temperature.filter((id) => !isNaN(stateNumber(id)));
    usableTemperatures.forEach((id) => {
      const deviceId = registry.deviceIdOf(id);
      if (deviceId && !temperatureByDevice.has(deviceId)) temperatureByDevice.set(deviceId, id);
    });
    const temperatureOf = (humidityId) => {
      let id = temperatureByDevice.get(registry.deviceIdOf(humidityId));
      if (!id) {
        const area = registry.areaOf(humidityId);
        const labels = registry.allLabels(humidityId);
        id = area ? usableTemperatures.find((other) => registry.areaOf(other) === area && registry.hasLabel(other, labels)) : null;
      }
      if (!id) return noTemperature;
      const value = stateNumber(id);
      const unit = attributesOf(id).unit_of_measurement || '°C';
      return { celsius: toCelsius(value, unit), value: value, unit: unit };
    };

    // --- Outdoor reference: labelled sensor, else a weather entity (the
    // configured one, otherwise the first with humidity and temperature) ---
    const outdoorIds = groups.humidity.filter((id) => registry.hasLabel(id, settings.labels.outdoor));
    const outdoorId = outdoorIds.find((id) => !isNaN(stateNumber(id))) || null;
    const hasWeatherValues = (id) => !!(id && id.startsWith('weather.') && states[id] &&
      !isNaN(parseFloat(attributesOf(id).humidity)) && !isNaN(parseFloat(attributesOf(id).temperature)));
    let weatherId = null;
    if (!outdoorId) {
      if (settings.weatherEntity) weatherId = hasWeatherValues(settings.weatherEntity) ? settings.weatherEntity : null;
      else weatherId = groups.weather.slice().sort().find(hasWeatherValues) || null;
      groups.weather.forEach((id) => watched.add(id));
    }
    const outdoor = { id: outdoorId || weatherId, isWeather: !!weatherId, humidity: NaN, temperature: noTemperature };
    if (outdoorId) {
      outdoor.humidity = stateNumber(outdoorId);
      outdoor.temperature = temperatureOf(outdoorId);
    } else if (weatherId) {
      const attributes = attributesOf(weatherId);
      const value = parseFloat(attributes.temperature);
      const unit = attributes.temperature_unit || '°C';
      outdoor.humidity = parseFloat(attributes.humidity);
      outdoor.temperature = { celsius: toCelsius(value, unit), value: value, unit: unit };
    }
    outdoor.absolute = absoluteHumidity(outdoor.temperature.celsius, outdoor.humidity);

    const airingIsAutomatic = settings.airingMinutes === null;
    const airingMinutes = airingIsAutomatic ? autoAiringMinutes(outdoor.temperature.celsius) : settings.airingMinutes;
    // A room that is still urgent after the airing time (e.g. after a shower)
    // gets twice as long, never more. A fixed airing time always counts as it is.
    const longMinutes = airingIsAutomatic && settings.longerIfUrgent ? airingMinutes * 2 : null;

    // --- Open windows and doors to the outside, longest per area ---
    const leadsOutside = (id) => registry.hasOwnLabel(id, settings.labels.opening) ||
      (registry.hasDeviceLabel(id, settings.labels.opening) && OPENING_CLASSES.includes(attributesOf(id).device_class));
    const isOpen = (id) => (id.startsWith('cover.') ? ['open', 'opening', 'closing'].includes(states[id].state) : states[id].state === 'on');
    const openSince = new Map();
    const openEntity = new Map();
    groups.openings.filter(leadsOutside).forEach((id) => {
      watched.add(id);
      const area = registry.areaOf(id);
      const since = changedAt(id);
      if (!area || !isOpen(id) || (openSince.has(area) && openSince.get(area) <= since)) return;
      openSince.set(area, since);
      openEntity.set(area, id);
    });

    // --- Heating: a thermostat that is heating right now; without
    // hvac_action, one in mode heat ---
    const heatingAreas = new Set();
    groups.thermostats.forEach((id) => {
      const area = registry.areaOf(id);
      if (!area) return;
      watched.add(id);
      const action = attributesOf(id).hvac_action;
      if (action ? ['heating', 'preheating'].includes(action) : states[id].state === 'heat') heatingAreas.add(area);
    });

    // --- Fans and dehumidifiers: fan.* / humidifier.*, or switch.* / light.*
    // (relays and smart plugs often show up as light). A label on the entity
    // always counts. A label only on the device counts for the native domain,
    // and for switch.* / light.* if the device has exactly one such output
    // (config entities like a child lock do not count). ---
    const isLabelledOutput = (id, labels, nativeDomain) => {
      const domain = domainOf(id);
      if ((domain !== nativeDomain && domain !== 'switch' && domain !== 'light') || registry.lookUp(id).isConfig) return false;
      if (registry.hasOwnLabel(id, labels)) return true;
      if (!registry.hasDeviceLabel(id, labels)) return false;
      return domain === nativeDomain || registry.outputCount(registry.deviceIdOf(id)) === 1;
    };
    // A binary_sensor counts as a fan with a label of its own, e.g. a threshold
    // helper on the power of a cooker hood, whose light alone is not a fan.
    const isFanSensor = (id) => domainOf(id) === 'binary_sensor' && registry.hasOwnLabel(id, settings.labels.fan);
    const fanSince = new Map();
    groups.outputs.filter((id) => isLabelledOutput(id, settings.labels.fan, 'fan')).concat(groups.openings.filter(isFanSensor)).forEach((id) => {
      watched.add(id);
      const area = registry.areaOf(id);
      if (!area || states[id].state !== 'on') return;
      const since = changedAt(id);
      fanSince.set(area, fanSince.has(area) ? Math.min(fanSince.get(area), since) : since);
    });

    // A dehumidifier has to be drying, not just on. humidifier.* reports that
    // as action; a smart plug with a power sensor in the same device counts
    // from DRYING_WATT, without a power sensor "on" counts.
    const dryingAreas = new Set();
    const dehumidifiers = groups.outputs.filter((id) => isLabelledOutput(id, settings.labels.dehumidifier, 'humidifier'));
    const powerByDevice = new Map();
    if (dehumidifiers.length) {
      const deviceIds = new Set(dehumidifiers.map(registry.deviceIdOf).filter(Boolean));
      groups.power.forEach((id) => {
        const deviceId = registry.deviceIdOf(id);
        if (!deviceIds.has(deviceId)) return;
        watched.add(id);
        let watt = stateNumber(id);
        if (isNaN(watt)) return;
        if (/^kW$/i.test(attributesOf(id).unit_of_measurement || '')) watt *= 1000;
        powerByDevice.set(deviceId, Math.max(powerByDevice.get(deviceId) || 0, watt));
      });
    }
    dehumidifiers.forEach((id) => {
      watched.add(id);
      const area = registry.areaOf(id);
      if (!area || states[id].state !== 'on') return;
      if (domainOf(id) === 'humidifier') {
        const action = attributesOf(id).action;
        if (action && action !== 'drying') return;
      } else if (powerByDevice.get(registry.deviceIdOf(id)) < DRYING_WATT) return;
      dryingAreas.add(area);
    });

    // --- Rooms: every humidity sensor with a climate label ---
    const roomTypes = [
      { labels: settings.labels.wall, limit: settings.limits.wall, isWall: true },
      { labels: settings.labels.bathroom, limit: settings.limits.bathroom, isWall: false },
      { labels: settings.labels.basement, limit: settings.limits.basement, isWall: false },
      { labels: settings.labels.room, limit: settings.limits.room, isWall: false }
    ];
    const sensors = [];
    groups.humidity.forEach((id) => {
      const type = roomTypes.find((candidate) => registry.hasLabel(id, candidate.labels));
      if (type) sensors.push({ id: id, type: type, area: registry.areaOf(id), humidity: stateNumber(id), temperature: temperatureOf(id) });
    });
    // Tiles a CO₂ sensor can belong to: those of its area, or without an area
    // those of the same device.
    const tilesFor = (id) => {
      const area = registry.areaOf(id);
      const deviceId = registry.deviceIdOf(id);
      return sensors.filter((sensor) => (area ? sensor.area === area
        : !sensor.area && (sensor.id === id || (deviceId !== null && registry.deviceIdOf(sensor.id) === deviceId))));
    };
    // A CO₂ sensor with a climate label makes a room of its own where no
    // humidity sensor does. Without a label it never adds a tile.
    if (settings.co2.above > 0) {
      const co2Types = roomTypes.filter((candidate) => !candidate.isWall);
      groups.co2.forEach((id) => {
        const type = co2Types.find((candidate) => registry.hasLabel(id, candidate.labels));
        if (!type || tilesFor(id).length > 0) return;
        sensors.push({ id: id, type: type, area: registry.areaOf(id), humidity: NaN, temperature: temperatureOf(id), isCo2Only: true });
      });
    }
    const sensorsPerArea = new Map();
    sensors.forEach((sensor) => sensorsPerArea.set(sensor.area, (sensorsPerArea.get(sensor.area) || 0) + 1));

    // A temperature sensor matters if it shares a device or area with a
    // humidity sensor in use, even while it has no value.
    const usedHumidity = outdoorIds.concat(sensors.map((sensor) => sensor.id));
    const usedDevices = new Set(usedHumidity.map(registry.deviceIdOf).filter(Boolean));
    const usedAreas = new Set(usedHumidity.map(registry.areaOf).filter(Boolean));
    usedHumidity.forEach((id) => watched.add(id));
    groups.temperature.forEach((id) => {
      if (usedDevices.has(registry.deviceIdOf(id)) || usedAreas.has(registry.areaOf(id))) watched.add(id);
    });

    // Dew point of the room air per area, from the sensors that are not on
    // the wall (the highest one counts). A wall sensor compares its own
    // temperature with it.
    const airDewPoint = new Map();
    sensors.forEach((sensor) => {
      if (sensor.type.isWall || !sensor.area) return;
      const point = dewPoint(sensor.temperature.celsius, sensor.humidity);
      if (!isNaN(point) && !(airDewPoint.get(sensor.area) >= point)) airDewPoint.set(sensor.area, point);
    });
    const wallDewPoint = (sensor) => {
      const celsius = sensor.temperature.celsius;
      if (!sensor.type.isWall || !(settings.dewPointMargin > 0) || isNaN(celsius) || isNaN(sensor.humidity)) return null;
      const point = airDewPoint.has(sensor.area) ? airDewPoint.get(sensor.area) : dewPoint(celsius, sensor.humidity);
      return celsius - point < settings.dewPointMargin ? { point: point, gap: celsius - point } : null;
    };

    // CO₂ needs no label: a sensor counts for its area. With several tiles in
    // the area it belongs to the one from the same device, else to the first
    // that is not on the wall. The highest value per tile counts.
    const co2BySensor = new Map();
    if (settings.co2.above > 0) {
      groups.co2.forEach((id) => {
        const candidates = tilesFor(id);
        if (candidates.length === 0) return;
        watched.add(id);
        const value = stateNumber(id);
        if (isNaN(value)) return;
        const deviceId = registry.deviceIdOf(id);
        const owner = candidates.find((sensor) => deviceId && registry.deviceIdOf(sensor.id) === deviceId) ||
          candidates.find((sensor) => !sensor.type.isWall) || candidates[0];
        const known = co2BySensor.get(owner.id);
        if (!known || known.value < value) co2BySensor.set(owner.id, { id: id, value: value });
      });
    }
    // With the window open, airing goes on until the lower limit is reached;
    // otherwise the advice would stop as soon as the value drops a little.
    const co2Of = (sensor, isOpenNow) => {
      const co2 = co2BySensor.get(sensor.id);
      if (!co2) return null;
      const limit = isOpenNow ? Math.min(settings.co2.enoughBelow, settings.co2.above) : settings.co2.above;
      const level = co2.value < limit ? LEVEL_OK : (co2.value >= settings.co2.urgentAbove ? LEVEL_URGENT : LEVEL_AIR);
      return { id: co2.id, value: co2.value, level: level };
    };

    // Too much CO₂ comes before humidity, for all tiles of the area: no advice
    // against airing and none to close the window until it is low enough.
    const isTooMuch = (co2) => co2 !== null && co2.level >= LEVEL_AIR;
    const co2Areas = new Set(sensors.filter((sensor) => isTooMuch(co2Of(sensor, openSince.has(sensor.area)))).map((sensor) => sensor.area));

    const deviceName = (id) => {
      const device = registry.lookUp(id).device;
      return String((device && (device.name_by_user || device.name)) || attributesOf(id).friendly_name || id).trim();
    };

    const levelOf = (humidity, limit, isWorthAiring) => {
      if (isWorthAiring && humidity > limit + settings.urgentAbove) return LEVEL_URGENT;
      if (isWorthAiring && humidity > limit) return LEVEL_AIR;
      return humidity > limit - settings.urgentAbove ? LEVEL_WATCH : LEVEL_OK;
    };

    const trendOf = (id, humidity) => {
      const before = past ? past[id] : undefined;
      if (!(settings.trendThreshold > 0) || typeof before !== 'number' || isNaN(humidity)) return 0;
      const change = Math.round(humidity - before);
      return Math.abs(change) >= settings.trendThreshold ? change : 0;
    };

    // Below half the minimum difference airing does nothing, or even harm.
    const pointlessBelow = settings.minDifference / 2;
    const rooms = sensors.map((sensor) => {
      const area = sensor.area ? areas[sensor.area] : null;
      const celsius = sensor.temperature.celsius;
      const absolute = absoluteHumidity(celsius, sensor.humidity);
      const openMinutes = minutesSince(openSince, sensor.area);
      const isOpenNow = openMinutes !== null;
      const co2 = co2Of(sensor, isOpenNow);
      const hasCo2Priority = co2Areas.has(sensor.area);
      const humidityLevel = levelOf(sensor.humidity, sensor.type.limit, absolute - outdoor.absolute >= settings.minDifference);
      // Window open longer than the airing time and the room too cold: the
      // walls cool down, moisture would settle on them. Not for wall sensors:
      // they sit on the cold outer wall and are always colder.
      const isCoolingDown = isOpenNow && !hasCo2Priority && !sensor.type.isWall && openMinutes >= airingMinutes &&
        settings.coolBelow > 0 && celsius < settings.coolBelow;
      return {
        id: sensor.id,
        area: sensor.area,
        areaName: area ? area.name : null,
        floor: area ? (area.floor_id || null) : null,
        name: String((area && sensorsPerArea.get(sensor.area) === 1)
          ? area.name + (sensor.type.isWall ? ' (' + texts.wall + ')' : '')
          : deviceName(sensor.id)),
        limit: sensor.type.limit,
        humidity: sensor.humidity,
        temperature: sensor.temperature,
        absolute: absolute,
        // At the same temperature the relative humidity is proportional to the
        // absolute one: what is left once the room holds only outside air.
        humidityAfter: sensor.humidity * outdoor.absolute / absolute,
        level: isTooMuch(co2) ? Math.max(co2.level, humidityLevel) : humidityLevel,
        humidityLevel: humidityLevel,
        trend: trendOf(sensor.id, sensor.humidity),
        openMinutes: openMinutes,
        openEntity: openEntity.get(sensor.area) || null,
        isTooHumidOutside: isOpenNow && !hasCo2Priority && outdoor.absolute > absolute,
        // Hint for a closed window only: while airing, the room air gets close
        // to the outside air, so this must never ask to close a window.
        isAiringPointless: !isOpenNow && !hasCo2Priority && absolute - outdoor.absolute < pointlessBelow,
        isCoolingDown: isCoolingDown,
        isHeating: isOpenNow && heatingAreas.has(sensor.area),
        fanMinutes: minutesSince(fanSince, sensor.area),
        isDrying: dryingAreas.has(sensor.area),
        dew: wallDewPoint(sensor),
        co2: co2,
        isCo2Reason: isTooMuch(co2),
        isCo2Only: Boolean(sensor.isCo2Only),
        hoursAbove: hoursAboveLimit(means ? means[sensor.id] : null, sensor.humidity, sensor.type.limit, settings.humidHours, now)
      };
    });
    // The window belongs to the whole area, so all its sensors get the same
    // limit. Wall sensors do not extend it: the cold wall stays humid longer.
    const urgentAreas = new Set(sensors
      .filter((sensor, index) => !sensor.type.isWall && rooms[index].level === LEVEL_URGENT)
      .map((sensor) => sensor.area));
    rooms.forEach((room) => { room.airingMinutes = longMinutes !== null && urgentAreas.has(room.area) ? longMinutes : airingMinutes; });
    const collator = intlFor(language).collator;
    rooms.sort((a, b) => collator.compare(a.name, b.name));

    // --- Floors from top to bottom ---
    const floorLevel = (id) => {
      const floor = id ? floors[id] : null;
      return (floor && floor.level !== null && floor.level !== undefined) ? floor.level : -999;
    };
    const floorList = Array.from(new Set(rooms.map((room) => room.floor)))
      .sort((a, b) => floorLevel(b) - floorLevel(a))
      .map((id) => ({
        name: (id && floors[id]) ? floors[id].name : texts.noFloor,
        rooms: rooms.filter((room) => room.floor === id)
      }));

    return {
      settings: settings,
      language: language,
      texts: texts,
      outdoor: outdoor,
      airingMinutes: airingMinutes,
      airingIsAutomatic: airingIsAutomatic,
      longMinutes: longMinutes,
      rooms: rooms,
      floors: floorList,
      isPointlessForAll: rooms.some((room) => !room.isCo2Only) &&
        rooms.every((room) => room.isCo2Only || room.absolute - outdoor.absolute < pointlessBelow),
      ranking: rooms.filter((room) => room.level >= LEVEL_AIR).sort((a, b) => (b.isCo2Reason - a.isCo2Reason) ||
        (a.isCo2Reason ? b.co2.value - a.co2.value : b.absolute - a.absolute)),
      watched: Array.from(watched)
    };
  }

  /** Turns the model into HTML. Every name and unit from Home Assistant is escaped. */
  function renderHtml(model) {
    const { settings, texts, outdoor, airingMinutes, rooms, floors, ranking } = model;
    const numberFormat = intlFor(model.language).oneDecimal;
    const oneDecimal = (value) => (isNaN(value) ? '–' : numberFormat.format(value));
    const rounded = (value) => (isNaN(value) ? '–' : Math.round(value));
    const entityLink = (id) => (id ? ` data-entity="${escapeHtml(id)}"` : '');
    const temperatureText = (temperature) => (isNaN(temperature.value) ? '–' : rounded(temperature.value) + ' ' + escapeHtml(temperature.unit));

    // The big number counts what is left to do: a room with an open window is
    // already airing. It stays in the ranking.
    const roomsToAir = ranking.filter((room) => room.openMinutes === null);
    const airingCount = ranking.length - roomsToAir.length;
    const isOnlyAiring = roomsToAir.length === 0 && airingCount > 0;
    const count = isOnlyAiring ? airingCount : roomsToAir.length;
    const urgentCount = roomsToAir.filter((room) => room.level === LEVEL_URGENT).length;
    const mood = roomsToAir.length === 0 ? 'ok' : (urgentCount > 0 ? 'urgent' : 'warn');
    const summary = count === 0 ? texts.ok
      : (isOnlyAiring ? (count === 1 ? texts.oneAiring : texts.manyAiring) : (count === 1 ? texts.one : texts.many));
    const title = escapeHtml(settings.title || texts.title);

    // --- Parts used in several places ---
    const icon = (name) => `<ha-icon icon="mdi:${name}"></ha-icon>`;
    // Crossed-out window; MDI has no such icon, so it is drawn here.
    const windowOffIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4h10a1 1 0 0 1 1 1v10M4 9v10a1 1 0 0 0 1 1h10M12 4v4M12 16v4M4 12h4M16 12h4M3 3l18 18"/></svg>';
    const iconBadge = (cssClass, titleText, text, iconName) => `<span class="win${cssClass}"${titleText ? ` title="${titleText}"` : ''}>${text}${icon(iconName)}</span>`;
    const durationBadge = (minutes, limit, iconName, isClose, short) => {
      if (minutes === null) return '';
      const duration = minutes < 90 ? minutes + (short ? '' : ' min') : Math.round(minutes / 60) + ' h';
      return iconBadge(isClose ? ' close' : (minutes >= limit ? ' long' : ''), '', duration, iconName);
    };
    const dewBadge = (room) => {
      if (!room.dew) return '';
      const unit = room.temperature.unit;
      const fahrenheit = isFahrenheit(unit);
      const gap = oneDecimal(room.dew.gap * (fahrenheit ? 9 / 5 : 1)) + (fahrenheit ? ' °F' : ' K');
      const point = temperatureText({ value: fahrenheit ? room.dew.point * 9 / 5 + 32 : room.dew.point, unit: unit });
      const isBelow = room.dew.gap <= 0;
      return iconBadge(isBelow ? ' close' : ' long', texts.dewTitle(point, gap, isBelow), gap, 'water-thermometer');
    };
    const badges = (room, short, lead) => {
      const symbols = durationBadge(room.openMinutes, room.airingMinutes, 'window-open-variant', room.isTooHumidOutside || room.isCoolingDown, short) +
        (room.isHeating ? iconBadge(' heat', texts.heatOn, '', 'radiator') : '') +
        durationBadge(room.fanMinutes, settings.fanMinutes, 'fan', false, short) +
        (room.isDrying ? iconBadge('', texts.dryOn, '', 'air-humidifier') : '') +
        dewBadge(room) +
        (short && room.hoursAbove !== null ? iconBadge(' long', texts.since(room.hoursAbove, room.limit), texts.sinceShort(room.hoursAbove), 'timer-sand') : '');
      if (!lead) return symbols ? `<span class="badges">${symbols}</span>` : '';
      // The symbols stay together: they follow the text or wrap as a group.
      return `<span class="badges">${lead}${symbols ? `<span class="symbols">${symbols}</span>` : ''}</span>`;
    };
    // Shares the line with the symbols, so a tile stays as low as possible.
    const sinceNote = (room) => (room.hoursAbove !== null
      ? `<span class="note since" title="${texts.since(room.hoursAbove, room.limit)}">${texts.sinceShort(room.hoursAbove)} > ${texts.pct(room.limit)}</span>` : '');
    const roomTemperature = (room) => (room.isCoolingDown ? `<span class="cold">${temperatureText(room.temperature)}</span>` : temperatureText(room.temperature));
    const temperatureLine = (room) => (isNaN(room.temperature.value) ? '' : `<div class="small">${roomTemperature(room)}</div>`);
    const trendArrow = (room) => (room.trend ? `<span class="trend" title="${texts.trend(room.trend, TREND_MINUTES)}">${room.trend > 0 ? '↑' : '↓'}</span>` : '');
    const shutIcon = (room) => (room.isAiringPointless ? `<span class="shut" title="${texts.pointless}">${windowOffIcon}</span>` : '');
    // Too much CO₂ is the big number instead of the humidity, and a tap shows its history.
    const tileEntity = (room) => entityLink(room.isCo2Reason ? room.co2.id : room.id);
    // Without a humidity sensor CO₂ is always the big number.
    const showsCo2 = (room) => room.isCo2Reason || room.isCo2Only;
    const co2Value = (room) => `<div class="tval">${room.co2 ? rounded(room.co2.value) : '–'}<span class="ppm"> ppm</span><span class="gas"> CO₂</span></div>`;
    const goodCo2 = (room) => (room.co2 && !showsCo2(room) ? `<span class="airq" title="CO₂"${entityLink(room.co2.id)}>${rounded(room.co2.value)} ppm</span>` : '');
    const closeReasons = (room, coolText) => [room.isTooHumidOutside ? texts.whyHumid : '', room.isCoolingDown ? (coolText || texts.whyCool) : ''].filter(Boolean).join(', ');

    // --- Windows to close, one line per area ---
    const seenAreas = new Set();
    const roomsToClose = rooms.filter((room) => {
      if (!(room.isTooHumidOutside || room.isCoolingDown) || seenAreas.has(room.area)) return false;
      seenAreas.add(room.area);
      return true;
    });

    // --- What is missing in the setup ---
    const problems = [];
    if (rooms.length === 0) problems.push(texts.eNoRooms);
    if (!outdoor.id) problems.push(texts.eNoOutside);
    else if (isNaN(outdoor.temperature.celsius)) problems.push(texts.eNoOutsideTemp);
    const listRooms = (label, list) => { if (list.length) problems.push(label + ': ' + list.map((room) => escapeHtml(room.name)).join(', ') + '.'); };
    listRooms(texts.eNoArea, rooms.filter((room) => !room.area));
    listRooms(texts.eNoTemp, rooms.filter((room) => !room.isCo2Only && isNaN(room.temperature.celsius)));
    const hint = problems.length === 0 ? '' : `<div class="hint">${problems.join(' ')}</div>`;

    // A house has several floors, a flat has one or none, and there may be just
    // one room, e.g. in a shared flat. Only a house gets a roof by itself; a
    // bungalow gets it from the setting. A single floor needs no name.
    const hasFloors = floors.length > 1;
    const isOneRoom = new Set(rooms.map((room) => room.area || room.id)).size < 2;
    const houseMode = settings.house !== 'auto' ? settings.house : (hasFloors ? 'full' : (isOneRoom ? 'none' : 'walls'));
    const hasRoof = houseMode === 'full' || houseMode === 'roof';
    const floorName = (floor) => (hasFloors ? `<div class="caps">${escapeHtml(floor.name)}</div>` : '');

    // Roof and walls around the rooms. The walls are borders of the floors, see
    // the style sheet; a narrow card gets the roof only.
    const frameClass = { full: 'frame roofed outlined', roof: 'frame roofed', walls: 'frame outlined walls', none: 'frame' }[houseMode] + (hasFloors ? '' : ' unnamed');
    const roof = hasRoof ? '<div class="roof"><div class="gable"></div><svg viewBox="0 0 600 46" preserveAspectRatio="none"><path d="M4 44 L300 4 L596 44" fill="none" stroke-width="2.5" stroke-linejoin="round"/></svg></div>' : '';

    if (settings.compact) {
      // Compact view: one header line, close-window line, only the house.
      const closeLine = roomsToClose.length === 0 ? '' : `
        <div class="cclose">${texts.closeTitle}: ${roomsToClose.map((room) => `<span${entityLink(room.openEntity)}>${escapeHtml(room.areaName || room.name)} (${closeReasons(room, `${texts.whyCool}, ${temperatureText(room.temperature)}`)})</span>`).join(', ')}</div>`;
      const compactTile = (room) => `
        <div class="ctile s${room.level}"${tileEntity(room)} title="${escapeHtml(room.name)}">
          <div class="tname">${escapeHtml(room.name)}</div>
          ${showsCo2(room) ? `${co2Value(room)}${room.isCo2Only ? temperatureLine(room) : `
          <div class="small">${texts.pct(rounded(room.humidity))}${trendArrow(room)}</div>`}` : `<div class="tval">${rounded(room.humidity)}<span>${texts.pctSign}</span>${trendArrow(room)}${shutIcon(room)}</div>`}${badges(room, true)}
        </div>`;
      const compactFloors = floors.map((floor) => `
        <div class="cfloor">
          ${floorName(floor)}
          <div class="ctiles">${floor.rooms.map(compactTile).join('')}</div>
        </div>`).join('');
      return `
        <div class="cwrap">
          <div class="ctop">
            <div class="ctitle">${settings.showTitle ? `${title} ` : ''}<span class="cpill ${mood}">${count === 0 ? '' : count + ' '}${summary}</span></div>
            <div class="cout"${entityLink(outdoor.id)}>${outdoor.isWeather ? texts.outShortWeather : texts.outShort} ${oneDecimal(outdoor.absolute)} g/m³ · ${temperatureText(outdoor.temperature)}</div>
          </div>${closeLine}
          <div class="${frameClass}"><div class="chouse">${roof}${compactFloors}</div></div>${hint}
        </div>`;
    }

    // --- Text next to the big number ---
    const summaryText = () => {
      if (count === 0) return model.isPointlessForAll ? texts.allPointlessText : texts.okText;
      // The outside air is only called drier if humidity is a reason at all.
      const tooHumid = roomsToAir.filter((room) => room.humidityLevel >= LEVEL_AIR);
      const mostHumid = Math.max(...tooHumid.map((room) => room.absolute));
      const airing = isOnlyAiring ? texts.nothingElse
        : tooHumid.length === 0 ? texts.co2Air(airingMinutes)
          : mostHumid - outdoor.absolute >= settings.clearlyDrierAbove ? texts.airText(airingMinutes) : texts.airLow;
      const co2Rooms = roomsToAir.filter((room) => room.isCo2Reason);
      const co2Note = co2Rooms.length === 0 ? ''
        : (co2Rooms.length > 2 ? texts.co2Rooms(co2Rooms.length) : texts.co2Names(co2Rooms.map((room) => escapeHtml(room.name)).join(', '))) +
          (co2Rooms.some((room) => outdoor.absolute > room.absolute) ? texts.co2First : '');
      // Summer: outside clearly warmer than the rooms to air, airing heats up.
      const temperatures = ranking.map((room) => room.temperature.celsius).filter((celsius) => !isNaN(celsius));
      const inside = temperatures.reduce((sum, celsius) => sum + celsius, 0) / temperatures.length;
      const warmer = outdoor.temperature.celsius - inside;
      const fahrenheit = isFahrenheit(outdoor.temperature.unit);
      const warmNote = settings.warmerOutsideAbove > 0 && warmer >= settings.warmerOutsideAbove
        ? texts.warmText(Math.round(fahrenheit ? warmer * 9 / 5 : warmer) + (fahrenheit ? ' °F' : ' °C'))
        : '';
      return (urgentCount > 0 ? texts.urgentCount(urgentCount) : '') +
        (airingCount > 0 && !isOnlyAiring ? texts.alreadyAiring(airingCount) : '') + co2Note + airing + warmNote;
    };

    const subtitle = escapeHtml(settings.subtitle || (isOneRoom || rooms.every((room) => room.isCo2Only) ? texts.subtitleRoom : texts.subtitle));
    const titleLines = (settings.showTitle ? `<div class="title">${title}</div>` : '') +
      (settings.showSubtitle ? `<div class="subtitle">${subtitle}</div>` : '');
    const head = `
      <div class="head${titleLines ? '' : ' untitled'}">
        ${titleLines ? `<div>${titleLines}</div>` : ''}
        <div class="outside"${entityLink(outdoor.id)}>
          <div class="caps">${outdoor.isWeather ? texts.outsideWeather : texts.outside}</div>
          <div class="outval">${oneDecimal(outdoor.absolute)} g/m³ <span>· ${temperatureText(outdoor.temperature)} · ${texts.pct(rounded(outdoor.humidity))}</span></div>
        </div>
      </div>`;

    const hero = `
      <div class="hero ${mood}">
        <div class="count">${count}</div>
        <div>
          <div class="herotitle">${summary}</div>
          <div class="herotext">${summaryText()}</div>
        </div>
      </div>`;

    // --- Ranking: bar length by absolute humidity, mark = outside ---
    const values = rooms.map((room) => room.absolute).concat(outdoor.absolute).filter((value) => !isNaN(value));
    const scaleMax = Math.max(14, ...values);
    const percentOfScale = (value) => (isNaN(value) ? 0 : value / scaleMax * 100).toFixed(1);
    const co2Scale = Math.max(2500, ...ranking.filter((room) => room.isCo2Reason).map((room) => room.co2.value));
    const percentOfCo2 = (value) => (value / co2Scale * 100).toFixed(1);
    const gainOf = (room) => (room.isCo2Reason
      ? `<span class="gain s${room.level}" title="${texts.co2Goal}">CO₂ ${rounded(room.co2.value)} → &lt; ${Math.min(settings.co2.enoughBelow, settings.co2.above)}</span>`
      : `<span class="gain s${room.level}" title="${texts.afterTitle}">${texts.pct(rounded(room.humidity))} → ${texts.downTo} ${texts.pct(rounded(room.humidityAfter))}</span>`);
    // In the tile of a single room: the value now is right above it.
    const goalOf = (room) => (room.isCo2Reason
      ? `<span class="gain s${room.level}" title="${texts.co2Goal}">→ &lt; ${Math.min(settings.co2.enoughBelow, settings.co2.above)} ppm</span>`
      : `<span class="gain s${room.level}" title="${texts.afterTitle}">→ ${texts.downTo} ${texts.pct(rounded(room.humidityAfter))}</span>`);
    const fillOf = (room) => (room.isCo2Reason ? percentOfCo2(room.co2.value) : percentOfScale(room.absolute));
    const markOf = (room) => (room.isCo2Reason ? percentOfCo2(OUTDOOR_CO2) : percentOfScale(outdoor.absolute));
    const rankingLine = (room, index) => `
      <div class="line"${tileEntity(room)}>
        <div class="lhead">
          <span class="lname">${index + 1}. ${escapeHtml(room.name)} ${badges(room)}${room.level === LEVEL_URGENT ? ` <span class="tag">${texts.urgent}</span>` : ''}</span>
          ${gainOf(room)}
        </div>
        <div class="bar"><div class="fill s${room.level}" style="width:${fillOf(room)}%"></div><div class="mark" style="left:${markOf(room)}%"></div></div>
        <div class="small">${room.isCo2Only ? (isNaN(room.temperature.value) ? '' : `${texts.inside} ${roomTemperature(room)}`) : `${texts.inside} ${texts.pct(rounded(room.humidity))}${trendArrow(room)} · ${oneDecimal(room.absolute)} g/m³${room.humidityLevel >= LEVEL_AIR ? ` (−${oneDecimal(room.absolute - outdoor.absolute)} ${texts.possible})` : ''} · ${roomTemperature(room)}`}${room.isHeating ? `${room.isCo2Only && isNaN(room.temperature.value) ? '' : ' · '}<span class="note">${texts.heatOn}</span>` : ''}</div>
      </div>`;
    // One room needs no ranking, its tile shows what airing can achieve.
    const rankingPanel = count === 0 || isOneRoom ? '' : `
      <div class="panel ranking">
        <div class="ptitle">${texts.ranking}</div>
        ${ranking.map(rankingLine).join('')}
        <div class="legend"><span class="markkey"></span>${ranking.some((room) => room.isCo2Reason) ? texts.markerBoth : texts.marker}</div>
      </div>`;

    const closePanel = roomsToClose.length === 0 ? '' : `
      <div class="panel closepanel">
        <div class="ptitle">${texts.closeTitle}</div>
        ${roomsToClose.map((room) => `
        <div class="line"${entityLink(room.openEntity)}>
          <div class="lhead">
            <span class="lname">${escapeHtml(room.areaName || room.name)} ${badges(room)}</span>
            <span class="why">${closeReasons(room, `${texts.whyCool} (${temperatureText(room.temperature)})`)}</span>
          </div>
        </div>`).join('')}
      </div>`;

    // --- The house ---
    // If airing is pointless in every room, the text next to the big number
    // says so once instead of every tile.
    const showPointless = !(count === 0 && model.isPointlessForAll);
    const tile = (room) => `
      <div class="tile s${room.level}${showsCo2(room) ? ' byco2' : ''}"${tileEntity(room)}>
        <div class="tname">${escapeHtml(room.name)}</div>
        ${showsCo2(room) ? `${co2Value(room)}${room.isCo2Only ? temperatureLine(room) : `
        <div class="small"><span>${texts.pct(rounded(room.humidity))}${trendArrow(room)}</span><span> · ${oneDecimal(room.absolute)} g/m³</span><span> · ${roomTemperature(room)}</span></div>`}` : `<div class="tval${room.co2 ? ' withco2' : ''}">${rounded(room.humidity)}<span>${texts.pctSign}</span>${trendArrow(room)}${showPointless ? shutIcon(room) : ''}${goodCo2(room)}</div>
        <div class="small">${oneDecimal(room.absolute)} g/m³ · ${roomTemperature(room)}</div>`}${isOneRoom && room.level >= LEVEL_AIR ? `
        <div class="goal">${goalOf(room)}</div>` : ''}${showPointless && room.isAiringPointless ? `
        <div class="note pointless">${texts.pointless}</div>` : ''}${closeReasons(room) ? `
        <div class="why">${texts.close}: ${closeReasons(room)}</div>` : ''}${badges(room, false, sinceNote(room))}
      </div>`;
    const floorHtml = floors.map((floor) => `
        <div class="floor">
          ${floorName(floor)}
          <div class="tiles">${floor.rooms.map(tile).join('')}</div>
        </div>`).join('');
    const legendChip = (level, text) => `<span class="chip"><span class="dot s${level}"></span>${text}</span>`;
    const rules = texts.rule({
      room: settings.limits.room,
      basement: settings.limits.basement,
      bathroom: settings.limits.bathroom,
      wall: settings.limits.wall,
      minDifference: oneDecimal(settings.minDifference),
      urgentAbove: settings.urgentAbove,
      airingMinutes: airingMinutes,
      airingIsAutomatic: model.airingIsAutomatic,
      longMinutes: model.longMinutes,
      fanMinutes: settings.fanMinutes,
      coolBelow: settings.coolBelow
    }) +
      texts.ruleAfter +
      texts.rulePointless(oneDecimal(settings.minDifference / 2)) +
      (settings.trendThreshold > 0 ? texts.ruleTrend(settings.trendThreshold, TREND_MINUTES) : '') +
      (settings.dewPointMargin > 0 ? texts.ruleDew(settings.dewPointMargin) : '') +
      (settings.humidHours > 0 ? texts.ruleSince(settings.humidHours) : '') +
      (rooms.some((room) => room.co2) ? texts.ruleCo2(settings.co2) : '');

    // Twice in the page, only one is visible: below the house or, on a tablet
    // in landscape, below the ranking (aside).
    const rulesBlock = (cssClass) => `<details class="rules${cssClass}"><summary>${texts.rulesTitle}</summary><div class="rule">${rules}</div></details>`;

    const house = `
      <div class="panel house">
        <div class="phead">
          ${hasFloors || hasRoof || !isOneRoom ? `<div class="ptitle">${hasFloors || hasRoof ? texts.house : texts.flat}</div>` : ''}
          <div class="chips">${legendChip(LEVEL_URGENT, texts.st3)}${legendChip(LEVEL_AIR, texts.st2)}${legendChip(LEVEL_WATCH, texts.st1)}${legendChip(LEVEL_OK, texts.st0)}</div>
        </div>
        <div class="${frameClass}"><div class="floors">
        ${roof}
        ${floorHtml}
        </div></div>
        ${rulesBlock('')}${hint}
      </div>`;

    return `
      <div class="wrap">
        ${head}
        <div class="cols">
          <div class="left">${hero}${closePanel}${rankingPanel}${rulesBlock(' aside')}</div>
          <div class="right">${house}</div>
        </div>
      </div>`;
  }

  /**
   * Builds the card content as HTML. Pure function of its arguments, so it
   * can be tested outside the browser.
   * labelNames: optional map label_id -> name (lower case), to match
   * configured labels by name as well as by id.
   * past: optional map entity_id -> humidity TREND_MINUTES ago, for the
   * trend arrow.
   * means: optional map entity_id -> [{ start: ms, value: mean humidity }]:
   * hourly means of the last HOURLY_MEANS_DAYS, before that daily means, for
   * the time above the limit.
   */
  function buildHtml(hass, config, now, labelNames, past, means) {
    return renderHtml(buildModel(hass || {}, config, now || Date.now(), labelNames, past, means));
  }

  const STYLE = `
    :host {
      /* Colours follow the theme: background, text and lines come from Home
         Assistant, the four level colours are mixed lighter or darker. */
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
    :host([compact]) ha-card { padding: 14px; }
    .cwrap { display: flex; flex-direction: column; gap: 10px; }
    .ctop { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 6px 12px; }
    .ctitle { display: flex; align-items: center; gap: 8px; font-size: 18px; font-weight: 700; }
    .cpill { font-size: 12px; font-weight: 600; border-radius: 8px; padding: 2px 8px; border: 1px solid; }
    .cpill.ok { background: var(--lc-blue-bg); border-color: var(--lc-blue-bd); color: var(--lc-blue); }
    .cpill.warn { background: var(--lc-s2-bg); border-color: var(--lc-s2-bd); color: var(--lc-s2-fg); }
    .cpill.urgent { background: var(--lc-s3-bg); border-color: var(--lc-s3-bd); color: var(--lc-s3-fg); }
    .cout { cursor: pointer; font-size: 12px; color: var(--lc-blue); }
    .cclose { font-size: 12px; font-weight: 600; color: var(--lc-red); }
    .cclose span { cursor: pointer; }
    .cfloor { display: flex; flex-direction: column; gap: 4px; }
    .ctiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 6px; }
    .ctile { cursor: pointer; border-radius: 10px; padding: 6px 8px; border: 1px solid; min-width: 0; }
    .ctile .tname { font-size: 12px; line-height: 1.25; white-space: normal; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
    .ctile .tval { font-size: 20px; }
    .ctile .gas { display: none; }
    .ctile .ppm { font-size: 11px; }
    .ctile .tval .trend { font-size: 15px; margin-left: 3px; }
    .ctile .badges { display: flex; flex-wrap: wrap; gap: 2px 8px; margin: 2px 0 0; }
    .ctile .win { font-size: 11px; gap: 2px; }
    .ctile .win ha-icon { --mdc-icon-size: 15px; width: 15px; height: 15px; }
    .wrap { max-width: 1216px; margin: 0 auto; display: flex; flex-direction: column; gap: 28px; }
    .head { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: flex-end; }
    .head.untitled { justify-content: flex-end; }
    .title { font-size: 38px; font-weight: 700; letter-spacing: -0.5px; line-height: 1.1; }
    .subtitle { font-size: 15px; color: var(--lc-muted); }
    .title + .subtitle { margin-top: 6px; }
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
    .lname { font-size: 15px; font-weight: 600; min-width: 0; }
    .line .badges { flex-wrap: wrap; row-gap: 2px; }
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
    .roof svg { position: relative; width: 100%; height: 100%; display: block; overflow: visible; }
    .roof path { stroke: var(--lc-roof); }
    .gable { display: none; }
    .frame { container: lc-house / inline-size; min-width: 0; gap: inherit; }
    .chouse { display: flex; flex-direction: column; gap: 10px; }
    /* Compact view: always the flat roof of the tablet layout, whatever the size steps below say. */
    .cwrap .roof { width: 100%; height: 28px; margin: -2px 0; }
    .cwrap .roof path { vector-effect: non-scaling-stroke; stroke-width: 3px; }
    .floors { display: flex; flex-direction: column; gap: inherit; }
    .floor { display: flex; flex-direction: column; gap: 8px; padding-bottom: 14px; border-bottom: 1px solid var(--lc-line); }
    .tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px; }
    .tile { cursor: pointer; border-radius: 14px; padding: 14px; border: 1px solid; }
    .tname { font-size: 13px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .tval { font-size: 28px; font-weight: 700; line-height: 1.2; }
    .tval span { font-size: 13px; font-weight: 500; }
    /* CO₂ next to the humidity and the values of a CO₂ tile: one line only,
       what does not fit is left out instead of making the tile higher. */
    .withco2, .byco2 .tval, .byco2 .small { display: flex; flex-wrap: wrap; align-items: baseline; align-content: flex-start; overflow: hidden; height: 1.2em; }
    .byco2 .small { line-height: 1.35; height: 1.35em; }
    .withco2 > span, .byco2 .tval > span, .byco2 .small > span { white-space: pre; }
    .tval .airq { margin-left: auto; padding-left: 4px; font-size: 12px; font-weight: 400; color: var(--lc-muted); }
    .tval .trend { font-size: 20px; font-weight: 700; margin-left: 6px; color: var(--lc-soft); }
    .small .trend { font-weight: 700; margin-left: 3px; color: var(--lc-soft); }
    .rule { font-size: 12px; line-height: 1.5; color: var(--lc-muted); margin-top: 8px; }
    .rules.aside { display: none; }
    .rules summary { font-size: 12px; color: var(--lc-muted); cursor: pointer; }
    .hint { font-size: 12px; line-height: 1.5; color: var(--lc-s2-fg); }
    .badges { display: inline-flex; align-items: center; gap: 10px; margin-left: auto; flex: none; vertical-align: middle; }
    .win { display: inline-flex; align-items: center; gap: 4px; flex: none; vertical-align: middle; white-space: nowrap; font-size: 12px; font-weight: 600; color: var(--lc-blue); }
    .win.long { color: var(--lc-orange); }
    .win.close { color: var(--lc-red); }
    .why { font-size: 12px; font-weight: 600; color: var(--lc-red); }
    .note { font-size: 12px; font-weight: 600; color: var(--lc-soft); }
    .note.since { color: var(--lc-orange); white-space: nowrap; }
    .note.pointless { color: var(--lc-blue); margin-top: 2px; }
    .tval .shut { display: inline-flex; vertical-align: middle; margin-left: 6px; color: var(--lc-blue); }
    .shut svg { display: block; width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
    /* The tiles say it in words; the icon stands in where space is tight. */
    .tile .shut { display: none; }
    .tile .why { margin-top: 4px; }
    .cold { font-weight: 600; color: var(--lc-red); }
    .win.heat { color: var(--lc-orange); }
    .tile .badges { display: flex; flex-wrap: wrap; gap: 4px 12px; margin: 8px 0 0; }
    .symbols { display: flex; flex-wrap: wrap; align-items: center; gap: inherit; }
    .closepanel { border-color: var(--lc-red-bd); }
    .win ha-icon { display: flex; --mdc-icon-size: 18px; width: 18px; height: 18px; margin: 0; color: inherit; }
    .s0 { --bg: var(--lc-s0-bg); --bd: var(--lc-s0-bd); --fg: var(--lc-s0-fg); }
    .s1 { --bg: var(--lc-s1-bg); --bd: var(--lc-s1-bd); --fg: var(--lc-s1-fg); }
    .s2 { --bg: var(--lc-s2-bg); --bd: var(--lc-s2-bd); --fg: var(--lc-s2-fg); }
    .s3 { --bg: var(--lc-s3-bg); --bd: var(--lc-s3-bd); --fg: var(--lc-s3-fg); }
    .tile, .ctile, .dot { background: var(--bg); border-color: var(--bd); }
    .tval, .gain { color: var(--fg); }
    .fill { background: var(--bd); }
    @media (max-width: 559px) { ha-card { padding: 16px; } .title { font-size: 30px; } .count { font-size: 64px; } .withco2 .airq { font-size: 11px; padding-left: 0; } .withco2 .trend { margin-left: 3px; } }
    /* Desktop: a little denser than the phone, so the house fits Full HD. */
    @media (min-width: 560px) {
      ha-card { padding: 20px; }
      .wrap { gap: 18px; }
      .title { font-size: 30px; }
      .subtitle { font-size: 14px; }
      .title + .subtitle { margin-top: 3px; }
      .outside { border-radius: 12px; padding: 8px 14px; }
      .outval { font-size: 16px; }
      .cols { gap: 18px; }
      .left { gap: 16px; }
      .hero { border-radius: 16px; padding: 16px 20px; gap: 18px; }
      .count { font-size: 70px; }
      .herotitle { font-size: 21px; }
      .herotext { margin-top: 4px; }
      .panel { border-radius: 16px; padding: 16px 18px; gap: 12px; }
      .ptitle { font-size: 17px; }
      .line { gap: 5px; }
      .roof { height: 28px; }
      .floor { gap: 5px; padding-bottom: 10px; }
      .tile { border-radius: 12px; padding: 8px 12px; }
      .tval { font-size: 25px; line-height: 1.15; }
      .tval .trend { font-size: 18px; }
      .tile .badges { margin-top: 5px; }
    }
    /* Tablet: portrait up to 1100 px wide, landscape up to 900 px high.
       Denser, so the house fits the screen. A narrow card (portrait or with
       the sidebar open) puts the house below a two-column ranking. */
    @media (min-width: 560px) and (max-width: 1100px), (min-width: 560px) and (max-height: 930px) {
      ha-card { padding: 14px; }
      .wrap { gap: 12px; }
      .head { gap: 12px; align-items: center; }
      .title { font-size: 24px; }
      .subtitle { font-size: 13px; }
      .title + .subtitle { margin-top: 2px; }
      .outside { border-radius: 10px; padding: 6px 12px; }
      .outval { font-size: 15px; margin-top: 0; }
      .cols { gap: 12px; }
      .left { flex-basis: 250px; gap: 12px; }
      .right { flex-basis: 420px; }
      .hero { border-radius: 14px; padding: 12px 14px; gap: 14px; }
      .count { font-size: 52px; }
      .herotitle { font-size: 18px; }
      .herotext { font-size: 13px; line-height: 1.35; margin-top: 3px; }
      .panel { border-radius: 14px; padding: 10px 14px; }
      .ptitle { font-size: 16px; }
      .phead { gap: 6px 12px; }
      .chips { gap: 10px; }
      .line { gap: 4px; }
      .lname { font-size: 14px; }
      .gain { font-size: 13px; }
      .bar { height: 8px; }
      .roof { height: 14px; }
      .floor { gap: 3px; padding-bottom: 6px; }
      .tiles { grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); gap: 8px; }
      .tile { border-radius: 10px; padding: 5px 9px; }
      .tval { font-size: 22px; line-height: 1.15; }
      .tval .trend { font-size: 16px; margin-left: 4px; }
      .tile .why { margin-top: 2px; }
      .tile .badges { gap: 2px 10px; margin-top: 3px; }
      .win ha-icon { --mdc-icon-size: 16px; width: 16px; height: 16px; }
      .panel { gap: 8px; }
      .content { container-type: inline-size; }
      @container (max-width: 800px) {
        .left, .right { flex-basis: 100%; }
        .ranking { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 24px; }
        .ranking .ptitle, .ranking .legend { grid-column: 1 / -1; }
      }
    }
    /* Tablet, e.g. on the wall: everything on one screen without scrolling.
       Floor names beside the rooms, and the ranking without the readings
       that the tiles show anyway. */
    @media (min-width: 560px) and (max-width: 1100px) and (orientation: portrait), (min-width: 760px) and (max-height: 930px) and (orientation: landscape) {
      ha-card { padding: 10px 12px; }
      .wrap { gap: 8px; }
      .title { font-size: 21px; }
      .subtitle { display: none; }
      /* The roof sits on the rooms, not on the floor names beside them. */
      .roof { height: 28px; font-size: 12px; margin: -2px 0 -2px calc(8.6em + 8px); width: calc(100% - 8.6em - 8px); }
      .roof path { vector-effect: non-scaling-stroke; stroke-width: 3px; }
      .outside { padding: 3px 10px; display: flex; align-items: baseline; gap: 10px; }
      .outside .caps { font-size: 11px; }
      .cols { gap: 10px; }
      .left { gap: 8px; }
      .hero { padding: 8px 12px; gap: 12px; }
      .count { font-size: 42px; }
      .herotitle { font-size: 16px; }
      .herotext { font-size: 12px; margin-top: 1px; }
      .panel { padding: 8px 12px; gap: 6px; }
      .ptitle { font-size: 15px; }
      .ranking { gap: 8px 24px; }
      .line { gap: 3px; }
      .line .small { display: none; }
      .lname, .gain { font-size: 13px; }
      .bar { height: 6px; }
      .mark { top: -3px; bottom: -3px; }
      .floor { display: grid; font-size: 12px; grid-template-columns: 8.6em 1fr; align-items: center; gap: 8px; padding-bottom: 6px; }
      .floor .caps { font-size: inherit; letter-spacing: 0; text-transform: none; overflow-wrap: anywhere; }
      .tiles { grid-template-columns: repeat(auto-fit, minmax(88px, 1fr)); gap: 6px; }
      .tile { padding: 4px 8px; min-width: 0; }
      .tile .badges { margin-top: 1px; }
      .tile .note.pointless { display: none; }
      .tile .shut { display: inline-flex; margin-left: 4px; }
    }
    /* Landscape: always two columns, even with the sidebar open. */
    @media (min-width: 760px) and (max-height: 930px) and (orientation: landscape) {
      .wrap { max-width: 1440px; }
      .cols { flex-wrap: nowrap; }
      .left { flex: 1 1 0; }
      .right { flex: 2 1 0; }
      .ranking { display: flex; }
      .house .rules { display: none; }
      .rules.aside { display: block; padding: 0 14px; }
      .house .floor:last-of-type { border-bottom: 0; padding-bottom: 2px; }
    }
    /* Larger tablets, e.g. 10 inch on the wall: room for larger text. */
    @media (min-width: 1100px) and (min-height: 740px) and (max-height: 930px) and (orientation: landscape) {
      ha-card { padding-top: 20px; }
      .wrap { gap: 10px; }
      .title { font-size: 24px; }
      .outval { font-size: 16px; }
      .hero { padding: 10px 14px; }
      .count { font-size: 50px; }
      .herotitle { font-size: 18px; }
      .herotext { font-size: 13px; }
      .panel { padding: 10px 14px; gap: 5px; }
      .ptitle { font-size: 16px; }
      .ranking { gap: 13px; }
      .line { gap: 5px; }
      .lname, .gain { font-size: 15px; }
      .bar { height: 8px; }
      .floor { font-size: 13px; padding-bottom: 5px; }
      .roof { height: 44px; font-size: 13px; }
      .tile { padding: 5px 9px; }
      .tname { font-size: 14px; }
      .tval { font-size: 24px; }
      .tile .small, .tile .note, .tile .win { font-size: 13px; }
    }
    /* Small tablets (e.g. 1024 x 600): the tiles show what the compact view shows. */
    @media (min-width: 760px) and (max-height: 650px) and (orientation: landscape) {
      ha-card { padding: 8px 10px; }
      .wrap { gap: 6px; }
      .title { font-size: 18px; }
      .count { font-size: 34px; }
      .panel { padding: 6px 10px; gap: 4px; }
      .ranking { gap: 6px; }
      .ranking .legend { display: none; }
      .floor { font-size: 11px; padding-bottom: 4px; }
      .roof { height: 22px; font-size: 11px; }
      .tile { padding: 3px 7px; }
      .tile:not(.byco2) .small, .tval .airq, .tval .gas { display: none; }
      .tname { font-size: 12px; }
      .tval { font-size: 18px; }
      .note.since { font-size: 11px; }
      .tile .badges { gap: 0 8px; margin-top: 0; }
      .tile .win { font-size: 11px; }
    }
    /* Narrow tablets in portrait (e.g. 600 x 960). */
    @media (min-width: 560px) and (max-width: 740px) and (orientation: portrait) {
      .tile:not(.byco2) .small, .tval .airq, .tval .gas, .line .badges, .tag, .ranking .legend { display: none; }
      .tile { padding: 3px 7px; }
      .tile .badges { gap: 0 8px; margin-top: 0; }
      .floor { font-size: 11px; padding-bottom: 4px; }
      .roof { height: 22px; font-size: 11px; }
    }
    /* Very low screens (e.g. 853 x 533): icons and notes only in the house. */
    @media (min-width: 760px) and (max-height: 560px) and (orientation: landscape) {
      .herotext, .chips, .line .badges, .tag { display: none; }
    }
    /* Where supported, the floor names share one column that is as wide as the
       longest name, whatever text size is set on the device. */
    @supports (grid-template-columns: subgrid) {
      @media (min-width: 560px) and (max-width: 1100px) and (orientation: portrait), (min-width: 760px) and (max-height: 930px) and (orientation: landscape) {
        .floors { display: grid; grid-template-columns: fit-content(180px) minmax(0, 1fr); column-gap: 10px; row-gap: inherit; }
        .floor { grid-column: 1 / -1; grid-template-columns: subgrid; }
        .roof { grid-column: 2; width: 100%; margin-left: 0; }
      }
    }
    /* A single floor has no name, so its rooms take the whole width. */
    .unnamed .floors, .unnamed .floor { display: flex; flex-direction: column; align-items: stretch; }
    .unnamed .roof { width: 100%; margin-left: 0; }
    .unnamed .floor { border-bottom: 0; padding-bottom: 0; }
    /* The house: walls and ceilings are borders of the floors, stacked without
       a gap, so nothing has to be measured. Only where the tiles keep enough
       width; a phone shows the roof alone, and so does house: roof everywhere. */
    @container lc-house (min-width: 420px) {
      .roofed .roof { position: relative; pointer-events: none; height: 36px; width: calc(100% + 16px); margin: 0 -8px; }
      .roofed .roof path { vector-effect: non-scaling-stroke; stroke-width: 5px; stroke-linecap: round; }
      .outlined .floors, .outlined .chouse { row-gap: 0; }
      .outlined .roof { margin-bottom: -5px; }
      .outlined .gable { display: block; position: absolute; inset: 2px 29px 0; background: var(--lc-bg); clip-path: polygon(50% 0, 100% calc(100% - 4px), 100% 100%, 0 100%, 0 calc(100% - 4px)); }
      .outlined .floor, .outlined .cfloor { margin: 0 18px; padding: 8px 10px 10px; background: var(--lc-bg); border: solid var(--lc-roof); border-width: 0 3px 1.5px; }
      .outlined .cfloor { padding: 5px 6px 7px; }
      .outlined .floor:last-of-type, .outlined .cfloor:last-of-type { border-bottom-width: 3px; padding-bottom: 10px; }
      .outlined .ctiles { grid-template-columns: repeat(auto-fill, minmax(86px, 1fr)); }
      .outlined .ctile { padding: 6px 4px 6px 6px; }
      /* Floor names beside the rooms: the walls go around the rooms only. */
      @media (min-width: 560px) and (max-width: 1100px) and (orientation: portrait), (min-width: 760px) and (max-height: 930px) and (orientation: landscape) {
        .outlined .floor, .outlined .floor:last-of-type { margin: 0; padding: 0; border: 0; background: none; }
        .outlined .tiles { align-self: stretch; margin: 0 18px; padding: 5px 8px; background: var(--lc-bg); border: solid var(--lc-roof); border-width: 0 3px 1.5px; }
        .outlined .floor:last-of-type .tiles { border-bottom-width: 3px; padding-bottom: 7px; }
      }
      @media (min-width: 1100px) and (min-height: 740px) and (max-height: 930px) and (orientation: landscape) { .roofed .floors .roof { height: 44px; } }
      @media (min-width: 760px) and (max-height: 650px) and (orientation: landscape), (min-width: 560px) and (max-width: 740px) and (orientation: portrait) {
        .roofed .floors .roof { height: 24px; }
        .outlined .gable { inset: 2px 23px 0; }
        .outlined .tiles { grid-template-columns: repeat(auto-fit, minmax(80px, 1fr)); margin: 0 12px; padding: 3px 5px; }
        .outlined .roof + .floor .tiles { padding-top: 7px; }
      }
      /* A flat: walls all around, no roof. */
      .walls .floor, .walls .cfloor { margin: 0; padding-top: 10px; border-top-width: 3px; }
      @media (min-width: 560px) and (max-width: 1100px) and (orientation: portrait), (min-width: 760px) and (max-height: 930px) and (orientation: landscape) {
        .walls .floor { padding-top: 0; }
        .walls .tiles { margin: 0; padding-top: 7px; border-top-width: 3px; }
      }
    }
  `;

  const Base = typeof HTMLElement !== 'undefined' ? HTMLElement : class {};

  /** One kind of data the card requests from Home Assistant, with its schedule. */
  const createRequest = () => ({ data: null, ids: new Set(), nextAt: 0, busyUntil: 0, failures: 0 });

  /** Label names: map label_id -> name, both lower case. */
  const requestLabelNames = (hass) => hass.callWS({ type: 'config/label_registry/list' }).then((labels) => {
    const names = {};
    (labels || []).forEach((label) => { if (label && label.label_id) names[lower(label.label_id)] = lower(label.name); });
    return names;
  });

  /** Humidity TREND_MINUTES ago: the state at the start of a one minute window. */
  const requestPast = (hass, ids, now) => {
    const start = now - TREND_MINUTES * MINUTE;
    return hass.callWS({
      type: 'history/history_during_period',
      start_time: new Date(start).toISOString(),
      end_time: new Date(start + MINUTE).toISOString(),
      entity_ids: ids,
      minimal_response: true,
      no_attributes: true,
      significant_changes_only: false
    }).then((history) => {
      const past = {};
      Object.keys(history || {}).forEach((id) => {
        const first = history[id] && history[id][0];
        const humidity = first ? parseFloat(first.s !== undefined ? first.s : first.state) : NaN;
        if (!isNaN(humidity)) past[id] = humidity;
      });
      return past;
    });
  };

  /**
   * Mean humidity from the long-term statistics: hourly for the last days,
   * daily before that, so a room that has been humid for weeks shows its
   * real duration.
   */
  const requestMeans = (hass, ids, now) => {
    const statistics = (days, period) => hass.callWS({
      type: 'recorder/statistics_during_period',
      start_time: new Date(now - days * DAY).toISOString(),
      statistic_ids: ids,
      period: period,
      types: ['mean']
    });
    const toMeans = (result, id) => ((result && result[id]) || [])
      .map((row) => ({ start: typeof row.start === 'number' ? row.start : Date.parse(row.start), value: row.mean }))
      .filter((mean) => !isNaN(mean.start) && typeof mean.value === 'number');
    return Promise.all([statistics(HOURLY_MEANS_DAYS, 'hour'), statistics(DAILY_MEANS_DAYS, 'day')]).then(([hourly, daily]) => {
      const means = {};
      ids.forEach((id) => {
        const hours = toMeans(hourly, id);
        const firstHour = hours.reduce((first, mean) => Math.min(first, mean.start), Infinity);
        means[id] = toMeans(daily, id).filter((mean) => mean.start + DAY <= firstHour).concat(hours);
      });
      return means;
    });
  };

  class LueftenCard extends Base {
    constructor() {
      super();
      this._labels = createRequest();
      this._past = createRequest();
      this._means = createRequest();
    }

    static getConfigElement() { return document.createElement(EDITOR); }
    static getStubConfig() { return {}; }

    setConfig(config) {
      if (!config || typeof config !== 'object') throw new Error('Invalid configuration');
      this._config = config;
      if (typeof this.toggleAttribute === 'function') this.toggleAttribute('compact', !!config.compact);
      this._schedule();
    }

    // Called on every state change in Home Assistant, often several times a
    // second. Only changes the card depends on cause a new evaluation.
    set hass(hass) {
      const previous = this._hass;
      this._hass = hass;
      if (this._isAffected(previous, hass)) this._schedule();
    }

    connectedCallback() {
      this._schedule();
      // Minutes go on without a state change; also catches new entities.
      if (!this._timer) this._timer = setInterval(() => this._schedule(), TICK);
    }

    disconnectedCallback() {
      if (this._timer) { clearInterval(this._timer); this._timer = null; }
    }

    getCardSize() { return this._config && this._config.compact ? 5 : 12; }
    getGridOptions() {
      return (this._config && this._config.compact) ? { columns: 12, min_columns: 6 } : { columns: 'full' };
    }

    _isAffected(previous, next) {
      if (!previous || !next || !this._watched) return true;
      if (['entities', 'devices', 'areas', 'floors', 'locale', 'language'].some((key) => previous[key] !== next[key])) return true;
      const before = previous.states || {};
      const after = next.states || {};
      return before !== after && this._watched.some((id) => before[id] !== after[id]);
    }

    _schedule() {
      if (this._pending) return;
      this._pending = true;
      Promise.resolve().then(() => { this._pending = false; this._render(); });
    }

    /**
     * Sends a request when it is due: after interval, or at once if ids has
     * new entities. After a failure it tries again at the next tick, then
     * with growing pauses, so a missing integration is not asked forever.
     */
    _load(request, name, ids, interval, send) {
      const now = Date.now();
      const isKnown = ids.every((id) => request.ids.has(id));
      if (!ids.length || now < request.busyUntil || (now < request.nextAt && (isKnown || request.failures))) return;
      const hass = this._hass;
      if (typeof hass.callWS !== 'function') return;
      request.busyUntil = now + REQUEST_TIMEOUT;
      request.ids = new Set(ids);
      Promise.resolve().then(() => send(hass, ids, now)).then((data) => {
        request.data = data;
        request.failures = 0;
        request.nextAt = now + interval;
      }, (err) => {
        if (!request.failures) console.warn('lueften-card: ' + name + ' not available', err);
        request.data = null;
        request.nextAt = now + Math.min(interval, MAX_RETRY, FIRST_RETRY * Math.pow(2, request.failures));
        request.failures += 1;
      }).then(() => {
        request.busyUntil = 0;
        this._schedule();
      });
    }

    _loadData(model) {
      // Trend and duration are about humidity.
      const ids = model.rooms.filter((room) => !room.isCo2Only).map((room) => room.id);
      this._load(this._labels, 'label names', ['labels'], Infinity, requestLabelNames);
      if (model.settings.trendThreshold > 0) this._load(this._past, 'history', ids, PAST_INTERVAL, requestPast);
      if (model.settings.humidHours > 0) this._load(this._means, 'statistics', ids, MEANS_INTERVAL, requestMeans);
    }

    _createContent() {
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = `<style>${STYLE}</style><ha-card><div class="content"></div></ha-card>`;
      this._content = root.querySelector('.content');
      // The rules text is folded; keep it open across re-renders.
      root.addEventListener('toggle', (ev) => {
        if (ev.target && ev.target.classList && ev.target.classList.contains('rules')) this._rulesOpen = ev.target.open;
      }, true);
      root.addEventListener('click', (ev) => {
        const target = ev.target && ev.target.closest ? ev.target.closest('[data-entity]') : null;
        if (!target) return;
        this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId: target.getAttribute('data-entity') } }));
      });
    }

    _render() {
      if (!this._hass || !this._config) return;
      if (!this._content) this._createContent();
      let html;
      try {
        const model = buildModel(this._hass, this._config, Date.now(), this._labels.data, this._past.data, this._means.data);
        html = renderHtml(model);
        this._watched = model.watched;
        this._error = null;
        this._loadData(model);
      } catch (err) {
        // Show a note instead of an empty or outdated card; log each error once.
        this._watched = null;
        if (this._error !== String(err)) console.error('lueften-card:', err);
        this._error = String(err);
        html = `<div class="hint">${pickTexts(TEXT, languageOf(this._hass)).eInternal}</div>`;
      }
      if (html === this._html) return;
      this._html = html;
      this._content.innerHTML = html;
      if (this._rulesOpen) this._content.querySelectorAll('details.rules').forEach((rules) => { rules.open = true; });
    }
  }

  // --- Card editor ---
  const numberField = (name, max, step, unit) => {
    const number = { min: 0, max: max, step: step, mode: 'box' };
    if (unit) number.unit_of_measurement = unit;
    return { name: name, selector: { number: number } };
  };
  const labelField = (name) => ({ name: name, selector: { label: { multiple: true } } });
  const entityField = (name, domain) => ({ name: name, selector: { entity: { domain: domain } } });
  const section = (name, schema, expanded) => ({ name: name, type: 'expandable', flatten: true, expanded: Boolean(expanded), schema: schema });
  const editorSchema = (texts) => [
    section('sec_look', [
      { name: 'title', selector: { text: {} } },
      { name: 'show_title', selector: { boolean: {} } },
      { name: 'subtitle', selector: { text: {} } },
      { name: 'show_subtitle', selector: { boolean: {} } },
      { name: 'compact', selector: { boolean: {} } },
      { name: 'house', selector: { select: { mode: 'dropdown', options: HOUSE_MODES.map((mode) => ({ value: mode, label: texts['house_' + mode] })) } } }
    ], true),
    section('sec_labels', [
      labelField('labels_room'),
      labelField('labels_basement'),
      labelField('labels_bathroom'),
      labelField('labels_wall'),
      labelField('labels_outdoor'),
      entityField('weather_entity', 'weather'),
      labelField('labels_opening'),
      labelField('labels_fan'),
      labelField('labels_dehumidifier')
    ]),
    section('sec_limits', [
      { name: '', type: 'grid', schema: [
        numberField('limit_room', 100, 1, '%'),
        numberField('limit_basement', 100, 1, '%'),
        numberField('limit_bathroom', 100, 1, '%'),
        numberField('limit_wall', 100, 1, '%')
      ] }
    ]),
    section('sec_rules', [
      numberField('urgent_above', 50, 1),
      numberField('min_difference', 10, 0.1, 'g/m³'),
      entityField('min_difference_entity', 'input_number'),
      numberField('airing_enough_minutes', 240, 1, 'min'),
      { name: 'longer_if_urgent', selector: { boolean: {} } },
      numberField('fan_enough_minutes', 240, 1, 'min'),
      numberField('clearly_drier_above', 10, 0.1, 'g/m³'),
      numberField('trend_threshold', 50, 1),
      numberField('cool_below', 25, 0.5, '°C'),
      numberField('warmer_outside_above', 20, 0.5, '°C'),
      numberField('dew_point_margin', 10, 0.5, 'K'),
      numberField('humid_hours', 48, 1, 'h')
    ]),
    section('sec_co2', [
      numberField('co2_above', 5000, 50, 'ppm'),
      numberField('co2_urgent_above', 10000, 50, 'ppm'),
      numberField('co2_enough_below', 5000, 50, 'ppm')
    ])
  ];

  /**
   * Config to save: the values from the form without defaults, plus all
   * settings that do not belong to this card (grid_options, visibility, …).
   */
  function mergeEditorValue(config, value) {
    const merged = { type: 'custom:' + CARD };
    Object.keys(config || {}).forEach((key) => { if (!hasOwn(DEFAULTS, key)) merged[key] = config[key]; });
    Object.keys(DEFAULTS).forEach((key) => {
      const entry = (value || {})[key];
      if (entry === '' || entry === null || entry === undefined) return;
      if (JSON.stringify(entry) !== JSON.stringify(DEFAULTS[key])) merged[key] = entry;
    });
    return merged;
  }

  class LueftenCardEditor extends Base {
    setConfig(config) {
      this._config = Object.assign({}, config);
      this._render();
    }

    // Runs on every state change: the form only needs the new hass object.
    set hass(hass) {
      this._hass = hass;
      if (this._form) this._form.hass = hass;
      else this._render();
    }

    _render() {
      if (!this._hass || !this._config) return;
      if (!this._form) {
        const texts = pickTexts(EDITOR_TEXT, languageOf(this._hass));
        this._form = document.createElement('ha-form');
        this._form.computeLabel = (field) => texts[field.name] || field.name;
        this._form.addEventListener('value-changed', (ev) => this._valueChanged(ev));
        this._form.hass = this._hass;
        this._form.schema = editorSchema(texts);
        this.appendChild(this._form);
      }
      const data = Object.assign({}, DEFAULTS, this._config);
      LABEL_KEYS.forEach((key) => { data[key] = labelList(data[key]); });
      this._form.data = data;
    }

    _valueChanged(ev) {
      ev.stopPropagation();
      this._config = mergeEditorValue(this._config, ev.detail && ev.detail.value);
      this.dispatchEvent(new CustomEvent('config-changed', { bubbles: true, composed: true, detail: { config: this._config } }));
    }
  }

  if (typeof customElements !== 'undefined') {
    if (!customElements.get(CARD)) customElements.define(CARD, LueftenCard);
    if (!customElements.get(EDITOR)) customElements.define(EDITOR, LueftenCardEditor);
    window.customCards = window.customCards || [];
    if (!window.customCards.some((card) => card.type === CARD)) {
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

  // For the tests in Node.js.
  if (typeof module === 'object' && module.exports) {
    module.exports = { buildHtml: buildHtml, buildModel: buildModel, mergeEditorValue: mergeEditorValue, absoluteHumidity: absoluteHumidity, editorSchema: editorSchema, EDITOR_TEXT: EDITOR_TEXT, DEFAULTS: DEFAULTS, TEXT: TEXT, VERSION: VERSION };
  }
})();
