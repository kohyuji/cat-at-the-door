/* 장면 그리기. 좌표는 640×360 기준이고, 캔버스는 기기 해상도에 맞춰 k배로 그린다.
   배경, 사람, 고양이, 소품은 r4 그림을 잘라 쓰고, 없는 것만 같은 그림체로 그린다. */
var View = (function () {
  'use strict';
  var W = 640, H = 360, FLOOR = 334;
  var INK = '#2f2a33';
  var CELL = {
    bedroom: ['r4Scenes', 0, 0, 836, 471], living: ['r4Scenes', 836, 0, 836, 471],
    shop: ['r4Scenes', 0, 471, 836, 470], office: ['r4Scenes', 836, 471, 836, 470],
    streetWinter: ['r4Outdoors', 0, 0, 836, 471], station: ['r4Outdoors', 836, 0, 836, 471],
    train: ['r4Outdoors', 0, 471, 836, 470], streetSpring: ['r4Outdoors', 836, 471, 836, 470]
  };
  // 방 안 물건 자리
  var L = {
    living: {
      entrance: { x: 24, y: 50, w: 86, h: 205 }, door: { x: 545, y: 54, w: 80, h: 201 },
      bag: { x: 128, y: 304 }, clock: { x: 66, y: 30 },
      foodBag: { x: 180, y: 326 }, wetCan: { x: 148, y: 326 }, bowl: { x: 222, y: 328 }, water: { x: 264, y: 328 }, bottle: { x: 298, y: 326 },
      counter: { y: 171 }, coffee: { x: 286, y: 171 }, lunch: { x: 246, y: 171 },
      sofa: { x: 380, y: 168, w: 160, h: 96 }, toy: { x: 446, y: 338 },
      litter: { x: 588, y: 346 }, scoop: { x: 626, y: 340 }, sand: { x: 540, y: 344 },
      window: { x: 386, y: 38, w: 144, h: 124 }, tower: { x: 352, y: 334 }, feeder: { x: 196, y: 300 }
    },
    bedroom: {
      door: { x: 527, y: 52, w: 89, h: 204 }, window: { x: 38, y: 37, w: 218, h: 143 },
      bed: { x: 30, y: 196, w: 174, h: 124 }, pillow: { x: 117, y: 262 },
      desk: { x: 265, y: 180, w: 148, h: 85 }, drawer: { x: 358, y: 228, w: 46, h: 30 }, cards: { x: 318, y: 179 },
      rack: { x: 418, y: 115, w: 98, h: 147 }, suit: { x: 452, y: 178 }, hoodie: { x: 490, y: 178 },
      roller: { x: 404, y: 179 }, laptop: { x: 300, y: 179 }, charger: { x: 352, y: 179 }, bag: { x: 236, y: 336 }
    }
  };
  var mem = { tint: {}, scene: {} };

  function r(c, x, y, w, h, col) { if (w <= 0 || h <= 0) return; c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function box(c, x, y, w, h, fill, line, t) { t = t || 2; r(c, x, y, w, h, line || INK); r(c, x + t, y + t, w - 2 * t, h - 2 * t, fill); }
  function poly(c, pts, col) { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); c.fill(); }
  function disc(c, x, y, rad, col) { c.fillStyle = col; PixelIcons.disc(c, Math.round(x), Math.round(y), Math.round(rad)); }
  function text(c, s, x, y, size, col, align, base) {
    c.fillStyle = col || INK; c.font = (size || 12) + "px 'NeoDunggeunmo', monospace";
    c.textAlign = align || 'center'; c.textBaseline = base || 'middle'; c.fillText(s, x, y);
  }
  function ready(im) { return !!(im && im.complete !== false && (im.naturalWidth || im.width)); }
  function img(G, key) { var im = G.images && G.images[key]; return ready(im) ? im : null; }

  // ---------- 배경 ----------
  function bg(c, G, name, crop) {
    var cell = CELL[name], im = img(G, cell[0]);
    if (!im) { r(c, 0, 0, W, H, '#d9d2c6'); r(c, 0, 255, W, 105, '#a98a6c'); return false; }
    var sx = (im.naturalWidth || im.width) / 1672, sy = (im.naturalHeight || im.height) / 941;
    var x = cell[1], y = cell[2], w = cell[3], h = cell[4];
    if (crop) { x += crop[0] * w / W; y += crop[1] * h / H; w = crop[2] * w / W; h = crop[3] * h / H; }
    c.drawImage(im, x * sx, y * sy, w * sx, h * sy, 0, 0, W, H);
    return true;
  }
  // 다른 방 그림을 문틈 속에 넣는다 (문 너머가 실제 옆방으로 보이게)
  function sceneInto(c, G, name, crop, x, y, w, h) {
    var cell = CELL[name], im = img(G, cell[0]);
    if (!im) { r(c, x, y, w, h, '#b9b3aa'); return; }
    var sx = (im.naturalWidth || im.width) / 1672, sy = (im.naturalHeight || im.height) / 941;
    c.drawImage(im, (cell[1] + crop[0] * cell[3] / W) * sx, (cell[2] + crop[1] * cell[4] / H) * sy, crop[2] * cell[3] / W * sx, crop[3] * cell[4] / H * sy, x, y, w, h);
  }

  // ---------- 그림 자르기 ----------
  function cut(c, im, a, x, y, w, h, flip) {
    c.save(); c.imageSmoothingEnabled = false;
    c.translate(Math.round(x), Math.round(y)); if (flip) c.scale(-1, 1);
    c.drawImage(im, a[0], a[1], a[2], a[3], Math.round(-w / 2), Math.round(-h), Math.round(w), Math.round(h));
    c.restore();
  }
  function rgb2hsl(r0, g0, b0) {
    var r1 = r0 / 255, g1 = g0 / 255, b1 = b0 / 255, mx = Math.max(r1, g1, b1), mn = Math.min(r1, g1, b1), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
    if (d) { s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r1 ? (g1 - b1) / d + (g1 < b1 ? 6 : 0) : mx === g1 ? (b1 - r1) / d + 2 : (r1 - g1) / d + 4; h *= 60; }
    return [h, s, l];
  }
  function hsl2rgb(h, s, l) {
    function f(n) { var k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }
    return [f(0), f(8), f(4)];
  }
  var BASE_HUE = { customerA: 32, customerB: 6, customerC: 214 };
  // 고객 옷 색만 바꾼 그림을 만들어 둔다. 얼굴, 손, 바지, 흰 셔츠는 그대로다.
  function tinted(im, a, look, hue, topFrac) {
    var key = (im.src || im.currentSrc || 'x').slice(-30) + a.join(',') + look + hue;
    if (mem.tint[key]) return mem.tint[key];
    if (typeof document === 'undefined') return null;
    var cv = document.createElement('canvas'); cv.width = a[2]; cv.height = a[3];
    var g = cv.getContext('2d'); g.drawImage(im, a[0], a[1], a[2], a[3], 0, 0, a[2], a[3]);
    try {
      var d = g.getImageData(0, 0, a[2], a[3]), p = d.data, base = BASE_HUE[look], top = Math.round(a[3] * (topFrac || .36));
      for (var y = top; y < a[3]; y++) for (var x = 0; x < a[2]; x++) {
        var i = (y * a[2] + x) * 4; if (p[i + 3] < 10) continue;
        var hsl = rgb2hsl(p[i], p[i + 1], p[i + 2]), dh = Math.abs(((hsl[0] - base + 540) % 360) - 180);
        if (hsl[1] < .16 || hsl[2] > .7 || hsl[2] < .08 || dh > 34) continue;
        var nh = (hue + (hsl[0] - base) + 360) % 360, rgb = hsl2rgb(nh, Math.min(1, hsl[1] * 1.05), hsl[2]);
        p[i] = rgb[0]; p[i + 1] = rgb[1]; p[i + 2] = rgb[2];
      }
      g.putImageData(d, 0, 0);
    } catch (e) { /* 파일로 열어 픽셀을 못 읽으면 원래 색 그대로 */ }
    mem.tint[key] = cv;
    return cv;
  }
  var PEOPLE_INDEX = { customerA: 26, customerB: 27, customerC: 28, lead: 24, peer: 25 };
  // 주인공은 codex-v5의 R6 그림(48×64 칸)으로 그린다. 한 픽셀이 화면 4점 (codex-v5와 같고, 지점 사람들과 키가 맞는다).
  var HERO_PX = 4;
  // 주인공 옷: 정장, 봄 원피스(5/2 영화 약속에 입고 간 날), 그 밖에는 후드티
  function look(s) { return s && s.wearing === 'suit' ? 'suit' : s && s.wearing === 'dress' ? 'dress' : 'hoodie'; }
  // 봄 원피스 (v7-umbrella-poses-2px.png 3번 줄): 0~3 걷기, 4 서기, 5 정면, 6 앉기. 다른 동작은 서기로 그린다.
  function dressPose(c, x, y, dir, t, pose, u) {
    var flip = dir < 0, i = 28;
    if (pose === 'walk' || pose === 'umbrellaWalk' || pose === 'carryWalk') i = 24 + Math.floor((t || 0) * 6) % 4;
    else if (pose === 'sit' || pose === 'study') i = 30;
    else if (pose === 'front' || pose === 'tired' || pose === 'back' || dir === 0) { i = 29; flip = false; }
    return PixelArt.native(c, 'umb', i, x, y, u, flip);
  }
  function heroPose(c, G, x, y, variant, dir, t, pose, scale) {
    if (variant === 'pajamas') {
      var pi = pose === 'walk' ? Math.floor((t || 0) * 10) % 8 : pose === 'back' ? 19 : pose === 'front' || dir === 0 ? 16 : pose === 'sit' ? 20 + Math.floor((t || 0) * 3) % 2 : 18;
      return PixelArt.native(c, 'pajamas', pi, x, y, HERO_PX * (scale || 2.35) / 2.35, dir < 0);
    }
    if (!img(G, 'r6People')) return false;
    if (variant === 'dress') { if (dressPose(c, x, y, dir, t, pose, HERO_PX * (scale || 2.35) / 2.35)) return true; variant = 'hoodie'; }
    var suit = variant === 'suit', u = HERO_PX * (scale || 2.35) / 2.35, rf = Math.floor((t || 0) * 3) % 2, f4 = Math.floor((t || 0) * 5) % 4, flip = dir < 0, N = PixelArt.native;
    if (pose === 'walk' || pose === 'umbrellaWalk') return N(c, 'people', (suit ? 8 : 0) + Math.floor((t || 0) * 10) % 8, x, y, u, flip);
    if (pose === 'sweep' || pose === 'mop') return N(c, 'clean', (pose === 'mop' ? 4 : 0) + (suit ? 2 : 0) + rf, x, y, u, flip);
    if (pose === 'pourFood') return N(c, 'care', (suit ? 12 : 0) + f4, x, y, u, flip);
    if (pose === 'pourWater') return N(c, 'care', (suit ? 12 : 0) + 4 + f4, x, y, u, flip);
    if (pose === 'kneel' || pose === 'care' || pose === 'scoop') return N(c, 'care', (suit ? 12 : 0) + 8 + f4 % 2, x, y, u, flip);
    if (pose === 'wetFood') return N(c, 'wet', (suit ? 4 : 0) + f4, x, y, u, flip);
    if (pose === 'sit') return N(c, 'people', (suit ? 28 : 20) + rf, x, y, u, flip);
    if (pose === 'study') return N(c, 'people', (suit ? 28 : 22) + rf, x, y, u, flip);
    if (pose === 'umbrella') return N(c, 'people', suit ? 26 : 30 + rf, x, y, u, flip);
    if (pose === 'back') return N(c, 'people', suit ? 27 : 19, x, y, u, false);
    // v7 주인공 추가 동작: 물건을 안고 걷기·서기(물건은 장면이 그린다), 인사, 휴대폰 꺼내기와 들기
    if (pose === 'carryWalk' || pose === 'carryStand' || pose === 'bow' || pose === 'phoneOut' || pose === 'phoneUp') {
      var hi = (suit ? 8 : 0) + (pose === 'carryWalk' ? Math.floor((t || 0) * 6) % 4 : pose === 'carryStand' ? 4 : pose === 'bow' ? 5 : pose === 'phoneOut' ? 6 : 7);
      if (N(c, 'v7hero', hi, x, y, u, flip)) return true;
      if (pose === 'carryWalk') return N(c, 'people', (suit ? 8 : 0) + Math.floor((t || 0) * 10) % 8, x, y, u, flip);
      return N(c, 'people', suit ? 26 : 18, x, y, u, flip);
    }
    if (pose === 'front' || pose === 'tired' || dir === 0) return N(c, 'people', suit ? 24 : 16, x, y, u, false);
    if (pose === 'stand' || pose === 'carry' || !pose) return N(c, 'people', suit ? 26 : 18, x, y, u, flip);
    return false;
  }
  // 안은 물건 위에 손을 다시 덮는다 (carryWalk, carryStand 다음에 부른다). 물건의 바닥 가운데 자리를 돌려준다.
  function carryHand(c, G, x, y, variant, dir, t, pose, scale) {
    var suit = variant === 'suit', u = HERO_PX * (scale || 2.35) / 2.35, k = u / 4, flip = dir < 0;
    var hi = (suit ? 8 : 0) + (pose === 'carryWalk' ? Math.floor((t || 0) * 6) % 4 : 4);
    return { x: x + (suit ? 20 : 24) * k * (flip ? -1 : 1), y: y - 52 * k, draw: function () { PixelArt.nativePart(c, 'v7hero', hi, suit ? [48, 90, 18, 12] : [50, 92, 16, 10], x, y, u, flip); } };
  }
  // v7 새 사람 (v7-people, 줄마다 한 사람): 0~3 걷기, 4 서기, 5 정면, 6 앉기, 7 그 사람만의 동작
  var V7ROW = { one: 0, mate: 2, grandma: 3, owner: 4, vetDoc: 5, greeter: 6, eunji: 7, dasom: 8, junho: 9 };
  // 성훈 씨 추가 동작 (1번 줄)
  var ONE_X = { floorSit: 8, reach: 9, carrierStand: 14, showPhone: 15 };
  // 우산을 쥔 사람 (v7-umbrella-poses-2px.png 0~2번 줄): 0~3 걷기, 4 서기, 5 옆 사람 쪽으로 기울인 서기.
  // 주먹 가운데가 모든 칸에서 칸의 (66, 80)이다. 우산은 그 자리에 붙인다.
  var UMB_ROW = { one: 0, grandma: 1, owner: 2 };
  function umbrellaHolder(variant) { return UMB_ROW[variant] !== undefined && !!PixelArt.v7img('v7UmbPoses') && PixelArt.umbrellaReady(); }
  function fistAt(variant, x, y, dir, scale) { var k = (scale || 2.35) / 2.35; return { x: x + 36 * k * (dir < 0 ? -1 : 1), y: y - 88 * k }; }
  function v7Person(c, G, x, y, variant, dir, t, pose, scale) {
    var row = V7ROW[variant]; if (row === undefined || !img(G, 'v7People')) return false;
    var u = HERO_PX * (scale || 2.35) / 2.35, flip = dir < 0, i;
    if ((pose === 'umbrella' || pose === 'umbrellaWalk' || pose === 'umbrellaLean') && umbrellaHolder(variant)) {
      i = UMB_ROW[variant] * 8 + (pose === 'umbrellaWalk' ? Math.floor((t || 0) * 6) % 4 : pose === 'umbrellaLean' ? 5 : 4);
      return PixelArt.native(c, 'umb', i, x, y, u, flip);
    }
    if (pose === 'walk' || pose === 'umbrellaWalk') i = row * 8 + Math.floor((t || 0) * 6) % 4;
    else if (variant === 'one' && pose === 'carrierWalk') i = 10 + Math.floor((t || 0) * 6) % 4;
    else if (variant === 'one' && ONE_X[pose] !== undefined) i = ONE_X[pose];
    else if (pose === 'sit') i = row * 8 + 6;
    else if (pose === 'special' || pose === 'umbrella' || pose === 'grip' || pose === 'bow' || pose === 'wave' || pose === 'bouquet' || pose === 'stetho') i = row * 8 + 7;
    else if (pose === 'front' || dir === 0) { i = row * 8 + 5; flip = false; }
    else i = row * 8 + 4;
    return PixelArt.native(c, 'v7people', i, x, y, u, flip);
  }
  // 우산대·손잡이를 쥔 손의 자리 (7번 칸, 발 기준, 오른쪽을 볼 때)
  var GRIP = { one: [32, -136], mate: [24, -136], grandma: [32, -136], owner: [28, -136] };
  function gripAt(variant, x, y, dir, scale) { var g = GRIP[variant] || [28, -136], k = (scale || 2.35) / 2.35; return { x: x + g[0] * k * (dir < 0 ? -1 : 1), y: y + g[1] * k }; }
  // 지하철 승객 (R6 앉은 그림 네 명)
  function commuter(c, G, x, y, i, flip) { PixelArt.native(c, 'transit', i % 4, x, y, HERO_PX, !!flip); }
  var SEATED_INDEX = { customerA: 4, customerB: 5, customerC: 6, peer: 7, lead: 15 };
  // 사람: 서기, 걷기, 쪼그리기 등. scale은 r4 기본 크기의 배수.
  function person(c, G, x, y, variant, dir, t, pose, scale, hue) {
    scale = scale || 2.15;
    if ((variant === 'me' || variant === 'hoodie' || variant === 'suit' || variant === 'dress' || variant === 'pajamas') && heroPose(c, G, x, y, variant, dir, t, pose, scale)) return;
    if (V7ROW[variant] !== undefined) { if (v7Person(c, G, x, y, variant, dir, t, pose, scale)) return; variant = variant === 'one' ? 'customerA' : 'customerC'; }
    var A = PixelArt.atlas, im;
    if ((variant === 'customerA' || variant === 'customerB' || variant === 'customerC') && hue !== undefined && hue !== null && (im = img(G, 'r4People'))) {
      var a = A.people[pose === 'sit' ? (variant === 'customerB' ? 30 : variant === 'customerC' ? 31 : 29) : PEOPLE_INDEX[variant]];
      var cv = tinted(im, a, variant, hue);
      if (cv) { cut(c, cv, [0, 0, a[2], a[3]], x, y, a[2] * .28 * scale, a[3] * .28 * scale, dir > 0 ? false : true); return; }
    }
    c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(scale, scale);
    PixelArt.person(c, 0, 0, variant, dir, t, pose);
    c.restore();
  }
  // 의자에 앉은 사람 (상담). me: 0~3 정장, 8~11 후드티
  function seated(c, G, x, y, variant, frame, scale, hue, dir) {
    // 성훈 씨는 v7-seated.png 0번 칸 (r4 앉은 그림 4번 칸과 같은 방향·크기)
    var v7s = variant === 'one' && img(G, 'v7Seated');
    if (v7s) { cut(c, v7s, [75, 39, 162, 264], x, y, 162 * .178 * scale, 264 * .178 * scale, !!dir); return; }
    var im = img(G, 'r4Seated'); if (!im) return;
    var A = PixelArt.atlas.seated, idx = variant === 'suit' ? frame : variant === 'hoodie' ? 8 + frame : SEATED_INDEX[variant];
    var a = A[idx], w = a[2] * .178 * scale, h = a[3] * .178 * scale;
    if (hue !== undefined && hue !== null && BASE_HUE[variant] !== undefined) {
      var cv = tinted(im, a, variant, hue, .34);
      if (cv) { cut(c, cv, [0, 0, a[2], a[3]], x, y, w, h, !!dir); return; }
    }
    cut(c, im, a, x, y, w, h, !!dir);
  }
  // v7 대화 얼굴: v7-portraits.png 8칸과 v7-portraits-2.png 0번 칸
  var V7FACE = { one: ['v7Portraits', 0], mate: ['v7Portraits', 1], grandma: ['v7Portraits', 2], mom: ['v7Portraits', 3], vetDoc: ['v7Portraits', 4], reception: ['v7Portraits', 5], eunji: ['v7Portraits', 6], dasom: ['v7Portraits', 7], junho: ['v7Portraits2', 0] };
  function portrait(c, G, variant, x, y, w, h, hue) {
    var vf = V7FACE[variant], vim = vf && img(G, vf[0]);
    if (vim) {
      var vw = (vim.naturalWidth || vim.width) / 4, vh = (vim.naturalHeight || vim.height) / 2, vs = Math.min(vw, vh);
      c.save(); c.imageSmoothingEnabled = false;
      c.drawImage(vim, (vf[1] % 4) * vw, Math.floor(vf[1] / 4) * vh + (vh - vs) * .35, vw, vs, x, y, w, h);
      c.restore(); return true;
    }
    if (vf) variant = variant === 'one' ? 'customerA' : 'customerC';
    var map = { me: 0, hoodie: 0, suit: 1, lead: 2, peer: 3, customerA: 4, customerB: 5, customerC: 6, cat: 7 };
    // 고양이는 codex-v5의 단순한 초상화
    if (variant === 'cat' && PixelArt.portrait(c, 'cat', x, y, w, h)) return true;
    var base = img(G, 'r4PortraitBase') || img(G, 'r4Portraits');
    if (!base) return false;
    var i = map[variant] === undefined ? 0 : map[variant], cw = (base.naturalWidth || base.width) / 4, ch = (base.naturalHeight || base.height) / 2;
    var sq = Math.min(cw, ch), a = [(i % 4) * cw, Math.floor(i / 4) * ch + (ch - sq) * .35, cw, sq];
    c.save(); c.imageSmoothingEnabled = false;
    if (hue !== undefined && hue !== null && BASE_HUE[variant] !== undefined) {
      var cv = tinted(base, a, variant, hue, .72);
      if (cv) { c.drawImage(cv, x, y, w, h); c.restore(); return true; }
    }
    c.drawImage(base, a[0], a[1], a[2], a[3], x, y, w, h);
    var cords = img(G, 'r4Portraits');
    if (i === 0 && cords && cords !== base) {
      // 승인된 얼굴은 그대로 두고, 후드티 끈을 고친 아래쪽만 덮는다
      var split = ch * 330 / 512, top = split - a[1];
      if (top > 0 && top < sq) c.drawImage(cords, a[0], split, a[2], sq - top, x, y + h * top / sq, w, h * (sq - top) / sq);
    }
    c.restore();
    return true;
  }
  function cat(c, G, x, y, dir, t, pose, scale) {
    c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(scale || 1.6, scale || 1.6);
    PixelArt.cat(c, 0, 0, dir, t, pose);
    c.restore();
  }
  // v7 고양이 새 자세: 지금 고양이와 같은 점 크기(r4 고양이 배율 .205 × scale)로 바닥 가운데에 그린다
  function v7cat(c, G, i, x, y, dir, scale) { var a = PixelArt.V7CATS[i]; return !!a && PixelArt.v7cat(c, i, x, y, a[2] * .205 * (scale || 1.6), dir < 0); }
  function item(c, type, x, y, scale) { PixelArt.item(c, type, x, y, scale || 1); }
  function icon(c, name, x, y, px, opts) { PixelIcons.draw(c, name, x, y, px || 2, opts); }
  function shadow(c, x, y, w) { c.fillStyle = 'rgba(30,24,30,.18)'; c.beginPath(); c.ellipse(x, y, w, Math.max(2, w * .18), 0, 0, Math.PI * 2); c.fill(); }

  // ---------- 소품 ----------
  function wallClock(c, x, y, rad, minute, dueMinute) {
    disc(c, x, y, rad + 2, INK); disc(c, x, y, rad, '#fffaf0');
    for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; r(c, x + Math.sin(a) * (rad - 3) - .5, y - Math.cos(a) * (rad - 3) - .5, 1.4, 1.4, '#8a8f98'); }
    if (dueMinute) { var da = (dueMinute % 720) / 720 * Math.PI * 2; c.strokeStyle = '#e0574f'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x + Math.sin(da) * (rad - 4), y - Math.cos(da) * (rad - 4)); c.lineTo(x + Math.sin(da) * (rad + .5), y - Math.cos(da) * (rad + .5)); c.stroke(); }
    var h = (minute / 60) % 12, m = minute % 60;
    c.strokeStyle = INK; c.lineCap = 'round';
    c.lineWidth = 2.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(h / 12 * Math.PI * 2) * rad * .5, y - Math.cos(h / 12 * Math.PI * 2) * rad * .5); c.stroke();
    c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(m / 60 * Math.PI * 2) * rad * .78, y - Math.cos(m / 60 * Math.PI * 2) * rad * .78); c.stroke();
    disc(c, x, y, 1.5, INK);
  }
  // 저녁 칸 시계: 남은 칸을 조각으로 보여 준다
  function slotClock(c, x, y, rad, used, total) {
    disc(c, x, y, rad + 2, INK); disc(c, x, y, rad, '#fffaf0');
    for (var i = 0; i < total; i++) {
      var a0 = -Math.PI / 2 + i / total * Math.PI * 2, a1 = -Math.PI / 2 + (i + 1) / total * Math.PI * 2;
      c.fillStyle = i < used ? '#c9c2b6' : '#ffb05a';
      c.beginPath(); c.moveTo(x, y); c.arc(x, y, rad - 2, a0 + .06, a1 - .06); c.closePath(); c.fill();
    }
    disc(c, x, y, 2, INK);
  }
  function bowl(c, x, y, state, kind, t) {
    item(c, state === 'empty' ? 'bowlEmpty' : 'bowlFull', x, y, 1.15);
    if (state === 'ate') { r(c, x - 9, y - 9, 18, 4, '#f4f1ea'); r(c, x - 5, y - 9, 3, 2, '#8b5a33'); r(c, x + 3, y - 8, 2, 2, '#8b5a33'); }
    if (state === 'full' && (kind === 'wet' || kind === 'premium')) { r(c, x - 10, y - 11, 20, 4, '#c9705a'); r(c, x - 6, y - 12, 12, 2, '#e08a6c'); }
  }
  function waterBowl(c, x, y, level) {
    item(c, 'water', x, y, 1.15);
    if (level < .99) { // 물이 줄어든 만큼 위를 비운다
      var cut = Math.round((1 - level) * 7);
      r(c, x - 13, y - 12, 26, cut, '#3e5e8c'); r(c, x - 12, y - 12, 24, cut, level < .1 ? '#cfd6e3' : '#5e86c4');
      if (level < .1) { r(c, x - 9, y - 9, 18, 2, '#e2e7ef'); }
    }
  }
  // 화장실: 모래 높이가 남은 날수만큼 보이고(4칸), 똥은 따로 그린다
  function litterBox(c, x, y, poop, sand, t) {
    item(c, 'litterTray', x, y, 1.05);
    var lv = Math.max(0, Math.min(4, sand)), sandTop = y - 10 - lv * 2;
    r(c, x - 20, y - 12, 40, 4, lv <= 0 ? '#8d8a84' : '#e7d7b4');
    if (lv > 0) r(c, x - 20, sandTop, 40, lv * 2 + 2, lv <= 1 ? '#d8c8a2' : '#efe1bf');
    if (lv <= 1) for (var k = 0; k < 4; k++) r(c, x - 16 + k * 10, y - 12, 4, 2, '#9b9384');
    if (poop >= 2) { // 냄새 줄
      for (var i = 0; i < 3; i++) {
        var ph = (t * 1.2 + i * .33) % 1, xx = x - 10 + i * 10 + Math.sin((t + i) * 4) * 2;
        c.globalAlpha = Math.max(0, .8 - ph * .8); r(c, xx, y - 26 - ph * 18, 2, 6, '#8aa16a'); r(c, xx + 2, y - 31 - ph * 18, 2, 5, '#8aa16a'); c.globalAlpha = 1;
      }
    }
  }
  function foodBag(c, x, y, meals, max, tilt, scale) {
    c.save(); c.translate(x, y); if (tilt) c.rotate(tilt);
    item(c, 'foodBag', 0, 0, 1.15 * (scale || 1));
    c.restore();
    if (meals !== undefined && !tilt) { // 남은 끼니 칸
      for (var i = 0; i < 8; i++) r(c, x - 13 + i * 3.4, y + 3, 2.4, 3, i < meals ? '#a9744a' : '#d8cfc0');
    }
  }
  function bag(c, x, y, scale) { item(c, 'briefcase', x, y, scale || 1.15); }
  // 옷에 붙은 고양이 털: 얼룩처럼 보이지 않게 가늘게 휜 털 가닥 몇 올 (크림색, 연한 주황, 흰색)
  var HAIR = ['#f6ecd8', '#f0b878', '#fffaf0', '#e9a35e'];
  function hair(c, x, y, i, px) {
    var u = px || 1, n = 2 + (i % 2), col = HAIR[i % HAIR.length];
    c.save(); c.lineCap = 'round'; c.lineWidth = .9 * u; c.strokeStyle = col; c.globalAlpha = .95;
    for (var k = 0; k < n; k++) {
      var a = ((i * 2.3 + k * 1.7) % 6.28), len = (5 + ((i + k) % 3) * 1.6) * u, bend = (k % 2 ? 1.6 : -1.6) * u;
      var x0 = x + Math.cos(a + 1.6) * k * .9 * u, y0 = y + Math.sin(a + 1.6) * k * .9 * u;
      var x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len;
      c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 - Math.sin(a) * bend, (y0 + y1) / 2 + Math.cos(a) * bend, x1, y1); c.stroke();
    }
    c.restore();
  }
  function hangerSuit(c, x, y, fur, t) {
    item(c, 'suit', x, y, 1.55);
    if (fur > 0) {
      var spots = [[-10, -36], [6, -30], [-4, -22], [9, -14], [-12, -12], [2, -40], [-7, -6], [11, -26], [0, -16]];
      for (var i = 0; i < Math.min(spots.length, fur * 3); i++) hair(c, x + spots[i][0], y + spots[i][1], i);
    }
  }
  // 침대: 비어 있을 때와 누워 있을 때 모두 codex-v5 그림. awake면 눈을 뜨고 휴대폰을 보는 모습.
  var BED = { x: 22, w: 200, bottom: 324 };
  function bed(c, G, sleeping, catOn, t, made, awake, pajamas) {
    var cx = BED.x + BED.w / 2;
    var pj = pajamas && img(G, 'v8BedPajamas');
    if (sleeping && pj) cut(c, pj, [awake ? 0 : 818, 0, 818, 486], cx, BED.bottom, BED.w, BED.w * 486 / 818, false);
    else if (sleeping) PixelArt.extra(c, awake ? 'bedAwake' : 'bedAsleep', cx, BED.bottom, BED.w);
    else PixelArt.extra(c, 'bedEmpty', cx, BED.bottom, BED.w);
    if (catOn) cat(c, G, BED.x + 150, BED.bottom - 52, -1, t, 'sleep', 1.4);
  }
  // 방문: codex-v5 그림. 손잡이는 왼쪽, 경첩은 오른쪽이라 오른쪽으로 끌면 열린다.
  // beyond가 'bedroom'이면 거실에서 침실로 가는 문, 아니면 침실에서 거실로 가는 문이다.
  function roomDoor(c, G, d, open, beyond) {
    var liv = beyond === 'bedroom', k = (d.h + 8) / 253, fw = 118 * k, x0 = d.x + d.w / 2 - fw / 2, y0 = d.y + d.h + 4 - 253 * k;
    var isOpen = open > .5, key = (liv ? 'liv' : 'bed') + (isOpen ? 'DoorOpen' : 'DoorClosed');
    if (isOpen) PixelArt.extraRect(c, key, x0 - 6 * k, y0 - 12 * k, 145 * k, 290 * k);
    else PixelArt.extraRect(c, key, x0, y0, fw, 253 * k);
    var hx = isOpen ? x0 + 96 * k : x0 + 36 * k, hy = isOpen ? y0 + 148 * k : y0 + 138 * k;
    return { hx: hx, hy: hy, lw: fw };
  }
  function entranceDoor(c, d, opening) {
    var x = d.x, y = d.y, w = d.w, h = d.h;
    box(c, x - 4, y - 4, w + 8, h + 6, '#d7d9dc', '#4f5660', 3);
    if (opening > 0) { r(c, x, y, w, h, '#f4eedf'); r(c, x, y + h * .75, w, h * .25, '#c9c3b2'); }
    var lw = Math.round(w * (1 - (opening || 0) * .8));
    box(c, x, y, lw, h, '#7d8a97', '#4f5660', 2);
    if (lw > 40) {
      box(c, x + 9, y + 14, lw - 18, h * .4, '#8896a3', '#66727e', 2); box(c, x + 9, y + h * .5, lw - 18, h * .42, '#8896a3', '#66727e', 2);
      disc(c, x + lw / 2, y + 44, 3, '#2f3640'); disc(c, x + lw / 2, y + 44, 1.5, '#a9c2cf');
      r(c, x + lw - 16, y + h * .48, 4, 14, '#3e454e'); r(c, x + lw - 26, y + h * .48 + 2, 14, 4, '#c7ccd2');
      box(c, x + lw - 22, y + h * .36, 12, 16, '#2c3138', '#2c3138', 1); r(c, x + lw - 20, y + h * .36 + 3, 8, 4, '#5fb38d');
    }
    // 현관 바닥과 신발
    poly(c, [[x - 6, y + h + 2], [x + w + 6, y + h + 2], [x + w + 22, y + h + 30], [x - 22, y + h + 30]], '#b9b6ae');
    for (var i = 0; i < 4; i++) r(c, x - 14 + i * 2, y + h + 9 + i * 6, w + 28 - i * 4, 1, '#a19d94');
  }
  function windowView(c, G, win, mode, t, curtain, storm) {
    var x = win.x, y = win.y, w = win.w, h = win.h, gx = x + 12, gy = y + 10, gw = w - 24, gh = h - 20;
    var sky = mode === 'night' ? '#2c3f63' : mode === 'dusk' ? '#e9a98e' : mode === 'storm' ? '#38506a' : mode === 'winter' ? '#8fa3b8' : '#b9d4e6';
    box(c, gx - 4, gy - 4, gw + 8, gh + 8, '#f1ece3', '#7b8896', 3);
    r(c, gx, gy, gw, gh, sky);
    var lit = mode === 'night' || mode === 'storm' || mode === 'dusk';
    for (var b = 0; b < 6; b++) {
      var bx = gx + b * gw / 6 + 2, bh = 18 + ((b * 37) % 5) * 7;
      r(c, bx, gy + gh - bh, gw / 6 - 4, bh, lit ? '#22324e' : mode === 'winter' ? '#7a8797' : '#8fa6b8');
      for (var wi = 0; wi < 3; wi++) for (var wj = 0; wj < Math.floor(bh / 12); wj++) if ((b + wi + wj) % 3) r(c, bx + 3 + wi * 6, gy + gh - bh + 4 + wj * 10, 3, 4, lit ? '#e8d48f' : '#d9e6ee');
    }
    if (mode === 'day') { r(c, gx + 16, gy + 14, 22, 4, '#f6fbff'); r(c, gx + 22, gy + 10, 12, 4, '#f6fbff'); }
    if (mode === 'night') { r(c, gx + gw - 24, gy + 10, 6, 6, '#f5ecc2'); }
    if (mode === 'winter') for (var s = 0; s < 18; s++) { var sx = gx + ((s * 53 + t * 18) % gw), sy = gy + ((s * 29 + t * 30) % gh); r(c, sx, sy, 2, 2, '#ffffff'); }
    if (storm) { PixelArt.rain(c, { x: gx, y: gy, w: gw, h: gh }, t, 1.2); if (G.flash > 0) { c.fillStyle = 'rgba(235,245,255,' + Math.min(.85, G.flash * 2.5) + ')'; c.fillRect(gx, gy, gw, gh); } }
    r(c, gx + gw / 2 - 1, gy, 3, gh, '#7b8896');
    // 커튼: curtain 0(걷힘) ~ 1(닫힘)
    var cw = 16 + (gw / 2 + 4 - 16) * (curtain || 0), sway = Math.round(Math.sin(t * 2.4) * (storm ? 3 : 1.2) * (1 - (curtain || 0)));
    for (var side = 0; side < 2; side++) {
      var cx0 = side ? x + w - cw + 4 - sway : x - 4 + sway;
      r(c, cx0, y - 2, cw, h + 6, '#efe6dc');
      for (var k = 5; k < cw - 2; k += 7) r(c, cx0 + k, y + 1, 2, h + 2, '#d9cdc0');
      r(c, cx0, y + h, cw, 4, '#cdbfae');
    }
    r(c, x - 8, y - 6, w + 16, 4, '#6f6258');
  }
  function toy(c, x, y, t, held) { item(c, 'toy', x, y, held ? 1.25 : 1.1); }
  function card(c, G, id, x, y, flipped, scale) {
    scale = scale || 1;
    var cl = Story.CLIENT[id], info = Life.CLIENTS[id], w = 44 * scale, h = 58 * scale;
    c.save(); c.translate(Math.round(x - w / 2), Math.round(y - h));
    box(c, 0, 0, w, h, '#fffaf0', INK, 2);
    r(c, 2, 2, w - 4, 10 * scale, info.mark === 'sneeze' ? '#9fd8c9' : info.mark === 'cat' ? '#f6c48e' : info.mark === 'clock' ? '#c9d3ef' : '#e7dfcf');
    if (flipped) {
      icon(c, info.product === 'dental' ? 'tooth' : info.product, w / 2, h * .52, Math.max(1, Math.round(1.6 * scale)));
      text(c, Story.PRODUCT[info.product], w / 2, h - 7 * scale, Math.round(8 * scale));
    } else {
      portrait(c, G, cl.look, 5 * scale, 13 * scale, w - 10 * scale, (w - 10 * scale) * 1.15, cl.tint);
      if (info.mark !== 'none') { box(c, w - 18 * scale, h - 18 * scale, 16 * scale, 16 * scale, '#fffaf0', INK, 1.5); icon(c, info.mark === 'cat' ? 'pet' : info.mark === 'doubt' ? 'note' : info.mark, w - 10 * scale, h - 10 * scale, Math.max(.75, .75 * scale)); }
    }
    c.restore();
  }
  function brochure(c, kind, x, y, scale, opts) {
    opts = opts || {}; scale = scale || 1;
    var w = 46 * scale, h = 58 * scale, col = { dental: '#9fd8c9', car: '#a9c6ec', travel: '#bfe3f5', home: '#f4b9a8', pet: '#f6c48e', group: '#cfe3a8', price: '#fff2b8', contract: '#f3f0e6' }[kind] || '#eee';
    c.save(); c.translate(Math.round(x - w / 2), Math.round(y - h / 2));
    if (opts.lift) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(4, 6, w, h); }
    box(c, 0, 0, w, h, col, INK, 2);
    r(c, 2, 2, w - 4, 4 * scale, 'rgba(255,255,255,.55)');
    var ic = kind === 'price' ? 'price' : kind === 'contract' ? 'contract' : kind;
    icon(c, ic, w / 2, h * .44, Math.max(1, Math.round(1.7 * scale)), { wobble: opts.blur ? opts.t : 0, wobbleAmp: opts.blur ? 1.4 * scale : 0, alpha: opts.blur ? .65 : 1 });
    text(c, Story.SHORT[kind], w / 2, h - 9 * scale, Math.round(9 * scale), INK);
    if (opts.top) { r(c, 0, -4 * scale, w, 3 * scale, '#ff8a3d'); }
    c.restore();
  }
  function bubble(c, x, y, w, h, tailX) {
    box(c, x, y, w, h, '#fffaf0', INK, 3);
    poly(c, [[tailX - 8, y + h - 3], [tailX + 8, y + h - 3], [tailX + 2, y + h + 14]], INK);
    poly(c, [[tailX - 4, y + h - 3], [tailX + 4, y + h - 3], [tailX + 1, y + h + 8]], '#fffaf0');
  }
  function priceTag(c, x, y, price, red) {
    var s = Life.won(price).replace('원', ''), w = Math.max(30, s.length * 6 + 10);
    r(c, x - 1, y - 4, 2, 5, '#7b6b5a');
    box(c, x - w / 2, y, w, 15, red ? '#ffd9d2' : '#fffdf2', INK, 1.5);
    text(c, s, x, y + 8, 11, red ? '#c0392b' : INK);
  }
  // 작은 캣타워와 자동 급식기는 v7-props-2.png Q00, Q01 (거실에서 50×96, 32×42). 그림을 못 읽을 때만 예전 점 그림.
  function catTower(c, x, y, scale) {
    scale = scale || 1;
    if (PixelArt.v7prop2(c, 0, x, y, 50 * scale / .95, 96 * scale / .95)) return;
    c.save(); c.translate(x, y); c.scale(scale, scale);
    box(c, -26, -6, 52, 8, '#d9c9b0', INK, 2);
    r(c, -4, -70, 8, 64, '#c9a46f'); for (var i = -66; i < -8; i += 5) r(c, -4, i, 8, 1, '#a9844f');
    box(c, -22, -76, 30, 8, '#cdbba2', INK, 2); box(c, -6, -46, 30, 8, '#cdbba2', INK, 2);
    box(c, -18, -100, 24, 22, '#cdbba2', INK, 2); r(c, -12, -94, 12, 12, '#8a6f52');
    c.restore();
  }
  function feeder(c, x, y, scale) {
    scale = scale || 1;
    if (PixelArt.v7prop2(c, 1, x, y, 32 * scale / .9, 42 * scale / .9)) return;
    c.save(); c.translate(x, y); c.scale(scale, scale);
    box(c, -13, -44, 26, 22, '#bfe0f0', INK, 2); r(c, -9, -36, 18, 11, '#a7744a');
    box(c, -15, -24, 30, 20, '#eceff1', INK, 2); r(c, -4, -18, 3, 3, '#e0574f'); r(c, 3, -18, 5, 2, '#7d8a97');
    box(c, -17, -6, 34, 7, '#fffaf0', INK, 2); r(c, -12, -6, 24, 3, '#a7744a');
    c.restore();
  }
  // 실적 그래프 (지점 벽, 크게 볼 때 big)
  function chart(c, x, y, w, h, s, big, glow) {
    box(c, x, y, w, h, '#fffdf4', INK, big ? 3 : 2);
    var names = ['나', '선배', '동기A', '동기B'], others = [17, 9, 11];
    var day = s ? s.day : 0, vals = [s ? s.contracts : 0].concat(others.map(function (v) { return Math.min(v, Math.round(v * Math.min(1, (day + 1) / 12))); }));
    var top = y + (big ? 34 : 9), bottom = y + h - (big ? 26 : 8), max = 20, bw = (w - (big ? 60 : 16)) / 4;
    if (big) text(c, '첫 달 실적', x + w / 2, y + 16, 16);
    var gy = bottom - (bottom - top) * Life.GOAL / max;
    for (var i = 0; i < 4; i++) {
      var bx = x + (big ? 40 : 10) + i * bw, v = vals[i], bh = (bottom - top) * Math.min(v, max) / max;
      r(c, bx, bottom - bh, bw * .62, bh, i === 0 ? '#ffd37a' : '#cfd6de');
      if (i === 0) for (var k = 0; k < v && k < max; k++) icon(c, 'sticker', bx + bw * .31, bottom - (k + .5) * (bottom - top) / max, big ? 1.2 : .5);
      if (big) text(c, names[i], bx + bw * .31, bottom + 12, 12);
    }
    c.strokeStyle = '#e0574f'; c.lineWidth = big ? 2 : 1; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(x + 4, gy); c.lineTo(x + w - 4, gy); c.stroke(); c.setLineDash([]);
    if (big) text(c, '목표 ' + Life.GOAL + '건', x + 24, gy - 8, 11, '#c0392b');
    if (glow) { c.strokeStyle = 'rgba(255,138,61,' + (.5 + .5 * Math.sin(glow * 6)) + ')'; c.lineWidth = 3; c.strokeRect(x - 3, y - 3, w + 6, h + 6); }
  }
  function charcoal(c, x, y, scale) { PixelArt.extra(c, 'charcoal', x, y, 40 * (scale || 1)); }
  function broom(c, x, y, scale) { PixelArt.extra(c, 'broom', x, y, 34 * (scale || 1)); }
  function mop(c, x, y, scale) { PixelArt.extra(c, 'mop', x, y, 38 * (scale || 1)); }
  // 바닥에 쌓인 고양이 털과 먼지 (거실 바닥 앞쪽)
  // 털 뭉치는 한 단계에 세 개, 먼지 얼룩은 두 개. gone에 든 것은 방금 쓸거나 닦은 자리.
  function dirtSpots(floor, kind) {
    var out = [];
    if (!floor) return out;
    if (kind !== 'dust') for (var i = 0; i < floor.fur * 3; i++) out.push({ key: 'f' + i, kind: 'fur', x: 150 + (i * 97) % 380, y: 300 + (i * 23) % 50 });
    if (kind !== 'fur') for (var j = 0; j < floor.dust * 2; j++) out.push({ key: 'd' + j, kind: 'dust', x: 170 + (j * 71) % 340, y: 306 + (j * 31) % 44 });
    return out;
  }
  function floorDirt(c, floor, gone) {
    dirtSpots(floor).forEach(function (p) {
      if (gone && gone[p.key]) return;
      if (p.kind === 'fur') { // 보송한 털 뭉치 (빗자루로 쓴다)
        r(c, p.x - 1, p.y - 1, 8, 3, '#c9ae86'); r(c, p.x, p.y - 2, 6, 3, '#e8d2ad'); r(c, p.x + 1, p.y - 3, 3, 1, '#f6e8cf');
        r(c, p.x - 2, p.y, 1, 1, '#e8d2ad'); r(c, p.x + 7, p.y - 2, 1, 1, '#e8d2ad'); r(c, p.x + 3, p.y + 2, 2, 1, '#b8946a');
      } else { // 회색 먼지 발자국 (대걸레로 닦는다)
        var col = 'rgba(78,70,66,.55)';
        [[0, 0], [12, -4]].forEach(function (o) {
          var x = p.x + o[0], y = p.y + o[1];
          r(c, x, y, 4, 3, col); r(c, x - 2, y - 3, 2, 2, col); r(c, x + 1, y - 4, 2, 2, col); r(c, x + 4, y - 3, 2, 2, col);
        });
      }
    });
  }
  // codex-v5 R6 그림: 충전대에 붙은 로봇청소기, 깃털 자동 장난감(새것·닳은 것). x는 가운데, y는 바닥.
  function robot(c, x, y, w) { PixelArt.extra(c, 'robot', x, y, w || 40); }
  function autoToy(c, x, y, w, worn) { var k = w || 30; PixelArt.extra(c, worn ? 'autoToyWorn' : 'autoToy', x, y, worn ? k * 438 / 287 : k); }
  function cup(c, x, y, scale) { icon(c, 'coffee', x, y - 12 * scale, 2 * scale); }
  function lunchbox(c, x, y, scale) { icon(c, 'lunch', x, y - 12 * scale, 2 * scale); }
  function sandBag(c, x, y, scale) { item(c, 'litterBag', x, y, scale || 1); }

  // ---------- 안내 ----------
  function arrow(c, x, y, t, dir) {
    // 막대와 머리를 한 덩어리로: 굵은 외곽선 + 밝은 주황
    var bob = Math.round(Math.sin(t * 6) * 4);
    c.save(); c.translate(Math.round(x), Math.round(y + bob)); if (dir === 'up') c.rotate(Math.PI); if (dir === 'left') c.rotate(Math.PI / 2); if (dir === 'right') c.rotate(-Math.PI / 2);
    var pts = [[-6, -30], [6, -30], [6, -14], [15, -14], [0, 0], [-15, -14], [-6, -14]];
    poly(c, pts.map(function (p) { return [p[0] * 1.25, p[1] * 1.25 - 2]; }), INK);
    poly(c, pts, '#ff8a3d');
    poly(c, [[-3, -27], [0, -27], [0, -15], [-3, -15]], '#ffc08f');
    c.restore();
  }
  // ---------- 손짓 안내 손 ----------
  // 그림은 ChatGPT가 만든다: assets/v7/v7-guide.png (192×192 칸 넷: 0 가리키는 손, 1 누르는 손, 2 쓰다듬는 손바닥, 3 누른 자리의 물결).
  // 0, 1은 검지 끝, 2는 손바닥이 닿는 곳이 칸의 아래 가운데(96, 184)에 온다. 3 물결은 칸 가운데(96, 96)가 누른 자리다. 화면에는 칸 하나를 48점으로 그린다.
  // 그 그림을 못 읽으면 r4 손 그림(가리키는 손 10번, 쓰다듬는 손 11번)을 쓴다. 손끝이 (x, y)에 닿게 놓는다.
  var GUIDE_TIP = { 10: [186 / 187, 20 / 90], 11: [130 / 171, 1] };
  function guideHand(c, G, kind, x, y, a, flip) {
    if (a <= 0) return;
    var art = PixelArt.v7img && PixelArt.v7img('v7Guide');
    c.save(); c.globalAlpha = .9 * a; c.imageSmoothingEnabled = false;
    if (art) {
      var cell = { point: 0, press: 1, palm: 2, ring: 3 }[kind] || 0, s = 48 / 192;
      c.drawImage(art, cell * 192, 0, 192, 192, Math.round(x - 96 * s), Math.round(y - (kind === 'ring' ? 96 : 184) * s), 48, 48);
      c.restore(); return;
    }
    var im = img(G, 'r4Actions'); if (!im || kind === 'ring') { c.restore(); return; } // 물결은 그림이 올 때까지 그리지 않는다
    var idx = kind === 'palm' ? 11 : 10, r = PixelArt.atlas.actions[idx], w = 44, h = w * r[3] / r[2], tip = GUIDE_TIP[idx];
    var dx = (tip[0] - .5) * w, dy = -(1 - tip[1]) * h;
    cut(c, im, r, flip ? x + dx : x - dx, y - dy, w, h, flip);
    c.restore();
  }
  function outline(c, sp, t) {
    var pad = 3, a = .55 + .45 * Math.sin(t * 5);
    c.save(); c.strokeStyle = 'rgba(255,138,61,' + a + ')'; c.lineWidth = 2.5; c.setLineDash([6, 4]); c.lineDashOffset = -t * 20;
    c.strokeRect(sp.x - pad, sp.y - pad, sp.w + pad * 2, sp.h + pad * 2); c.restore();
  }
  function fx(c, G) {
    var t = G.t;
    G.fx = G.fx.filter(function (f) { return t - f.t0 < (f.life || 1.2); });
    G.fx.forEach(function (f) {
      var q = (t - f.t0) / (f.life || 1.2), y = f.y - q * (f.rise === undefined ? 22 : f.rise);
      c.save(); c.globalAlpha = q < .8 ? 1 : (1 - q) / .2;
      if (f.icon) icon(c, f.icon, f.x, y, f.px || 2);
      if (f.text) { text(c, f.text, f.x + (f.icon ? 16 : 0), y, f.size || 13, '#fff', 'left'); text(c, f.text, f.x + (f.icon ? 15 : -1), y - 1, f.size || 13, f.col || INK, 'left'); }
      if (f.kibble) for (var i = 0; i < 6; i++) r(c, f.x + Math.sin(i * 2.1) * 6, f.y + q * 20 + i * 2, 3, 3, '#8b5a33');
      if (f.splash) for (var k = 0; k < 5; k++) r(c, f.x + Math.sin(k * 1.7 + q) * 7, f.y + q * 16 + k * 2, 2, 3, '#7fb3e8');
      c.restore();
    });
  }
  function tint(c, col) { c.fillStyle = col; c.fillRect(0, 0, W, H); }
  function nightTint(c, amount) { c.fillStyle = 'rgba(16,22,48,' + (amount || .5) + ')'; c.fillRect(0, 0, W, H); }
  function lampGlow(c, x, y, rad, a) {
    var g = c.createRadialGradient(x, y, 4, x, y, rad); g.addColorStop(0, 'rgba(255,214,140,' + (a || .35) + ')'); g.addColorStop(1, 'rgba(255,214,140,0)');
    c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  return {
    W: W, H: H, FLOOR: FLOOR, L: L, CELL: CELL, r: r, box: box, poly: poly, disc: disc, text: text, img: img,
    bg: bg, sceneInto: sceneInto, cut: cut, tinted: tinted, person: person, seated: seated, portrait: portrait, cat: cat, item: item, icon: icon, shadow: shadow,
    wallClock: wallClock, slotClock: slotClock, bowl: bowl, waterBowl: waterBowl, litterBox: litterBox, foodBag: foodBag, bag: bag, hangerSuit: hangerSuit, hair: hair,
    bed: bed, roomDoor: roomDoor, entranceDoor: entranceDoor, windowView: windowView, toy: toy, card: card, brochure: brochure, bubble: bubble,
    priceTag: priceTag, catTower: catTower, feeder: feeder, robot: robot, autoToy: autoToy, chart: chart, charcoal: charcoal, cup: cup, lunchbox: lunchbox, sandBag: sandBag,
    broom: broom, mop: mop, floorDirt: floorDirt, dirtSpots: dirtSpots, commuter: commuter, BED: BED, HERO_PX: HERO_PX, carryHand: carryHand, gripAt: gripAt, fistAt: fistAt, umbrellaHolder: umbrellaHolder, look: look, V7ROW: V7ROW, v7cat: v7cat,
    arrow: arrow, guideHand: guideHand, outline: outline, fx: fx, tint: tint, nightTint: nightTint, lampGlow: lampGlow
  };
}());
if (typeof module !== 'undefined' && module.exports) module.exports = View;
