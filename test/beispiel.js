// Invented sample data for test.js and vorschau.html (no real devices).
(function () {
  function sampleData(lang, now) {
    now = now || Date.now();
    var minutesAgo = function (min) { return new Date(now - min * 60000).toISOString(); };
    return {
      locale: { language: lang },
      states: {
        'sensor.kinder_h': { state: '63', attributes: { device_class: 'humidity', friendly_name: 'Sensor Kinderzimmer Feuchte' } },
        'sensor.kinder_t': { state: '18', attributes: { device_class: 'temperature', unit_of_measurement: '°C' } },
        'sensor.bad_h': { state: '77', attributes: { device_class: 'humidity' } },
        'sensor.bad_t': { state: '20', attributes: { device_class: 'temperature', unit_of_measurement: '°C' } },
        'sensor.keller_h': { state: '62', attributes: { device_class: 'humidity' } },
        'sensor.keller_t': { state: '57', attributes: { device_class: 'temperature', unit_of_measurement: '°F' } },
        'sensor.schlaf_h': { state: '58', attributes: { device_class: 'humidity' } },
        'sensor.schlaf_t': { state: '17', attributes: { device_class: 'temperature', unit_of_measurement: '°C' } },
        'sensor.wohn_h': { state: '52', attributes: { device_class: 'humidity' } },
        'sensor.wohn_t': { state: '21', attributes: { device_class: 'temperature', unit_of_measurement: '°C' } },
        'sensor.badeg_h': { state: '66', attributes: { device_class: 'humidity' } },
        'sensor.badeg_t': { state: '21', attributes: { device_class: 'temperature', unit_of_measurement: '°C' } },
        'sensor.kueche_h': { state: '55', attributes: { device_class: 'humidity' } },
        'sensor.kueche_t': { state: '22', attributes: { device_class: 'temperature', unit_of_measurement: '°C' } },
        'sensor.out_h': { state: '98', attributes: { device_class: 'humidity' } },
        'sensor.out_t': { state: '6', attributes: { device_class: 'temperature', unit_of_measurement: '°C' } },
        'binary_sensor.fenster_kinder': { state: 'on', last_changed: minutesAgo(4), attributes: { device_class: 'window' } },
        'cover.dachfenster': { state: 'open', last_changed: minutesAgo(24), attributes: { device_class: 'window' } },
        'binary_sensor.bewegung': { state: 'on', last_changed: minutesAgo(300), attributes: { device_class: 'motion' } },
        'switch.luefter_bad': { state: 'on', last_changed: minutesAgo(35), attributes: {} },
        'fan.badluefter_og': { state: 'on', last_changed: minutesAgo(7), attributes: {} },
        'switch.steckdose_og': { state: 'on', last_changed: minutesAgo(100), attributes: {} },
        'input_number.luften_mindestabstand': { state: '1.0', attributes: {} }
      },
      entities: {
        'sensor.kinder_h': { device_id: 'd1', labels: [] },
        'sensor.kinder_t': { device_id: 'd1', labels: [] },
        'sensor.bad_h': { device_id: 'd2', labels: ['badklima'] },
        'sensor.bad_t': { device_id: 'd2', labels: [] },
        'sensor.keller_h': { device_id: 'd6', labels: [] },
        'sensor.keller_t': { device_id: 'd6', labels: [] },
        'sensor.schlaf_h': { device_id: 'd7', labels: [] },
        'sensor.schlaf_t': { device_id: 'd7', labels: [] },
        'sensor.wohn_h': { device_id: 'd8', labels: [] },
        'sensor.wohn_t': { device_id: 'd8', labels: [] },
        'sensor.badeg_h': { device_id: 'd9', labels: [] },
        'sensor.badeg_t': { device_id: 'd9', labels: [] },
        'sensor.kueche_h': { device_id: 'd10', labels: [] },
        'sensor.kueche_t': { device_id: 'd10', labels: [] },
        'sensor.out_h': { device_id: 'd3', labels: [] },
        'sensor.out_t': { device_id: 'd3', labels: [] },
        'binary_sensor.fenster_kinder': { device_id: 'd4', labels: ['open2outside'] },
        'cover.dachfenster': { device_id: 'd5', labels: [], area_id: 'bad' },
        'binary_sensor.bewegung': { device_id: 'd5', labels: [] },
        'switch.luefter_bad': { labels: ['luefter'], area_id: 'badeg' },
        'fan.badluefter_og': { device_id: 'd12', labels: [] },
        'switch.steckdose_og': { device_id: 'd12', labels: [] }
      },
      devices: {
        d1: { area_id: 'kinder', labels: ['raumklima'], name: 'Sensor Kinderzimmer' },
        d2: { area_id: 'bad', labels: [], name: 'Bad <b>' },
        d3: { area_id: 'garten', labels: ['aussenklima'], name: 'Außen' },
        d4: { area_id: 'kinder', labels: [] },
        d5: { area_id: 'bad', labels: ['open2outside'] },
        d6: { area_id: 'keller', labels: ['kellerklima'], name: 'Keller' },
        d7: { area_id: 'schlaf', labels: ['raumklima'], name: 'Schlafzimmer' },
        d8: { area_id: 'wohn', labels: ['raumklima'], name: 'Wohnzimmer' },
        d9: { area_id: 'badeg', labels: ['badklima'], name: 'Bad' },
        d10: { area_id: 'kueche', labels: ['raumklima'], name: 'Küche' },
        d12: { area_id: 'bad', labels: ['luefter'], name: 'Badlüfter OG' }
      },
      areas: {
        kinder: { name: 'Kinderzimmer', floor_id: 'og' },
        bad: { name: 'Bad OG', floor_id: 'og' },
        schlaf: { name: 'Schlafzimmer', floor_id: 'og' },
        wohn: { name: 'Wohnzimmer', floor_id: 'eg' },
        badeg: { name: 'Bad', floor_id: 'eg' },
        kueche: { name: 'Küche', floor_id: 'eg' },
        keller: { name: 'Keller', floor_id: 'ug' },
        garten: { name: 'Garten' }
      },
      floors: { og: { name: 'Obergeschoss', level: 1 }, eg: { name: 'Erdgeschoss', level: 0 }, ug: { name: 'Keller', level: -1 } }
    };
  }
  if (typeof module === 'object' && module.exports) module.exports = sampleData;
  else window.sampleData = sampleData;
})();
