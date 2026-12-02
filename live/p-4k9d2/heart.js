/* Coeurs (viewer uniquement). Chaque tap envoie un coeur sur le canal Supabase de la room; tous les viewers le voient flotter sur la video. Compteur total convergeant (chaque coeur porte le total connu de l'envoyeur; on garde le max). Remise a zero a chaque nouveau live. Anti-spam: 1 tap / 500 ms. Aucun service externe hors Supabase deja utilise. */
(function () {
  var URL_ = "https://yascqopdkfglhslbnbmw.supabase.co", KEY = "sb_publishable_m2IiCyaE3hcW77y4ZNZOew_OwkZESAI";
  var q = new URLSearchParams(location.search), rs = (q.get("room") || "").replace(/[^a-z0-9]/gi, "").slice(0, 12);
  var CH = "zz-heart-7k3q9x2m" + (rs ? "-" + rs : "");
  if (window.ZZ_CHAT_HOST) return;
  if (q.get("heart") === "0") return;
  var me; try { me = localStorage.getItem("zzVid"); if (!me) { me = Math.random().toString(36).slice(2, 12); localStorage.setItem("zzVid", me); } } catch (e) { me = Math.random().toString(36).slice(2, 12); }
  function sid(x) { return String(x == null ? "" : x).replace(/[^A-Za-z0-9]/g, "").slice(0, 20); }
  var ch = null, total = 0, seen = {}, lastTap = 0, floats = 0, btn = null, cnt = null, layer = null, liveOn = false;
  function build() {
    if (btn) return;
    var st = document.createElement("style");
    st.textContent = "#hrtb{position:fixed;left:162px;bottom:14px;z-index:6;background:#000;color:#fff;font:700 13px Arial,Helvetica,sans-serif;letter-spacing:1px;padding:9px 14px;border:0;border-radius:0;cursor:pointer;display:none;align-items:center;gap:7px}#hrtb:hover{background:#ff3d0a}#hrtb .hh{color:#ff3d0a;font-size:15px;line-height:1}#hrtb:hover .hh{color:#fff}" +
      "#hrtly{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:5}#hrtly i{position:absolute;bottom:-30px;font-style:normal;color:#ff3d0a;text-shadow:0 0 6px rgba(0,0,0,.35);animation:hfl 3.2s ease-in forwards;will-change:transform,opacity}@keyframes hfl{0%{transform:translate(0,0) scale(.6);opacity:0}8%{opacity:1}100%{transform:translate(var(--sx),calc(-1 * var(--hh))) scale(1.15) rotate(var(--rr));opacity:0}}@media (prefers-reduced-motion: reduce){#hrtly i{animation:hflr 1.2s ease-out forwards!important}@keyframes hflr{0%{opacity:0}20%{opacity:1}100%{opacity:0}}}";
    document.head.appendChild(st);
    btn = document.createElement("button"); btn.id = "hrtb"; btn.type = "button"; btn.setAttribute("aria-label", "Envoyer un coeur");
    btn.innerHTML = '<span class="hh">&#10084;</span><span id="hrtn">0</span>';
    document.body.appendChild(btn);
    cnt = btn.querySelector("#hrtn");
    btn.onclick = tap;
    var v = document.querySelector(".video"); if (v) { layer = document.createElement("div"); layer.id = "hrtly"; v.appendChild(layer); }
  }
  function setTotal(t) { total = t; if (cnt) cnt.textContent = String(t); }
  function spawnFloat() {
    if (!layer || floats > 40) return; floats++;
    var i = document.createElement("i"); i.textContent = "❤";
    var W = layer.clientWidth || 300, H = layer.clientHeight || 200;
    i.style.left = (10 + Math.random() * Math.max(10, W - 50)) + "px";
    i.style.fontSize = (20 + Math.random() * 16) + "px";
    i.style.setProperty("--sx", ((Math.random() - .5) * 120) + "px");
    i.style.setProperty("--hh", (H * 0.7 + Math.random() * H * 0.3 + 40) + "px");
    i.style.setProperty("--rr", ((Math.random() - .5) * 50) + "deg");
    i.addEventListener("animationend", function () { if (i.parentNode) i.parentNode.removeChild(i); floats--; });
    layer.appendChild(i);
  }
  function tap() {
    var now = Date.now(); if (now - lastTap < 500 || !ch) return; lastTap = now;
    var k = sid(me + now.toString(36) + Math.random().toString(36).slice(2, 6));
    seen[k] = 1; setTotal(total + 1); spawnFloat();
    ch.send({ type: "broadcast", event: "heart", payload: { k: k, t: total } });
  }
  function onHeart(p) {
    if (!p || typeof p.k !== "string") return; var k = sid(p.k); if (!k || seen[k]) return; seen[k] = 1;
    var t = +p.t; setTotal(isFinite(t) && t > total ? t : total + 1); spawnFloat();
  }
  function connect() {
    if (!window.supabase) return;
    var sb = window.supabase.createClient(URL_, KEY, { realtime: { params: { eventsPerSecond: 12 } } });
    ch = sb.channel(CH, { config: { broadcast: { self: false } } });
    ch.on("broadcast", { event: "heart" }, function (m) { onHeart(m && m.payload); });
    ch.subscribe();
  }
  function poll() {
    var v = document.getElementById("v");
    var on = !!(v && v.srcObject && v.srcObject.active && v.videoWidth > 0 && !v.paused);
    if (on && !liveOn) { setTotal(0); seen = {}; }
    liveOn = on;
    if (btn) btn.style.display = "flex"; /* toujours visible : meme rangée que TIP/GIF, meme sans image (mobile) */
    setTimeout(poll, 1000);
  }
  function init() { build(); connect(); poll(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
