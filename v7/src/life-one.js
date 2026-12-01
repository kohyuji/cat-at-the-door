/* 그 사람: 문성훈. 집에서 그림을 그리는 프리랜서이고, 세 살 고양이와 산다.
   4/16 오후 펫보험 상담 고객(그날 두 번째 고객이라, 조회에 늦어도 만난다)으로 처음 만나고, 4/22 동물병원 대기실에서 다시 마주친다(같은 동네에 산다).
   그다음은 약속이다. 4/26(일) 공원, 5/2(토) 영화와 카페, 5/5(화, 어린이날) 고양이를 보러 우리 집에.
   약속은 시간도 돈도 들고, 그동안 고양이는 집에 혼자 있다. 이 줄기를 따라가지 않아도 좋은 엔딩에 갈 수 있다.
   값은 Life(oneMeet, addAppt, dateOut), 대사는 Story.ONE, 여기서는 장면과 손짓. */
var One = (function () {
  'use strict';
  function S() { return G.s; }
  function say(l) { return UI.say(l); }
  function O() { return Story.ONE; }
  function H() { return Home.H; }
  function name(s) { return Story.contactName('one', s || S()); }
  function done(s, k) { return !!(s.one && s.one[k] !== undefined && s.one[k] !== null); }
  var SH = { v: 'one' }; // v7-people 0~1번 줄
  var BENCH_Y = 306;      // 공원 벤치에 앉은 발끝 (bgPark의 벤치 앉는 판)

  // ---------- 4/16 상담이 끝나고 ----------
  // 고객님이 휴대폰 화면의 고양이를 보여 준다. 우리 고양이 사진이 있으면, 나도 보여 줄지 대답으로 고른다.
  function consultEnd(id, res) {
    // 상담이 없었으면(기다리다 가셨으면) 만난 것이 아니다
    var s = S(); if (id !== 'c10' || done(s, 'client') || !res || res.outcome === 'left') return Promise.resolve();
    Life.oneMeet(s, 'client');
    var pick = null, me = { x: 470 }, one = { x: 380, dir: 1 }, phone = { x: 430, y: 226, w: 22, h: 30 };
    var can = (s.photos || []).length > 0;
    Work.office();
    G.hero.x = me.x; G.hero.dir = -1; G.hero.visible = true; G.hero.pose = null;
    Engine.setScene({
      place: 'office',
      draw: function (c) {
        Work.drawOffice(c);
        View.shadow(c, one.x, 337, 18); View.person(c, G, one.x, 336, SH.v, one.dir, G.t, 'showPhone', 2.35);
        // 성훈 씨가 내민 휴대폰(배를 드러낸 회색 고양이)과 내 휴대폰(우리 고양이)
        if (!PixelArt.v7prop(c, 9, one.x + 30, 262, 20, 28)) Town.ph(c, one.x + 20, 234, 20, 28, '폰', '#b9c2c9');
        if (pick === 'show' && !PixelArt.v7prop(c, 8, phone.x + phone.w / 2, phone.y + phone.h, phone.w, phone.h)) Town.ph(c, phone.x, phone.y, phone.w, phone.h, '폰', '#e8d6b8');
      },
      hot: function () { return []; }
    });
    var end = O().end(s, !!(res && res.signed));
    return Engine.fade(0, .3).then(function () { return say(can ? end.slice(0, -1) : end); }).then(function () {
      if (!can) return say(O().noShow);
      return UI.choose(end[end.length - 1], O().pick(s)).then(function (k) {
        if (k !== 0) return say(O().noShow.slice(1)); // 내 대답은 방금 고른 줄이다
        pick = 'show'; UI.sfx('tap');
        Life.oneMeet(s, 'show');
        return say(O().show(s)).then(function () { Town.heartPuff(one.x, 200); return Engine.sleep(.5); });
      });
    }).then(function () { return Engine.fade(1, .3); });
  }

  // ---------- 동물병원에 다녀온 날 ----------
  async function vetText() {
    var s = S(); if (!done(s, 'vet') || s.seen.oneVetText) return;
    s.seen.oneVetText = true;
    var m = O().vetText(s), t = Town.phoneTime();
    await Engine.sleep(.6);
    var k = await Phone.wait({ from: name(s), time: t.label, body: m.body, replies: m.replies, optional: true }, t.clock);
    if (k != null && (s.photos || []).length && !(s.sent || []).some(function (e) { return e.who === 'one'; })) await say(O().vetAfter);
  }

  // 낮(상담을 미루고)이나 저녁에 다녀왔으면 바로 보내지 않고, 집에서 시간이 좀 지난 뒤나 자러 갈 때 온다
  function vetLater() { var s = S(); if (done(s, 'vet') && !s.seen.oneVetText) s.seen.oneVetAt = s.minute + 100; }
  async function beforeBed() { var s = S(); if (s.seen.oneVetAt && !s.seen.oneVetText) await vetText(); }

  // ---------- 약속 ----------
  var APPT = {
    park: { invite: function () { return O().parkText; }, yes: function () { return O().parkYes; }, no: function () { return O().parkNo; }, day: 14, at: function () { return Life.DATE.park; }, place: 'park', go: function () { return O().parkGo; }, missed: function () { return O().missed; } },
    date: { invite: function () { return O().dateText; }, yes: function () { return O().dateYes; }, no: function () { return O().dateNo; }, day: 20, at: function () { return Life.DATE.movie; }, place: 'cinema', go: function () { return O().dateGo; }, missed: function () { return O().dateMissed; } },
    visit: { invite: function (s) { return O().visitText(s); }, yes: function () { return O().visitYes; }, no: function () { return O().visitNo; }, day: 23, at: function () { return Life.DATE.visit; }, place: 'home' }
  };
  // 언제 묻는지: 공원은 그날 아침, 영화는 4/30(목) 저녁, 집에 오는 건 5/3(일) 낮
  var ASK_ON = { park: 14, date: 18, visit: 21 };
  function canAsk(s, key) {
    if (s.day !== ASK_ON[key] || s.seen['oneAsk:' + key]) return false;
    if (key === 'park') return done(s, 'vet') && Life.oneBond(s) >= 1;
    if (key === 'date') return done(s, 'park');
    if (key === 'visit') return done(s, 'date');
    return false;
  }
  async function invite(key) {
    var s = S(), A = APPT[key]; if (!canAsk(s, key)) return;
    s.seen['oneAsk:' + key] = true;
    var m = A.invite(s), t = Town.phoneTime();
    var k = await Phone.wait({ from: name(s), time: t.label, body: m.body, replies: m.replies, optional: true }, t.clock);
    if (k === 0) Life.addAppt(s, key, A.day, A.at(), A.place);
    var back = k === 0 ? A.yes() : A.no();
    setTimeout(function () { Phone.drop({ from: name(s), time: Town.phoneTime(2).label, body: back }); }, 2200);
    if (key === 'date' && k === 0) { await Engine.sleep(3.4); await dressTempt(s); }
  }
  // 영화 약속을 잡은 저녁: 뭘 입고 가지. 쇼핑 앱이 원피스 화면으로 열린다. 사도 되고 닫아도 된다.
  // 어느 쪽이든 성훈 씨는 그날 고양이 털을 보고 웃는다 (Story.ONE.movie)
  async function dressTempt(s) {
    if (s.seen.dressTempt || Life.storeBlock(s, 'dress')) return;
    s.seen.dressTempt = true;
    await say(O().dressThink);
    var how = await Phone.shopItem('dress');
    await say(how === 'buy' ? O().dressBuy : O().dressSkip);
  }
  // 쉬는 날 아침 (깨어난 뒤): 그날 약속 / 묻는 문자
  async function weekendBeats() {
    var s = S();
    markPast(s);
    await invite('park');
    await invite('visit');
  }
  // 집에 돌아온 저녁: 아침에 병원에 다녀온 날의 문자, 영화 약속 문자
  async function homeBeats() {
    var s = S();
    markPast(s);
    if (done(s, 'vet') && s.vet && (s.vet.when === 'am' || s.vet.when === 'next')) await vetText();
    await invite('date');
  }
  // 지난 날의 약속은 지나간 대로 둔다
  function markPast(s) { (s.appts || []).forEach(function (a) { if (a.state === 'set' && a.day < s.day && APPT[a.key]) a.state = 'missed'; }); }

  // 지도: 약속한 날은 약속 시각 30분 뒤까지 그곳이 뜬다 (일찍 가서 기다려도 된다. 집에서 나설 때만)
  function routes(s, from) {
    if (from !== 'home' || s.phase !== 'weekend') return {};
    var a = (s.appts || []).filter(function (x) { return x.state === 'set' && x.day === s.day && s.minute <= x.at + 30 && APPT[x.key] && x.place !== 'home'; })[0];
    if (!a) return {};
    var o = {}; o[a.place] = a.place === 'park' ? 10 : 20; return o;
  }
  // 집에 있는 동안: 갈 시간이 되면 한마디, 지나 버리면 문자 / 집에 오는 약속은 그 시각에 벨이 울린다
  function tick() {
    var s = S(), h = H(); if (!s || h.pro || h.mode === 'night') return;
    if (G.place !== 'living' && G.place !== 'bedroom') return;
    // 낮이나 저녁에 병원에 다녀온 날: 한두 시간 지나서 문자가 온다
    if (s.seen.oneVetAt && !s.seen.oneVetText && s.minute >= s.seen.oneVetAt && !G.acting && !UI.busy() && !Phone.busy() && h.waiter && h.waiter.types.indexOf('town') >= 0) { Town.go('oneVet'); return; }
    if (s.phase !== 'weekend') return;
    (s.appts || []).forEach(function (a) {
      if (a.state !== 'set' || a.day !== s.day || !APPT[a.key]) return;
      if (a.place === 'home') {
        // 약속 시각부터 45분 안에 집에 있으면 벨이 울린다. 그 뒤에는 돌아가고 문자를 남긴다.
        if (s.minute > a.at + 45 && !VS.on && !UI.busy()) {
          a.state = 'missed';
          Phone.drop({ from: name(s), time: Town.phoneTime(-5).label, body: O().visitMissed });
          return;
        }
        if (s.minute >= a.at && !G.acting && !UI.busy() && !Phone.busy() && h.waiter && h.waiter.types.indexOf('town') >= 0 && !VS.on) {
          VS.late = s.minute > a.at + 15;
          Town.go('visit');
        }
        return;
      }
      var k = 'oneGo:' + a.key;
      if (s.minute >= a.at - 60 && s.minute <= a.at + 30 && !s.seen[k]) { s.seen[k] = true; Home.queueLine({ key: k, text: APPT[a.key].go()[0].text }); Town.outline(2); }
      if (s.minute > a.at + 30 && !UI.busy()) {
        a.state = 'missed';
        Phone.drop({ from: name(s), time: Town.phoneTime(-10).label, body: APPT[a.key].missed() });
      }
    });
  }

  // 약속보다 일찍 도착했다: 그 자리에서 기다리면 성훈 씨가 걸어 들어온다. 시계는 약속 시각으로 간다.
  function walkIn(p, to, sec) {
    return new Promise(function (resolve) { var x0 = p.x, t0 = G.t; p.pose = 'walk'; (function step() { var q = Math.min(1, (G.t - t0) / sec); p.x = x0 + (to - x0) * q; if (q < 1) setTimeout(step, 16); else { p.pose = null; resolve(); } }()); });
  }
  async function earlyWait(s, a, lines, one, to) {
    await say(lines);
    await Engine.fade(1, .5);
    s.minute = a.at - 5;
    await Engine.fade(0, .5);
    await walkIn(one, to, 1.4);
  }
  // ---------- 4/26(일) 공원 ----------
  async function park() {
    var s = S(), a = Life.appt(s, 'park'), D = Life.DATE, arrive = s.minute + 10, early = a.at - arrive >= 20;
    s.minute = early ? arrive : Math.max(arrive, a.at);
    var one = { x: early ? 700 : 330, y: 342, v: SH.v, dir: -1 };
    Town.stage({
      title: '동네 공원', place: 'park', img: 'bgPark', heroX: early ? 150 : 250, dir: 1, pose: early ? 'sit' : null, heroY: early ? BENCH_Y : null, bg: '#d7e3cc', floorFill: '#b9c7a6',
      boxes: [{ x: 0, y: 60, w: 640, h: 150, label: '나무 (연두색 잎)', fill: '#bcd2a9', bg: true }, { x: 470, y: 214, w: 110, h: 108, label: '편의점', fill: '#c9c6c0', bg: true }, { x: 120, y: 290, w: 150, h: 24, label: '벤치', fill: '#bdb7ad', bg: true }],
      people: [one]
    });
    await Engine.fade(0, .35);
    var talk = O().park(s); // 첫 줄은 공원 풍경
    if (early) {
      await earlyWait(s, a, talk.slice(0, 1).concat(O().parkEarly(s)), one, 330);
      await say(O().parkCame);
      G.hero.pose = null; G.hero.y = 342; G.hero.x = 250;
      talk = talk.slice(1);
    }
    s.minute = Math.max(s.minute, a.at);
    var r = Life.payAny(s, 'parkDrink', D.drink); UI.sfx(r.card ? 'tap' : 'spend');
    await say(talk);
    Life.oneMeet(s, 'park'); Town.heartPuff(one.x, 200);
    Life.apptDone(s, 'park');
    s.minute += 90;
    await Engine.sleep(.4);
    await Engine.fade(1, .35);
    await Town.backIn(120);
    // 연락처 이름을 고친다
    s.one.renamed = true;
    Phone.rename(O().contact, O().near);
    await say(O().rename);
  }

  // ---------- 5/2(토) 영화와 카페 ----------
  async function date() {
    var s = S(), a = Life.appt(s, 'date'), D = Life.DATE, arrive = s.minute + 20, early = a.at - arrive >= 20;
    s.minute = early ? arrive : Math.max(arrive, a.at);
    // 봄 원피스를 샀으면 입고 나간다 (집에 돌아오면 다시 후드티로 갈아입는다)
    if (s.owned && s.owned.dress) s.wearing = 'dress';
    var one = { x: early ? 700 : 330, y: 342, v: SH.v, dir: -1 };
    Town.stage({ title: '역 앞 영화관', place: 'cinema', img: 'bgCinema', heroX: early ? 220 : 250, dir: 1, bg: '#d4d0dc', boxes: [{ x: 60, y: 60, w: 520, h: 120, label: '상영관 입구', fill: '#bfb9c9', bg: true }], people: [one] });
    await Engine.fade(0, .35);
    if (early) { await earlyWait(s, a, O().movieEarly(s), one, 330); await say(O().movieCame); G.hero.x = 250; }
    s.minute = Math.max(s.minute, a.at);
    var mv = O().movie(s); if (early) mv[0] = { who: 'narr', text: O().movieTickets };
    await say(mv);
    s.minute += 120;
    await Engine.fade(1, .35);
    // 카페: 커피 두 잔과 케이크는 내가 산다
    var pick = null;
    var cafe = Town.stage({ title: '영화관 옆 카페', place: 'cinema', img: 'bgCafe', heroX: 230, dir: 1, pose: 'sit', heroY: 330, bg: '#e2d6c6',
      boxes: [{ x: 250, y: 270, w: 90, h: 22, label: '테이블', fill: '#cdb79a', bg: true }],
      // 원목 의자 두 개(28×30을 두 배로): 왼쪽은 오른쪽을 보고, 오른쪽은 뒤집는다. 배경 다음, 앉은 사람 앞에 그린다.
      draw: function (c) { var ch = PixelArt.v7img('v7Chair'); if (!ch || !PixelArt.v7img('bgCafe')) return; c.save(); c.imageSmoothingEnabled = false; c.drawImage(ch, 186, 276, 56, 60); c.translate(374 + 56, 276); c.scale(-1, 1); c.drawImage(ch, 0, 0, 56, 60); c.restore(); },
      people: [{ x: 370, y: 330, v: SH.v, dir: -1, pose: 'sit' }] });
    await Engine.fade(0, .35);
    var r = Life.payAny(s, 'dateCoffee', D.coffee); UI.sfx(r.card ? 'tap' : 'spend');
    await say(O().cafe(s));
    s.minute = Math.max(s.minute + 120, 1080);
    // 저녁까지 먹고 갈지, 들어갈지 대답으로 고른다
    var dinner = (await UI.choose(O().dinnerAsk[0], O().dinnerPick(s))) === 0;
    if (dinner) {
      var r2 = Life.payAny(s, 'dateDinner', D.dinner); UI.sfx(r2.card ? 'tap' : 'spend');
      await say(O().dinner(s));
      s.minute += 90;
    } else await say(O().goHome(s).slice(1)); // 내 대답은 방금 고른 줄이다
    s.minute += 20; // 지하철로 집까지
    Life.oneMeet(s, 'date'); Life.dateOut(s, dinner);
    Life.apptDone(s, 'date');
    await Engine.fade(1, .35);
    if (s.wearing === 'dress') s.wearing = 'hoodie';
    await Town.backIn(120);
  }

  // ---------- 5/5(화, 어린이날) 고양이를 보러 온다 ----------
  // 고양이는 소파 밑으로 숨는다. 성훈 씨 옆에 가만히 앉아 기다리면 나온다. 손을 뻗으면 더 깊이 들어간다.
  var VS = { on: false, x: 70, sat: false, t0: 0, peek: false, out: false, late: false, hint: false };
  var SOFA = { x: 380, y: 168, w: 162, h: 96 }, FLOOR = { x: 300, y: 270, w: 90, h: 70 }, GAP = { x: 430, y: 246, w: 100, h: 18 };
  function drawVisitor(c) {
    if (!VS.on || H().room !== 'living') return;
    View.shadow(c, VS.x, 335, 18);
    // 바닥에 책상다리로 앉고, 고양이가 나오면 손끝을 낮게 내민다
    View.person(c, G, VS.x, 334, SH.v, VS.dir || 1, G.t, VS.sit ? (VS.out ? 'reach' : 'floorSit') : VS.moving ? 'walk' : 'stand', 2.35);
    // 소파 밑에 납작 엎드린 고양이: 소파 아래 틈으로 보이는 만큼만 (나오기 전에는 꼬리 쪽만, 그다음에는 얼굴까지)
    if (VS.hidden && PixelArt.v7img('v7Cats')) {
      c.save(); c.beginPath(); c.rect(VS.peek ? GAP.x : GAP.x + 46, GAP.y, VS.peek ? GAP.w : GAP.w - 46, GAP.h); c.clip();
      View.v7cat(c, G, 3, VS.peek ? 470 : 500, GAP.y + GAP.h, -1, 1.6);
      c.restore(); return;
    }
    if (VS.hidden) {
      // 소파 밑으로 보이는 꼬리 (나오기 전에는 코끝이)
      View.r(c, 470, 258, 16, 3, '#d89553'); View.r(c, 484, 255, 4, 4, '#d89553');
      if (VS.peek) { View.r(c, 452, 254, 6, 4, '#e7b48a'); View.r(c, 450, 255, 2, 2, '#3a2a2a'); }
    }
  }
  async function visit() {
    var s = S(), h = H(), k = G.cat, V2 = O().visit, a = Life.appt(s, 'visit');
    Arc.stopMoment();
    VS.on = false; VS.sat = false; VS.peek = false; VS.out = false; VS.hidden = false; VS.hint = false; VS.sit = false;
    h.closeUp = null;
    var none = function () { return []; }; h.arcHot = none; // 손님이 있는 동안 집 안의 다른 곳은 누르지 않는다
    try { await visitRun(s, h, k, V2, a); } finally { if (h.arcHot === none) h.arcHot = null; if (h.catAct === 'gone') h.catAct = null; }
  }
  async function visitRun(s, h, k, V2, a) {
    // 화면이 어두워진 사이 빗자루와 대걸레를 치워 둔다 (손님이 앉을 자리라서. 돌아가면 다시 꺼낸다)
    await Engine.fade(1, .25); h.tidy = s.day;
    if (h.room !== 'living') Home.enter('living', { mode: h.mode, heroX: 200 });
    await Engine.fade(0, .25);
    UI.sfx('knock');
    await say(V2.bell);
    await Engine.walkTo(140); G.hero.dir = -1;
    h.entranceOpen = 1; UI.sfx('door');
    VS.on = true; VS.x = 70; VS.dir = 1;
    await Engine.sleep(.3);
    if (VS.late) await say(V2.late);
    await say(V2.enter(s));
    // 고양이는 소파 밑으로
    if (!s.hidden) {
      h.catAct = 'still'; k.visible = true; k.room = 'living'; k.pose = 'walk';
      await Engine.catTo(470, { y: 336 });
    }
    h.catAct = 'gone'; k.visible = false; VS.hidden = true;
    h.entranceOpen = 0; UI.sfx('door');
    // 성훈 씨는 소파 앞 바닥에 앉는다
    await new Promise(function (resolve) { var x0 = VS.x, t0 = G.t; VS.moving = true; (function step() { var q = Math.min(1, (G.t - t0) / .9); VS.x = x0 + (400 - x0) * q; if (q < 1) setTimeout(step, 16); else { VS.moving = false; resolve(); } }()); });
    VS.sit = true; VS.dir = 1;
    await say(V2.wait(s));
    // 옆에 앉아 기다릴지, 손을 넣어 꺼낼지 대답으로 고른다. 꺼내려 하면 더 깊이 들어가고, 다시 고른다.
    for (;;) {
      var pick = await UI.choose(V2.under(s), V2.pick);
      if (pick === 0) break;
      await Engine.walkTo(470); G.hero.dir = 1; G.hero.pose = 'kneel';
      VS.peek = false;
      await say(V2.grab(s));
      G.hero.pose = null;
    }
    await Engine.walkTo(FLOOR.x + FLOOR.w / 2); G.hero.dir = 1; G.hero.pose = 'sit'; VS.sat = true;
    await Engine.sleep(2.2);
    VS.peek = true; await say(V2.peek(s));
    await Engine.sleep(2.2);
    // 한 발씩 다가와 성훈 씨 손끝에 코를 댄다
    VS.out = true; VS.hidden = false; h.catAct = 'still';
    k.visible = true; k.room = 'living'; k.x = 470; k.y = 300; k.pose = 'walk'; k.dir = -1;
    await Engine.catTo(430, { y: 300 });
    k.pose = 'sniff'; // 목을 길게 빼고 손끝 냄새를 맡는다 (v7-cats 4번 칸)
    Life.visitOk(s);
    await say(V2.sniff(s));
    Town.heartPuff(VS.x, 200);
    await say(V2.promise(s));
    Life.oneMeet(s, 'visit');
    if (a) Life.apptDone(s, 'visit');
    s.minute += 90;
    // 돌아간다
    G.hero.pose = null; VS.sit = false; VS.dir = -1;
    await new Promise(function (resolve) { var x0 = VS.x, t0 = G.t; VS.moving = true; (function step() { var q = Math.min(1, (G.t - t0) / 1); VS.x = x0 + (70 - x0) * q; if (q < 1) setTimeout(step, 16); else { VS.moving = false; resolve(); } }()); });
    h.entranceOpen = 1; UI.sfx('door'); await Engine.sleep(.3);
    VS.on = false; h.entranceOpen = 0; UI.sfx('door');
    k.pose = 'walk'; await Engine.catTo(150, { y: 336 }); k.pose = 'sit'; k.dir = -1;
    await say(V2.bye(s));
    await Engine.fade(1, .25); h.tidy = null; await Engine.fade(0, .25);
    h.catAct = null;
  }

  // ---------- 냉장고 달력 ----------
  var CAL = { park: '공원 산책 4시', date: '영화 2시 (성훈 씨)', visit: '성훈 씨 놀러 옴 3시' };
  function calRows(s) {
    return (s.appts || []).filter(function (a) { return a.state === 'set' && a.day >= s.day && CAL[a.key]; })
      .map(function (a) { return { date: Life.DAYS[a.day].date, text: CAL[a.key], red: a.day === s.day }; });
  }

  function init() {
    Home.hook('tick', tick);
    Home.hook('draw', { y: 334, f: drawVisitor });
    Home.hook('cal', calRows);
    Town.addRoutes(routes);
    Town.place('park', park);
    Town.place('cinema', date);
    Town.onRun('visit', visit);
    Town.onRun('oneVet', vetText);
  }
  if (typeof document !== 'undefined') init();

  return { consultEnd: consultEnd, vetText: vetText, vetLater: vetLater, beforeBed: beforeBed, weekendBeats: weekendBeats, homeBeats: homeBeats, invite: invite, park: park, date: date, visit: visit, calRows: calRows, VS: VS, APPT: APPT };
}());
