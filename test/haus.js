// Sample house for the preview images in the README. Layout of a real house,
// names of the children replaced, readings invented.
(function () {
  // Floor, area, device, label, relative humidity, temperature, window open for (min)
  var ROOMS = [
    ['dg', 'Dachgeschoss', 'Panel DG', 'raumklima', 62, 19, null],
    ['dg', 'Dachgeschoss', 'Sensor DG Wand', 'wandklima', 71, 14, null],
    ['dg', 'Spitzboden', 'Spitzboden', 'raumklima', 66, 14, null],
    ['og', 'Bad OG', 'Bad OG', 'badklima', 78, 20, 24],
    ['og', 'Kind 1', 'Kind 1', 'raumklima', 64, 17, null],
    ['og', 'Kind 2', 'Kind 2', 'raumklima', 57, 19, 4],
    ['og', 'Kind 3', 'Kind 3', 'raumklima', 59, 18, null],
    ['eg', 'Bad EG', 'Bad EG', 'badklima', 63, 19, null],
    ['eg', 'Küche', 'Küche', 'raumklima', 53, 21, null],
    ['eg', 'Wohnzimmer', 'Wohnzimmer', 'raumklima', 51, 20, null],
    ['ug', 'Keller-Bastel', 'Keller-Bastel', 'kellerklima', 60, 17, null],
    ['ug', 'Keller-Heizung', 'Keller-Heizung', 'kellerklima', 52, 21, null],
    ['ug', 'Keller-Kino', 'Keller-Kino', 'kellerklima', 63, 18, null],
    ['ug', 'Keller-Wäsche', 'Keller-Wäsche', 'kellerklima', 68, 18, null]
  ];
  var FLOORS = { dg: ['Dach', 3], og: ['Obergeschoss', 2], eg: ['Erdgeschoss', 1], ug: ['Keller', 0] };

  function sampleHouse(lang, now) {
    now = now || Date.now();
    var h = { locale: { language: lang }, states: {}, entities: {}, devices: {}, areas: {}, floors: {} };
    Object.keys(FLOORS).forEach(function (f) { h.floors[f] = { name: FLOORS[f][0], level: FLOORS[f][1] }; });
    var areaId = function (name) { return name.toLowerCase().replace(/[^a-z0-9]+/g, '_'); };
    ROOMS.forEach(function (r, i) {
      var a = areaId(r[1]);
      h.areas[a] = { name: r[1], floor_id: r[0] };
      var d = 'd' + i;
      h.devices[d] = { area_id: a, labels: [r[3]], name: r[2] };
      h.states['sensor.r' + i + '_h'] = { state: String(r[4]), attributes: { device_class: 'humidity' } };
      h.states['sensor.r' + i + '_t'] = { state: String(r[5]), attributes: { device_class: 'temperature', unit_of_measurement: '°C' } };
      h.entities['sensor.r' + i + '_h'] = { device_id: d, labels: [] };
      h.entities['sensor.r' + i + '_t'] = { device_id: d, labels: [] };
      if (r[6] !== null) {
        h.states['binary_sensor.fenster_' + i] = { state: 'on', last_changed: new Date(now - r[6] * 60000).toISOString(), attributes: { device_class: 'window' } };
        h.entities['binary_sensor.fenster_' + i] = { area_id: a, labels: ['open2outside'] };
      }
    });
    // Bathroom fans: Bad OG for 12 min, Bad EG for 41 min (orange)
    [['bad_og', 12], ['bad_eg', 41]].forEach(function (f) {
      var k = 'fan.luefter_' + f[0];
      h.states[k] = { state: 'on', last_changed: new Date(now - f[1] * 60000).toISOString(), attributes: {} };
      h.entities[k] = { area_id: f[0], labels: ['luefter'] };
    });
    // Kind 2: window open, thermostat heating (radiator icon)
    h.states['climate.kind_2'] = { state: 'heat', attributes: { hvac_action: 'heating' } };
    h.entities['climate.kind_2'] = { area_id: 'kind_2', labels: [] };
    // Keller-Wäsche: dehumidifier on a smart plug
    h.states['switch.entfeuchter'] = { state: 'on', last_changed: new Date(now - 150 * 60000).toISOString(), attributes: {} };
    h.entities['switch.entfeuchter'] = { area_id: 'keller_w_sche', labels: ['entfeuchter'] };
    h.areas.garten = { name: 'Garten' };
    h.devices.aussen = { area_id: 'garten', labels: ['aussenklima'], name: 'Außen' };
    h.states['sensor.aussen_h'] = { state: '99', attributes: { device_class: 'humidity' } };
    h.states['sensor.aussen_t'] = { state: '6', attributes: { device_class: 'temperature', unit_of_measurement: '°C' } };
    h.entities['sensor.aussen_h'] = { device_id: 'aussen', labels: [] };
    h.entities['sensor.aussen_t'] = { device_id: 'aussen', labels: [] };
    return h;
  }
  if (typeof module === 'object' && module.exports) module.exports = sampleHouse;
  else window.sampleHouse = sampleHouse;
})();
