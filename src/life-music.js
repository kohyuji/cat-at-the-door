/* v8: 승인된 파일 음악. 같은 장소 묶음과 짧은 경유는 재생 위치를 유지한다. */
var Music = (function () {
  'use strict';
  var TRACKS = {
    title: 'assets/music/title.ogg', prologue: 'assets/music/prologue.ogg', home: 'assets/music/home.ogg', evening: 'assets/music/evening.ogg',
    office: 'assets/music/office.ogg', map: 'assets/music/map.ogg',
    hoesik: 'assets/music/hoesik.ogg', karaoke: 'assets/music/karaoke.ogg',
    wedding: 'assets/music/wedding.ogg', date: 'assets/music/date.ogg'
  };
  var EFFECTS = {
    contract: 'assets/music/jingle-contract.ogg', cancel: 'assets/music/jingle-cancel.ogg',
    goal: 'assets/music/jingle-goal.ogg', payday: 'assets/music/jingle-payday.ogg'
  };
  var RAIN = 'assets/music/rain-ambient.ogg';
  var TRAIN = 'assets/music/train-ambient.ogg';
  var GROUPS = {
    bedroom: 'home', living: 'home', home: 'home', morning: 'home', evening: 'evening',
    weekend: 'home', night: 'evening', pov: 'evening', visit: 'home', map: 'map',
    office: 'office', consult: 'office', shop: 'map', park: 'map', vet: 'map',
    cinema: 'date', cafe: 'date', hall: 'wedding', banquet: 'wedding',
    hoesik: 'hoesik', karaoke: 'karaoke', title: 'title'
  };
  var entries = {}, effects = {}, current = null, rain = null, train = null, transit = false, started = false;
  var FADE = 2500, VOLUME = .28, errors = [];
  function $(id) { return typeof document === 'undefined' ? null : document.getElementById(id); }
  function now() { return Date.now(); }
  function resolve(place) { return GROUPS[place] || null; }
  function pick() {
    var ending = $('ending'), title = $('titleScreen');
    if (ending && !ending.hidden) return ending.className.indexOf('grade-bad') >= 0 ? null : 'home';
    if (title && !title.hidden) return 'title';
    if (typeof G === 'undefined') return null;
    var h = typeof Home === 'undefined' ? {} : Home.H;
    // 프롤로그는 방이나 가게 같은 장소보다 이야기의 상태를 먼저 따른다.
    // 시작 직후 검은 화면부터 겨울 도입부 끝까지 한 곡으로 유지한다.
    if ((G.pro && G.pro.active) || (h && h.pro)) return 'prologue';
    if (G.place === 'living' || G.place === 'bedroom' || G.place === 'home') {
      var s = G.s || {}, mode = h && h.mode;
      if (mode === 'evening' || mode === 'night' || s.phase === 'evening' || s.phase === 'night' ||
          (s.phase === 'weekend' && s.minute >= 1080)) return 'evening';
      return 'home';
    }
    return resolve(G.place); // 지도에는 동네 곡, 거리·복도는 현재 곡 유지
  }
  function rainy() {
    if (typeof G === 'undefined') return false;
    var h = typeof Home === 'undefined' ? {} : Home.H;
    if (G.pro && G.pro.active && (G.place === 'street' || G.place === 'shop')) return true;
    if (G.s && typeof Life !== 'undefined' && Life.day(G.s).final && G.place === 'street') return true;
    return (G.place === 'living' || G.place === 'bedroom') && typeof Home !== 'undefined' &&
      ((h && h.skyOverride === 'storm') || (Home.sky && Home.sky() === 'storm'));
  }
  function source(key, file) {
    return typeof window !== 'undefined' && window.__LIFE_MUSIC && window.__LIFE_MUSIC[key] || file;
  }
  function make(key, file, loop) {
    var audio = new Audio();
    audio.preload = 'auto'; audio.loop = loop; audio.volume = 0; audio.src = source(key, file);
    var e = { key: key, audio: audio, target: 0, from: 0, at: now(), pending: false, failed: false };
    audio.addEventListener('error', function () {
      if (!e.failed) errors.push(key + ': media ' + (audio.error && audio.error.code));
      e.failed = true;
    });
    return e;
  }
  function play(e) {
    if (!e || e.failed || e.pending || !e.audio.paused) return;
    e.pending = true;
    var p;
    try { p = e.audio.play(); } catch (error) { e.pending = false; return; }
    if (p && p.then) p.then(function () { e.pending = false; }, function (error) {
      e.pending = false;
      if (error.name !== 'AbortError' && error.name !== 'NotAllowedError' && !e.failed) {
        errors.push(e.key + ': ' + error.name); e.failed = true;
      }
    });
    else e.pending = false;
  }
  function ramp(e, target, time) {
    if (!e) return;
    if (e.target !== target) { e.from = e.audio.volume; e.target = target; e.at = time; }
    var q = Math.min(1, (time - e.at) / FADE);
    e.audio.volume = Math.max(0, Math.min(1, e.from + (e.target - e.from) * q));
    if (!target && q === 1 && !e.audio.paused) e.audio.pause();
  }
  function pause(e) {
    if (!e) return;
    e.audio.pause(); e.audio.volume = 0; e.target = 0; e.from = 0; e.at = now();
  }
  function tick() {
    if (!started) return;
    if (typeof UI === 'undefined' || UI.isMuted()) {
      Object.keys(entries).forEach(function (k) { pause(entries[k]); });
      Object.keys(effects).forEach(function (k) { pause(effects[k]); }); pause(rain); pause(train); return;
    }
    if (typeof G !== 'undefined' && G.place === 'train') {
      // 지하철은 짧아서 음악을 2.5초씩 남기지 않고 즉시 멈춘다.
      Object.keys(entries).forEach(function (k) { pause(entries[k]); }); pause(rain);
      if (!train) train = make('train-ambient', TRAIN, true);
      if (!transit) train.audio.currentTime = 0;
      transit = true; train.audio.volume = .55; play(train); return;
    }
    if (transit) { pause(train); transit = false; }
    var want = pick() || current || 'home', previous = current, time = now();
    if (!entries[want]) entries[want] = make(want, TRACKS[want], true);
    if (want !== current) {
      Object.keys(entries).forEach(function (k) { if (k !== previous && k !== want) pause(entries[k]); });
      current = want;
    }
    var ending = $('ending'), quiet = ending && !ending.hidden && ending.className.indexOf('grade-bad') >= 0;
    Object.keys(entries).forEach(function (k) {
      var e = entries[k], target = k === current ? VOLUME * (k === 'map' ? .7943 : 1) * (quiet ? .3 : 1) : 0;
      if (target) play(e);
      ramp(e, target, time);
    });
    var wet = rainy();
    if (wet && !rain) rain = make('rain-ambient', RAIN, true);
    if (rain) { if (wet) play(rain); ramp(rain, wet ? .35 : 0, time); }
  }
  function effect(name) {
    if (name === 'rain') return true; // 연속 환경음과 기존 합성 빗소리 중복 방지
    if (!EFFECTS[name]) return false;
    if (!started || typeof UI === 'undefined' || UI.isMuted()) return true;
    var e = effects[name] || (effects[name] = make('jingle-' + name, EFFECTS[name], false));
    if (e.failed) return false;
    e.audio.pause(); e.audio.currentTime = 0; e.audio.volume = .42; play(e); return true;
  }
  function start() {
    if (!started) { started = true; setInterval(tick, 80); }
    tick();
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('pointerdown', start, true);
    document.addEventListener('keydown', start, true);
  }
  function snapshot() {
    var e = entries[current];
    return { track: transit ? null : current, position: e ? e.audio.currentTime : 0, paused: e ? e.audio.paused : true, train: !!train && !train.audio.paused, trainPosition: train ? train.audio.currentTime : 0,
      rain: !!rain && !rain.audio.paused && rain.target > 0,
      active: Object.keys(entries).filter(function (k) { return !entries[k].audio.paused; }), errors: errors.slice() };
  }
  return { TRACKS: TRACKS, EFFECTS: EFFECTS, RAIN: RAIN, TRAIN: TRAIN, GROUPS: GROUPS,
    pick: pick, resolve: resolve, effect: effect, current: function () { return transit ? null : current; }, snapshot: snapshot };
}());
if (typeof module !== 'undefined' && module.exports) module.exports = Music;
