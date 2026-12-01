/* GIFs volants (Giphy, filtre familial rating=g). Aucun upload, aucun HTML: seul un identifiant Giphy alphanumerique circule; l'image est toujours chargee depuis media.giphy.com. Canal Supabase Realtime separe du chat. */
(function () {
  var URL_ = "https://yascqopdkfglhslbnbmw.supabase.co", KEY = "sb_publishable_m2IiCyaE3hcW77y4ZNZOew_OwkZESAI";
  var q = new URLSearchParams(location.search), rs = (q.get("room") || "").replace(/[^a-z0-9]/gi, "").slice(0, 12);
  var CH = "zz-gif-7k3q9x2m" + (rs ? "-" + rs : ""), HOST = !!window.ZZ_CHAT_HOST;
  var GKEY = (typeof ZZ_GIPHY !== "undefined" && ZZ_GIPHY) ? String(ZZ_GIPHY).replace(/[^A-Za-z0-9]/g, "") : "";
  var SIZE = 46, GAP = 8000, MAXS = window.innerWidth < 700 ? 7 : 12, LIFE = [18000, 28000];
  var ID_RE = /^[A-Za-z0-9]{5,32}$/;
  if (!HOST && q.get("gif") === "0") return;
  var me; try { me = localStorage.getItem("zzVid"); if (!me) { me = Math.random().toString(36).slice(2, 12); localStorage.setItem("zzVid", me); } } catch (e) { me = Math.random().toString(36).slice(2, 12); }
  var ch = null, approve = false, gotState = false, bi = {}, sprites = {}, order = [], seen = {}, lastSend = 0, pend = {}, T0 = Date.now();
  try { var sv = JSON.parse(localStorage.getItem("zzGBlocks") || "null"); if (HOST && sv) (sv.i || []).forEach(function (x) { bi[x] = 1; }); } catch (e) {}
  function sid(x) { return String(x == null ? "" : x).replace(/[^A-Za-z0-9]/g, "").slice(0, 20); }
  function saveBlocks() { try { localStorage.setItem("zzGBlocks", JSON.stringify({ i: Object.keys(bi) })); } catch (e) {} }

  /* ---------- sprites (spectateurs): moteur local, chaque spectateur peut attraper, lancer et faire danser les GIFs (positions non partagees, pour la stabilite) ---------- */
  var layer = null, raf = 0, lastT = 0, held = null, noClickUntil = 0;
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
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function killSprite(k) { var s = sprites[k]; if (!s) return; if (held === s) held = null; if (s.el.parentNode) s.el.parentNode.removeChild(s.el); delete sprites[k]; order = order.filter(function (x) { return x !== k; }); }
  function spawn(k, g) {
    if (HOST || !ID_RE.test(g) || sprites[k]) return; mkLayer();
    while (order.length >= MAXS) killSprite(order[0]);
    var el = document.createElement("img"); el.alt = ""; el.draggable = false; el.referrerPolicy = "no-referrer"; el.decoding = "async";
    el.style.cssText = "position:absolute;left:0;top:0;max-width:" + SIZE + "px;max-height:" + SIZE + "px;width:auto;height:auto;object-fit:contain;will-change:transform;pointer-events:none;user-select:none;-webkit-user-select:none;-webkit-user-drag:none";
    el.src = "https://media.giphy.com/media/" + g + "/100w.gif";
    var W = window.innerWidth, H = window.innerHeight, s = Math.floor(Math.random() * 4), sp = rnd(35, 80), a = rnd(0, 6.283);
    var x = s === 0 ? -SIZE : s === 1 ? W : rnd(0, W - SIZE), y = s === 2 ? -SIZE : s === 3 ? H : rnd(0, H - SIZE);
    var ang = Math.atan2(H / 2 + rnd(-H / 3, H / 3) - y, W / 2 + rnd(-W / 3, W / 3) - x); /* part vers l'interieur, dans toutes les directions */
    var dx = Math.cos(ang) * sp, dy = Math.sin(ang) * sp;
    layer.appendChild(el);
    var o = { el: el, g: g, x: x, y: y, vx: dx * 2, vy: dy * 2, dx: dx, dy: dy, rot: rnd(-20, 20), vr: rnd(-25, 25), dvr: rnd(-25, 25), born: Date.now(), life: rnd(LIFE[0], LIFE[1]), dance: 0, w: SIZE, h: SIZE, drag: false };
    el.onload = function () { o.w = el.offsetWidth || SIZE; o.h = el.offsetHeight || SIZE; };
    sprites[k] = o; order.push(k); if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function tick(t) {
    raf = 0; var ks = Object.keys(sprites); if (!ks.length) return;
    var dt = Math.min(0.05, (t - lastT) / 1000); lastT = t; if (dt < 0) dt = 0.016;
    var W = window.innerWidth, H = window.innerHeight, now = Date.now(), f = 1 - Math.exp(-0.8 * dt);
    ks.forEach(function (k) {
      var s = sprites[k], age = now - s.born; if (age > s.life) { killSprite(k); return; }
      if (!s.drag) {
        s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.vr * dt;
        s.vx += (s.dx - s.vx) * f; s.vy += (s.dy - s.vy) * f; s.vr += (s.dvr - s.vr) * f;
        var mx = W - s.w, my = H - s.h;
        if (s.x < 0) { s.x = 0; s.vx = Math.abs(s.vx) * .8; s.dx = Math.abs(s.dx); } else if (s.x > mx) { s.x = mx; s.vx = -Math.abs(s.vx) * .8; s.dx = -Math.abs(s.dx); }
        if (s.y < 0) { s.y = 0; s.vy = Math.abs(s.vy) * .8; s.dy = Math.abs(s.dy); } else if (s.y > my) { s.y = my; s.vy = -Math.abs(s.vy) * .8; s.dy = -Math.abs(s.dy); }
      }
      var d = 0, sc = 1; if (s.dance > now) { var u = (s.dance - now) / 1000; d = 22 * Math.sin(u * 16); sc = 1 + .18 * Math.sin(u * 10); }
      if (s.drag) { d += Math.max(-35, Math.min(35, s.vx * 0.02)); sc = 1.15; }
      s.el.style.transform = "translate3d(" + s.x.toFixed(1) + "px," + s.y.toFixed(1) + "px,0) rotate(" + (s.rot + d).toFixed(1) + "deg) scale(" + sc.toFixed(2) + ")";
      s.el.style.opacity = age > s.life - 1500 ? Math.max(0, (s.life - age) / 1500).toFixed(2) : "1";
    });
    raf = requestAnimationFrame(tick);
  }
  function hit(px, py, target) {
    if (target && target.closest && target.closest("#gifp,#gifb,#tip,#vol,input,button,a")) return null;
    for (var i = order.length - 1; i >= 0; i--) { var s = sprites[order[i]]; if (s && px >= s.x - 12 && px <= s.x + s.w + 12 && py >= s.y - 12 && py <= s.y + s.h + 12) return s; }
    return null;
  }
  function pdown(e) {
    if (held) return; var s = hit(e.clientX, e.clientY, e.target); if (!s) return;
    e.preventDefault(); e.stopPropagation();
    held = s; s.drag = true; s.pid = e.pointerId; s.ox = e.clientX - s.x; s.oy = e.clientY - s.y; s.lx = e.clientX; s.ly = e.clientY; s.lt = performance.now(); s.t0 = s.lt; s.moved = 0; s.vx = 0; s.vy = 0; s.born = Math.max(s.born, Date.now() - Math.max(0, s.life - 12000) - 0); 
    try { e.target.setPointerCapture && e.target.setPointerCapture(e.pointerId); } catch (x) {}
  }
  function pmove(e) {
    var s = held; if (!s || e.pointerId !== s.pid) return; e.preventDefault();
    var W = window.innerWidth, H = window.innerHeight, nt = performance.now(), dt = Math.max(.008, (nt - s.lt) / 1000);
    var nx = Math.max(0, Math.min(W - s.w, e.clientX - s.ox)), ny = Math.max(0, Math.min(H - s.h, e.clientY - s.oy));
    s.vx = s.vx * .6 + ((nx - s.x) / dt) * .4; s.vy = s.vy * .6 + ((ny - s.y) / dt) * .4; s.moved += Math.abs(e.clientX - s.lx) + Math.abs(e.clientY - s.ly);
    s.x = nx; s.y = ny; s.lx = e.clientX; s.ly = e.clientY; s.lt = nt; s.vr = Math.max(-300, Math.min(300, s.vx * .15));
  }
  function pup(e) {
    var s = held; if (!s || e.pointerId !== s.pid) return; held = null; s.drag = false;
    var sp = Math.hypot(s.vx, s.vy), c = 1600; if (sp > c) { s.vx *= c / sp; s.vy *= c / sp; }
    if (performance.now() - s.lt > 120) { s.vx = 0; s.vy = 0; } /* il s'etait arrete avant de lacher */
    if (s.moved < 8 && performance.now() - s.t0 < 350) s.dance = Date.now() + 1800; /* tap = danse */
    var m = Math.hypot(s.vx, s.vy) || 1, d0 = Math.hypot(s.dx, s.dy) || 40; s.dx = s.vx / m * d0; s.dy = s.vy / m * d0;
    noClickUntil = Date.now() + 350;
  }

  /* ---------- reseau ---------- */
  function txtOf(p) { return "zz-gmod:" + p.a + ":" + (p.k || "") + ":" + (p.l ? JSON.stringify(p.l) : "") + ":" + p.ts; }
  function mod(m) {
    if (!HOST || !ch) return; m.ts = Date.now();
    Promise.resolve(window.ZZ_SIGN ? window.ZZ_SIGN(txtOf(m)) : "").then(function (sig) { m.sig = sig || ""; ch.send({ type: "broadcast", event: "gmod", payload: m }); });
  }
  function sendState() { mod({ a: "state", l: { ap: approve ? 1 : 0, i: Object.keys(bi).slice(0, 500) } }); }
  function accept(p) { /* un GIF recu (ou approuve) */
    if (!HOST) { if (!blockedViewer(p.i)) spawn(p.k, p.g); }
  }
  function blockedViewer(i) { return !!bi[i]; }
  function onGif(p) {
    if (!p || typeof p.i !== "string" || typeof p.k !== "string" || typeof p.g !== "string" || !ID_RE.test(p.g)) return;
    var i = sid(p.i), k = sid(p.k), now = Date.now(); if (!i || !k) return;
    if (seen[i] && now - seen[i] < GAP - 1500) return; seen[i] = now; /* limite de debit cote reception aussi */
    if (bi[i]) return;
    var o = { i: i, k: k, g: p.g };
    if (HOST) { addHostItem(o, approve); return; }
    if (approve) return; if (!gotState && now - T0 < 0) return; accept(o);
  }
  function onMod(p) {
    if (!p || typeof p.a !== "string" || typeof p.ts !== "number" || Math.abs(Date.now() - p.ts) > 120000) return;
    var ok = (typeof ZZ_KEYS === "undefined" || !ZZ_KEYS) ? Promise.resolve(true) : (window.ZZAuth ? ZZAuth.verify(ZZ_KEYS, txtOf(p), String(p.sig || "")) : Promise.resolve(false));
    ok.then(function (good) {
      if (!good || HOST) return;
      if (p.a === "del") { killSprite(sid(p.k)); }
      else if (p.a === "clear") { Object.keys(sprites).forEach(killSprite); }
      else if (p.a === "state" && p.l) { gotState = true; approve = !!p.l.ap; bi = {}; (p.l.i || []).slice(0, 500).forEach(function (x) { bi[sid(x)] = 1; }); Object.keys(sprites).forEach(function (k) { }); }
      else if (p.a === "ok" && p.l && typeof p.l.g === "string" && ID_RE.test(p.l.g)) { spawn(sid(p.k), p.l.g); }
    });
  }
  function connect() {
    if (!window.supabase) return;
    var sb = window.supabase.createClient(URL_, KEY, { realtime: { params: { eventsPerSecond: 5 } } });
    ch = sb.channel(CH, { config: { broadcast: { self: false } } });
    ch.on("broadcast", { event: "gif" }, function (m) { onGif(m && m.payload); });
    ch.on("broadcast", { event: "gmod" }, function (m) { onMod(m && m.payload); });
    ch.subscribe(function (s) { if (s === "SUBSCRIBED" && HOST) setTimeout(sendState, 800); });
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
      var now = Date.now(); if (now - lastSend < GAP) { say("Doucement, 1 GIF toutes les " + (GAP / 1000) + " s"); return; }
      if (!ch || !ID_RE.test(id)) { say("Connexion..."); return; }
      lastSend = now; var k = sid(me + now.toString(36));
      ch.send({ type: "broadcast", event: "gif", payload: { i: sid(me), k: k, g: id } });
      if (!approve) spawn(k, id); else say("Envoye, en attente de validation");
      if (!approve) p.classList.remove("o");
      b.disabled = true; setTimeout(function () { b.disabled = false; }, GAP);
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
    hostBox.innerHTML = '<div class="t"><b>GIFs</b><a id="gap">Approbation: NON</a><a id="gcl">Tout effacer</a><a id="gub">Debloquer tous</a></div><div class="l" id="gl"></div>';
    document.body.appendChild(hostBox); hostList = hostBox.querySelector("#gl");
    var ap = hostBox.querySelector("#gap");
    ap.onclick = function () { approve = !approve; ap.textContent = "Approbation: " + (approve ? "OUI" : "NON"); sendState(); };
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
    if (pending) { btn("OK", function () { mod({ a: "ok", k: o.k, l: { g: o.g } }); d.className = "it"; row.removeChild(row.firstChild); row.firstChild.textContent = "x"; }); }
    btn("x", function () { mod({ a: "del", k: o.k }); done(); });
    btn("bloquer", function () { bi[o.i] = 1; saveBlocks(); sendState(); mod({ a: "del", k: o.k }); done(); });
    d.appendChild(row); hostList.insertBefore(d, hostList.firstChild); while (hostList.children.length > 30) hostList.removeChild(hostList.lastChild);
  }

  function init() {
    if (HOST) buildHost(); else if (GKEY) buildPicker();
    if (HOST || GKEY || true) connect();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
