/* Chat du live (Supabase Realtime broadcast, gratuit). Messages non conserves: ceux qui arrivent apres ne voient pas l'historique. */
(function () {
  var URL_ = "https://yascqopdkfglhslbnbmw.supabase.co", KEY = "sb_publishable_m2IiCyaE3hcW77y4ZNZOew_OwkZESAI";
  var q = new URLSearchParams(location.search), rs = (q.get("room") || "").replace(/[^a-z0-9]/gi, "").slice(0, 12);
  var CH = "zz-chat-7k3q9x2m" + (rs ? "-" + rs : ""), MAXLEN = 200, MAXNAME = 20, GAP = 3000, KEEP = 60;
  var st = document.createElement("style");
  st.textContent = "#zchat{width:min(96vw,860px);margin:12px auto 70px;font-family:Arial,Helvetica,sans-serif;background:#fff;border:2px solid #111;box-sizing:border-box;position:relative;z-index:1}" +
    "#zlog{height:170px;overflow-y:auto;padding:8px 10px;font-size:15px;line-height:1.35;color:#111;word-wrap:break-word}" +
    "#zlog div{margin:0 0 4px}#zlog b{color:#ff3d0a}#zlog .sys{color:#777}" +
    "#zform{display:flex;border-top:2px solid #111}" +
    "#zform input{font:16px Arial,Helvetica,sans-serif;border:0;border-radius:0;padding:10px;min-width:0;outline:none;background:#fff;color:#111}" +
    "#zname{width:28%;border-right:2px solid #111!important}#ztext{flex:1}" +
    "#zform button{font:700 14px Arial,Helvetica,sans-serif;background:#000;color:#fff;border:0;border-radius:0;padding:0 16px;cursor:pointer}" +
    "#zform button:disabled{background:#777}#zlog .mod{float:right;margin-left:8px}#zlog .mod a{font-size:12px;color:#fff;background:#000;padding:1px 6px;margin-left:3px;cursor:pointer}#ztools{display:none;border-bottom:2px solid #111;padding:6px 10px;font-size:13px}#ztools a{background:#000;color:#fff;padding:3px 8px;cursor:pointer;margin-right:6px}";
  document.head.appendChild(st);
  var box = document.createElement("div"); box.id = "zchat";
  box.innerHTML = '<div id="ztools"><a id="zclear">Tout effacer</a><a id="zunblock">Debloquer tous</a></div><div id="zlog"></div><form id="zform" autocomplete="off"><input id="zname" maxlength="' + MAXNAME + '" placeholder="Pseudo"><input id="ztext" maxlength="' + MAXLEN + '" placeholder="Message"><button id="zgo" type="submit">OK</button></form>';
  (document.querySelector(".wrap") || document.body).appendChild(box);
  if (!window.ZZ_CHAT_HOST && q.get("chat") !== "1") box.style.display = "none"; /* chat texte desactive cote spectateurs (remplace par des GIFs); ?chat=1 pour le reactiver */
  var log = document.getElementById("zlog"), nm = document.getElementById("zname"), tx = document.getElementById("ztext"), go = document.getElementById("zgo");
  try { nm.value = localStorage.getItem("zzName") || ""; } catch (e) {}
  function clean(s, n) { return String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/\s+/g, " ").trim().slice(0, n); }
  var HOST = !!window.ZZ_CHAT_HOST, byId = {}, bi = {}, bn = {};
  function lc(n) { return String(n).toLowerCase(); }
  try { var sv = JSON.parse(localStorage.getItem("zzBlocks") || "null"); if (HOST && sv) { (sv.i || []).forEach(function (x) { bi[x] = 1; }); (sv.n || []).forEach(function (x) { bn[x] = 1; }); } } catch (e) {}
  if (HOST) document.getElementById("ztools").style.display = "block";
  function blocked(i, n) { return !!(bi[i] || bn[lc(n)]); }
  function add(n, t, sys, k, sid) {
    var atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
    var d = document.createElement("div");
    if (sys) { d.className = "sys"; d.textContent = t; } else {
      d.setAttribute("data-i", sid || ""); d.setAttribute("data-n", lc(n));
      if (HOST) { var md = document.createElement("span"); md.className = "mod"; var x = document.createElement("a"); x.textContent = "x"; x.title = "Supprimer"; x.onclick = function () { mod({ a: "del", k: k }); remove(k); };
        var bl = document.createElement("a"); bl.textContent = "bloquer"; bl.onclick = function () { bi[sid] = 1; bn[lc(n)] = 1; saveBlocks(); sendBlocks(); applyBlocks(); }; md.appendChild(x); md.appendChild(bl); d.appendChild(md); }
      var b = document.createElement("b"); b.textContent = n + " "; d.appendChild(b); d.appendChild(document.createTextNode(t)); if (k) byId[k] = d; }
    log.appendChild(d); while (log.children.length > KEEP) log.removeChild(log.firstChild);
    if (atBottom) log.scrollTop = log.scrollHeight;
  }
  function remove(k) { var e = byId[k]; if (e && e.parentNode) e.parentNode.removeChild(e); delete byId[k]; }
  function applyBlocks() { Array.prototype.slice.call(log.children).forEach(function (e) { if (e.className !== "sys" && blocked(e.getAttribute("data-i"), e.getAttribute("data-n"))) e.parentNode.removeChild(e); }); }
  function saveBlocks() { try { localStorage.setItem("zzBlocks", JSON.stringify({ i: Object.keys(bi), n: Object.keys(bn) })); } catch (e) {} }
  function mod(m) {
    if (!HOST || !ch) return; m.ts = Date.now();
    var txt = "zz-mod:" + m.a + ":" + (m.k || "") + ":" + (m.l ? JSON.stringify(m.l) : "") + ":" + m.ts;
    Promise.resolve(window.ZZ_SIGN ? window.ZZ_SIGN(txt) : "").then(function (sig) { m.sig = sig || ""; ch.send({ type: "broadcast", event: "mod", payload: m }); });
  }
  function sendBlocks() { mod({ a: "blocks", l: { i: Object.keys(bi), n: Object.keys(bn) } }); }
  function onMod(p) {
    if (!p || typeof p.a !== "string" || typeof p.ts !== "number" || Math.abs(Date.now() - p.ts) > 120000) return;
    var txt = "zz-mod:" + p.a + ":" + (p.k || "") + ":" + (p.l ? JSON.stringify(p.l) : "") + ":" + p.ts;
    var ok = (typeof ZZ_KEYS === "undefined" || !ZZ_KEYS) ? Promise.resolve(true) : (window.ZZAuth ? ZZAuth.verify(ZZ_KEYS, txt, String(p.sig || "")) : Promise.resolve(false));
    ok.then(function (good) {
      if (!good || HOST) return;
      if (p.a === "del" && typeof p.k === "string") remove(p.k);
      else if (p.a === "clear") { log.innerHTML = ""; byId = {}; }
      else if (p.a === "blocks" && p.l) { bi = {}; bn = {}; (p.l.i || []).slice(0, 500).forEach(function (x) { bi[String(x).slice(0, 20)] = 1; }); (p.l.n || []).slice(0, 500).forEach(function (x) { bn[lc(String(x).slice(0, 20))] = 1; }); applyBlocks(); }
    });
  }
  var me = Math.random().toString(36).slice(2, 10), seen = {}, ch = null, last = 0;
  function connect() {
    if (!window.supabase) { add("", "Chat indisponible.", true); return; }
    var sb = window.supabase.createClient(URL_, KEY, { realtime: { params: { eventsPerSecond: 5 } } });
    ch = sb.channel(CH, { config: { broadcast: { self: false } } });
    ch.on("broadcast", { event: "msg" }, function (m) {
      var p = m && m.payload; if (!p || typeof p.i !== "string" || typeof p.k !== "string") return;
      var now = Date.now(); if (seen[p.i] && now - seen[p.i] < 1500) return; seen[p.i] = now;
      var n = clean(p.n, MAXNAME), t = clean(p.t, MAXLEN); if (!n || !t || blocked(p.i, n)) return; add(n, t, false, p.k.slice(0, 24), p.i.slice(0, 20));
    });
    ch.on("broadcast", { event: "mod" }, function (m) { onMod(m && m.payload); });
    ch.subscribe(function (s) { if (s === "SUBSCRIBED") { add("", "Chat connecte.", true); if (HOST) setTimeout(sendBlocks, 800); } });
    if (HOST) setInterval(sendBlocks, 20000);
  }
  document.getElementById("zclear").onclick = function () { if (confirm("Tout effacer le chat pour tout le monde ?")) { log.innerHTML = ""; byId = {}; mod({ a: "clear" }); } };
  document.getElementById("zunblock").onclick = function () { bi = {}; bn = {}; saveBlocks(); sendBlocks(); };
  document.getElementById("zform").onsubmit = function (e) {
    e.preventDefault();
    var n = clean(nm.value, MAXNAME), t = clean(tx.value, MAXLEN);
    if (!n) { nm.focus(); return; } if (!t || !ch) return;
    var now = Date.now(); if (!HOST && now - last < GAP) { add("", "Doucement, un message toutes les " + (GAP / 1000) + " s.", true); return; }
    last = now; try { localStorage.setItem("zzName", n); } catch (x) {}
    var k = me + now.toString(36); ch.send({ type: "broadcast", event: "msg", payload: { i: me, k: k, n: n, t: t } }); add(n, t, false, k, me); tx.value = "";
    if (!HOST) { go.disabled = true; setTimeout(function () { go.disabled = false; }, GAP); }
  };
  connect();
})();
