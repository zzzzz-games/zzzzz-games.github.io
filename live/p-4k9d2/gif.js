/* GIFs volants (Giphy, filtre familial rating=g). Aucun upload, aucun HTML: seul un identifiant Giphy alphanumerique circule; l'image est toujours chargee depuis media.giphy.com. Canal Supabase Realtime separe du chat. */
(function () {
  var URL_ = "https://yascqopdkfglhslbnbmw.supabase.co", KEY = "sb_publishable_m2IiCyaE3hcW77y4ZNZOew_OwkZESAI";
  var q = new URLSearchParams(location.search), rs = (q.get("room") || "").replace(/[^a-z0-9]/gi, "").slice(0, 12);
  var CH = "zz-gif-7k3q9x2m" + (rs ? "-" + rs : ""), HOST = !!window.ZZ_CHAT_HOST;
  var GKEY = (typeof ZZ_GIPHY !== "undefined" && ZZ_GIPHY) ? String(ZZ_GIPHY).replace(/[^A-Za-z0-9]/g, "") : "";
  var SIZE = 52, GAP = 8000, MAXS = window.innerWidth < 700 ? 7 : 12, LIFE = [25000, 40000];
  var ID_RE = /^[A-Za-z0-9]{5,32}$/;
  if (!HOST && q.get("gif") === "0") return;
  var me; try { me = localStorage.getItem("zzVid"); if (!me) { me = Math.random().toString(36).slice(2, 12); localStorage.setItem("zzVid", me); } } catch (e) { me = Math.random().toString(36).slice(2, 12); }
  var ch = null, approve = false, gotState = false, bi = {}, sprites = {}, order = [], seen = {}, lastSend = 0, pend = {}, T0 = Date.now();
  try { var sv = JSON.parse(localStorage.getItem("zzGBlocks") || "null"); if (HOST && sv) (sv.i || []).forEach(function (x) { bi[x] = 1; }); } catch (e) {}
  function sid(x) { return String(x == null ? "" : x).replace(/[^A-Za-z0-9]/g, "").slice(0, 20); }
  function saveBlocks() { try { localStorage.setItem("zzGBlocks", JSON.stringify({ i: Object.keys(bi) })); } catch (e) {} }

  /* ---------- sprites (spectateurs): moteur local deterministe (meme depart pour tous, coordonnees normalisees). Le proprietaire d'un GIF peut l'attraper, le lancer, le faire danser; ses positions sont partagees (throttle ~9/s) pour que les autres le voient bouger. ---------- */
  var layer = null, raf = 0, lastT = 0, held = null, noClickUntil = 0, lastGp = 0, crowd = false, pcount = 0;
  function mkLayer() {
    if (layer || HOST) return;
    layer = document.createElement("div"); layer.id = "gifly";
    layer.style.cssText = "position:fixed;inset:0;overflow:hidden;z-index:0;pointer-events:none";
    var b = document.getElementById("bands"); if (b && b.parentNode) b.parentNode.insertBefore(layer, b.nextSibling); else document.body.appendChild(layer);
    window.addEventListener("pointerdown", pdown, true); window.addEventListener("pointermove", pmove, true);
    window.addEventListener("pointerup", pup, true); window.addEventListener("pointercancel", pup, true);
    window.addEventListener("touchstart", function (e) { if (e.touches.length === 1 && hit(e.touches[0].clientX, e.touches[0].clientY, e.target)) e.preventDefault(); }, { capture: true, passive: false });
    window.addEventListener("click", function (e) { if (Date.now() < noClickUntil) { e.stopPropagation(); e.preventDefault(); } }, true);
  }
  function rng(str) { var h = 1779033703 ^ str.length; for (var i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } var a = h >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function killSprite(k) { var s = sprites[k]; if (!s) return; if (held === s) held = null; if (s.el.parentNode) s.el.parentNode.removeChild(s.el); delete sprites[k]; order = order.filter(function (x) { return x !== k; }); }
  var RM = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function spawn(k, g, owner) {
    if (HOST || !ID_RE.test(g) || sprites[k]) return; mkLayer();
    while (order.length >= MAXS) killSprite(order[0]);
    var el = document.createElement("img"); el.alt = ""; el.draggable = false; el.referrerPolicy = "no-referrer"; el.decoding = "async";
    el.style.cssText = "position:absolute;left:0;top:0;max-width:" + SIZE + "px;max-height:" + SIZE + "px;width:auto;height:auto;object-fit:contain;will-change:transform;pointer-events:none;user-select:none;-webkit-user-select:none;-webkit-user-drag:none";
    el.src = "https://media.giphy.com/media/" + g + "/100w.gif";
    var r = rng(k), e = Math.floor(r() * 4), sp = RM ? 0 : 35 + r() * 45, f = r(), u = e === 0 ? 0 : e === 1 ? 1 : f, v = e === 2 ? 0 : e === 3 ? 1 : f;
    if (RM) { u = .5; v = .5; }
    var tx = .5 + (r() - .5) * .66, ty = .5 + (r() - .5) * .66, ang = Math.atan2(ty - v, tx - u), du = Math.cos(ang) * sp / 800, dv = Math.sin(ang) * sp / 800;
    layer.appendChild(el);
    var o = { el: el, g: g, i: owner, mine: owner === sid(me), u: u, v: v, vu: du * 2, vv: dv * 2, du: du, dv: dv, rot: 0, vr: RM ? 0 : (r() - .5) * 50, dvr: RM ? 0 : (r() - .5) * 50, born: Date.now(), life: LIFE[0] + r() * (LIFE[1] - LIFE[0]), dance: 0, w: SIZE, h: SIZE, drag: false, rem: 0, tu: u, tv: v };
    el.onload = function () { o.w = el.offsetWidth || SIZE; o.h = el.offsetHeight || SIZE; };
    sprites[k] = o; order.push(k); if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function tick(t) {
    raf = 0; var ks = Object.keys(sprites); if (!ks.length) return;
    var dt = Math.min(0.05, (t - lastT) / 1000); lastT = t; if (dt < 0) dt = 0.016;
    var W = window.innerWidth, H = window.innerHeight, now = Date.now(), f = 1 - Math.exp(-0.8 * dt);
    ks.forEach(function (k) {
      var s = sprites[k], age = now - s.born; if (age > s.life) { killSprite(k); return; }
      var remote = s.rem && now - s.rem < 600;
      if (remote) { var lf = Math.min(1, dt * 16); s.u += (s.tu - s.u) * lf; s.v += (s.tv - s.v) * lf; s.rot += (s.vr) * dt; }
      else if (!s.drag) {
        s.u += s.vu * dt; s.v += s.vv * dt; s.rot += s.vr * dt;
        s.vu += (s.du - s.vu) * f; s.vv += (s.dv - s.vv) * f; s.vr += (s.dvr - s.vr) * f;
        if (s.u < 0) { s.u = 0; s.vu = Math.abs(s.vu) * .8; s.du = Math.abs(s.du); } else if (s.u > 1) { s.u = 1; s.vu = -Math.abs(s.vu) * .8; s.du = -Math.abs(s.du); }
        if (s.v < 0) { s.v = 0; s.vv = Math.abs(s.vv) * .8; s.dv = Math.abs(s.dv); } else if (s.v > 1) { s.v = 1; s.vv = -Math.abs(s.vv) * .8; s.dv = -Math.abs(s.dv); }
      }
      var x = s.u * Math.max(0, W - s.w), y = s.v * Math.max(0, H - s.h);
      var d = 0, sc = 1; if (s.dance > now) { var w = (s.dance - now) / 1000; d = 22 * Math.sin(w * 16); sc = 1 + .18 * Math.sin(w * 10); }
      if (s.drag || remote) { d += Math.max(-35, Math.min(35, s.vu * (W - s.w) * 0.02)); sc = Math.max(sc, 1.15); }
      s.el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) rotate(" + (s.rot + d).toFixed(1) + "deg) scale(" + sc.toFixed(2) + ")";
      s.el.style.opacity = age > s.life - 1500 ? Math.max(0, (s.life - age) / 1500).toFixed(2) : "1";
    });
    /* collisions entre GIFs: rebond elastique (masses egales), ignore les GIFs tenus ou pilotes a distance */
    var cols = [];
    ks.forEach(function (k) { var s = sprites[k]; if (!s || s.drag || (s.rem && now - s.rem < 600)) return; cols.push(k); });
    for (var ci = 0; ci < cols.length; ci++) for (var cj = ci + 1; cj < cols.length; cj++) {
      var a = sprites[cols[ci]], b = sprites[cols[cj]]; if (!a || !b) continue;
      var awA = Math.max(1, W - a.w), ahA = Math.max(1, H - a.h), awB = Math.max(1, W - b.w), ahB = Math.max(1, H - b.h);
      var ax = a.u * awA + a.w / 2, ay = a.v * ahA + a.h / 2, bx = b.u * awB + b.w / 2, by = b.v * ahB + b.h / 2;
      var dx = bx - ax, dy = by - ay, rs = (a.w + a.h + b.w + b.h) / 4 + 6;
      var d2 = dx * dx + dy * dy; if (d2 >= rs * rs || d2 < 1) continue;
      var d = Math.sqrt(d2), nx = dx / d, ny = dy / d, ov = (rs - d) / 2 + .5;
      a.u -= nx * ov / awA; a.v -= ny * ov / ahA; b.u += nx * ov / awB; b.v += ny * ov / ahB;
      var avx = a.vu * awA, avy = a.vv * ahA, bvx = b.vu * awB, bvy = b.vv * ahB;
      var an = avx * nx + avy * ny, bn = bvx * nx + bvy * ny;
      avx += (bn - an) * nx; avy += (bn - an) * ny; bvx += (an - bn) * nx; bvy += (an - bn) * ny;
      a.vu = avx / awA; a.vv = avy / ahA; b.vu = bvx / awB; b.vv = bvy / ahB;
      var mA = Math.hypot(a.vu, a.vv) || 1, dA = Math.hypot(a.du, a.dv) || .05; a.du = a.vu / mA * dA; a.dv = a.vv / mA * dA;
      var mB = Math.hypot(b.vu, b.vv) || 1, dB = Math.hypot(b.du, b.dv) || .05; b.du = b.vu / mB * dB; b.dv = b.vv / mB * dB;
      a.vr = Math.max(-300, Math.min(300, a.vr + 120)); b.vr = Math.max(-300, Math.min(300, b.vr - 120));
    }
    raf = requestAnimationFrame(tick);
  }
  function hit(px, py, target) {
    if (target && target.closest && target.closest("#gifp,#gifb,#tip,#vol,input,button,a")) return null;
    var W = window.innerWidth, H = window.innerHeight;
    for (var i = order.length - 1; i >= 0; i--) { var s = sprites[order[i]]; if (!s || !s.mine) continue; var x = s.u * (W - s.w), y = s.v * (H - s.h); if (px >= x - 14 && px <= x + s.w + 14 && py >= y - 14 && py <= y + s.h + 14) return s; }
    return null;
  }
  function keyOf(s) { for (var k in sprites) if (sprites[k] === s) return k; return ""; }
  function share(f, s) {
    if (!ch || crowd || !s.mine) return;
    ch.send({ type: "broadcast", event: "gp", payload: { i: sid(me), k: keyOf(s), f: f, u: +s.u.toFixed(4), v: +s.v.toFixed(4), a: +s.vu.toFixed(4), b: +s.vv.toFixed(4) } });
  }
  function onGp(p) {
    if (HOST || !p || typeof p.k !== "string") return; var s = sprites[sid(p.k)]; if (!s || s.mine || s.i !== sid(p.i)) return;
    var n = function (x, lo, hi) { x = +x; return isFinite(x) ? Math.max(lo, Math.min(hi, x)) : 0; };
    var u = n(p.u, 0, 1), v = n(p.v, 0, 1), now = Date.now();
    s.born = Math.max(s.born, now - Math.max(0, s.life - 12000));
    if (p.f === 0) { s.tu = u; s.tv = v; s.rem = now; }
    else if (p.f === 1) { s.u = u; s.v = v; s.vu = n(p.a, -2.5, 2.5); s.vv = n(p.b, -2.5, 2.5); var m = Math.hypot(s.vu, s.vv) || 1, d0 = Math.hypot(s.du, s.dv) || .05; s.du = s.vu / m * d0; s.dv = s.vv / m * d0; s.rem = 0; }
    else if (p.f === 2) { s.dance = now + 1800; }
  }
  function pdown(e) {
    if (held) return; var s = hit(e.clientX, e.clientY, e.target); if (!s) return;
    e.preventDefault(); e.stopPropagation();
    var W = window.innerWidth, H = window.innerHeight;
    held = s; s.drag = true; s.pid = e.pointerId; s.ox = e.clientX - s.u * (W - s.w); s.oy = e.clientY - s.v * (H - s.h); s.lx = e.clientX; s.ly = e.clientY; s.lt = performance.now(); s.t0 = s.lt; s.moved = 0; s.vu = 0; s.vv = 0;
    s.born = Math.max(s.born, Date.now() - Math.max(0, s.life - 12000));
    try { e.target.setPointerCapture && e.target.setPointerCapture(e.pointerId); } catch (x) {}
    share(0, s);
  }
  function pmove(e) {
    var s = held; if (!s || e.pointerId !== s.pid) return; e.preventDefault();
    var W = window.innerWidth, H = window.innerHeight, nt = performance.now(), dt = Math.max(.008, (nt - s.lt) / 1000), aw = Math.max(1, W - s.w), ah = Math.max(1, H - s.h);
    var nu = Math.max(0, Math.min(1, (e.clientX - s.ox) / aw)), nv = Math.max(0, Math.min(1, (e.clientY - s.oy) / ah));
    s.vu = s.vu * .6 + ((nu - s.u) / dt) * .4; s.vv = s.vv * .6 + ((nv - s.v) / dt) * .4; s.moved += Math.abs(e.clientX - s.lx) + Math.abs(e.clientY - s.ly);
    s.u = nu; s.v = nv; s.lx = e.clientX; s.ly = e.clientY; s.lt = nt; s.vr = Math.max(-300, Math.min(300, s.vu * aw * .15));
    var now = Date.now(); if (now - lastGp > 110) { lastGp = now; share(0, s); }
  }
  function pup(e) {
    var s = held; if (!s || e.pointerId !== s.pid) return; held = null; s.drag = false;
    var W = window.innerWidth, H = window.innerHeight, spx = Math.hypot(s.vu * (W - s.w), s.vv * (H - s.h)), c = 1600; if (spx > c) { s.vu *= c / spx; s.vv *= c / spx; }
    if (performance.now() - s.lt > 120) { s.vu = 0; s.vv = 0; }
    if (s.moved < 8 && performance.now() - s.t0 < 350) { s.dance = Date.now() + 1800; share(2, s); }
    var m = Math.hypot(s.vu, s.vv) || 1, d0 = Math.hypot(s.du, s.dv) || .05; s.du = s.vu / m * d0; s.dv = s.vv / m * d0;
    share(1, s); noClickUntil = Date.now() + 350;
  }

  function gapNow() { return pcount > 60 ? Math.min(60000, GAP * pcount / 60) : GAP; }
  var cntEl = null, cntT = 0;
  function updCount() {
    if (HOST || !ch) return; var n = 0; try { n = Object.keys(ch.presenceState()).length; } catch (e) {}
    pcount = n; crowd = n > 40;
    if (cntT) return; cntT = setTimeout(function () { cntT = 0; if (cntEl && pcount > 0) { cntEl.lastChild.textContent = String(pcount); cntEl.style.display = "flex"; } }, 600);
  }
  function buildCounter() {
    var who = document.getElementById("who"); if (!who) return;
    var st = document.createElement("style");
    st.textContent = "#eye{display:none;margin-left:auto;align-items:center;gap:6px;color:#fff;font:700 15px Arial,Helvetica,sans-serif;letter-spacing:.5px}#eye svg{width:18px;height:18px;fill:#fff}@media(max-width:700px){#eye{font-size:13px}#eye svg{width:16px;height:16px}}";
    document.head.appendChild(st);
    cntEl = document.createElement("div"); cntEl.id = "eye"; cntEl.setAttribute("aria-label", "Spectateurs");
    cntEl.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 5C6.5 5 2.7 9.2 1.3 12c1.4 2.8 5.2 7 10.7 7s9.3-4.2 10.7-7C21.3 9.2 17.5 5 12 5zm0 11.5A4.5 4.5 0 1 1 12 7.5a4.5 4.5 0 0 1 0 9zm0-7A2.5 2.5 0 1 0 12 14.5 2.5 2.5 0 0 0 12 9.5z"/></svg><span>1</span>';
    who.appendChild(cntEl);
  }

  /* ---------- reseau ---------- */
  function txtOf(p) { return "zz-gmod:" + p.a + ":" + (p.k || "") + ":" + (p.l ? JSON.stringify(p.l) : "") + ":" + p.ts; }
  function mod(m) {
    if (!HOST || !ch) return; m.ts = Date.now();
    Promise.resolve(window.ZZ_SIGN ? window.ZZ_SIGN(txtOf(m)) : "").then(function (sig) { m.sig = sig || ""; ch.send({ type: "broadcast", event: "gmod", payload: m }); });
  }
  function sendState() { mod({ a: "state", l: { ap: approve ? 1 : 0, i: Object.keys(bi).slice(0, 500) } }); }
  function accept(p) { /* un GIF recu (ou approuve) */
    if (!HOST) { if (!blockedViewer(p.i)) spawn(p.k, p.g, p.i); }
  }
  function blockedViewer(i) { return !!bi[i]; }
  function onGif(p) {
    if (!p || typeof p.i !== "string" || typeof p.k !== "string" || typeof p.g !== "string" || !ID_RE.test(p.g)) return;
    var i = sid(p.i), k = sid(p.k), now = Date.now(); if (!i || !k) return;
    if (seen[i] && now - seen[i] < 5000) return; seen[i] = now; /* limite de debit cote reception aussi */
    if (bi[i]) return;
    var o = { i: i, k: k, g: p.g };
    if (HOST) { addHostItem(o, approve); return; }
    if (approve) return; if (!gotState && now - T0 < 0) return; accept(o);
  }
  function onMod(p) {
    if (!p || typeof p.a !== "string" || typeof p.ts !== "number" || Math.abs(Date.now() - p.ts) > 120000) return;
    var ok = (window.ZZAuth && typeof ZZ_KEYS !== "undefined" && ZZ_KEYS) ? ZZAuth.verify(ZZ_KEYS, txtOf(p), String(p.sig || "")) : Promise.resolve(false);
    ok.then(function (good) {
      if (!good || HOST) return;
      if (p.a === "del") { killSprite(sid(p.k)); }
      else if (p.a === "clear") { Object.keys(sprites).forEach(killSprite); }
      else if (p.a === "state" && p.l) { gotState = true; approve = !!p.l.ap; bi = {}; (p.l.i || []).slice(0, 500).forEach(function (x) { bi[sid(x)] = 1; }); Object.keys(sprites).forEach(function (k) { }); }
      else if (p.a === "ok" && p.l && typeof p.l.g === "string" && ID_RE.test(p.l.g)) { spawn(sid(p.k), p.l.g, sid(p.l.i)); }
    });
  }
  /* ---------- alertes diffuseur: TIP et nouveau GIF (son + bandeau discret) ---------- */
  var alertOn = true, lastTip = 0, tipSeen = {}, ac = null;
  try { alertOn = localStorage.getItem("zzGAlert") !== "0"; } catch (e) {}
  function beep() {
    if (!HOST || !alertOn) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume();
      var o = ac.createOscillator(), g = ac.createGain(); o.type = "square"; o.frequency.value = 880;
      g.gain.setValueAtTime(0.06, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.25);
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.26);
    } catch (e) {}
  }
  var toastT = 0;
  function toast(t) {
    if (!HOST) return;
    var d = document.getElementById("gtoast");
    if (!d) { d = document.createElement("div"); d.id = "gtoast"; d.style.cssText = "position:fixed;top:10px;right:10px;z-index:99;background:#000;color:#fff;font:700 14px Arial,Helvetica,sans-serif;padding:10px 16px;border:2px solid #ff3d0a;display:none;max-width:70vw"; document.body.appendChild(d); }
    d.textContent = t; d.style.display = "block"; clearTimeout(toastT); toastT = setTimeout(function () { d.style.display = "none"; }, 4000);
  }
  function onTip(p) {
    if (!HOST || !p || typeof p.i !== "string") return;
    var i = sid(p.i), now = Date.now(); if (!i) return;
    if (tipSeen[i] && now - tipSeen[i] < 60000) return; tipSeen[i] = now; /* 1 alerte TIP / spectateur / minute */
    toast("TIP ! Un spectateur ouvre la page don"); beep();
  }
  function sendTip() {
    var now = Date.now(); if (now - lastTip < 60000 || !ch) return; lastTip = now;
    try { ch.send({ type: "broadcast", event: "tip", payload: { i: sid(me) } }); } catch (e) {}
  }

  function connect() {
    if (!window.supabase) return;
    var sb = window.supabase.createClient(URL_, KEY, { realtime: { params: { eventsPerSecond: 12 } } });
    ch = sb.channel(CH, { config: { broadcast: { self: false }, presence: { key: sid(me) + Math.random().toString(36).slice(2, 6) } } });
    ch.on("broadcast", { event: "gif" }, function (m) { onGif(m && m.payload); });
    ch.on("broadcast", { event: "gmod" }, function (m) { onMod(m && m.payload); });
    ch.on("broadcast", { event: "gp" }, function (m) { onGp(m && m.payload); });
    ch.on("broadcast", { event: "tip" }, function (m) { onTip(m && m.payload); });
    ch.on("presence", { event: "sync" }, updCount);
    ch.subscribe(function (s) { if (s === "SUBSCRIBED") { if (HOST) setTimeout(sendState, 800); else try { ch.track({ t: Date.now() }); } catch (e) {} } });
    if (HOST) setInterval(sendState, 10000);
  }

  /* ---------- selecteur (spectateurs) ---------- */
  var cache = {};
  function api(path, params) {
    var u = "https://api.giphy.com/v1/gifs/" + path + "?api_key=" + encodeURIComponent(GKEY) + "&rating=g&limit=24&bundle=messaging_non_clips" + params;
    if (cache[u] && Date.now() - cache[u].t < 300000) return Promise.resolve(cache[u].d);
    return fetch(u).then(function (r) { if (!r.ok) throw new Error("http"); return r.json(); }).then(function (j) {
      var out = (j.data || []).filter(function (x) { return x && ID_RE.test(String(x.id)) && (!x.rating || x.rating === "g"); }).map(function (x) { return String(x.id); });
      cache[u] = { t: Date.now(), d: out }; return out;
    });
  }
  function buildPicker() {
    var st = document.createElement("style");
    st.textContent = "#gifb{position:fixed;left:78px;bottom:14px;z-index:6;background:#000;color:#fff;font:700 13px Arial,Helvetica,sans-serif;letter-spacing:1px;padding:9px 14px;border:0;border-radius:0;cursor:pointer}#gifb:hover{background:#ff3d0a}" +
      "#gifp{position:fixed;left:16px;bottom:58px;z-index:7;width:min(92vw,400px);height:min(62vh,400px);background:#fff;border:2px solid #111;box-sizing:border-box;display:none;flex-direction:column;font-family:Arial,Helvetica,sans-serif}" +
      "#gifp.o{display:flex}#gifq{display:flex;border-bottom:2px solid #111}#gifq input{flex:1;min-width:0;font:16px Arial,Helvetica,sans-serif;border:0;border-radius:0;padding:9px;outline:none;background:#fff;color:#111}" +
      "#gifq button{font:700 14px Arial,Helvetica,sans-serif;background:#000;color:#fff;border:0;border-radius:0;padding:0 12px;cursor:pointer}" +
      "#gifg{flex:1;overflow-y:auto;display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:6px;align-content:start}#gifg img{width:100%;aspect-ratio:1;object-fit:cover;cursor:pointer;background:#ddd;display:block}" +
      "#gifm{font:12px Arial,Helvetica,sans-serif;color:#555;padding:4px 8px;border-top:2px solid #111}";
    document.head.appendChild(st);
    var b = document.createElement("button"); b.id = "gifb"; b.type = "button"; b.textContent = "GIF";
    var p = document.createElement("div"); p.id = "gifp";
    p.innerHTML = '<form id="gifq" autocomplete="off"><input id="gift" maxlength="40" placeholder="Chercher un GIF"><button type="submit">OK</button><button type="button" id="gifx" aria-label="Fermer">X</button></form><div id="gifg"></div><div id="gifm">GIFs by GIPHY</div>';
    document.body.appendChild(b); document.body.appendChild(p);
    var grid = p.querySelector("#gifg"), msg = p.querySelector("#gifm"), inp = p.querySelector("#gift");
    function say(t) { msg.textContent = t || "GIFs by GIPHY"; }
    function show(ids) {
      grid.innerHTML = ""; if (!ids.length) { say("Aucun resultat"); return; } say();
      ids.forEach(function (id) { var im = document.createElement("img"); im.alt = ""; im.loading = "lazy"; im.referrerPolicy = "no-referrer"; im.src = "https://media.giphy.com/media/" + id + "/100w_s.gif"; im.onclick = function () { send(id); }; grid.appendChild(im); });
    }
    function load(term) { say("..."); (term ? api("search", "&lang=fr&q=" + encodeURIComponent(term)) : api("trending", "")).then(show).catch(function () { say("Indisponible, reessaie plus tard"); }); }
    function send(id) {
      var now = Date.now(), gap = gapNow(); if (now - lastSend < gap) { say("Doucement, 1 GIF toutes les " + Math.round(gap / 1000) + " s"); return; }
      if (!ch || !ID_RE.test(id)) { say("Connexion..."); return; }
      lastSend = now; var k = sid(me + now.toString(36));
      ch.send({ type: "broadcast", event: "gif", payload: { i: sid(me), k: k, g: id } });
      if (!approve) spawn(k, id, sid(me)); else say("Envoye, en attente de validation");
      if (!approve) p.classList.remove("o");
      b.disabled = true; setTimeout(function () { b.disabled = false; }, gap);
    }
    b.onclick = function () { if (p.classList.toggle("o") && !grid.children.length) load(""); };
    p.querySelector("#gifx").onclick = function () { p.classList.remove("o"); };
    p.querySelector("#gifq").onsubmit = function (e) { e.preventDefault(); load(inp.value.trim().slice(0, 40)); };
  }

  /* ---------- panneau moderation (host) ---------- */
  var hostBox, hostList;
  function buildHost() {
    var st = document.createElement("style");
    st.textContent = "#gifh{max-width:860px;margin:12px auto;border:2px solid #111;background:#fff;font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#111;box-sizing:border-box}#gifh .t{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 10px;border-bottom:2px solid #111}" +
      "#gifh a{background:#000;color:#fff;padding:3px 8px;cursor:pointer;font-size:13px}#gifh .l{display:flex;flex-wrap:wrap;gap:8px;padding:8px 10px;min-height:20px}#gifh .it{border:2px solid #111;width:96px;font-size:12px;text-align:center}#gifh .it img{width:92px;height:92px;object-fit:cover;display:block}#gifh .it.p{border-color:#ff3d0a}#gifh .it div{display:flex;gap:2px;justify-content:center;padding:2px}";
    document.head.appendChild(st);
    hostBox = document.createElement("div"); hostBox.id = "gifh";
    hostBox.innerHTML = '<div class="t"><b>GIFs</b><a id="gap">Approbation: NON</a><a id="gal">Alertes: ' + (alertOn ? "OUI" : "NON") + '</a><a id="gcl">Tout effacer</a><a id="gub">Debloquer tous</a></div><div class="l" id="gl"></div>';
    document.body.appendChild(hostBox); hostList = hostBox.querySelector("#gl");
    var ap = hostBox.querySelector("#gap");
    ap.onclick = function () { approve = !approve; ap.textContent = "Approbation: " + (approve ? "OUI" : "NON"); sendState(); };
    var al = hostBox.querySelector("#gal");
    al.onclick = function () { alertOn = !alertOn; al.textContent = "Alertes: " + (alertOn ? "OUI" : "NON"); try { localStorage.setItem("zzGAlert", alertOn ? "1" : "0"); } catch (e) {} };
    hostBox.querySelector("#gcl").onclick = function () { hostList.innerHTML = ""; mod({ a: "clear" }); };
    hostBox.querySelector("#gub").onclick = function () { bi = {}; saveBlocks(); sendState(); };
  }
  function addHostItem(o, pending) {
    if (!hostList) return;
    var d = document.createElement("span"); d.className = "it" + (pending ? " p" : "");
    var im = document.createElement("img"); im.alt = ""; im.referrerPolicy = "no-referrer"; im.src = "https://media.giphy.com/media/" + o.g + "/100w.gif"; d.appendChild(im);
    var row = document.createElement("div");
    function btn(t, f) { var a = document.createElement("a"); a.textContent = t; a.onclick = f; row.appendChild(a); return a; }
    function done() { if (d.parentNode) d.parentNode.removeChild(d); }
    if (pending) { btn("OK", function () { mod({ a: "ok", k: o.k, l: { g: o.g, i: o.i } }); d.className = "it"; row.removeChild(row.firstChild); row.firstChild.textContent = "x"; }); }
    btn("x", function () { mod({ a: "del", k: o.k }); done(); });
    btn("bloquer", function () { bi[o.i] = 1; saveBlocks(); sendState(); mod({ a: "del", k: o.k }); done(); });
    d.appendChild(row); hostList.insertBefore(d, hostList.firstChild); while (hostList.children.length > 30) hostList.removeChild(hostList.lastChild);
    toast(pending ? "GIF a valider" : "Nouveau GIF"); beep();
  }

  function init() {
    if (HOST) buildHost(); else { buildCounter(); if (GKEY) buildPicker(); var tip = document.getElementById("tip"); if (tip) tip.addEventListener("click", sendTip); }
    if (HOST || GKEY || true) connect();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
