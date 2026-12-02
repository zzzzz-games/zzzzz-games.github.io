(function () {
  var lb = document.getElementById("links");
  (window.LINKS || []).forEach(function (l) { try { var u = new URL(l.u, location.href); if (u.protocol !== "https:") return; var a = document.createElement("a"); a.href = u.href; a.textContent = String(l.t || ""); lb.appendChild(a); } catch (e) {} });
  var v = document.getElementById("v"), st = document.getElementById("status"), log = document.getElementById("log"),
      snd = document.getElementById("snd"), info = document.getElementById("info");
  var nameEl = document.getElementById("name"), textEl = document.getElementById("text");
  nameEl.value = localStorage.getItem("zz_name") || "";
  var verified = !ZZ_KEYS, pendingStream = null, nonce = "", rtc, lastSent = 0;
  function setStatus(t) { st.textContent = t; st.style.display = t ? "block" : "none"; }
  var ov = document.createElement("button"); ov.id = "ov";
  ov.textContent = "Toucher pour activer le son";
  ov.style.cssText = "position:absolute;left:50%;bottom:14px;transform:translateX(-50%);z-index:5;display:none;font-size:16px;padding:12px 18px;background:#fff;color:#111;border:2px solid #111;";
  v.parentNode.appendChild(ov);
  function setMuted(m) { v.muted = m; snd.textContent = m ? "Activer le son" : "Couper le son"; ov.style.display = (m && v.srcObject) ? "block" : "none"; v.play().catch(function () {}); }
  ov.onclick = function () { setMuted(false); };
  v.onclick = function () { if (v.muted) setMuted(false); };
  function tuneReceivers() { try { var pc = rtc.pc(); if (!pc || !pc.getReceivers) return; pc.getReceivers().forEach(function (r) { if (r.track && r.track.kind === "video") { try { if ("jitterBufferTarget" in r) r.jitterBufferTarget = 400; if ("jitterBufferMaxDelay" in r) r.jitterBufferMaxDelay = 1.2; } catch (e) {} } }); } catch (e) {} }
  function showStream(s) { setNolive(false); v.srcObject = s; setStatus(""); v.play().catch(function () {}); snd.style.display = "inline-block"; ov.style.display = v.muted ? "block" : "none"; setTimeout(tuneReceivers, 500); }
  setInterval(function () { /* rattrapage de latence : si le jitter buffer depasse ~600 ms, lecture x1.03 jusqu'a retour <300 ms */
    try {
      if (!v.srcObject || v.paused) return;
      var pc = rtc.pc(); if (!pc || !pc.getReceivers) return;
      pc.getReceivers().forEach(function (r) {
        if (!r.track || r.track.kind !== "video" || !r.getStats) return;
        r.getStats().then(function (st) {
          var jb = null, cnt = 0;
          st.forEach(function (x) { if (x.type === "track" && x.jitterBufferDelay != null) { jb = x.jitterBufferDelay; cnt = x.jitterBufferEmittedCount || 0; } });
          if (jb == null || !cnt) return;
          v.playbackRate = (jb / cnt * 1000 > 600) ? 1.03 : 1.0;
        }).catch(function () {});
      });
    } catch (e) {}
  }, 3000);
  var ao = document.createElement("style"); ao.textContent = ".audioonly .video,.nolive .video{background:#000!important}.audioonly .video video,.nolive .video video{opacity:0}.nolive #status,.nolive #ov{display:none!important}#zzzsleep{display:none;position:absolute;inset:0;background:#000;pointer-events:none}.audioonly #zzzsleep,.nolive #zzzsleep{display:block}#zzzsleep b{position:absolute;left:50%;top:50%;width:min(34%,48vh);aspect-ratio:1;transform:translate(-50%,-50%)}#zzzsleep i{position:absolute;background:center/contain no-repeat;opacity:0;filter:invert(1);animation:zzzf 5s ease-in-out infinite}@keyframes zzzf{0%{opacity:0;transform:translate(-8%,14%) scale(.8)}18%{opacity:1}65%{opacity:1;transform:translate(0,0) scale(1)}100%{opacity:0;transform:translate(12%,-18%) scale(1.08)}}#zzzsleep i:nth-child(1){left:15.94%;top:26.25%;width:20.31%;height:24.06%;background-image:url(data:image/png;base64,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);animation-delay:0.0s}#zzzsleep i:nth-child(2){left:40.00%;top:37.50%;width:20.00%;height:25.00%;background-image:url(data:image/png;base64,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);animation-delay:0.8s}#zzzsleep i:nth-child(3){left:63.75%;top:50.00%;width:20.94%;height:24.38%;background-image:url(data:image/png;base64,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);animation-delay:1.6s}@media (prefers-reduced-motion: reduce){#zzzsleep i{animation:none!important;opacity:1!important;transform:translate(-50%,-50%)!important;left:50%!important;top:50%!important;width:34%!important;height:auto!important}}"; document.head.appendChild(ao);
  var zs = document.createElement("div"); zs.id = "zzzsleep"; zs.innerHTML = "<b><i></i><i></i><i></i></b>"; v.parentNode.insertBefore(zs, v.nextSibling);
  var conn = false;
  function setNolive(b) { document.documentElement.classList.toggle("nolive", !!b); }
  setNolive(true); /* par defaut "pas de live" (ZZZ); le rond de chargement n'apparait que quand le host repond (offre recue) */
  setStatus("Connexion...");
  if (window.supabase) rtc = ZZRTC.viewer({
    onServer: function (ok) { if (ok) setStatus("Connexion au live..."); else setStatus("Connexion au serveur..."); },
    onOpen: function () {
      setStatus(v.srcObject ? "" : "Le live n'a pas encore commence. Reste sur la page.");
      verified = !ZZ_KEYS;
      if (ZZ_KEYS) {
        nonce = ZZAuth.b64(crypto.getRandomValues(new Uint8Array(16))); rtc.send({ t: "hello", nonce: nonce });
        /* si le diffuseur n'a pas de cle (setup pas fait), on accepte quand meme le live apres 5 s; la moderation reste protegee par la cle */
        setTimeout(function () { if (!verified) { verified = true; addLine(log, "", "Connecte au chat", true); if (pendingStream) showStream(pendingStream); } }, 5000);
      } else addLine(log, "", "Connecte au chat", true);
    },
    onStream: function (s) { if (verified) showStream(s); else pendingStream = s; },
    onWeak: function () { setStatus("Connexion instable, reconnexion..."); },
    onGood: function () { if (v.srcObject) setStatus(""); },
    onOffer: function () { conn = true; },
    onStreamEnd: function () { conn = false; setNolive(true); document.documentElement.classList.remove("audioonly"); v.srcObject = null; setStatus("Le live est termine."); snd.style.display = "none"; },
    onBanned: function () { conn = false; setNolive(true); document.documentElement.classList.remove("audioonly"); v.srcObject = null; pendingStream = null; snd.style.display = "none"; ov.style.display = "none"; info.textContent = ""; setStatus("Tu as ete retire de ce live par le diffuseur."); },
    onClosed: function () { conn = false; setNolive(true); document.documentElement.classList.remove("audioonly"); v.srcObject = null; pendingStream = null; snd.style.display = "none"; ov.style.display = "none"; info.textContent = ""; setStatus("Pas de live pour le moment. Cette page se reconnecte toute seule."); },
    onData: async function (m) {
      if (!m) return;
      if (m.t === "auth") {
        if (!verified && await ZZAuth.verify(ZZ_KEYS, "zz-live:" + nonce, String(m.sig || ""))) {
          verified = true; addLine(log, "", "Connecte au chat", true);
          if (pendingStream) showStream(pendingStream);
        }
        return;
      }
      if (m.t === "avatar" && window.ZZ_onAvatar) { window.ZZ_onAvatar(m.d); return; }
      if (m.t === "bg" && window.ZZ_onBg) { window.ZZ_onBg(m.d); return; }
      if (m.t === "ban" && window.ZZ_onBan) { window.ZZ_onBan(m.d); return; }
      if (!verified) return;
      if (m.t === "chat") addLine(log, String(m.n || "").slice(0, 20) + ": ", String(m.x || "").slice(0, 300));
      else if (m.t === "mode") document.documentElement.classList.toggle("audioonly", m.m === "audio");
      else if (m.t === "count") info.textContent = m.n + (m.n > 1 ? " spectateurs" : " spectateur");
    },
    callMic: async function () {
      try {
        var a = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
        return a.getAudioTracks()[0] || null;
      } catch (e) { return null; }
    },
    onCallState: function (s, pos) {
      airGotSt = true;
      airState = s; airPos = pos | 0; paintAirBtn();
      if (s === "onair") addLine(log, "", "Tu es a l'antenne : parle, tout le monde t'entend.", true);
    },
    onAirInfo: onAirInfo
  });
  snd.onclick = function () { setMuted(!v.muted); };
  window.__zz = { pc: function () { return rtc.pc(); } };
  /* indicateur qualite discret cote spectateur : fps recus, perte, gigue. Calcule localement, rien d'envoye. */
  var qualEl = document.createElement("div"); qualEl.id = "qual";
  qualEl.style.cssText = "position:fixed;left:6px;bottom:6px;font:11px Arial,Helvetica,sans-serif;color:#7dff9b;background:rgba(0,0,0,.55);padding:2px 6px;display:none;z-index:50";
  document.body.appendChild(qualEl);
  var qPrev = null, qN = 0;
  setInterval(async function () {
    var p = rtc && rtc.pc ? rtc.pc() : null;
    if (!p || !v.srcObject) { qualEl.style.display = "none"; qPrev = null; return; }
    try {
      var st = await p.getStats(), fps = 0, jit = 0, lost = 0, recv = 0;
      st.forEach(function (s) { if (s.type === "inbound-rtp" && s.kind === "video") { fps = s.framesPerSecond || 0; jit = (s.jitter || 0) * 1000; lost = s.packetsLost || 0; recv = s.packetsReceived || 0; } });
      if (!recv && !fps) { qualEl.style.display = "none"; return; }
      var frac = 0;
      if (qPrev) { var dL = lost - qPrev.lost, dR = recv - qPrev.recv; if (dL + dR > 0) frac = dL / (dL + dR); }
      qPrev = { lost: lost, recv: recv };
      /* rapport au diffuseur : toutes les ~6 s, le panneau SPECTATEURS affiche ce que le spectateur voit */
      if (++qN % 3 === 0 && rtc.isOpen()) rtc.send({ t: "vq", fps: Math.round(fps), loss: +frac.toFixed(4), jit: Math.round(jit) });
      qualEl.textContent = Math.round(fps) + " i/s - perte " + (frac * 100).toFixed(1) + " % - gigue " + Math.round(jit) + " ms";
      qualEl.style.color = (frac > 0.035 || (fps > 0 && fps < 12)) ? "#ff6b6b" : "#7dff9b";
      qualEl.style.display = "block";
    } catch (e) {}
  }, 2000);
  /* ---- Mode radio : demander l'antenne, parler en direct quand le diffuseur accepte. Rien d'audible avant son acceptation. ---- */
  var airState = "off", airPos = 0, airGotSt = false;
  function paintAirBtn() {
    var b = document.getElementById("airbtn"); if (!b) return;
    b.textContent = "\u{1F4DE}";
    if (airState === "onair") { b.style.background = "#c00"; b.title = "Tu es a l'antenne : appuie pour raccrocher"; }
    else if (airState === "on") { b.style.background = "#777"; b.title = "Connexion a l'antenne..."; }
    else if (airState === "wait") { b.style.background = "#8a6d12"; b.title = airPos > 0 ? "En file d'attente (position " + airPos + ") : appuie pour annuler" : "Demande envoyee : appuie pour annuler"; }
    else { b.style.background = "#000"; b.title = "Appeler le diffuseur (mode radio)"; }
  }
  /* Onde de la voix de l'intervenant, affichee sur la banderole noire (#who) chez tous les spectateurs */
  var who = document.getElementById("who"), wave = null, waveCtx = null, waveHist = [], waveRaf = 0;
  function waveMake() {
    if (wave || !who) return;
    wave = document.createElement("div"); wave.id = "airwave";
    wave.style.cssText = "margin-left:auto;display:none;align-items:center;gap:8px;color:#fff;font:700 12px Arial,Helvetica,sans-serif;letter-spacing:.5px";
    var lb = document.createElement("span"); lb.id = "airwave-lb";
    var cv = document.createElement("canvas"); cv.width = 96; cv.height = 26; cv.style.background = "#000";
    wave.appendChild(lb); wave.appendChild(cv); who.appendChild(wave);
    waveCtx = cv.getContext("2d"); waveHist = []; for (var i = 0; i < 24; i++) waveHist.push(0);
  }
  function waveDraw() {
    waveRaf = requestAnimationFrame(waveDraw);
    if (!waveCtx) return;
    var cv = waveCtx.canvas;
    waveCtx.fillStyle = "#000"; waveCtx.fillRect(0, 0, cv.width, cv.height);
    waveCtx.fillStyle = "#ff3d0a";
    for (var i = 0; i < 24; i++) { var h = Math.max(2, waveHist[i] * (cv.height - 2)); waveCtx.fillRect(i * 4, (cv.height - h) / 2, 3, h); }
  }
  function waveShow(name) {
    waveMake(); if (!wave) return;
    document.getElementById("airwave-lb").textContent = "ANTENNE" + (name ? " : " + String(name).slice(0, 14) : "");
    wave.style.display = "flex";
    if (!waveRaf) waveDraw();
  }
  function waveHide() { if (wave) wave.style.display = "none"; if (waveRaf) { cancelAnimationFrame(waveRaf); waveRaf = 0; } }
  function onAirInfo(m) {
    if (!m) return;
    if (m.t === "callon") waveShow(m.n);
    else if (m.t === "calloff") waveHide();
    else if (m.t === "calllvl") { if (waveCtx) { waveHist.push(Math.max(0, Math.min(1, +m.v || 0))); waveHist.shift(); } }
  }
  (function () {
    var b = document.createElement("button"); b.id = "airbtn"; b.type = "button"; b.title = "Appeler le diffuseur (mode radio)";
    b.style.cssText = "font:700 16px Arial,Helvetica,sans-serif;color:#fff;border:0;border-radius:0;padding:0;cursor:pointer;background:#000";
    (document.getElementById("btns") || textEl.parentNode).appendChild(b); paintAirBtn();
    b.onclick = function () {
      if (airState === "off") {
        if (!rtc.isOpen()) return;
        rtc.callAsk(nameEl.value.trim() || "Anonyme");
        airState = "wait"; airPos = 0; airGotSt = false; paintAirBtn();
        setTimeout(function () { if (airState === "wait" && !airGotSt) { airState = "off"; paintAirBtn(); } }, 8000);
      } else { rtc.callBye(); airState = "off"; paintAirBtn(); }
    };
  })();
  function send() {
    var x = textEl.value.trim(), n = (nameEl.value.trim() || "Anonyme").slice(0, 20);
    if (!x || !rtc.isOpen()) return;
    if (Date.now() - lastSent < 1000) return; lastSent = Date.now();
    localStorage.setItem("zz_name", nameEl.value.trim());
    rtc.send({ t: "chat", n: n, x: x.slice(0, 300) });
    textEl.value = "";
  }
  document.getElementById("go").onclick = send;
  textEl.onkeydown = function (e) { if (e.key === "Enter") send(); };
})();
