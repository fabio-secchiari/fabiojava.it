(function () {
  'use strict';
  var root = document.getElementById('tomws-demo');
  if (!root || root.getAttribute('data-tomws-init') === '1') return;
  root.setAttribute('data-tomws-init', '1');

  /* ---------- helpers ---------- */
  var LSKEY = 'tomws-demo-v1';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n, l) { n = String(n); while (n.length < (l || 2)) n = '0' + n; return n; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function f(v, d) { return Number(v).toFixed(d); }
  function now() { return new Date(Date.now() + (S.time.offset || 0)); }
  function fmtDT(ms) { var d = new Date(ms); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function hms(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 3600) + ':' + pad(Math.floor(sec / 60) % 60) + ':' + pad(sec % 60); }
  function hm(min) { min = Math.max(0, Math.round(min)); return Math.floor(min / 60) + ':' + pad(min % 60); }
  function daysAgo(d, h, m) { var x = new Date(); x.setDate(x.getDate() - d); x.setHours(h, m, 0, 0); return x.getTime(); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function opts(list, sel, dis) {
    return list.map(function (o, i) {
      var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o;
      return '<option value="' + esc(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + (dis && dis(v, i) ? ' disabled' : '') + '>' + esc(t) + '</option>';
    }).join('');
  }
  function chk(c) { return c ? ' checked' : ''; }

  /* ---------- constants (from the ToM+ manual) ---------- */
  var IP = '192.188.1.188';
  var MENU = [['monitor', 'Data monitor'], ['trip', 'Trip history'], ['net', 'Network settings'], ['exp', 'Expansion settings'], ['alarm', 'Alarm triggers'], ['alog', 'Alarms log'], ['ota', 'OTA Update & Prefs'], ['adv', 'Advanced Info & Sets'], ['chg', 'Charging Prefs & Log'], ['time', 'Time & Date'], ['btom', 'BigToM / ToM+ Sets'], ['diag', 'Diagnostic']];
  var PATHS = { home: '/', monitor: '/monitor', trip: '/trip', net: '/network', exp: '/expansion', alarm: '/alarms', alog: '/alarmlog', ota: '/update', adv: '/advanced', chg: '/charging', time: '/time', btom: '/bigtom', diag: '/diagnostic' };
  var PINMODES = ['INPUT Active High', 'INPUT Active Low', 'OUTPUT Active High', 'OUTPUT Active Low', 'IR CONTROLLER', 'KEY+ CONTROLLER', 'SERIAL TX', 'SERIAL RX', 'CTRL BUTTON'];
  var OUTTYPES = ['Normal', 'Charger aux fan', 'Reku break light', 'Aux charger', 'Motor fan'];
  var ACTIONS = ['pop-up', 'pop-up 10 sec', 'silent', 'icon 2 fix', 'icon 2 blink', 'icon 3 fix', 'icon 3 blink', 'icon 4 fix', 'icon 4 blink', 'icon 5 fix', 'icon 5 blink', 'pin 1 active', 'pin 2 active'];
  var CONDS = ['lower', 'greater', 'equal'];
  var IR_DEF = [['UP', '00FF004F'], ['DOWN', '00FF0055'], ['LEFT', '00FF0056'], ['RIGHT', '00FF0059'], ['OK', '00FF0057'], ['MODE', '00FF0054'], ['MENU button', '00FF0053'], ['BAND button', '00FF005B'], ['HANG UP button', '00FF005F'], ['ANSWER button', '00FF0051'], ['MUTE button', '00FF0041'], ['Repeat code', '00FFFF00']];
  var KEY_DEF = [['UP', '018'], ['DOWN', '157'], ['LEFT', '000'], ['RIGHT', '088'], ['OK', '060'], ['MODE', '204'], ['HOME button', '004'], ['HANG UP button', '266'], ['ANSWER button', '038'], ['MIC button', '123']];
  var CTRL_ACT = ['Browse items', 'Change page', 'Select-deselect'];
  var SKIP_PAGES = ['Main', 'Motor', 'Info battery', 'Gyroscope', 'Alarm/Trip log', 'Trip'];
  var LIMITS = [[7, '7 (2,3 kW)'], [6, '6 (2,1 kW)'], [5, '5 (1,7 kW)'], [4, '4 (1,4 kW)'], [3, '3 (1,0 kW)'], [2, '2 (0,7 kW)'], [1, '1 (0,4 kW)'], [0, '0 (disable limit)']];
  var LIMIT_W = [2300, 400, 700, 1000, 1400, 1700, 2100, 2300];
  var SCROLL_PAGES = [['Battery', 'Battery', 1], ['Motor', 'Motor', 1], ['Gyro', 'Gyroscope', 59], ['Trip', 'Trip', 48], ['Charge', 'Charge', 56]];
  var POSITIONS = ['(0) Foreground', '(1) Background 1', '(2) Background 2', '(3) Background 3', '(4) Background 4'];
  var PBAR = ['Engine Torque', 'Battery Ampere', 'Battery kW'];
  var START_PAGES = ['Last shown', 'Main', 'Motor', 'Info battery', 'Gyroscope', 'Trip', 'Charging'];
  var DEMO_FILES = [['ESP32_Fw25_71_2.bin', '1.24 MB'], ['ESP32_Fw24_70_4error12.bin', '1.19 MB'], ['Twizy-cfg_ToM.bin', '0.97 MB'], ['ToMPlus_LCD_v25.tft', '6.42 MB'], ['ToMPlus_AUX_LCD_v25.tft', '3.18 MB'], ['prefs.ToM', '4 KB']];

  /* ---------- default settings / stored data ---------- */
  function defaults() {
    var th = [[1, 12, 37, 541, 2.8, 18.6, 0.1, 3.6, -2.86, 23.2, 23059], [1, 12, 10, 401, 1.8, 16.2, 0.0, 0.0, -2.82, 24.6, 23056], [2, 18, 35, 1214, 6.3, 18.7, 0.6, 9.5, -2.37, 25.7, 23054], [2, 16, 56, 1086, 5.7, 18.9, 0.8, 14.0, -2.30, 30.1, 23048], [5, 21, 14, 1054, 6.2, 21.2, 0.7, 11.3, -2.47, 45.8, 23042], [5, 18, 49, 1123, 5.7, 18.3, 0.5, 8.8, -2.32, 54.8, 23035], [5, 9, 51, 566, 2.9, 18.4, 0.4, 13.8, -2.36, 63.1, 23029], [5, 8, 59, 658, 2.2, 12.0, 0.2, 9.1, -2.30, 66.5, 23026], [8, 23, 20, 480, 3.8, 28.5, 0.2, 5.3, -2.29, 17.6, 23024], [8, 20, 13, 557, 3.5, 22.6, 0.4, 11.4, -2.24, 18.6, 23020], [8, 17, 10, 774, 3.1, 14.4, 0.2, 6.5, -1.82, 20.2, 23016], [12, 12, 48, 848, 7.4, 31.4, 0.0, 0.0, -2.96, 22.9, 23013], [12, 10, 23, 1394, 8.5, 22.0, 0.0, 0.0, -2.84, 28.3, 23005], [13, 8, 4, 671, 3.7, 19.9, 0.7, 18.9, -4.01, 43.3, 22997], [13, 7, 53, 1033, 4.0, 13.9, 0.0, 0.0, -3.95, 51.3, 22993], [14, 17, 58, 1160, 6.3, 19.6, 0.3, 4.8, -1.29, 12.1, 22988], [14, 15, 54, 1080, 5.7, 19.0, 0.4, 7.0, -1.82, 15.1, 22982], [17, 10, 21, 427, 1.9, 16.0, 0.3, 15.8, -0.29, 22.6, 22976], [17, 10, 11, 415, 2.1, 18.2, 0.1, 4.8, -0.57, 24.1, 22974], [19, 20, 37, 997, 6.2, 22.4, 0.6, 9.7, -0.79, 27.0, 22971]];
    var al = [[1, 21, 17, 'Battery SOC', '29.9'], [4, 18, 12, 'Battery SOC', '29.9'], [8, 20, 3, 'Battery SOC', '29.7'], [8, 19, 0, 'Battery SOC', '29.9'], [10, 15, 18, 'Battery SOC', '29.8'], [10, 14, 18, 'Battery SOC', '29.9'], [12, 16, 16, 'Battery Amp', '38'], [12, 16, 16, 'Battery SOC', '29.6'], [12, 16, 15, 'Battery Amp', '41'], [12, 16, 15, 'Battery SOC', '29.8'], [13, 15, 1, 'Battery Amp', '36'], [13, 15, 1, 'Battery SOC', '29.9'], [13, 12, 20, 'Battery Amp', '37'], [14, 7, 24, 'Battery Amp', '44'], [14, 7, 24, 'Battery SOC', '29.5']];
    var ch = [[2, 19, 5, 23042, 140, 2.14, 5.0, 19.7, 66.4, 'Manual aborted'], [5, 8, 48, 23024, 2, null, 0.0, 69.0, 69.1, ''], [7, 22, 9, 22989, 2, null, 0.0, 56.6, 57.8, ''], [7, 22, 1, 22989, 2, 6.00, 0.2, 53.7, 54.9, ''], [7, 18, 0, 22989, 163, 1.40, 3.8, 13.4, 50.0, 'Stop SOC reached'], [14, 15, 41, 22878, 88, 1.50, 2.2, 19.9, 40.0, 'Stop SOC reached'], [18, 13, 29, 22872, 59, 0.41, 0.4, 20.7, 25.3, 'Manual aborted'], [22, 7, 11, 22844, 76, 0.95, 1.2, 18.9, 31.1, '']];
    return {
      wifi: { ssid: ['HomeNetwork', 'Phone-Hotspot', 'ssid3', 'ssid4'], key: ['myhomepassword', 'hotspot2024', 'secret', 'pass117200'], web: true, on: true },
      mqtt: { addr: 'maqiatto.com', port: 1883, user: 'tomplus.user@example.com', pass: 'mqttpassword12', out: 'ToMOut', inn: 'ToMIn', id: 'TwizyOmeterMaster', freq: 5000, json: true, pub: true, sub: false },
      exp: { mode: [2, 1], out: ['Normal', 'Normal'], saved: [2, 1], ir: IR_DEF.map(function (x) { return x[1]; }), key: KEY_DEF.map(function (x) { return x[1]; }), ctrl: ['Browse items', 'Change page', 'Select-deselect'], skip: [false, false, false, false, false, false] },
      alarms: [{ item: 'Battery Amp', cond: 'greater', val: 35, act: 'pin 2 active', mqtt: false, cmd: '' }, { item: 'Battery SOC', cond: 'lower', val: 30, act: 'pop-up', mqtt: true, cmd: '' }, { item: 'Battery SOC', cond: 'equal', val: 97, act: 'pop-up', mqtt: true, cmd: 'cmd/charge/Power 0' }, null, null, null, null, null, null, null],
      alog: al.map(function (a) { return { t: daysAgo(a[0], a[1], a[2]), item: a[3], val: a[4] }; }),
      ota: { fw: '2.4', sn: '117200', cur: 0, ota: ['ESP32_Fw24_70_4error12.bin', 'ESP32_Fw24_70_4error12.bin'], special: '---' },
      adv: { noDim: false, dim: 50, warn: [true, true, true, true, false, false], color: '#ff9b2e', inv: false, cheat: 20, cheatCR: false, thermal: false, kmT: 1, kmW: 10, m2k: false, wheel: '1.000' },
      scroll: { Battery: [0, 0, [1, 0, 0, 0, 0, 0, 0, 0, 0, 0]], Motor: [0, 0, [1, 0, 0, 0, 0, 0, 0, 0, 0, 0]], Gyro: [0, 0, [59, 0, 0, 0, 0, 0, 0, 0, 0, 0]], Trip: [0, 0, [48, 0, 0, 0, 0, 0, 0, 0, 0, 0]], Charge: [3, 10, [56, 57, 0, 0, 0, 0, 0, 0, 0, 0]] },
      chg: { limit: 7, stop: 70, full: 10, once: false, maxT: 0, margin: 0, abortT: 0, m1: false, m2: false, m3: false, aux: '', count: 1886 },
      chist: ch.map(function (c) { return { t: daysAgo(c[0], c[1], c[2]), odo: c[3], len: c[4], pw: c[5], kwh: c[6], s0: c[7], s1: c[8], note: c[9] }; }),
      time: { offset: 0, dst: true, sync: true, tz: 'CET-1CEST,M3.5.0/2,M10.5.0/3' },
      btom: { odo: -14879, real: false, lock: false, skip: true, pbar: 'Engine Torque', up: 30, down: 20, alert: true, lo: 50, mid: 50, hi: 70, d3: true, aux: true, start: 'Last shown' },
      errors: [{ dtc: '3-77', df: 0, st: 'SAVED', odo: 23013, soc: 23, spd: 0, b12: 13, d: '' }, { dtc: '3-90', df: 0, st: 'SAVED', odo: 23013, soc: 23, spd: 0, b12: 13, d: '' }, { dtc: '2-85', df: 0, st: 'SAVED', odo: 23013, soc: 23, spd: 1, b12: 13, d: '' }],
      trips: [{ t: daysAgo(193, 17, 19), sec: 71222, km: 139.9, kwh: 22.7, incl: -5.40, soc: 95.2, odo: 22931 }, { t: daysAgo(303, 12, 52), sec: 118857, km: 204.7, kwh: 27.2, incl: -3.98, soc: 0, odo: 0 }, { t: 0, sec: 0, km: 0, kwh: 0, incl: -3.83, soc: 0, odo: 0 }, { t: daysAgo(193, 15, 56), sec: 74129, km: 279.5, kwh: 28.8, incl: -1.67, soc: 97.6, odo: 22930 }, { t: daysAgo(168, 14, 25), sec: 0, km: 0, kwh: 0, incl: -1.80, soc: 0, odo: 0 }],
      thist: th.map(function (r) { return { t: daysAgo(r[0], r[1], r[2]), sec: r[3], km: r[4], spd: r[5], kwh: r[6], k100: r[7], incl: r[8], soc: r[9], odo: r[10] }; }),
      odo: 23059.5,
      soc: 58.4
    };
  }
  var S;
  function load() {
    S = defaults();
    try {
      var raw = window.localStorage && window.localStorage.getItem(LSKEY);
      if (raw) { var o = JSON.parse(raw); if (o && o.v === 1 && o.s) { Object.keys(S).forEach(function (k) { if (o.s[k] !== undefined) S[k] = o.s[k]; }); } }
    } catch (e) { /* storage not available: keep defaults */ }
  }
  function store() {
    try { S.odo = P.odo; S.soc = P.soc; window.localStorage && window.localStorage.setItem(LSKEY, JSON.stringify({ v: 1, s: S })); } catch (e) { /* ignore */ }
  }
  load();

  /* ---------- live simulation of the Twizy ---------- */
  var P = {
    sc: 'drive', plugged: false, v: 0, target: 0, hold: 0, acc: 0, incl: -1.5, inclT: -1.5, lat: -1.2, latT: -1.2,
    soc: clamp(+S.soc || 58.4, 5, 100), soh: 87, volt: 51.4, amp: -4, pb: 150, rpm: 0, torque: 0, engT: 35, sevT: 30, batT: 24.6, chgT: 22, gT: 33.2, b12: 14.0,
    t0: Date.now() - 6 * 60000, odo: +S.odo || 23059.5, chgW: 0, chgKwh: 0, chgStart: 0, chgFull: false,
    cellOff: [], cellTO: [1, 0, 0, 0, 0, 0, 1], pin: [0, 1], alarmOn: [], alarmLast: [], trip: null, kmCalc: 0
  };
  for (var ci = 0; ci < 14; ci++) P.cellOff.push(rnd(-0.007, 0.007));
  P.kmCalc = P.soc * 0.95;
  function newTrip() { P.trip = { start: now().getTime(), sec: 0, km: 0, wh: 0, inclSum: 0, n: 0, soc: P.soc, odo: P.odo }; }
  newTrip();
  function cellV(i) { return 3.55 + 0.006 * P.soc + P.cellOff[i] + P.amp * 0.0011; }
  function cellDiff() { var a = [], i; for (i = 0; i < 14; i++) a.push(cellV(i)); return Math.max.apply(null, a) - Math.min.apply(null, a); }
  function battKwh() { return 6.1 * P.soh / 100 * P.soc / 100; }
  function charging() { return P.sc === 'charge'; }
  function etaMin() { if (!charging() || P.chgW < 50) return 0; var tgt = P.chgFull ? 100 : Math.max(S.chg.stop, P.soc); return Math.max(0, (tgt - P.soc) / 100 * 6.1 * P.soh / 100 * 1000 / P.chgW * 60); }

  function step(dt) {
    var a = 0;
    if (P.sc === 'drive') {
      P.hold -= dt;
      if (P.hold <= 0) { P.target = Math.random() < 0.15 ? 0 : rnd(22, 80); P.hold = P.target === 0 ? rnd(4, 9) : rnd(8, 22); }
      a = clamp((P.target / 3.6 - P.v) * 0.45, -2.6, 1.7);
      P.v = Math.max(0, P.v + a * dt);
      if (P.target === 0 && P.v < 0.4) { P.v = 0; a = 0; }
    } else {
      a = P.v > 0 ? -2.5 : 0; P.v = Math.max(0, P.v + a * dt); if (P.v === 0) a = 0;
    }
    P.acc = P.acc * 0.5 + a * 0.5;
    if (Math.random() < 0.04) P.inclT = rnd(-6, 6);
    if (Math.random() < 0.05) P.latT = rnd(-3, 2);
    P.incl += (P.inclT - P.incl) * 0.08; P.lat += (P.latT - P.lat) * 0.1;
    var v = P.v, m = 770, moving = v > 0.2 ? 1 : 0;
    var F = m * a + 0.5 * 1.2 * 0.75 * v * v + moving * (0.015 * m * 9.81 + m * 9.81 * Math.sin(-P.incl * Math.PI / 180) * 0.5);
    var pw = F * v, pb = pw > 0 ? pw / 0.85 : Math.max(pw * 0.6, -3800);
    pb += (P.sc === 'park' && !P.plugged) ? 60 : 160;
    if (charging()) {
      var target = LIMIT_W[S.chg.limit] || 2300;
      if (P.soc > 95) target *= Math.max(0.15, (100 - P.soc) / 5);
      if (S.chg.maxT > 0 && P.chgT > S.chg.maxT + (+S.chg.margin || 0)) target = Math.min(target, LIMIT_W[Math.max(1, S.chg.limit - 2)]);
      P.chgW += (target - P.chgW) * 0.3;
      pb = -P.chgW * 0.92;
    } else { P.chgW = 0; }
    P.pb = pb;
    P.volt = 0; for (var i = 0; i < 14; i++) P.volt += cellV(i);
    P.amp = clamp(-pb / Math.max(40, P.volt), -165, 70);
    P.torque = moving ? clamp(F * 0.28 / 9.23, -22, 57) : 0;
    P.rpm = v / (2 * Math.PI * 0.28) * 60 * 9.23;
    var e = 6100 * P.soh / 100;
    P.soc = clamp(P.soc - pb * dt / 3600 / e * 100 * (charging() ? 12 : 1), 0, 100);
    if (charging()) { P.chgKwh += P.chgW * 0.92 * dt * 8 / 3.6e6; }
    P.engT += ((34 + Math.abs(P.torque) * 0.45 + v * 0.12) - P.engT) * 0.01;
    P.sevT += ((29 + Math.abs(P.amp) * 0.08) - P.sevT) * 0.01;
    P.batT += ((24 + Math.abs(P.amp) * 0.02) - P.batT) * 0.004;
    P.chgT += ((charging() ? 36 + P.chgW / 120 : 22) - P.chgT) * 0.01;
    P.gT += ((33 + (P.sc === 'drive' ? 1.5 : 0)) - P.gT) * 0.01;
    P.b12 = (P.sc === 'park' && !P.plugged) ? 12.62 : 14.0 + rnd(-0.03, 0.03);
    var dkm = v * dt / 1000;
    P.odo += dkm;
    if (P.sc === 'drive') {
      var tr = P.trip; tr.sec += dt; tr.km += dkm; tr.wh += pb * dt / 3600; tr.inclSum += P.incl; tr.n++;
      [0, 3].forEach(function (k) { var T = S.trips[k]; T.sec += dt; T.km += dkm; T.kwh += Math.max(0, pb) * dt / 3.6e6; });
      var inst = dkm > 0 ? (pb / 1000) / (v * 3.6) * 100 : 0;
      if (dkm > 0) P.kmCalc += ((P.soc * 6.1 * P.soh / 100 / Math.max(6, inst) * 100 / 100) - P.kmCalc) * 0.002;
    }
    if (charging()) {
      var stopAt = P.chgFull ? 100 : S.chg.stop;
      if (P.soc >= 99.95) stopCharge('');
      else if (P.soc >= stopAt) stopCharge('Stop SOC reached');
      else if (S.chg.abortT > 0 && P.chgT >= S.chg.abortT) stopCharge('Manual aborted');
    }
    checkAlarms();
  }

  /* ---------- items (Section "Icon meaning list") ---------- */
  var ITEMS = [
    ['Battery SOC', function () { return P.soc; }, 1], ['Battery SOH', function () { return P.soh; }, 0], ['Battery Temp', function () { return P.batT; }, 1], ['Battery Volt', function () { return P.volt; }, 2], ['Battery Amp', function () { return P.amp; }, 0], ['Battery kW', function () { return -P.pb / 1000; }, 2], ['Battery kWh', battKwh, 1], ['Service Battery Volt', function () { return P.b12; }, 2], ['Cell volt difference', cellDiff, 2],
    ['Charging ETA', etaMin, 0], ['Charger Temp', function () { return P.chgT; }, 0], ['Charged kWh', function () { return P.chgKwh; }, 2], ['Charging power', function () { return P.chgW / 1000; }, 2],
    ['Engine RPM', function () { return P.rpm; }, 0], ['Engine Torque', function () { return P.torque; }, 0], ['Engine Temp', function () { return P.engT; }, 0], ['Sevcon Temp', function () { return P.sevT; }, 0],
    ['Pin1 state', function () { return P.pin[0]; }, 0], ['Pin2 state', function () { return P.pin[1]; }, 0],
    ['Lateral inclination', function () { return P.lat; }, 2], ['Frontal inclination', function () { return P.incl; }, 2], ['Acceleration', function () { return P.acc; }, 2], ['Internal Temp', function () { return P.gT; }, 1], ['ON state Time', onMin, 0],
    ['Trip distance', function () { return P.trip.km; }, 1], ['Trip avg speed', function () { return P.trip.sec ? P.trip.km / (P.trip.sec / 3600) : 0; }, 1], ['Trip kWh', function () { return P.trip.wh / 1000; }, 2], ['Trip kWh/100km', function () { return P.trip.km > 0.1 ? P.trip.wh / 10 / P.trip.km : 0; }, 1], ['Trip time', function () { return P.trip.sec / 60; }, 0],
    ['Odometer', function () { return P.odo; }, 1], ['Speedometer', function () { return P.v * 3.6; }, 1], ['Remaining km', function () { return P.soc * 0.95; }, 0], ['Calc remaining km', function () { return P.kmCalc; }, 0]
  ];
  function onMin() { return (Date.now() - P.t0) / 60000; }
  function itemVal(name) { for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i][0] === name) return ITEMS[i]; return null; }

  function checkAlarms() {
    var pins = [0, 0];
    S.alarms.forEach(function (al, i) {
      if (!al) { P.alarmOn[i] = false; return; }
      var it = itemVal(al.item); if (!it) return;
      var v = it[1](), on = al.cond === 'lower' ? v < al.val : (al.cond === 'greater' ? v > al.val : Math.floor(v) === +al.val);
      if (on && al.act === 'pin 1 active') pins[0] = 1;
      if (on && al.act === 'pin 2 active') pins[1] = 1;
      if (on && !P.alarmOn[i] && (!P.alarmLast[i] || Date.now() - P.alarmLast[i] > 45000)) {
        P.alarmLast[i] = Date.now();
        S.alog.unshift({ t: now().getTime(), item: al.item, val: f(v, it[2] > 1 ? 1 : it[2]) });
        if (S.alog.length > 21) S.alog.length = 21;
        if (al.act.indexOf('pop-up') === 0) popup(al.item + ' ' + (al.cond === 'lower' ? '<' : al.cond === 'greater' ? '>' : '=') + ' ' + al.val, al.item + ': ' + f(v, it[2] > 1 ? 1 : it[2]), al.act === 'pop-up 10 sec' ? 10000 : 6000);
        if (cur === 'alog') softRender();
      }
      P.alarmOn[i] = on;
    });
    [0, 1].forEach(function (k) {
      var md = S.exp.saved[k];
      if (md === 2) P.pin[k] = pins[k]; else if (md === 3) P.pin[k] = pins[k] ? 0 : 1; else if (md === 1) P.pin[k] = 1; else if (md === 0) P.pin[k] = 0; else P.pin[k] = 0;
    });
  }

  function startCharge() {
    P.sc = 'charge'; P.plugged = true; P.chgKwh = 0; P.chgStart = Date.now();
    S.chg.count = (+S.chg.count || 0) + 1;
    P.chgFull = !!S.chg.once || (S.chg.full > 0 && S.chg.count % S.chg.full === 0);
    S.chist.unshift({ t: now().getTime(), odo: Math.floor(P.odo), len: 0, pw: null, kwh: 0, s0: P.soc, s1: P.soc, note: 'Charge in progress...', live: true });
    if (S.chist.length > 15) S.chist.length = 15;
    if (P.soc >= (P.chgFull ? 99.9 : S.chg.stop)) stopCharge('Stop SOC reached');
  }
  function stopCharge(note) {
    if (!charging()) return;
    var h = S.chist[0];
    if (h && h.live) {
      var mins = (Date.now() - P.chgStart) / 60000 * 8;
      h.len = mins; h.kwh = P.chgKwh; h.pw = mins > 3 ? P.chgKwh / (mins / 60) : null; h.s1 = P.soc; h.note = note; h.live = false;
    }
    if (P.chgFull && S.chg.once) S.chg.once = false;
    P.sc = 'park'; P.chgW = 0;
    setScenarioSelect();
    store();
    if (cur === 'chg' || cur === 'monitor') softRender();
  }
  function endTrip() {
    var t = P.trip;
    if (t && t.km > 0.05) {
      S.thist.unshift({ t: t.start, sec: t.sec, km: t.km, spd: t.km / (t.sec / 3600), kwh: Math.max(0, t.wh / 1000), k100: t.km > 0.1 ? Math.max(0, t.wh / 10 / t.km) : 0, incl: t.n ? t.inclSum / t.n : 0, soc: P.soc, odo: Math.floor(P.odo) });
      if (S.thist.length > 20) S.thist.length = 20;
    }
    newTrip();
  }
  function setScenario(sc) {
    if (sc === P.sc) return;
    if (P.sc === 'drive') endTrip();
    if (P.sc === 'charge') stopCharge('');
    if (sc === 'drive') { P.plugged = false; P.sc = 'drive'; newTrip(); }
    else if (sc === 'park') { P.plugged = false; P.sc = 'park'; }
    else if (sc === 'charge') { startCharge(); }
    setScenarioSelect();
    store();
    softRender();
  }

  /* ---------- shell ---------- */
  root.innerHTML =
    '<div class="tomws-bar tomws-sans">' +
    '<button type="button" class="tomws-bb" data-act="back" title="Back" aria-label="Back">&#8592;</button>' +
    '<button type="button" class="tomws-bb tomws-fwd" data-act="fwd" title="Forward" aria-label="Forward">&#8594;</button>' +
    '<button type="button" class="tomws-bb" data-act="reload" title="Reload" aria-label="Reload">&#8635;</button>' +
    '<div class="tomws-url"><span class="tomws-url-i">&#9432; Not secure</span><span class="tomws-url-t"></span></div>' +
    '<span class="tomws-badge" title="Interactive demo with simulated data">DEMO</span>' +
    '</div>' +
    '<div class="tomws-vp" tabindex="-1"></div>' +
    '<div class="tomws-foot tomws-sans"><span><b>Demo &ndash; simulated data.</b> Nothing is sent anywhere.</span>' +
    '<span><label>Twizy: <select class="tomws-sel tomws-scen" aria-label="Simulated Twizy state"><option value="drive">Driving</option><option value="park">Parked</option><option value="charge">Charging</option></select></label> ' +
    '<button type="button" class="tomws-link" data-act="reset">Reset demo</button></span></div>' +
    '<div class="tomws-pop" data-act="closepop"></div>' +
    '<div class="tomws-toast" role="status" aria-live="polite"></div>';
  var vp = root.querySelector('.tomws-vp');
  var urlT = root.querySelector('.tomws-url-t');
  var scenSel = root.querySelector('.tomws-scen');
  var toastEl = root.querySelector('.tomws-toast');
  var popEl = root.querySelector('.tomws-pop');
  var btnBack = root.querySelector('[data-act=back]'), btnFwd = root.querySelector('[data-act=fwd]');
  function setScenarioSelect() { scenSel.value = P.sc; }
  setScenarioSelect();

  var toastT = 0;
  function toast(msg, ms) {
    toastEl.textContent = msg; toastEl.classList.add('tomws-on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('tomws-on'); }, ms || 2600);
  }
  var popT = 0;
  function popup(title, text, ms) {
    popEl.innerHTML = '<small>ToM+ display pop-up</small>' + esc(text);
    popEl.title = title; popEl.classList.add('tomws-on');
    clearTimeout(popT); popT = setTimeout(function () { popEl.classList.remove('tomws-on'); }, ms || 6000);
  }

  /* size classes (the demo box may be narrower than the window) */
  function sizeCls() {
    var w = root.clientWidth || 1000;
    root.classList.toggle('tomws-narrow', w < 600);
    root.classList.toggle('tomws-mid', w < 840);
  }
  sizeCls();
  if (window.ResizeObserver) { try { new ResizeObserver(sizeCls).observe(root); } catch (e) { window.addEventListener('resize', sizeCls); } } else window.addEventListener('resize', sizeCls);

  /* ---------- navigation ---------- */
  var cur = 'home', hist = ['home'], hpos = 0, busy = null;
  function q(n) { return vp.querySelector('[name="' + n + '"]'); }
  function val(n) { var e = q(n); return e ? e.value : ''; }
  function num(n, d) { var x = parseFloat(val(n)); return isNaN(x) ? d : x; }
  function cb(n) { var e = q(n); return !!(e && e.checked); }
  function render() {
    urlT.innerHTML = esc(IP) + '<span class="tomws-url-p">' + esc(PATHS[cur] === '/' ? '' : PATHS[cur]) + '</span>';
    vp.innerHTML = PG[cur]();
    btnBack.disabled = hpos <= 0; btnFwd.disabled = hpos >= hist.length - 1;
    after();
  }
  function softRender() {
    if (busy) return;
    var st = vp.scrollTop;
    if (cur === 'monitor' || cur === 'trip' || cur === 'alog' || cur === 'home') { vp.innerHTML = PG[cur](); vp.scrollTop = st; }
    else if (cur === 'chg') { var s = vp.querySelector('.tomws-chst'); if (s) s.textContent = chStatus(); var tb = vp.querySelector('.tomws-chh'); if (tb) tb.innerHTML = chRows(); }
  }
  function load2(fn) {
    vp.classList.add('tomws-fade');
    setTimeout(function () { fn(); vp.classList.remove('tomws-fade'); }, 140);
  }
  function go(id, how) {
    if (busy && busy.kind === 'lcd') { busy.cancel(); toast('LCD update interrupted: the page was closed during the update.', 3500); }
    if (busy && busy.kind === 'bin') { toast('Please wait: firmware update in progress.'); return; }
    if (busy && busy.kind === 'reboot') return;
    if (how !== 'hist') { hist = hist.slice(0, hpos + 1); hist.push(id); hpos = hist.length - 1; }
    cur = id;
    load2(function () { render(); vp.scrollTop = 0; });
  }
  function reload(msg) { load2(function () { var st = vp.scrollTop; render(); vp.scrollTop = st; }); if (msg) toast(msg); }
  function saved() { store(); reload('Saved. (Demo: settings are kept only in this browser.)'); }

  /* ---------- page templates ---------- */
  function head(sub, big) {
    return '<div class="tomws-title">' + (big ? 'Twiz o\'meter Webserver' : 'Twiz o\'meter webserver') + '</div><hr class="tomws-hr">' + (sub ? '<div class="tomws-sub">' + sub + '</div><hr class="tomws-hr">' : '');
  }
  function sub(t) { return '<div class="tomws-sec"><hr class="tomws-hr"><div class="tomws-sub">' + t + '</div><hr class="tomws-hr"></div>'; }
  function home() { return '<div class="tomws-homewrap"><button type="button" class="tomws-nav" data-go="home">HOME</button></div>'; }
  function tw(h) { return '<div class="tomws-tw">' + h + '</div>'; }
  function hdr(t, n) { return '<tr><th class="tomws-h" colspan="' + (n || 1) + '">' + t + '</th></tr>'; }
  function saveRow(n, act, extra) { return '<tr><td colspan="' + n + '"><button type="button" class="tomws-btn tomws-b" data-act="' + act + '">SAVE</button>' + (extra || '') + '</td></tr>'; }
  function kv(title, rows) {
    return '<table class="tomws-t tomws-mon">' + hdr(title, 2) + '<tr><th>ITEM</th><th>VALUE</th></tr>' + rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>'; }).join('') + '</table>';
  }
  var PG = {};

  PG.home = function () {
    var h = '<div class="tomws-title tomws-title2">Twiz o\'meter webserver</div><div class="tomws-menu">';
    MENU.forEach(function (m, i) { h += '<button type="button" class="tomws-nav' + (i % 2 ? ' tomws-blue' : '') + '" data-go="' + m[0] + '">' + esc(m[1]) + '</button>'; });
    return h + '</div>';
  };

  PG.monitor = function () {
    var c = charging(), sign = 1;
    var h = head('- Monitor page -') + '<div class="tomws-grid2">';
    h += kv('ENGINE DATA', [['Engine RPM', f(P.rpm, 0) + ' RPM'], ['Engine Torque', f(P.torque, 0) + ' Nm'], ['Engine Temp', f(P.engT, 0) + ' &deg;C'], ['Sevcon Temp', f(P.sevT, 0) + ' &deg;C']]);
    h += kv('CHARGING DATA', [['Charging power', (c ? f(P.chgW / 1000, 2) + ' ' : '') + 'kW'], ['Charged kWh', (c ? f(P.chgKwh, 2) + ' ' : '') + 'kWh'], ['Charger Temp', f(P.chgT, 0) + ' &deg;C'], ['Charging ETA', (c ? f(etaMin(), 0) + ' ' : '') + 'min']]);
    h += kv('BATTERY DATA', [['Battery Volt', f(P.volt, 2) + ' V'], ['Battery SOH', f(P.soh, 0) + ' %'], ['Battery SOC', f(P.soc, 1) + ' %'], ['Battery kWh', f(battKwh(), 1) + ' kWh'], ['Battery Amp', f(P.amp * sign, 0) + ' A'], ['Battery Temp', f(P.batT, 2) + ' &deg;C'], ['Service Battery Volt', f(P.b12, 2) + ' V']]);
    h += kv('GYROSCOPE DATA', [['Acceleration', f(P.acc, 2) + ' m/s^2'], ['Frontal inclination', f(P.incl, 2) + ' &deg;'], ['Lateral inclination', f(P.lat, 2) + ' &deg;'], ['Internal Temp', f(P.gT, 2) + ' &deg;C'], ['ON state Time', f(onMin(), 0) + ' min'], ['-', '-'], ['-', '-']]);
    h += kv('DASHBOARD DATA', [['Odometer', f(P.odo, 1) + ' Km'], ['Remaining km', f(P.soc * 0.95, 0) + ' Km'], ['Speedometer', f(P.v > 0.3 ? P.v * 3.6 + (S.btom.real ? 0 : 3) : 0, 1) + ' Km/h']]);
    h += kv('EXPANSION PORT DATA', [['Pin1 state', P.pin[0]], ['Pin2 state', P.pin[1]], ['-', '-']]);
    h += '</div>';
    var cells = '';
    for (var r = 0; r < 7; r++) {
      var t = P.batT + P.cellTO[r] + (r % 3 === 1 ? 0.4 : 0);
      cells += '<tr><td class="tomws-nw">CELL ' + pad(2 * r + 1) + '</td><td class="tomws-nw">' + f(cellV(2 * r), 2) + ' V</td><td class="tomws-nw">' + f(t, 0) + ' &deg;C</td><td class="tomws-nw">' + f(cellV(2 * r + 1), 2) + ' V</td><td class="tomws-nw">CELL ' + pad(2 * r + 2) + '</td></tr>';
    }
    h += tw('<table class="tomws-t">' + hdr('BATTERY CELL', 5) + '<tr><th>NUMBER</th><th>VOLT</th><th>TEMP</th><th>VOLT</th><th>NUMBER</th></tr>' + cells + '</table>');
    return h + home();
  };

  PG.trip = function () {
    var h = head('- Trip data -');
    var rows = S.trips.map(function (t, i) {
      var spd = t.sec > 0 ? t.km / (t.sec / 3600) : 0, k100 = t.km > 0.1 ? t.kwh / t.km * 100 : 0;
      return '<tr><td>' + (i + 1) + '</td><td class="tomws-nw">' + (t.t ? fmtDT(t.t) : '') + '</td><td>' + hms(t.sec) + '</td><td>' + f(t.km, 1) + '</td><td>' + f(spd, 1) + '</td><td>' + f(t.kwh, 1) + '</td><td>' + f(k100, 1) + '</td><td>' + f(t.incl, 2) + '</td><td>' + f(t.soc, 2) + '</td><td>' + t.odo + '</td></tr>';
    }).join('');
    var cols = '<th>DATE-TIME</th><th>TRIP TIME</th><th>KM</th><th>SPEED</th><th>KWH</th><th>KWH/100KM</th><th>INCLINATION</th><th>SOC</th><th>ODO</th>';
    h += tw('<table class="tomws-t"><tr class="tomws-h"><th class="tomws-h">NR</th>' + cols.replace(/<th>/g, '<th class="tomws-h tomws-nw">') + '</tr>' + rows + '</table>');
    h += sub('- Trip history -');
    var hr = S.thist.map(function (t) {
      return '<tr><td class="tomws-nw">' + fmtDT(t.t) + '</td><td>' + hms(t.sec) + '</td><td>' + f(t.km, 1) + '</td><td>' + f(t.spd, 1) + '</td><td>' + f(t.kwh, 1) + '</td><td>' + f(t.k100, 1) + '</td><td>' + f(t.incl, 2) + '</td><td>' + f(t.soc, 2) + '</td><td>' + t.odo + '</td></tr>';
    }).join('');
    h += tw('<table class="tomws-t"><tr>' + cols.replace(/<th>/g, '<th class="tomws-h tomws-nw">') + '</tr>' + hr + '</table>');
    return h + home();
  };

  function wifiSsid() { if (!S.wifi.on) return ''; for (var i = 0; i < 4; i++) { var s = S.wifi.ssid[i]; if (s && !/^ssid\d$/.test(s)) return s; } return ''; }
  function mqttOk() { var m = S.mqtt; return !!(wifiSsid() && (m.pub || m.sub) && m.addr && m.addr !== 'broker.address' && m.user); }
  PG.net = function () {
    var w = S.wifi, m = S.mqtt, h = head(''), rows = '';
    for (var i = 0; i < 4; i++) rows += '<tr><td>' + (i + 1) + '</td><td><input class="tomws-in" type="text" name="ssid' + i + '" value="' + esc(w.ssid[i]) + '" maxlength="32" autocomplete="off"></td><td class="tomws-nw"><input class="tomws-in" type="password" name="key' + i + '" value="' + esc(w.key[i]) + '" maxlength="63" autocomplete="new-password"> <button type="button" class="tomws-btn" data-act="eye" data-f="key' + i + '" title="Show/hide password">O</button></td></tr>';
    h += tw('<table class="tomws-t">' + hdr('WIFI SETTINGS', 3) + '<tr><th>NR</th><th>SSID</th><th>PASSWORD</th></tr>' + rows +
      '<tr><td colspan="2"><label><input type="checkbox" name="wweb"' + chk(w.web) + '>Web Server</label></td><td><label><input type="checkbox" name="won"' + chk(w.on) + '>WiFi</label></td></tr>' + saveRow(3, 'savewifi') + '</table>');
    var ss = wifiSsid();
    if (ss) h += tw('<table class="tomws-t">' + hdr('WIFI CONNECTED', 2) + '<tr><td>SSID:</td><td>' + esc(ss) + '</td></tr><tr><td>IP Address:</td><td>192.168.1.105</td></tr><tr><td>MAC Address:</td><td>48:E7:29:12:3C:A0</td></tr></table>');
    function r(lbl, inp) { return '<tr><td>' + lbl + '</td><td class="tomws-nw">' + inp + '</td></tr>'; }
    h += tw('<table class="tomws-t">' + hdr('MQTT SETTINGS' + (mqttOk() ? ' (CONNECTED!)' : ''), 2) +
      r('Broker Address:', '<input class="tomws-in" type="text" name="maddr" value="' + esc(m.addr) + '" autocomplete="off">') +
      r('Broker Port:', '<input class="tomws-in" type="number" name="mport" min="1" max="65535" value="' + esc(m.port) + '">') +
      r('Username:', '<input class="tomws-in" type="text" name="muser" value="' + esc(m.user) + '" autocomplete="off">') +
      r('Password:', '<input class="tomws-in" type="password" name="mpass" value="' + esc(m.pass) + '" autocomplete="new-password"> <button type="button" class="tomws-btn" data-act="eye" data-f="mpass" title="Show/hide password">O</button>') +
      r('Out topic:', '<input class="tomws-in" type="text" name="mout" value="' + esc(m.out) + '">') +
      r('In topic:', '<input class="tomws-in" type="text" name="minn" value="' + esc(m.inn) + '">') +
      r('Client ID:', '<input class="tomws-in" type="text" name="mid" value="' + esc(m.id) + '">') +
      r('Publish Frequency (ms):', '<input class="tomws-in" type="number" name="mfreq" min="500" step="500" value="' + esc(m.freq) + '">') +
      r('Additional Json payload:', '<input type="checkbox" name="mjson"' + chk(m.json) + '>') +
      '<tr><td><label><input type="checkbox" name="mpub"' + chk(m.pub) + '>Publish</label></td><td><label><input type="checkbox" name="msub"' + chk(m.sub) + '>Subscribe</label></td></tr>' + saveRow(2, 'savemqtt') + '</table>');
    return h + home();
  };

  function isOut(k) { var md = S.exp.saved[k]; return md === 2 || md === 3; }
  function pinTable(k) {
    var md = S.exp.mode[k], r = '';
    PINMODES.forEach(function (m, i) { r += '<label class="tomws-rl"><input type="radio" name="pm' + k + '" value="' + i + '"' + chk(i === md) + '>' + m + '</label>'; });
    r += '<div class="tomws-ot tomws-ot' + k + '"' + (md === 2 || md === 3 ? '' : ' style="display:none"') + '>Output type:<br><select class="tomws-sel" name="ot' + k + '">' + opts(OUTTYPES, S.exp.out[k]) + '</select></div>';
    return tw('<table class="tomws-t"><tr><th class="tomws-h">PIN</th><th class="tomws-h">MODE</th></tr><tr><td style="padding:0 26px">PIN' + (k + 1) + '</td><td class="tomws-l">' + r + '</td></tr>' + '<tr><td colspan="2"><button type="button" class="tomws-btn tomws-b" data-act="savepin" data-k="' + k + '">SAVE</button></td></tr></table>');
  }
  function codeTable(kind) {
    var ir = kind === 'ir', defs = ir ? IR_DEF : KEY_DEF, vals = ir ? S.exp.ir : S.exp.key, rows = '';
    defs.forEach(function (d, i) { rows += '<tr><td>' + d[0] + ':</td><td><input class="tomws-in" type="text" name="' + kind + i + '" value="' + esc(vals[i]) + '" maxlength="' + (ir ? 8 : 3) + '"></td></tr>'; });
    return tw('<table class="tomws-t">' + hdr(ir ? 'IR SETTINGS' : 'KEY+ SETTINGS', 2) + '<tr><th class="tomws-h tomws-big" colspan="2">' + (ir ? 'IR code receiver monitor' : 'KEY+ receiver monitor') + '<textarea class="tomws-ta tomws-mon-' + kind + '" readonly>' + monText(kind) + '</textarea></th></tr>' + rows +
      '<tr><td colspan="2"><button type="button" class="tomws-btn tomws-b" data-act="savecodes" data-k="' + kind + '">SAVE</button> <button type="button" class="tomws-btn tomws-b" data-act="defcodes" data-k="' + kind + '">Default</button></td></tr></table>');
  }
  var monBuf = { ir: ['0x00000000', '0x00000000', '0x00000000'], key: ['000', '000', '000'] };
  function monText(k) { return monBuf[k].join('\n'); }
  PG.exp = function () {
    var h = head('- Expansion port page-') + pinTable(0) + pinTable(1);
    if (S.exp.saved[0] === 4 || S.exp.saved[1] === 4) h += codeTable('ir');
    if (S.exp.saved[0] === 5 || S.exp.saved[1] === 5) h += codeTable('key');
    var c = S.exp.ctrl, sk = '';
    SKIP_PAGES.forEach(function (p, i) { sk += '<label class="tomws-rl"><input type="checkbox" name="skip' + i + '"' + chk(S.exp.skip[i]) + '>' + p + '</label>'; });
    h += tw('<table class="tomws-t">' + hdr('CTRL BUTTON SETTINGS', 2) + '<tr><th class="tomws-h">PRESS<br>DURATION</th><th class="tomws-h" style="min-width:200px">ACTION</th></tr>' +
      ['Short:', 'Medium:', 'Long:'].map(function (l, i) { return '<tr><td>' + l + '</td><td><select class="tomws-sel" name="ctrl' + i + '">' + opts(CTRL_ACT, c[i]) + '</select></td></tr>'; }).join('') +
      hdr('SKIP PAGE', 2) + '<tr><td>PAGE</td><td class="tomws-l">' + sk + '</td></tr>' + saveRow(2, 'savectrl') + '</table>');
    return h + home();
  };

  PG.alarm = function () {
    var h = head('- Alarm page -'), rows = '';
    S.alarms.forEach(function (a, i) {
      rows += '<tr><td>' + (i + 1) + '</td><td class="tomws-nw">' + (a ? esc(a.item) : '') + '</td><td>' + (a ? a.cond : '') + '</td><td>' + (a ? esc(a.val) : '') + '</td><td class="tomws-nw">' + (a ? a.act : '') + '</td><td>' + (a && a.mqtt ? 'X' : '') + '</td><td>' + (a ? esc(a.cmd) : '') + '</td><td><button type="button" class="tomws-btn" data-act="delalarm" data-i="' + i + '">Remove</button></td></tr>';
    });
    h += tw('<table class="tomws-t"><tr><th class="tomws-h">NR</th><th class="tomws-h">ITEM</th><th class="tomws-h">CONDITION</th><th class="tomws-h">VALUE</th><th class="tomws-h">ACTION</th><th class="tomws-h">SEND-MQTT</th><th class="tomws-h" style="min-width:150px">COMMAND</th><th class="tomws-h"></th></tr>' + rows + '</table>');
    var items = ITEMS.map(function (x) { return x[0]; });
    h += tw('<table class="tomws-t tomws-stack" style="margin-top:34px">' + hdr('ADD A NEW ALARM', 3) +
      '<tr><td class="tomws-nw">Item: <select class="tomws-sel" name="aitem">' + opts(items, 'Battery Volt') + '</select></td><td class="tomws-nw">Condition: <select class="tomws-sel" name="acond">' + opts(CONDS, 'greater') + '</select></td><td class="tomws-nw">Ref value: <input class="tomws-in tomws-m" type="number" name="aval" step="1"></td></tr>' +
      '<tr><td class="tomws-nw">Action: <select class="tomws-sel" name="aact">' + opts(ACTIONS, 'pop-up', function (v) { return (v === 'pin 1 active' && !isOut(0)) || (v === 'pin 2 active' && !isOut(1)); }) + '</select></td><td class="tomws-nw">Send MQTT: <input type="checkbox" name="amqtt" checked></td><td class="tomws-nw">Aux Cmd: <input class="tomws-in tomws-lg" type="text" name="acmd"></td></tr>' +
      '<tr><td colspan="3"><button type="button" class="tomws-btn tomws-b" data-act="addalarm">Add to list</button></td></tr></table>');
    return h + home();
  };

  PG.alog = function () {
    var h = head('- Alarm log page -'), rows = '';
    for (var i = 0; i < 21; i++) {
      var a = S.alog[i];
      rows += '<tr><td>' + (i + 1) + '</td><td class="tomws-nw">' + (a ? esc(a.item) : '') + '</td><td>' + (a ? esc(a.val) : '') + '</td><td class="tomws-nw">' + (a ? fmtDT(a.t) : '') + '</td><td><button type="button" class="tomws-btn" data-act="dellog" data-i="' + i + '">Remove</button></td></tr>';
    }
    h += tw('<table class="tomws-t"><tr><th class="tomws-h">NR</th><th class="tomws-h" style="min-width:120px">ITEM</th><th class="tomws-h">VALUE</th><th class="tomws-h">DATE - TIME</th><th class="tomws-h"></th></tr>' + rows + '</table>');
    return h + home();
  };

  var FILES = { bin: '', lcd: '', pref: '' };
  function fileCell(kind) { return '<button type="button" class="tomws-btn" data-act="browse" data-k="' + kind + '">Browse...</button><span class="tomws-fn">' + (FILES[kind] ? esc(FILES[kind]) : 'No file selected.') + '</span>'; }
  PG.ota = function () {
    var o = S.ota, ptn = ['0x10000', '0x150000'];
    var h = head('- OTA Update -', true);
    h += tw('<table class="tomws-t" style="width:100%;max-width:950px">' + hdr('BLACKBOX FIRMWARE INFO', 2) +
      '<tr><td>ESP fw: ' + esc(o.fw) + '</td><td>S/N: ' + esc(o.sn) + '</td></tr>' +
      '<tr><td>Current ptn: ' + ptn[o.cur] + '</td><td>Next ptn: ' + ptn[1 - o.cur] + '</td></tr>' +
      '<tr><td colspan="2">Ota0 ptn fw: ' + esc(o.ota[0]) + '</td></tr><tr><td colspan="2">Ota1 ptn fw: ' + esc(o.ota[1]) + '</td></tr><tr><td colspan="2">Special ptn fw: ' + esc(o.special) + '</td></tr>' +
      hdr('BLACKBOX FIRMWARE UPDATE', 2) +
      '<tr><td colspan="2">' + fileCell('bin') + '</td></tr>' +
      '<tr><td colspan="2"><label>Update to special partition <input type="checkbox" name="special"></label></td></tr>' +
      '<tr><td colspan="2"><button type="button" class="tomws-btn" data-act="otabin">UPDATE</button></td></tr>' +
      '<tr class="tomws-binprog" style="display:none"><td colspan="2"><div class="tomws-pbar"><i></i><b>0%</b></div></td></tr></table>');
    h += tw('<table class="tomws-t" style="width:100%;max-width:950px">' + hdr('BOOT OPTIONS', 1) +
      '<tr><td><button type="button" class="tomws-btn" data-act="boot" data-k="0">REBOOT FROM OTA0 PARTITION</button></td></tr>' +
      '<tr><td><button type="button" class="tomws-btn" data-act="boot" data-k="1">REBOOT FROM OTA1 PARTITION</button></td></tr>' +
      '<tr><td><button type="button" class="tomws-btn" data-act="boot" data-k="2">REBOOT FROM SPECIAL PARTITION</button></td></tr></table>');
    h += tw('<table class="tomws-t" style="width:100%;max-width:950px">' + hdr('LCD FIRMWARE UPDATE', 2) +
      '<tr><td colspan="2" class="tomws-warnc"><b>WARNING:</b><br>NOT close or refresh this page during update.<br>Disable screen saver to avoid update failure.<br>Update will be completed in a few minutes (up to 10).</td></tr>' +
      '<tr><td colspan="2"><div class="tomws-pbar tomws-blue tomws-lcdbar"><i></i></div><div class="tomws-sm tomws-lcdtxt"></div></td></tr>' +
      '<tr><td class="tomws-l"><label>Update AUX LCD <input type="checkbox" name="auxlcd"></label></td><td>' + fileCell('lcd') + '</td></tr>' +
      '<tr><td colspan="2"><button type="button" class="tomws-btn" data-act="otalcd">UPDATE LCD</button></td></tr></table>');
    h += sub('- PREFS -');
    h += tw('<table class="tomws-t" style="width:100%;max-width:950px">' + hdr('BACKUP / RESTORE Settings', 2) +
      '<tr><td colspan="2"><button type="button" class="tomws-btn" data-act="backup">BACKUP</button></td></tr>' +
      '<tr><td>' + fileCell('pref') + '</td><td><button type="button" class="tomws-btn" data-act="restore">RESTORE</button></td></tr></table>');
    h += sub('- HW UPGRADE -');
    h += tw('<table class="tomws-t" style="width:100%;max-width:950px">' + hdr('UPGRADE DEVICE TYPE', 1) +
      '<tr><td>Password for upgrade to ToM+: <input class="tomws-in" type="number" name="upw"> <button type="button" class="tomws-btn" data-act="upgrade">UPGRADE</button><div class="tomws-upmsg"></div></td></tr></table>');
    return h + home();
  };

  PG.adv = function () {
    var a = S.adv, h = head('- Advanced info &amp; settings -');
    var wl = ['light beam', 'handbrake', 'system errors', 'charge limits', '...', '...'], wg = '';
    for (var i = 0; i < 6; i += 2) wg += '<tr><td>' + wl[i] + ' <input type="checkbox" name="warn' + i + '"' + chk(a.warn[i]) + '></td><td>' + wl[i + 1] + ' <input type="checkbox" name="warn' + (i + 1) + '"' + chk(a.warn[i + 1]) + '></td></tr>';
    h += tw('<table class="tomws-t" style="margin-top:34px;min-width:300px">' + hdr('ADVANCED SETTINGS', 1) +
      '<tr><td><span class="tomws-line">Disable Auto-dimming <input type="checkbox" name="nodim"' + chk(a.noDim) + '></span><span class="tomws-line">Dimming brightness (%): <input class="tomws-in tomws-s" type="number" name="dim" min="0" max="100" value="' + a.dim + '"></span></td></tr>' +
      '<tr><td><b>Warning msg at power-off</b><table class="tomws-inner">' + wg + '</table></td></tr>' +
      '<tr><td>Secondary font colour: <input type="color" name="color" value="' + esc(a.color) + '"></td></tr>' +
      '<tr><td>Invert current value sign <input type="checkbox" name="inv"' + chk(a.inv) + '></td></tr>' +
      '<tr><td><span class="tomws-line">Cheating factor x10: <input class="tomws-in tomws-s" type="number" name="cheat" min="10" max="50" value="' + a.cheat + '"></span><span class="tomws-line">Cheat also Charge/Reku <input type="checkbox" name="cheatcr"' + chk(a.cheatCR) + '></span></td></tr>' +
      '<tr><td>Increase thermal protection threshold <input type="checkbox" name="thermal"' + chk(a.thermal) + '></td></tr>' +
      '<tr><td><span class="tomws-line">Remaining KM sampling time (min): <input class="tomws-in tomws-s" type="number" name="kmt" min="1" max="60" value="' + a.kmT + '"></span><span class="tomws-line">Remaining KM sample weight (%): <input class="tomws-in tomws-s" type="number" name="kmw" min="1" max="100" value="' + a.kmW + '"></span></td></tr>' +
      '<tr><td>Miles to Kilometers <input type="checkbox" name="m2k"' + chk(a.m2k) + '></td></tr>' +
      '<tr><td>Wheel circumference factor: <input class="tomws-in tomws-s" style="width:82px" type="number" name="wheel" min="0.5" max="1.5" step="0.001" value="' + esc(a.wheel) + '"></td></tr>' +
      saveRow(1, 'saveadv') + '</table>');
    var cap = 112.23, info = [['Battery stored capacity:', f(cap, 4) + ' Ah'], ['Battery stored SOH:', P.soh + ' %'], ['Battery mileage:', Math.floor(37930 + (P.odo - 23059.5)) + ' km'], ['Battery sum of consumed kWh:', '1651 kWh'], ['Total charges:', S.chg.count], ['Full charges:', 1316], ['Partial charges:', S.chg.count - 1316], ['Max accepted charge power:', '2.10 kW']];
    h += tw('<table class="tomws-t" style="margin-top:34px">' + hdr('ADVANCED INFO', 2) + info.map(function (r) { return '<tr><td>' + r[0] + '</td><td class="tomws-nw">' + r[1] + '</td></tr>'; }).join('') + '</table>');
    var sr = SCROLL_PAGES.map(function (p) {
      var s = S.scroll[p[0]];
      return '<tr><td class="tomws-r">Page: ' + p[0] + ' - Position: ' + s[0] + ' - Freq (x5 sec): ' + pad(s[1]) + ' - Scrolling items: ' + s[2].map(function (x) { return pad(x, 3); }).join(' ') + '</td></tr>';
    }).join('');
    var boxes = ''; for (var b = 0; b < 10; b++) boxes += '<input class="tomws-in tomws-xs" type="text" inputmode="numeric" maxlength="3" name="si' + b + '"> ';
    h += tw('<table class="tomws-t" style="margin-top:34px">' + hdr('ITEMS SCROLL', 1) + sr + '<tr><td style="padding:4px"></td></tr>' +
      '<tr><td><span class="tomws-nw">Page: <select class="tomws-sel" name="spage">' + opts(SCROLL_PAGES.map(function (p) { return [p[0], p[1]]; }), 'Battery') + '</select></span> &nbsp; <span class="tomws-nw">Position: <select class="tomws-sel" name="spos">' + opts(POSITIONS.map(function (p, i) { return [i, p]; }), 0) + '</select></span> &nbsp; <span class="tomws-nw">Freq (x5 sec): <input class="tomws-in tomws-lg" type="number" min="0" max="99" name="sfreq"></span></td></tr>' +
      '<tr><td>Scrolling items: ' + boxes + '</td></tr>' + saveRow(1, 'savescroll') + '</table>');
    return h + home();
  };

  function chStatus() { return 'Charging status: 220V main ' + (P.plugged ? 'ON' : 'OFF') + ' - charging ' + (charging() ? 'ON' : 'OFF'); }
  function chRows() {
    var r = '';
    for (var i = 0; i < 15; i++) {
      var c = S.chist[i];
      if (c && c.live) { var mins = (Date.now() - P.chgStart) / 60000 * 8; c.len = mins; c.kwh = P.chgKwh; c.s1 = P.soc; c.pw = mins > 3 ? P.chgKwh / (mins / 60) : null; }
      r += '<tr><td class="tomws-l">' + (i + 1) + '</td>' + (c ? '<td class="tomws-l tomws-nw">' + fmtDT(c.t) + '</td><td class="tomws-l">' + c.odo + '</td><td class="tomws-l">' + hm(c.len) + '</td><td class="tomws-l">' + (c.pw == null ? '---' : f(c.pw, 2)) + '</td><td class="tomws-l">' + f(c.kwh, 1) + '</td><td class="tomws-l">' + f(c.s0, 2) + '</td><td class="tomws-l">' + f(c.s1, 2) + '</td><td class="tomws-l tomws-nw">' + esc(c.note) + '</td>' : '<td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td>') + '<td><button type="button" class="tomws-btn" data-act="delch" data-i="' + i + '">X</button></td></tr>';
    }
    return r;
  }
  PG.chg = function () {
    var c = S.chg, h = head('- Charging Prefs &amp; History-');
    h += tw('<table class="tomws-t tomws-stack">' + hdr('CHARGING PROCESS CONTROL', 3) +
      '<tr><td class="tomws-l tomws-nw tomws-chst">' + chStatus() + '</td><td class="tomws-l tomws-nw">MQTT control (001) <input type="checkbox" name="m1"' + chk(c.m1) + '></td><td><button type="button" class="tomws-btn tomws-b" data-act="abort">ABORT CHARGING</button></td></tr>' +
      '<tr><td class="tomws-l tomws-nw">Charge power limit: <select class="tomws-sel" name="limit">' + opts(LIMITS, c.limit) + '</select></td><td class="tomws-l tomws-nw">MQTT control (002) <input type="checkbox" name="m2"' + chk(c.m2) + '></td><td></td></tr>' +
      '<tr><td class="tomws-l tomws-nw">Stop charge at SOC %: <input class="tomws-in tomws-m" type="number" min="20" max="100" name="stop" value="' + c.stop + '"></td><td class="tomws-l tomws-nw">MQTT control (003) <input type="checkbox" name="m3"' + chk(c.m3) + '></td><td class="tomws-l tomws-nw">Aux Cmd: <input class="tomws-in tomws-m" type="text" name="aux" value="' + esc(c.aux) + '"></td></tr>' +
      '<tr><td class="tomws-l tomws-nw">Full charge after <input class="tomws-in tomws-xs" style="width:46px" type="number" min="0" max="99" name="full" value="' + c.full + '"> charges</td><td class="tomws-l tomws-nw">Max charge once (next/current) <input type="checkbox" name="once"' + chk(c.once) + '></td><td></td></tr>' +
      '<tr><td class="tomws-l tomws-nw">Charger max temp: <input class="tomws-in tomws-m" type="number" name="maxt" value="' + c.maxT + '"></td><td class="tomws-l tomws-nw">Temp margin: <input class="tomws-in tomws-m" type="number" name="margin" value="' + c.margin + '"></td><td class="tomws-l tomws-nw">Abort temp: <input class="tomws-in tomws-m" type="number" name="abortt" value="' + c.abortT + '"></td></tr>' +
      saveRow(3, 'savechg') + '</table>');
    h += tw('<table class="tomws-t" style="margin-top:34px">' + hdr('CHARGING HISTORY', 10) + '<tr><th class="tomws-h">NR</th><th class="tomws-h tomws-nw">DATE-TIME</th><th class="tomws-h tomws-nw">ODO KM</th><th class="tomws-h">LENGTH</th><th class="tomws-h tomws-nw">AVERAGE POWER</th><th class="tomws-h">KWH</th><th class="tomws-h tomws-nw">INIT SOC</th><th class="tomws-h tomws-nw">END SOC</th><th class="tomws-h" style="min-width:150px">NOTE</th><th class="tomws-h"></th></tr><tbody class="tomws-chh">' + chRows() + '</tbody><tr><td colspan="10"><button type="button" class="tomws-btn tomws-b" data-act="clearch">CLEAR HISTORY</button></td></tr></table>');
    return h + home();
  };

  PG.time = function () {
    var d = now(), t = S.time, h = head('- Time &amp; Date -');
    function r(l, n, v, mn, mx, w) { return '<tr><td>' + l + ': <input class="tomws-in tomws-s" style="width:' + (w || 56) + 'px" type="number" name="' + n + '" min="' + mn + '" max="' + mx + '" value="' + v + '"></td></tr>'; }
    h += tw('<table class="tomws-t" style="margin-top:34px;min-width:300px">' + hdr('CURRENT TIME &amp; DATE', 1) +
      r('Hours', 'th', pad(d.getHours()), 0, 23) + r('Minutes', 'tm', pad(d.getMinutes()), 0, 59) + r('Day', 'td', pad(d.getDate()), 1, 31) + r('Month', 'tmo', pad(d.getMonth() + 1), 1, 12) + r('Year', 'ty', d.getFullYear(), 2020, 2099, 66) +
      '<tr><td>DST <input type="checkbox" name="dst"' + chk(t.dst) + '></td></tr>' +
      '<tr><td><button type="button" class="tomws-btn tomws-b" data-act="settime">SET</button></td></tr>' +
      '<tr><td>Syncronize clock with wi-fi <input type="checkbox" name="sync"' + chk(t.sync) + '></td></tr>' +
      '<tr><td class="tomws-nw">POSIX TZ string: <input class="tomws-in tomws-lg" type="text" name="tz" value="' + esc(t.tz) + '"></td></tr>' +
      saveRow(1, 'savetime') + '</table>');
    return h + home();
  };

  PG.btom = function () {
    var b = S.btom, h = head('- BigToM / ToM+ settings -');
    function n(l, nm, v, w) { return '<span class="tomws-line">' + l + ' <input class="tomws-in tomws-s" style="width:' + (w || 64) + 'px" type="number" name="' + nm + '" value="' + v + '"></span>'; }
    h += tw('<table class="tomws-t" style="margin-top:34px;min-width:300px">' + hdr('BigToM / ToM+ SETTINGS', 1) +
      '<tr><td class="tomws-nw">ODO kms offset: <input class="tomws-in" type="number" name="bodo" value="' + b.odo + '"></td></tr>' +
      '<tr><td>Real speed (not ODO): <input type="checkbox" name="breal"' + chk(b.real) + '></td></tr>' +
      '<tr><td>Lock touch while driving <input type="checkbox" name="block"' + chk(b.lock) + '></td></tr>' +
      '<tr><td>Skip welcome anim: <input type="checkbox" name="bskip"' + chk(b.skip) + '></td></tr>' +
      '<tr><td><span class="tomws-line">Power bar item: <select class="tomws-sel" name="bpbar">' + opts(PBAR, b.pbar) + '</select></span>' + n('Up section scale %:', 'bup', b.up) + n('Down section scale %:', 'bdown', b.down) + '</td></tr>' +
      '<tr><td><span class="tomws-line">Enable alert speed bar <input type="checkbox" name="balert"' + chk(b.alert) + '></span>' + n('Speed alert low limit:', 'blo', b.lo) + n('Speed alert medium limit:', 'bmid', b.mid) + n('Speed alert high limit:', 'bhi', b.hi) + '</td></tr>' +
      '<tr><td>3D layout for charging page <input type="checkbox" name="b3d"' + chk(b.d3) + '></td></tr>' +
      '<tr><td><span class="tomws-line">Enable auxiliary display <input type="checkbox" name="baux"' + chk(b.aux) + '></span><span class="tomws-line">Start page: <select class="tomws-sel" name="bstart" style="min-width:160px">' + opts(START_PAGES, b.start) + '</select></span></td></tr>' +
      saveRow(1, 'savebtom') + '</table>');
    return h + home();
  };

  PG.diag = function () {
    var h = head('- Diagnostic -'), rows = '';
    for (var i = 0; i < 10; i++) {
      var e = S.errors[i];
      rows += '<tr><td>' + (i + 1) + '</td>' + (e ? '<td>' + e.dtc + '</td><td>' + e.df + '</td><td>' + e.st + '</td><td>' + e.odo + '</td><td>' + e.soc + '</td><td>' + e.spd + '</td><td>' + e.b12 + '</td><td>' + esc(e.d) + '</td>' : '<td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td>') + '</tr>';
    }
    h += tw('<table class="tomws-t" style="margin-top:40px">' + '<tr><th class="tomws-h" colspan="9" style="font-weight:400">ERROR LIST</th></tr><tr><th class="tomws-h"></th><th class="tomws-h tomws-nw">DTC NR.</th><th class="tomws-h tomws-nw">DF NR.</th><th class="tomws-h">STATUS</th><th class="tomws-h">ODO</th><th class="tomws-h">SOC</th><th class="tomws-h">SPEED</th><th class="tomws-h">B12V</th><th class="tomws-h" style="min-width:140px">DESCRIPTION</th></tr>' + rows +
      '<tr><td colspan="9"><button type="button" class="tomws-btn tomws-b" data-act="delerr">DELETE ERRORS</button></td></tr></table>');
    return h + home();
  };

  function after() { /* nothing to bind: all events are delegated on the root */ }

  /* ---------- overlays ---------- */
  var ovEl = null;
  function overlay(html, dim) {
    closeOverlay();
    ovEl = document.createElement('div');
    ovEl.className = 'tomws-ov tomws-sans' + (dim ? ' tomws-dim' : '');
    ovEl.innerHTML = html;
    root.appendChild(ovEl);
    return ovEl;
  }
  function closeOverlay() { if (ovEl && ovEl.parentNode) ovEl.parentNode.removeChild(ovEl); ovEl = null; }
  function reboot(msg, then) {
    busy = { kind: 'reboot' };
    overlay('<span class="tomws-spin"></span><p><b>' + esc(msg) + '</b></p><p class="tomws-sm">Connection to ' + IP + ' lost. Waiting for ToM+ to restart and reconnecting&hellip;</p>');
    setTimeout(function () {
      busy = null; closeOverlay(); if (then) then();
      P.t0 = Date.now(); hist = hist.slice(0, hpos + 1); hist.push('home'); hpos = hist.length - 1; cur = 'home'; render(); vp.scrollTop = 0;
    }, 4200);
  }

  /* ---------- actions ---------- */
  var ACT = {};
  ACT.back = function () { if (hpos > 0) { hpos--; go(hist[hpos], 'hist'); } };
  ACT.fwd = function () { if (hpos < hist.length - 1) { hpos++; go(hist[hpos], 'hist'); } };
  ACT.reload = function () { if (busy && busy.kind === 'lcd') { go(cur, 'hist'); return; } reload(); };
  ACT.reset = function () {
    try { window.localStorage && window.localStorage.removeItem(LSKEY); } catch (e) { /* ignore */ }
    if (busy && busy.cancel) busy.cancel();
    busy = null; closeOverlay(); FILES = { bin: '', lcd: '', pref: '' };
    S = defaults(); P.soc = S.soc; P.odo = S.odo; P.sc = 'drive'; P.plugged = false; newTrip(); setScenarioSelect();
    hist = ['home']; hpos = 0; cur = 'home'; render(); toast('Demo reset to default values.');
  };
  ACT.closepop = function () { popEl.classList.remove('tomws-on'); };
  ACT.eye = function (t) { var e = q(t.getAttribute('data-f')); if (e) e.type = e.type === 'password' ? 'text' : 'password'; };
  ACT.savewifi = function () {
    for (var i = 0; i < 4; i++) { S.wifi.ssid[i] = val('ssid' + i); S.wifi.key[i] = val('key' + i); }
    S.wifi.web = cb('wweb'); S.wifi.on = cb('won');
    store();
    if (!S.wifi.web) {
      overlay('<p><b>This site can&rsquo;t be reached</b></p><p class="tomws-sm">The web server has been disabled, so ToM+ closed the connection. On the real device you re-enable it from the WiFi settings page of the display.</p><button type="button" class="tomws-btn tomws-b" data-act="webon">Re-enable web server (demo)</button>');
      return;
    }
    reload('Saved. Access point password is now the one of profile 4.');
  };
  ACT.webon = function () { S.wifi.web = true; store(); closeOverlay(); reload(); };
  ACT.savemqtt = function () {
    var m = S.mqtt;
    m.addr = val('maddr'); m.port = num('mport', 1883); m.user = val('muser'); m.pass = val('mpass'); m.out = val('mout'); m.inn = val('minn'); m.id = val('mid'); m.freq = num('mfreq', 5000); m.json = cb('mjson'); m.pub = cb('mpub'); m.sub = cb('msub');
    store(); reload(mqttOk() ? 'Saved. ToM+ connected to the MQTT broker (simulated).' : 'Saved. Not connected to the MQTT broker.');
  };
  ACT.savepin = function (t) {
    var k = +t.getAttribute('data-k'), r = vp.querySelector('input[name="pm' + k + '"]:checked');
    S.exp.mode[k] = r ? +r.value : S.exp.mode[k]; S.exp.saved[k] = S.exp.mode[k]; S.exp.out[k] = val('ot' + k) || 'Normal';
    var md = S.exp.saved[k];
    store(); reload(md === 6 || md === 7 ? 'Saved. Note: SERIAL TX/RX modes are not implemented yet.' : (md === 4 || md === 5 ? 'Saved. The ' + (md === 4 ? 'IR' : 'KEY+') + ' settings table is now shown below.' : 'Saved.'));
  };
  ACT.savecodes = function (t) {
    var k = t.getAttribute('data-k'), n = k === 'ir' ? IR_DEF.length : KEY_DEF.length;
    for (var i = 0; i < n; i++) S.exp[k][i] = val(k + i).toUpperCase();
    saved();
  };
  ACT.defcodes = function (t) {
    var k = t.getAttribute('data-k'), d = k === 'ir' ? IR_DEF : KEY_DEF;
    d.forEach(function (x, i) { var e = q(k + i); if (e) e.value = x[1]; });
    toast('Default values restored: press SAVE to apply them.');
  };
  ACT.savectrl = function () {
    for (var i = 0; i < 3; i++) S.exp.ctrl[i] = val('ctrl' + i);
    for (var j = 0; j < 6; j++) S.exp.skip[j] = cb('skip' + j);
    saved();
  };
  ACT.delalarm = function (t) { S.alarms[+t.getAttribute('data-i')] = null; P.alarmOn = []; store(); reload(); };
  ACT.addalarm = function () {
    var v = val('aval');
    if (v === '' || isNaN(parseInt(v, 10))) { toast('Please insert a reference value (signed integer).'); var e = q('aval'); if (e) e.focus(); return; }
    var i = S.alarms.indexOf(null);
    if (i < 0) { toast('The list is full: remove an alarm first (max 10).'); return; }
    S.alarms[i] = { item: val('aitem'), cond: val('acond'), val: parseInt(v, 10), act: val('aact'), mqtt: cb('amqtt'), cmd: val('acmd') };
    store(); reload('Alarm added to the list (NR ' + (i + 1) + ').');
  };
  ACT.dellog = function (t) { var i = +t.getAttribute('data-i'); if (S.alog[i]) { S.alog.splice(i, 1); store(); } reload(); };

  /* OTA */
  ACT.browse = function (t) {
    var k = t.getAttribute('data-k'), list = '';
    DEMO_FILES.forEach(function (x) { list += '<button type="button" class="tomws-fl" data-act="pickfile" data-k="' + k + '" data-n="' + esc(x[0]) + '">' + esc(x[0]) + '<span>' + x[1] + '</span></button>'; });
    overlay('<div class="tomws-modal" role="dialog" aria-label="Choose a file"><div class="tomws-modal-h">Choose a file &ndash; Downloads (demo files)</div>' + list + '<div class="tomws-modal-f"><button type="button" class="tomws-btn" data-act="closeov">Cancel</button></div></div>', true);
  };
  ACT.closeov = function () { closeOverlay(); };
  ACT.pickfile = function (t) {
    FILES[t.getAttribute('data-k')] = t.getAttribute('data-n'); closeOverlay();
    var cell = vp.querySelector('[data-act=browse][data-k="' + t.getAttribute('data-k') + '"]');
    if (cell && cell.nextSibling) cell.nextSibling.textContent = FILES[t.getAttribute('data-k')];
  };
  function progress(ms, onTick, onDone) {
    var t0 = Date.now(), stopped = false;
    function tick() {
      if (stopped) return;
      var p = Math.min(1, (Date.now() - t0) / ms); onTick(p);
      if (p < 1) setTimeout(tick, 120); else onDone();
    }
    tick();
    return function () { stopped = true; };
  }
  ACT.otabin = function () {
    var fn = FILES.bin, sp = cb('special');
    if (!fn) { toast('No file selected: press "Browse..." and choose a .bin file.'); return; }
    if (!/\.bin$/i.test(fn)) { toast('Wrong file type: the blackbox firmware is a .bin file.'); return; }
    var row = vp.querySelector('.tomws-binprog'), bar = row.querySelector('i'), lbl = row.querySelector('b');
    row.style.display = '';
    vp.querySelectorAll('[data-act=otabin],[data-act=boot],[data-act=browse]').forEach(function (b) { b.disabled = true; });
    busy = { kind: 'bin' };
    progress(9000, function (p) { bar.style.width = (p * 100) + '%'; lbl.textContent = Math.floor(p * 100) + '%'; }, function () {
      busy = null;
      var m = /Fw(\d)(\d)/.exec(fn);
      reboot('Update completed (100%). ToM+ is rebooting to apply the changes.', function () {
        if (sp) { S.ota.special = fn; }
        else { var nx = 1 - S.ota.cur; S.ota.ota[nx] = fn; S.ota.cur = nx; if (m) S.ota.fw = m[1] + '.' + m[2]; }
        FILES.bin = ''; store();
        setTimeout(function () { toast(sp ? 'Special partition loaded: ' + fn : 'Firmware updated: now running ' + fn, 3500); }, 200);
      });
    });
  };
  ACT.boot = function (t) {
    var k = +t.getAttribute('data-k');
    if (k === 2) {
      if (S.ota.special === '---') { toast('The special partition is empty: load a third-party firmware first.'); return; }
      busy = { kind: 'reboot' };
      overlay('<span class="tomws-spin"></span><p><b>Rebooting from special partition&hellip;</b></p><p class="tomws-sm">ToM+ is now running the third-party firmware (' + esc(S.ota.special) + '), so this ToM+ web server is no longer available.</p><button type="button" class="tomws-btn tomws-b" data-act="backota">Reboot back to ToM+ firmware (demo)</button>');
      return;
    }
    reboot('Rebooting from Ota' + k + ' partition...', function () { S.ota.cur = k; var m = /Fw(\d)(\d)/.exec(S.ota.ota[k]); if (m) S.ota.fw = m[1] + '.' + m[2]; store(); });
  };
  ACT.backota = function () { busy = null; reboot('Rebooting from Ota' + S.ota.cur + ' partition...'); };
  ACT.otalcd = function () {
    var fn = FILES.lcd;
    if (!fn) { toast('No file selected: press "Browse..." and choose a .tft file.'); return; }
    if (!/\.tft$/i.test(fn)) { toast('Wrong file type: the LCD firmware is a .tft file.'); return; }
    var aux = cb('auxlcd'), bar = vp.querySelector('.tomws-lcdbar'), txt = vp.querySelector('.tomws-lcdtxt'), total = aux ? 812 : 1644;
    bar.classList.add('tomws-wide');
    vp.querySelectorAll('[data-act=otalcd],[data-act=otabin],[data-act=browse]').forEach(function (b) { b.disabled = true; });
    var stop = progress(16000, function (p) { bar.querySelector('i').style.width = (p * 100) + '%'; txt.textContent = 'Chunks copied to ' + (aux ? 'AUX ' : '') + 'LCD: ' + Math.floor(p * total) + ' / ' + total; }, function () {
      busy = null; FILES.lcd = '';
      txt.innerHTML = '<span class="tomws-msg tomws-ok">LCD update completed: the ' + (aux ? 'auxiliary ' : '') + 'display is rebooting.</span>';
      vp.querySelectorAll('[data-act=otalcd],[data-act=otabin],[data-act=browse]').forEach(function (b) { b.disabled = false; });
    });
    busy = { kind: 'lcd', cancel: function () { stop(); busy = null; } };
  };
  ACT.backup = function () {
    try {
      var data = JSON.stringify({ device: 'ToM+ demo', sn: S.ota.sn, wifi: { ssid: S.wifi.ssid }, mqtt: { addr: S.mqtt.addr, port: S.mqtt.port, out: S.mqtt.out, inn: S.mqtt.inn }, exp: S.exp, alarms: S.alarms, adv: S.adv, chg: S.chg, time: S.time, btom: S.btom }, null, 1);
      var blob = new Blob([data], { type: 'application/octet-stream' }), u = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = u; a.download = 'prefs.ToM'; a.style.display = 'none'; root.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(u); if (a.parentNode) a.parentNode.removeChild(a); }, 500);
      toast('prefs.ToM downloaded (demo file, created in your browser).');
    } catch (e) { toast('Backup created (download not available in this browser).'); }
  };
  ACT.restore = function () {
    var fn = FILES.pref;
    if (!fn) { toast('No file selected: press "Browse..." and choose prefs.ToM.'); return; }
    if (!/\.tom$/i.test(fn)) { toast('Wrong file type: choose the prefs.ToM backup file.'); return; }
    FILES.pref = '';
    go('home'); setTimeout(function () { toast('Preferences restored from ' + fn + '.'); }, 200);
  };
  ACT.upgrade = function () {
    var m = vp.querySelector('.tomws-upmsg'), v = val('upw');
    if (!v) { m.innerHTML = '<span class="tomws-msg tomws-err">Please type the upgrade password.</span>'; return; }
    m.innerHTML = '<span class="tomws-msg tomws-err">Wrong password. (Demo: this device is already a ToM+.)</span>';
  };

  ACT.saveadv = function () {
    var a = S.adv;
    a.noDim = cb('nodim'); a.dim = clamp(num('dim', 50), 0, 100); for (var i = 0; i < 6; i++) a.warn[i] = cb('warn' + i);
    a.color = val('color') || a.color; a.inv = cb('inv'); a.cheat = num('cheat', 20); a.cheatCR = cb('cheatcr'); a.thermal = cb('thermal');
    a.kmT = num('kmt', 1); a.kmW = num('kmw', 10); a.m2k = cb('m2k'); a.wheel = f(num('wheel', 1), 3);
    saved();
  };
  ACT.savescroll = function () {
    var pg = val('spage'), fr = val('sfreq');
    if (fr === '' || isNaN(parseInt(fr, 10))) { toast('Please insert the scroll frequency (0 disables the scroll).'); return; }
    fr = clamp(parseInt(fr, 10), 0, 99);
    var def = SCROLL_PAGES.filter(function (p) { return p[0] === pg; })[0];
    if (fr === 0) { S.scroll[pg] = [0, 0, [def[2], 0, 0, 0, 0, 0, 0, 0, 0, 0]]; store(); reload('Scroll disabled for page ' + def[1] + ': default values restored.'); return; }
    var it = []; for (var i = 0; i < 10; i++) { var x = parseInt(val('si' + i), 10); it.push(isNaN(x) ? 0 : clamp(x, 0, 999)); }
    if (!it.some(function (x) { return x > 0; })) { toast('Insert at least one item number (e.g. 59 or 48).'); return; }
    S.scroll[pg] = [+val('spos'), fr, it];
    saved();
  };
  ACT.abort = function () {
    if (!charging()) { reload('No charging process in progress.'); return; }
    stopCharge('Manual aborted'); reload('Charging aborted.');
  };
  ACT.savechg = function () {
    var c = S.chg;
    c.limit = +val('limit'); c.stop = clamp(num('stop', 70), 20, 100); c.full = num('full', 10); c.once = cb('once');
    c.maxT = num('maxt', 0); c.margin = num('margin', 0); c.abortT = num('abortt', 0); c.m1 = cb('m1'); c.m2 = cb('m2'); c.m3 = cb('m3'); c.aux = val('aux');
    if (charging() && c.once) P.chgFull = true;
    saved();
  };
  ACT.delch = function (t) { var i = +t.getAttribute('data-i'); if (S.chist[i] && !S.chist[i].live) { S.chist.splice(i, 1); store(); } else if (S.chist[i]) { toast('The record of the charge in progress cannot be deleted now.'); return; } reload(); };
  ACT.clearch = function () { S.chist = S.chist.filter(function (c) { return c.live; }); store(); reload('Charging history cleared.'); };
  ACT.settime = function () {
    var d = new Date(num('ty', 2026), num('tmo', 1) - 1, num('td', 1), num('th', 0), num('tm', 0), 0);
    if (isNaN(d.getTime())) { toast('Invalid date.'); return; }
    S.time.offset = d.getTime() - Date.now(); S.time.dst = cb('dst');
    store(); reload('ToM+ clock set to ' + pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + '.');
  };
  ACT.savetime = function () {
    S.time.sync = cb('sync'); S.time.tz = val('tz');
    if (S.time.sync && wifiSsid()) S.time.offset = 0;
    store(); reload(S.time.sync ? (wifiSsid() ? 'Saved. Clock synchronized via WiFi.' : 'Saved. The clock will sync when WiFi is connected.') : 'Saved.');
  };
  ACT.savebtom = function () {
    var b = S.btom;
    b.odo = num('bodo', 0); b.real = cb('breal'); b.lock = cb('block'); b.skip = cb('bskip'); b.pbar = val('bpbar'); b.up = num('bup', 30); b.down = num('bdown', 20);
    b.alert = cb('balert'); b.lo = num('blo', 50); b.mid = num('bmid', 50); b.hi = num('bhi', 70); b.d3 = cb('b3d'); b.aux = cb('baux'); b.start = val('bstart');
    saved();
  };
  ACT.delerr = function () { S.errors = []; store(); reload('Twizy errors deleted.'); };

  /* ---------- events (delegated) ---------- */
  root.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-go],[data-act]') : null;
    if (!t || !root.contains(t) || t.disabled) return;
    var g = t.getAttribute('data-go');
    if (g) { e.preventDefault(); go(g); return; }
    var a = t.getAttribute('data-act');
    if (ACT[a]) { e.preventDefault(); ACT[a](t, e); }
  });
  root.addEventListener('change', function (e) {
    var t = e.target;
    if (t === scenSel) { setScenario(t.value); return; }
    var m = /^pm(\d)$/.exec(t.name || '');
    if (m) { var md = +t.value, o = vp.querySelector('.tomws-ot' + m[1]); S.exp.mode[+m[1]] = md; if (o) o.style.display = (md === 2 || md === 3) ? '' : 'none'; }
  });
  root.addEventListener('submit', function (e) { e.preventDefault(); });
  root.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && ovEl && ovEl.querySelector('.tomws-modal')) closeOverlay();
  });

  /* ---------- clock ---------- */
  var tickN = 0;
  var timer = setInterval(function () {
    if (!root.isConnected) { clearInterval(timer); return; }
    step(1); tickN++;
    if (tickN % 3 === 0 && (cur === 'monitor' || cur === 'trip' || cur === 'chg')) softRender();
    if (cur === 'exp' && tickN % 4 === 0 && Math.random() < 0.6) {
      ['ir', 'key'].forEach(function (k) {
        var ta = vp.querySelector('.tomws-mon-' + k); if (!ta) return;
        var codes = k === 'ir' ? S.exp.ir : S.exp.key, c = codes[Math.floor(Math.random() * (codes.length - (k === 'ir' ? 1 : 0)))];
        monBuf[k].push(k === 'ir' ? '0x' + c : c); if (Math.random() < 0.3 && k === 'ir') monBuf[k].push('0x' + S.exp.ir[11]);
        while (monBuf[k].length > 3) monBuf[k].shift();
        ta.value = monText(k);
      });
    }
    if (tickN % 30 === 0) store();
  }, 1000);

  render();
})();
