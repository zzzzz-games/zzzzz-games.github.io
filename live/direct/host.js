  var v = document.getElementById("v"), st = document.getElementById("status"), log = document.getElementById("log");
  var info = document.getElementById("info"), ai = document.getElementById("audioinfo");
  var test = new URLSearchParams(location.search).get("test") === "1";
  var rtc = null, stream = null, privKey = null, dispStream = null, phoneMode = false;
  var ck = { supa: false, cle: false, son: false };
  var jLines = [];
  function renderCk() {
    var b = document.getElementById("ckbar"); if (!b) return;
    function m(id, ok, t) { var e = document.getElementById(id); if (!e) return; e.innerHTML = '<span style="color:' + (ok ? "#0a0" : "#c00") + '">' + (ok ? "OK" : "..") + "</span> " + t; }
    m("ck_supa", ck.supa, "Serveur de signalisation");
    m("ck_cle", ck.cle, "Cle diffuseur (moderation)");
    m("ck_son", ck.son, "Son detecte");
    m("ck_up", ck.upOk, ck.upTxt || "Upload (estimation apres demarrage)");
    var sb = document.getElementById("start");
    if (sb) { var rdy = ck.supa && ck.cle; sb.disabled = !rdy; sb.style.opacity = rdy ? "1" : "0.5"; sb.title = rdy ? "" : "Checklist incomplete : il manque un point rouge ci-dessus."; }
  }
  function renderJournal() {
    var f = (document.getElementById("jfilter").value || "").toLowerCase();
    var j = document.getElementById("journal");
    j.textContent = jLines.filter(function (l) { return !f || l.toLowerCase().indexOf(f) >= 0; }).slice(-300).join("");
    j.scrollTop = j.scrollHeight;
  }
  window.ZZ_SIGN = function (t) { return privKey ? ZZAuth.sign(privKey, t) : Promise.resolve(""); };
  var srv = document.createElement("span"); srv.id = "srv"; srv.style.marginLeft = "10px"; info.parentNode.appendChild(srv);
  function setStatus(t) { st.textContent = t; st.style.display = t ? "block" : "none"; }
  function srvState(ok, t) { srv.textContent = t; srv.style.color = ok ? "#0a0" : "#c00"; }
  (function () {
    var img = document.getElementById("avprev"), msg = document.getElementById("avmsg"), f = document.getElementById("avfile");
    try { var c = localStorage.getItem("zzAvatar"); if (c) img.src = c; } catch (e) {}
    document.getElementById("avbtn").onclick = function () { f.click(); };
  (function () {
    var f = document.getElementById("bgfile"), msg = document.getElementById("bgmsg"), kind = "bg";
    document.getElementById("bgbtn").onclick = function () { f.value = ""; f.click(); };
    document.getElementById("bgdef").onclick = function () {
      try { localStorage.removeItem("zzBg"); localStorage.removeItem("zzBan"); } catch (e) {}
      if (window.ZZSCENES) ZZSCENES.setBg("");
      if (rtc) { rtc.broadcast({ t: "bg", d: "" }); rtc.broadcast({ t: "ban", d: "" }); }
      msg.textContent = "Fond et banniere par defaut restaures.";
    };
    f.onchange = function () {
      var file = f.files && f.files[0]; if (!file) return; var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var max = kind === "ban" ? 1600 : 1920, s = Math.min(1, max / im.width);
        var cv = document.createElement("canvas"); cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s);
        cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
        var q = 0.8, d = cv.toDataURL("image/jpeg", q); while (d.length > 400000 && q > 0.3) { q -= 0.1; d = cv.toDataURL("image/jpeg", q); }
        URL.revokeObjectURL(u);
        try { localStorage.setItem("zzBg", d); localStorage.setItem("zzBan", d); } catch (e) { msg.textContent = "Image trop lourde pour ce navigateur."; return; }
        if (window.ZZSCENES) ZZSCENES.setBg(d);
        if (rtc) { rtc.broadcast({ t: "bg", d: d }); rtc.broadcast({ t: "ban", d: d }); }
        msg.textContent = "Image appliquee chez les spectateurs (" + Math.round(d.length / 1024) + " Ko).";
      };
      im.onerror = function () { msg.textContent = "Image illisible, essaie un JPG ou PNG."; };
      im.src = u;
    };
  })();
    f.onchange = function () {
      var file = f.files && f.files[0]; if (!file) return; var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var cv = document.createElement("canvas"); cv.width = cv.height = 256; var g = cv.getContext("2d"), s = Math.min(im.width, im.height);
        g.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 256, 256);
        var q = 0.85, d = cv.toDataURL("image/jpeg", q); while (d.length > 45000 && q > 0.3) { q -= 0.1; d = cv.toDataURL("image/jpeg", q); }
        URL.revokeObjectURL(u); try { localStorage.setItem("zzAvatar", d); } catch (e) {}
        img.src = d; msg.textContent = "Avatar enregistre sur cet ordinateur et envoye aux spectateurs."; if (rtc) rtc.broadcast({ t: "avatar", d: d });
      };
      im.onerror = function () { msg.textContent = "Image illisible, essaie un JPG ou PNG."; };
      im.src = u;
    };
  })();
  function initRtc() {
    if (rtc) return;
    rtc = ZZRTC.host({
      onState: function (ok, t) { srvState(ok, t); ck.supa = !!ok; renderCk(); },
      onLog: function (t) { var d = new Date(); jLines.push(d.toTimeString().slice(0, 8) + " " + t + "\n"); renderJournal(); },
      onViewers: function (n) { if (window.ZZAllo) ZZAllo.hostCount(n); info.textContent = n + (n > 1 ? " spectateurs" : " spectateur"); },
      onChat: function (n, x) { addLine(log, n + ": ", x); rtc.broadcast({ t: "chat", n: n, x: x }); },
      onCallQ: function (q, cur) { paintAir(q, cur); },
      onCallAudio: onCallAudio,
      onCallAudioEnd: function () { onCallAudioEnd(); },
      avatar: function () { try { return localStorage.getItem("zzAvatar") || ""; } catch (e) { return ""; } },
      bg: function () { try { return localStorage.getItem("zzBg") || ""; } catch (e) { return ""; } },
      ban: function () { try { return localStorage.getItem("zzBan") || ""; } catch (e) { return ""; } },
      sign: function (text) { return privKey ? ZZAuth.sign(privKey, text) : Promise.resolve(""); }
    });
    if (!stream) setStatus("Pret. Clique sur DEMARRER LE LIVE.");
  }
  async function getStream() {
    async function camStream() {
      return await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 24, max: 30 } }, audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    }
    var forcePhone = /[?&]phone=1/.test(location.search);
    if (forcePhone || !navigator.mediaDevices.getDisplayMedia) { phoneMode = true; return await camStream(); }
    if (test) {
      var cv = document.createElement("canvas"); cv.width = 640; cv.height = 360; var g = cv.getContext("2d"), t0 = 0;
      setInterval(function () { t0++; g.fillStyle = "#222"; g.fillRect(0, 0, 640, 360); g.fillStyle = "#0f0"; g.font = "40px monospace"; g.fillText("TEST " + t0, 40 + (t0 % 400), 180); }, 100);
      var s = cv.captureStream(10), ac = new AudioContext(), o = ac.createOscillator(), d = ac.createMediaStreamDestination();
      o.connect(d); o.start(); s.addTrack(d.stream.getAudioTracks()[0]); return s;
    }
    try {
      return await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 15, max: 24 } }, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) {
      if (e && (e.name === "NotSupportedError" || e.name === "TypeError")) { phoneMode = true; return await camStream(); }
      throw e;
    }
  }
  function rebuildMixUI() {
    var bar = document.getElementById("audiobar"); if (!bar) return;
    var old2 = document.getElementById("mixbox"); if (old2) old2.remove();
    var ins = window.ZZAUDIO ? ZZAUDIO.inputs() : [];
    if (!ins.length) return;
    var box = document.createElement("div"); box.id = "mixbox"; box.style.cssText = "flex-basis:100%;display:flex;flex-direction:column;gap:6px;margin-top:6px";
    ins.forEach(function (inp) {
      var row = document.createElement("div"); row.style.cssText = "display:flex;align-items:center;gap:8px;font-size:12px";
      var lb = document.createElement("span"); lb.textContent = inp.label; lb.style.cssText = "min-width:130px;font-weight:700";
      var rg = document.createElement("input"); rg.type = "range"; rg.min = "0"; rg.max = "1.5"; rg.step = "0.05"; rg.value = "1"; rg.style.width = "140px";
      rg.oninput = function () { inp.__vol = parseFloat(rg.value); ZZAUDIO.setGain(inp, inp.__vol); };
      var mu = document.createElement("button"); mu.className = "sec"; mu.textContent = "Couper"; mu.style.cssText = "padding:4px 10px;font-size:12px";
      mu.onclick = function () { ZZAUDIO.setMute(inp, !inp.muted); mu.textContent = inp.muted ? "Reactiver" : "Couper"; };
      row.appendChild(lb); row.appendChild(rg); row.appendChild(mu); box.appendChild(row);
    });
    bar.appendChild(box);
  }
  if (window.ZZAUDIO) ZZAUDIO.onChange(rebuildMixUI);
  function mixInto(stream) {
    if (!window.ZZAUDIO) return;
    var at = stream.getAudioTracks(); if (!at.length) return;
    var inp = ZZAUDIO.addSource(at[0], "Son ecran/systeme");
    if (!inp) return;
    var out = ZZAUDIO.outTrack(); if (!out) return;
    stream.removeTrack(at[0]); stream.addTrack(out);
  }
  var wl = null;
  async function lockOn() { try { wl = await navigator.wakeLock.request("screen"); } catch (e) { wl = null; } }
  function lockOff() { try { wl && wl.release(); } catch (e) {} wl = null; }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" && stream && document.getElementById("stop").style.display !== "none") lockOn(); });
  function updateUploadEst() {
    var kbps = 0, src = "";
    if (window.ZZABR) { var snap = ZZABR.snapshot(); if (snap && snap.viewers.length) { kbps = snap.budget / 1000; src = "mesure"; } }
    if (!kbps && navigator.connection && navigator.connection.downlink) { kbps = navigator.connection.downlink * 1000; src = "estimation"; }
    if (!kbps) { ck.upOk = false; ck.upTxt = "Upload : mesure dispo une fois un spectateur connecte"; }
    else { var n = Math.max(0, Math.floor(kbps * 0.7 / 2500)); ck.upOk = n >= 1; ck.upTxt = "Upload : ~" + Math.round(kbps) + " kb/s (" + src + ") -> ~" + n + " spectateur(s) HD"; }
    renderCk();
  }
  setInterval(updateUploadEst, 5000);
  document.getElementById("start").onclick = async function () {
    if (ck.supa === false || ck.cle === false) { setStatus("Checklist incomplete : regarde les points rouges sous AVANT LE LIVE."); return; }
    try { stream = await getStream(); } catch (e) { setStatus("Partage annule ou refuse."); return; }
    initRtc();
    lockOn();
    if (window.ZZSCENES && !test && stream.getVideoTracks().length) {
      dispStream = stream;
      ZZSCENES.add("screen", dispStream.getVideoTracks()[0]);
      try { ZZSCENES.setBg(localStorage.getItem("zzBg") || ""); } catch (e) {}
      ZZSCENES.setScene("ecran");
      var out = new MediaStream();
      out.addTrack(ZZSCENES.outTrack());
      dispStream.getAudioTracks().forEach(function (t) { out.addTrack(t); });
      stream = out;
      showSceneBar();
    }
    mixInto(stream);
    v.srcObject = stream; setStatus("");
    var hasAudio = stream.getAudioTracks().length > 0;
    ai.textContent = hasAudio ? "Son capture : OK" : "AUCUN SON CAPTE. Cause probable : dans la fenetre de partage, il faut cliquer sur l'onglet 'Ecran entier' (pas 'Fenetre') puis cocher 'Partager aussi l'audio du systeme' en bas, avant de cliquer Partager. Clique 'Arreter le live' et recommence. Sinon utilise le bouton 'Ajouter une entree audio' ci-dessous.";
    if (phoneMode) { ai.textContent = "MODE TELEPHONE : camera avant + micro du telephone. " + ai.textContent; }
    ai.style.color = hasAudio ? "#0a0" : "#c00";
    document.getElementById("addaudio").style.display = "inline-block";
    document.getElementById("talk").style.display = "inline-block";
    document.getElementById("airbar").style.display = "block";
    document.getElementById("start").style.display = "none"; document.getElementById("stop").style.display = "inline-block"; document.getElementById("aud").style.display = "inline-block"; setAudioOnly(false);
    startMeter(stream);
    rtc.setStream(stream);
    var screenTrack = dispStream ? dispStream.getVideoTracks()[0] : stream.getVideoTracks()[0];
    screenTrack.onended = function () {
      if (!stream) return;
      if (dispStream && window.ZZSCENES) {
        ZZSCENES.remove("screen"); if (ZZSCENES.scene() !== "cam") ZZSCENES.setScene("pause"); markSceneBtns();
        ai.textContent = "ECRAN PERDU : le son continue, les spectateurs voient l'ecran de pause. Pour relancer l'image : clique 'Arreter le live' puis 'DEMARRER LE LIVE' et repartage ton ecran."; ai.style.color = "#c00";
      } else {
        setAudioOnly(true);
        ai.textContent = "ECRAN PERDU : le son continue pour les spectateurs. Pour relancer l'image : clique 'Arreter le live' puis 'DEMARRER LE LIVE' et repartage ton ecran."; ai.style.color = "#c00";
      }
    };
  };
  function markSceneBtns() {
    var bar = document.getElementById("scenebar"); if (!bar || !window.ZZSCENES) return;
    var cur = ZZSCENES.scene(), hasCam = ZZSCENES.has("cam"), hasScreen = ZZSCENES.has("screen");
    bar.querySelectorAll("button[data-sc]").forEach(function (b) {
      var sc = b.getAttribute("data-sc");
      b.style.outline = sc === cur ? "3px solid #ff3d0a" : "none";
      b.disabled = (sc === "cam" && !hasCam) || (sc === "pip" && !(hasCam && hasScreen)) || (sc === "ecran" && !hasScreen);
      b.style.opacity = b.disabled ? "0.4" : "1";
    });
    var cb = document.getElementById("camon"); if (cb) cb.style.display = hasCam ? "none" : "inline-block";
  }
  function showSceneBar() {
    var bar = document.getElementById("scenebar"); if (!bar || !window.ZZSCENES) return;
    bar.style.display = "flex"; markSceneBtns();
  }
  (function () {
    var bar = document.getElementById("scenebar"); if (!bar) return;
    bar.querySelectorAll("button[data-sc]").forEach(function (b) {
      b.onclick = function () { if (!window.ZZSCENES) return; ZZSCENES.setScene(b.getAttribute("data-sc")); markSceneBtns(); };
    });
    var fxNames = ["none", "negatif", "thermique"];
    var fxLbl = { none: "Image : normale", negatif: "Image : NEGATIF", thermique: "Image : THERMIQUE" };
    var fb = document.getElementById("fxbtn");
    function paintFx() { if (!fb || !window.ZZSCENES) return; var f = ZZSCENES.filter(); fb.textContent = fxLbl[f]; fb.style.background = f === "none" ? "" : "#ff3d0a"; fb.style.color = f === "none" ? "" : "#fff"; }
    if (fb) {
      try { ZZSCENES.setFilter(localStorage.getItem("zzFx") || "none"); } catch (e) {}
      paintFx();
      fb.onclick = function () {
        if (!window.ZZSCENES) return;
        var i = (fxNames.indexOf(ZZSCENES.filter()) + 1) % fxNames.length;
        ZZSCENES.setFilter(fxNames[i]);
        try { localStorage.setItem("zzFx", fxNames[i]); } catch (e) {}
        paintFx();
      };
    }
    var cb = document.getElementById("camon");
    if (cb) cb.onclick = async function () {
      if (!window.ZZSCENES) return;
      try {
        var w = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 360 } }, audio: false });
        ZZSCENES.add("cam", w.getVideoTracks()[0]);
        w.getVideoTracks()[0].onended = function () { ZZSCENES.remove("cam"); if (ZZSCENES.scene() === "cam") ZZSCENES.setScene("ecran"); markSceneBtns(); };
        if (ZZSCENES.scene() === "pause") ZZSCENES.setScene(ZZSCENES.has("screen") ? "pip" : "cam");
        markSceneBtns();
      } catch (e) { cb.textContent = "Camera refusee"; setTimeout(function () { cb.textContent = "Activer la camera"; }, 2500); }
    };
  })();
  document.getElementById("addaudio").onclick = async function () {
    var sel = document.getElementById("adev");
    try {
      if (sel.style.display === "none") {
        var t0 = await navigator.mediaDevices.getUserMedia({ audio: true }); t0.getTracks().forEach(function (t) { t.stop(); });
        var devs = (await navigator.mediaDevices.enumerateDevices()).filter(function (d) { return d.kind === "audioinput"; });
        sel.innerHTML = "";
        devs.forEach(function (d) { var op = document.createElement("option"); op.value = d.deviceId; op.textContent = d.label || "Entree"; sel.appendChild(op); });
        sel.style.display = "inline-block"; this.textContent = "Utiliser cette entree"; return;
      }
      var a = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: sel.value }, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (!stream) { setStatus("Demarre d'abord le partage d'ecran."); return; }
      var label = sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text : "Entree";
      if (window.ZZAUDIO && ZZAUDIO.ready()) {
        ZZAUDIO.addSource(a.getAudioTracks()[0], label);
        ai.textContent = "Son : entree ajoutee au mixage (sans coupure)"; ai.style.color = "#0a0"; startMeter(stream);
      } else {
        stream.getAudioTracks().forEach(function (t) { stream.removeTrack(t); });
        stream.addTrack(a.getAudioTracks()[0]);
        ai.textContent = "Son : entree audio ajoutee"; ai.style.color = "#0a0"; startMeter(stream);
        rtc.setStream(null); rtc.setStream(stream);
      }
    } catch (e) { ai.textContent = "Entree audio refusee ou introuvable."; ai.style.color = "#c00"; }
  };
  var meterT = null, meterCtx = null;
  function startMeter(s) {
    stopMeter();
    if (!s.getAudioTracks().length) return;
    try {
      meterCtx = new AudioContext(); var an = meterCtx.createAnalyser(); an.fftSize = 1024;
      meterCtx.createMediaStreamSource(new MediaStream([s.getAudioTracks()[0]])).connect(an);
      var buf = new Float32Array(an.fftSize), quiet = 0, lvl = document.createElement("span"); lvl.id = "lvl"; lvl.style.marginLeft = "12px"; ai.appendChild(lvl);
      meterT = setInterval(function () {
        an.getFloatTimeDomainData(buf); var sum = 0; for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        var rms = Math.sqrt(sum / buf.length), n = Math.min(10, Math.round(rms * 40));
        lvl.textContent = "Niveau : " + "|".repeat(n) + ".".repeat(10 - n);
        if (rms < 0.002) quiet++; else quiet = 0;
        if (quiet > 20) { lvl.textContent += "  SILENCE : lance la lecture dans Ableton. Si tu entends bien dans le casque mais que ce message reste, Ableton est en pilote ASIO (Windows ne peut pas le capter) : Ableton > Preferences > Audio > Type de pilote = MME/DirectSound (ou WASAPI), sortie = ta sortie Windows par defaut"; lvl.style.color = "#c00"; } else lvl.style.color = "#0a0";
      }, 300);
    } catch (e) {}
  }
  function stopMeter() { if (meterT) clearInterval(meterT); meterT = null; try { meterCtx && meterCtx.close(); } catch (e) {} meterCtx = null; }
  function setAudioOnly(a) {
    var b = document.getElementById("aud"); if (rtc) rtc.setVideo(!a);
    b.textContent = a ? "Remettre l'ecran" : "Son seul (couper l'image)"; b.setAttribute("data-a", a ? "1" : "0"); v.style.opacity = a ? "0.25" : "1";
    if (a) setStatus("MODE SON SEUL : les spectateurs entendent le son, l'image n'est plus envoyee."); else setStatus("");
  }
  document.getElementById("aud").onclick = function () { setAudioOnly(this.getAttribute("data-a") !== "1"); };
  function stopLive() {
    if (rtc) rtc.setVideo(true); v.style.opacity = "1"; document.getElementById("aud").style.display = "none";
    stopMeter(); ck.son = false; ck.upOk = false; ck.upTxt = ""; lockOff(); renderCk();
    talkOn = false; talkInp = null; var tb2 = document.getElementById("talk"); if (tb2) { tb2.style.display = "none"; paintTalk(); }
    if (rtc && rtc.callCut) rtc.callCut();
    onCallAudioEnd();
    var ab2 = document.getElementById("airbar"); if (ab2) ab2.style.display = "none";
    var al2 = document.getElementById("airlist"); if (al2) { al2.style.display = "none"; al2.innerHTML = ""; }
    if (window.ZZAUDIO) ZZAUDIO.close();
    var mx = document.getElementById("mixbox"); if (mx) mx.remove();
    if (dispStream) { dispStream.getTracks().forEach(function (t) { t.stop(); }); dispStream = null; }
    if (window.ZZSCENES) {
      try { ZZSCENES.remove("cam"); ZZSCENES.remove("screen"); ZZSCENES.setScene("pause"); } catch (e) {}
      var sb = document.getElementById("scenebar"); if (sb) sb.style.display = "none";
    }
    if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
    if (rtc) rtc.setStream(null);
    stream = null; v.srcObject = null;
    setStatus("Live arrete."); ai.textContent = "";
    document.getElementById("start").style.display = "inline-block"; document.getElementById("stop").style.display = "none";
  }
  document.getElementById("stop").onclick = function () { if (confirm("Arreter le live ? Les spectateurs seront deconnectes.")) stopLive(); };
  (function () {
    var jf = document.getElementById("jfilter"), jc = document.getElementById("jcopy");
    if (jf) jf.oninput = renderJournal;
    if (jc) jc.onclick = function () {
      var t = jLines.join("");
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { jc.textContent = "Copie !"; setTimeout(function () { jc.textContent = "Copier le journal"; }, 1500); });
    };
    renderCk();
  })();
  /* ---------- raccourcis clavier : D demarrer/arreter (avec confirmation), S son seul, M micro, N scene suivante, E/V/C/P scenes ---------- */
  var micOn = true;
  function toggleMic() {
    if (!stream) return;
    micOn = !micOn;
    stream.getAudioTracks().forEach(function (t) { t.enabled = micOn; });
    var d = new Date(); jLines.push(d.toTimeString().slice(0, 8) + " Micro " + (micOn ? "retabli." : "coupe : les spectateurs n'entendent plus rien (touche M pour retablir).") + "\n"); renderJournal();
    if (window.ZZTOAST) ZZTOAST(micOn ? "Micro retabli." : "Micro coupe : les spectateurs n'entendent plus rien (touche M pour retablir).", !micOn);
  }
  /* PARLER (push-to-talk) : un micro dedie, muet par defaut, melange au live seulement pendant qu'on maintient le bouton ou la touche T. La musique continue de passer. */
  var talkInp = null, talkOn = false, talkStarting = null;
  function paintTalk() { var tb = document.getElementById("talk"); if (!tb) return; tb.textContent = talkOn ? "PARLER : A L'ANTENNE" : "PARLER (maintenir ou touche T)"; tb.style.background = talkOn ? "#1a7a1a" : "#ff3d0a"; }
  async function ensureTalk() {
    if (talkInp && talkInp.track && talkInp.track.readyState === "live") return true;
    if (talkStarting) return talkStarting;
    talkStarting = (async function () {
      try {
        var a = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
        if (!window.ZZAUDIO || !ZZAUDIO.ready()) { a.getTracks().forEach(function (t) { t.stop(); }); return false; }
        talkInp = ZZAUDIO.addSource(a.getAudioTracks()[0], "Micro parole");
        if (!talkInp) { a.getTracks().forEach(function (t) { t.stop(); }); return false; }
        ZZAUDIO.setMute(talkInp, true);
        var d = new Date(); jLines.push(d.toTimeString().slice(0, 8) + " Micro parole pret : maintiens PARLER ou la touche T pour parler par-dessus le live (la musique continue).\n"); renderJournal();
        return true;
      } catch (e) { setStatus("Micro parole refuse : verifie l'autorisation micro du navigateur."); return false; }
    })();
    var ok = await talkStarting; talkStarting = null; return ok;
  }
  function talkDown() {
    var live = document.getElementById("stop").style.display !== "none";
    if (!live || talkOn) return;
    ensureTalk().then(function (ok) {
      if (!ok || talkOn) return;
      if (document.getElementById("stop").style.display === "none") return;
      talkOn = true; ZZAUDIO.setMute(talkInp, false); paintTalk();
    });
  }
  function talkUp() { if (!talkOn) return; talkOn = false; if (talkInp && window.ZZAUDIO) ZZAUDIO.setMute(talkInp, true); paintTalk(); }
  window.__zzTalk = function () { return { on: talkOn, has: !!(talkInp && talkInp.track && talkInp.track.readyState === "live"), muted: talkInp ? talkInp.muted : null }; };
  (function () {
    var tb = document.getElementById("talk"); if (!tb) return;
    tb.addEventListener("mousedown", function (e) { e.preventDefault(); talkDown(); });
    tb.addEventListener("touchstart", function (e) { e.preventDefault(); talkDown(); }, { passive: false });
    ["mouseup", "mouseleave", "touchend", "touchcancel"].forEach(function (ev) { tb.addEventListener(ev, talkUp); });
  })();
  /* ---- Mode radio : file d'attente d'appels, UN intervenant a l'antenne, mixe dans le live, coupure immediate ---- */
  var callInp = null, callAu = null, callCtx = null, callAn = null, callLvT = null, callMuted = false;
  var airHist = []; for (var ai0 = 0; ai0 < 24; ai0++) airHist.push(0);
  var airRaf = 0;
  function airDraw() {
    airRaf = requestAnimationFrame(airDraw);
    var cv = document.getElementById("aircv"); if (!cv) return;
    var g = cv.getContext("2d");
    g.fillStyle = "#000"; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = callMuted ? "#777" : "#ff3d0a";
    for (var i = 0; i < 24; i++) { var h = Math.max(2, airHist[i] * (cv.height - 2)); g.fillRect(i * 4, (cv.height - h) / 2, 3, h); }
  }
  function paintAir(q, cur) {
    var bar = document.getElementById("airbar"), list = document.getElementById("airlist");
    if (!bar || !list) return;
    var cur2 = document.getElementById("aircur");
    cur2.textContent = "";
    if (cur) {
      var cv = document.createElement("canvas"); cv.id = "aircv"; cv.width = 96; cv.height = 26; cv.style.cssText = "background:#000;vertical-align:middle;margin-right:8px";
      var lb0 = document.createElement("span"); lb0.style.fontWeight = "700"; lb0.textContent = "A L'ANTENNE : " + cur.n;
      var mu = document.createElement("button"); mu.className = "sec"; mu.textContent = callMuted ? "Retablir le son" : "Muet"; mu.style.cssText = "padding:4px 10px;font-size:12px;margin-left:8px";
      mu.onclick = function () { callMuted = !callMuted; if (callInp && window.ZZAUDIO) ZZAUDIO.setMute(callInp, callMuted); if (rtc) paintAir(rtc.callState().q, rtc.callState().cur); };
      var cu = document.createElement("button"); cu.className = "sec"; cu.textContent = "Couper l'antenne"; cu.style.cssText = "padding:4px 10px;font-size:12px;margin-left:6px;background:#c00;color:#fff;border-color:#c00";
      cu.onclick = function () { if (rtc) rtc.callCut(); };
      cur2.appendChild(cv); cur2.appendChild(lb0); cur2.appendChild(mu); cur2.appendChild(cu);
      if (!airRaf) airDraw();
    } else if (airRaf) { cancelAnimationFrame(airRaf); airRaf = 0; }
    list.innerHTML = "";
    if (!q.length) { list.style.display = "none"; return; }
    list.style.display = "block";
    var t = document.createElement("div"); t.style.cssText = "font-size:12px;color:#666;padding:2px 0"; t.textContent = "File d'attente (" + q.length + ") : choisis qui passe a l'antenne. Rien n'est audible tant que tu n'as pas accepte."; list.appendChild(t);
    q.forEach(function (x, i) {
      var row = document.createElement("div"); row.style.cssText = "display:flex;align-items:center;gap:8px;font-size:13px;padding:3px 0;border-bottom:1px solid #ddd";
      var s = document.createElement("span"); s.textContent = (i + 1) + ". " + x.n; s.style.fontWeight = "700";
      var ac = document.createElement("button"); ac.className = "sec"; ac.textContent = "Passer a l'antenne"; ac.style.cssText = "padding:4px 10px;font-size:12px";
      ac.onclick = function () { if (rtc) rtc.callAccept(x.id); };
      var rf = document.createElement("button"); rf.className = "sec"; rf.textContent = "Refuser"; rf.style.cssText = "padding:4px 10px;font-size:12px";
      rf.onclick = function () { if (rtc) rtc.callRefuse(x.id); };
      row.appendChild(s); row.appendChild(ac); row.appendChild(rf); list.appendChild(row);
    });
  }
  function onCallAudio(stream2, id, n) {
    if (!window.ZZAUDIO || !ZZAUDIO.ready()) return;
    callMuted = false;
    callInp = ZZAUDIO.addSource(stream2.getAudioTracks()[0], "Antenne : " + n);
    try { callAu = new Audio(); callAu.srcObject = stream2; callAu.play().catch(function () {}); } catch (e) {}
    try { callCtx = new AudioContext(); callAn = callCtx.createAnalyser(); callAn.fftSize = 512; callCtx.createMediaStreamSource(stream2).connect(callAn); } catch (e) {}
    var buf = new Float32Array(512);
    clearInterval(callLvT);
    callLvT = setInterval(function () {
      if (!callAn) return;
      callAn.getFloatTimeDomainData(buf); var s = 0; for (var i = 0; i < buf.length; i++) s += buf[i] * buf[i];
      var lvl = Math.min(1, Math.sqrt(s / buf.length) * 6);
      airHist.push(callMuted ? 0 : lvl); airHist.shift();
      if (rtc) rtc.broadcast({ t: "calllvl", v: +lvl.toFixed(2) });
    }, 125);
  }
  function onCallAudioEnd() {
    clearInterval(callLvT); callLvT = null;
    if (callInp && window.ZZAUDIO) ZZAUDIO.removeSource(callInp); callInp = null;
    try { callAu && callAu.pause(); } catch (e) {} callAu = null;
    try { callCtx && callCtx.close(); } catch (e) {} callCtx = null; callAn = null;
    callMuted = false;
  }
  function nextScene() {
    if (!window.ZZSCENES || document.getElementById("scenebar").style.display === "none") return;
    var btns = Array.prototype.slice.call(document.querySelectorAll('#scenebar button[data-sc]')).filter(function (b) { return !b.disabled; });
    if (btns.length < 2) return;
    var cur = window.ZZSCENES.scene ? window.ZZSCENES.scene() : null;
    var i = btns.map(function (b) { return b.getAttribute("data-sc"); }).indexOf(cur);
    btns[(i + 1) % btns.length].click();
  }
  document.addEventListener("keydown", function (e) {
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    var live = document.getElementById("stop").style.display !== "none";
    var k = e.key.toLowerCase();
    if (!live) {
      if (k === "d") { var sb = document.getElementById("start"); if (sb && sb.style.display !== "none" && !sb.disabled) sb.click(); }
      return;
    }
    if (k === "d") { document.getElementById("stop").click(); return; }
    if (k === "s") { document.getElementById("aud").click(); return; }
    if (k === "m") { toggleMic(); return; }
    if (k === "t") { if (!e.repeat) talkDown(); return; }
    if (k === "n") { nextScene(); return; }
    if (!window.ZZSCENES || document.getElementById("scenebar").style.display === "none") return;
    var map = { e: "ecran", v: "pip", c: "cam", p: "pause" };
    if (map[k]) { var b = document.querySelector('button[data-sc="' + map[k] + '"]'); if (b && !b.disabled) b.click(); }
  });
  document.addEventListener("keyup", function (e) { if (e.key && e.key.toLowerCase() === "t") talkUp(); });
  function sendHost() {
    var tx = document.getElementById("text"), x = tx.value.trim(), n = (document.getElementById("name").value.trim() || "ZZzzz").slice(0, 20);
    if (!x || !rtc) return; addLine(log, n + ": ", x); rtc.broadcast({ t: "chat", n: n, x: x.slice(0, 300) }); tx.value = "";
  }
  document.getElementById("go").onclick = sendHost;
  document.getElementById("text").onkeydown = function (e) { if (e.key === "Enter") sendHost(); };
  var startBtn = document.getElementById("start");
  var nk = document.getElementById("nokeys");
  function keyProblem(t) { nk.textContent = t + " Demarrage bloque tant que ce n'est pas corrige."; nk.style.display = "block"; }
  if (!ZZ_KEYS) { nk.style.display = "block"; initRtc(); }
  ZZAuth.localLoad().then(function (k) {
    if (k && k.priv) privKey = k.priv;
    if (!ZZ_KEYS) return;
    if (!k || !k.priv) { ck.cle = false; renderCk(); keyProblem("Pas de cle de diffuseur sur ce navigateur (setup.html pas fait ici)."); initRtc(); return; }
    var pubs = ZZ_KEYS.pubs || (ZZ_KEYS.pub ? [ZZ_KEYS.pub] : []);
    if (!pubs.some(function (p) { return p.x === k.pub.x && p.y === k.pub.y; })) { ck.cle = false; renderCk(); keyProblem("La cle de ce navigateur ne correspond pas a celle publiee (refais setup.html ici pour moderer)."); privKey = null; initRtc(); return; }
    ck.cle = true; renderCk();
    initRtc();
  });

  (function () { var bs = document.getElementById("bigstate");
    setInterval(function () {
      var live = document.getElementById("stop").style.display !== "none";
      bs.textContent = live ? "EN DIRECT" : "HORS LIGNE"; bs.className = live ? "live" : "";
    }, 500);
  })();

  /* ---------- alertes : notifications navigateur (service worker pour Android) + bip et vibration dans la page ---------- */
  (function () {
    var btn = document.getElementById("notifbtn"); if (!btn) return;
    var on = false, lastN = 0, lastScore = 100, lastMove = 0, lastSent = {};
    try { on = localStorage.getItem("zzNotif") === "1"; } catch (e) {}
    /* mini service worker : obligatoire pour les notifications systeme sur Android (Chrome/Brave), inoffensif ailleurs */
    if ("serviceWorker" in navigator) { try { navigator.serviceWorker.register("sw.js").catch(function () {}); } catch (e) {} }
    function ok() { return on && !!window.Notification && Notification.permission === "granted"; }
    function soundOn() { try { return localStorage.getItem("zzGAlert") !== "0"; } catch (e) { return true; } }
    function paint() {
      if (!window.Notification) { btn.textContent = "Alertes navigateur : non supportees"; btn.disabled = true; return; }
      btn.textContent = ok() ? "Alertes navigateur : OUI" : "Alertes navigateur : NON";
    }
    btn.onclick = function () {
      if (!window.Notification) return;
      if (ok()) { on = false; try { localStorage.setItem("zzNotif", "0"); } catch (e) {} paint(); return; }
      Notification.requestPermission().then(function (prm) {
        on = prm === "granted";
        try { localStorage.setItem("zzNotif", on ? "1" : "0"); } catch (e) {}
        paint();
      });
    };
    function notify(title, body) {
      if (!ok() || !document.hidden) return;
      var now = Date.now(); if (lastSent[title] && now - lastSent[title] < 60000) return; lastSent[title] = now;
      var opts = { body: body, tag: "zz" + title.replace(/\s/g, "") };
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.ready) {
          navigator.serviceWorker.ready.then(function (reg) { reg.showNotification("ZZzzz LIVE - " + title, opts); }).catch(function () {});
        } else { new Notification("ZZzzz LIVE - " + title, opts); }
      } catch (e) {}
    }
    window.ZZ_NOTIFY = notify;
    /* bip + vibration : marchent sur Android sans permission, regles par l'interrupteur Alertes du panneau GIFs */
    var ac2 = null;
    function beep2(n) {
      if (!soundOn()) return;
      try {
        ac2 = ac2 || new (window.AudioContext || window.webkitAudioContext)(); if (ac2.state === "suspended") ac2.resume();
        for (var i = 0; i < n; i++) {
          var o = ac2.createOscillator(), g = ac2.createGain(); o.type = "square"; o.frequency.value = 880;
          var t0 = ac2.currentTime + i * 0.32;
          g.gain.setValueAtTime(0.0001, t0); g.gain.setValueAtTime(0.06, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25);
          o.connect(g); g.connect(ac2.destination); o.start(t0); o.stop(t0 + 0.26);
        }
      } catch (e) {}
    }
    function buzz(p) { if (!soundOn()) return; try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
    function onCount(n, live) {
      if (live) {
        if (n > lastN) { notify("Spectateur en plus", n + " spectateur(s) te regardent."); beep2(1); buzz(150); }
        else if (n < lastN) { notify("Spectateur en moins", "Il reste " + n + " spectateur(s)."); beep2(2); buzz([80, 60, 80]); }
        var se = document.querySelector("#hud b");
        var mm = se && se.textContent.match(/(\d+)\/100/);
        var sc = mm ? parseInt(mm[1], 10) : 100;
        if (sc < 50 && lastScore >= 50) notify("Sante du live en rouge", "Ouvre la page du live : un reglage peut aider (touche S = son seul).");
        lastScore = sc;
        var lvl = document.getElementById("lvl");
        if (lvl && lvl.textContent.replace(/[^|]/g, "").length > 0) lastMove = Date.now();
        if (lastMove && Date.now() - lastMove > 10000) notify("Plus de son", "Aucun son detecte depuis 10 secondes. Verifie ta source audio.");
      }
      lastN = n;
    }
    setInterval(function () {
      var live = false, n = lastN;
      try {
        live = document.getElementById("stop").style.display !== "none";
        var m = (document.getElementById("info").textContent || "").match(/\d+/); if (m) n = parseInt(m[0], 10);
      } catch (e) {}
      onCount(n, live);
    }, 4000);
    if (/[?&]test=1/.test(location.search)) window.__zzCount = onCount;
    paint();
  })();

  /* ---------- bandeaux d'avertissement sur la page : upload trop faible, quota relais presque epuise ---------- */
  (function () {
    var lastToast = {};
    function toast(msg, crit) {
      var now = Date.now(); if (lastToast[msg] && now - lastToast[msg] < 600000) return; lastToast[msg] = now;
      var box = document.getElementById("zztoasts");
      if (!box) {
        box = document.createElement("div"); box.id = "zztoasts";
        box.style.cssText = "position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:9999;display:flex;flex-direction:column;gap:6px;max-width:90vw";
        document.body.appendChild(box);
      }
      while (box.children.length >= 3) box.removeChild(box.firstChild);
      var d = document.createElement("div");
      d.style.cssText = "background:#111;color:#fff;font:13px Arial,sans-serif;padding:10px 14px;border-left:5px solid " + (crit ? "#c00" : "#e07b00") + ";box-shadow:0 2px 8px rgba(0,0,0,.4)";
      d.textContent = msg;
      box.appendChild(d);
      setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 8000);
    }
    window.ZZTOAST = toast;

    /* quota relais : estimation locale des Mo envoyes via le relais ce mois-ci (le compte gratuit en offre environ 500) */
    var QUOTA_MB = 500, WARN1 = 400, WARN2 = 480;
    function monthKey() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1); }
    function relayGet() {
      try {
        var o = JSON.parse(localStorage.getItem("zzRelay") || "{}");
        if (o.month !== monthKey()) o = { month: monthKey(), mb: 0 };
        return o;
      } catch (e) { return { month: monthKey(), mb: 0 }; }
    }
    function relaySave(o) { try { localStorage.setItem("zzRelay", JSON.stringify(o)); } catch (e) {} }
    function liveOn() { return document.getElementById("stop").style.display !== "none"; }

    var lastCapIdx = -1;
    function checkSnap(snap, secs) {
      if (!snap || !liveOn()) return;
      /* upload trop faible : le palier auto a du descendre a Moyen ou pire */
      if (snap.mode === "auto" && snap.tierCap) {
        var idx = ZZABR.tiers().indexOf(snap.tierCap);
        if (idx >= 2 && idx > lastCapIdx) {
          var n = snap.viewers.length;
          toast("Upload trop faible pour " + n + " spectateur(s) en haute qualite : passage automatique en " + snap.tierCap + ".", false);
          if (window.ZZ_NOTIFY) ZZ_NOTIFY("Upload trop faible", "Passage automatique en " + snap.tierCap + " pour " + n + " spectateur(s). Ferme ce qui utilise ta connexion.");
        }
        if (idx >= 0) lastCapIdx = idx;
      }
      /* quota relais : cumul local des Mo envoyes via le relais TURN */
      var add = 0;
      snap.viewers.forEach(function (v) { if (v.relay && v.kbps) add += v.kbps * 1000 / 8 * secs; });
      if (add > 0) {
        var o = relayGet(); o.mb += add / 1048576; relaySave(o);
        if (o.mb >= WARN2 && !o.w2) {
          o.w2 = 1; relaySave(o);
          toast("Quota relais bientot epuise : environ " + Math.round(o.mb) + " Mo sur ~" + QUOTA_MB + " Mo gratuits ce mois-ci. Passe en mode YouTube pour les gros lives.", true);
          if (window.ZZ_NOTIFY) ZZ_NOTIFY("Quota relais bientot epuise", Math.round(o.mb) + " Mo utilises sur ~" + QUOTA_MB + " Mo gratuits ce mois-ci.");
        } else if (o.mb >= WARN1 && !o.w1) {
          o.w1 = 1; relaySave(o);
          toast("Quota relais presque epuise : environ " + Math.round(o.mb) + " Mo sur ~" + QUOTA_MB + " Mo gratuits ce mois-ci. Les spectateurs lointains restent en qualite reduite.", false);
          if (window.ZZ_NOTIFY) ZZ_NOTIFY("Quota relais presque epuise", Math.round(o.mb) + " Mo utilises sur ~" + QUOTA_MB + " Mo gratuits ce mois-ci.");
        }
      }
    }
    setInterval(function () { if (window.ZZABR) checkSnap(ZZABR.snapshot(), 4); }, 4000);
    if (/[?&]test=1/.test(location.search)) window.__zzCheckSnap = checkSnap;
  })();

  /* ---------- anti-veille : ecran allume pendant le live + avertissement si la page passe en arriere-plan ---------- */
  (function () {
    var lock = null, wasLive = false, hiddenDuring = false;
    function liveOn() { return document.getElementById("stop").style.display !== "none"; }
    function jLine(t) { var d = new Date(); jLines.push(d.toTimeString().slice(0, 8) + " " + t + "\n"); renderJournal(); }
    function ask() {
      if (!("wakeLock" in navigator)) return;
      navigator.wakeLock.request("screen").then(function (l) {
        if (lock) return;
        lock = l;
        jLine("Anti-veille active : l'ecran reste allume pendant le live.");
        l.addEventListener("release", function () { lock = null; });
      }).catch(function () {});
    }
    function drop() { if (lock) { try { lock.release(); } catch (e) {} lock = null; } }
    setInterval(function () {
      var live = liveOn();
      if (live && !wasLive) { hiddenDuring = false; ask(); }
      if (!live && wasLive) drop();
      wasLive = live;
    }, 1000);
    document.addEventListener("visibilitychange", function () {
      if (!liveOn()) return;
      if (document.hidden) {
        hiddenDuring = true;
        if (window.ZZ_NOTIFY) ZZ_NOTIFY("Page en arriere-plan", "Sur telephone, le live peut se couper quand la page est cachee. Reviens sur la page du live.");
      } else if (hiddenDuring) {
        hiddenDuring = false;
        if (window.ZZTOAST) ZZTOAST("La page est passee en arriere-plan pendant le live : sur telephone, ca peut couper le son ou l'image. Garde la page au premier plan.", true);
        ask(); // le systeme libere l'anti-veille quand la page se cache : on le redemande au retour
      }
    });
  })();

  /* ---------- panneau QUALITE : mode auto/manuel, palier, type de contenu ---------- */
  (function () {
    var qm = document.getElementById("qmode"), qt = document.getElementById("qtier"), qc = document.getElementById("qcontent"), qcur = document.getElementById("qcur"), qcap = document.getElementById("qcap");
    if (!qm || !qt || !qc || !qcur || !window.ZZABR) return;
    if (qcap) {
      try { qcap.value = localStorage.getItem("zzQCap") || "0"; } catch (e) {}
      ZZABR.setCap(parseInt(qcap.value, 10) || 0);
      qcap.onchange = function () {
        var b = parseInt(qcap.value, 10) || 0; ZZABR.setCap(b);
        try { localStorage.setItem("zzQCap", String(b)); } catch (e) {}
        jLine(b ? "Qualite : plafond de debit regle a " + (b / 1000000) + " Mb/s (ta connexion garde de la marge)." : "Qualite : plafond de debit automatique.");
      };
    }
    function jLine(t) { var d = new Date(); jLines.push(d.toTimeString().slice(0, 8) + " " + t + "\n"); renderJournal(); }
    var savedTier = 0;
    try { qm.value = localStorage.getItem("zzQMode") || "auto"; } catch (e) {}
    try { qc.value = localStorage.getItem("zzQContent") || "balanced"; } catch (e) {}
    try { savedTier = parseInt(localStorage.getItem("zzQTier") || "0", 10) || 0; } catch (e) {}
    ZZABR.setMode(qm.value); ZZABR.setContent(qc.value); ZZABR.setTier(savedTier);
    (function () {
      var names = ZZABR.tiers();
      qt.innerHTML = "";
      names.forEach(function (name, i) { var o = document.createElement("option"); o.value = String(i); o.textContent = name; qt.appendChild(o); });
      qt.value = String(Math.min(savedTier, names.length - 1));
    })();
    function syncVis() { qt.style.display = qm.value === "manual" ? "" : "none"; }
    syncVis();
    qm.onchange = function () {
      ZZABR.setMode(qm.value); syncVis();
      try { localStorage.setItem("zzQMode", qm.value); } catch (e) {}
      jLine("Qualite : mode " + (qm.value === "manual" ? "manuel (tu choisis le palier)" : "auto") + ".");
    };
    qt.onchange = function () {
      var i = parseInt(qt.value, 10) || 0; ZZABR.setTier(i);
      try { localStorage.setItem("zzQTier", String(i)); } catch (e) {}
      jLine("Qualite : palier manuel " + (ZZABR.tiers()[i] || "?") + ".");
    };
    qc.onchange = function () {
      ZZABR.setContent(qc.value);
      try { localStorage.setItem("zzQContent", qc.value); } catch (e) {}
      jLine("Qualite : contenu " + qc.options[qc.selectedIndex].text + ".");
    };
    setInterval(function () {
      var s = ZZABR.snapshot(); if (!s) return;
      qcur.textContent = "Palier : " + (s.tierCap || "-") + (s.mode === "manual" ? " (manuel)" : " (auto)") + " - environ " + s.maxViewers + " spectateurs HD max";
    }, 2000);
  })();

  /* ---------- panneau SPECTATEURS : liste en direct + retirer/bloquer ---------- */
  (function () {
    var box = document.getElementById("speclist"); if (!box) return;
    function row(txt, actions) {
      var d = document.createElement("div"); d.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:4px 0;border-bottom:1px solid #ddd;font-size:13px";
      var s = document.createElement("span"); s.textContent = txt; s.style.cssText = "flex:1;min-width:200px"; d.appendChild(s);
      actions.forEach(function (a) { var b = document.createElement("button"); b.className = "sec"; b.style.cssText = "padding:3px 10px;font-size:12px"; b.textContent = a.t; b.onclick = a.f; d.appendChild(b); });
      return d;
    }
    function paint() {
      if (!rtc || !rtc.viewers) { box.innerHTML = '<div style="font-size:13px;color:#666;padding:4px 0">Le panneau spectateurs apparait quand le live est lance.</div>'; return; }
      var vs = rtc.viewers(), snap = window.ZZABR ? ZZABR.snapshot() : null, stats = {};
      if (snap) snap.viewers.forEach(function (v) { stats[v.id] = v; });
      box.innerHTML = "";
      if (!vs.length) { box.innerHTML = '<div style="font-size:13px;color:#666;padding:4px 0">Aucun spectateur connecte.</div>'; }
      vs.forEach(function (v) {
        var st = stats[v.abr] || {};
        var txt = "Spectateur " + v.id.slice(0, 4) + " - " + (v.open ? (st.relay ? "relais" : "direct") + ", " + (st.tier || "?") + ", " + (st.kbps || 0) + " kb/s" + (st.rtt != null ? ", rtt " + Math.round(st.rtt) + " ms" : "") + (st.lost != null ? ", pertes " + Math.round(st.lost * 100) + "%" : "") + (v.vq && Date.now() - v.vq.at < 10000 ? " | vu : " + Math.round(v.vq.fps) + " i/s, perte " + (v.vq.loss * 100).toFixed(1) + " %, gigue " + Math.round(v.vq.jit) + " ms" : "") : "connexion...");
        var acts = [
          { t: "Retirer", f: function () { rtc.kick(v.id); paint(); } },
          { t: "Bloquer", f: function () { rtc.block(v.id); paint(); } }
        ];
        if (v.chat) {
          var muted = window.ZZ_CHAT_MUTED && ZZ_CHAT_MUTED(v.chat);
          if (muted) txt += " - chat muet";
          acts.push({ t: muted ? "Retablir chat" : "Muet chat", f: function () { if (window.ZZ_CHAT_MUTE) ZZ_CHAT_MUTE(v.chat, !muted); paint(); } });
        }
        box.appendChild(row(txt, acts));
      });
      var bl = rtc.blockedList ? rtc.blockedList() : [];
      if (bl.length) {
        var h = document.createElement("div"); h.style.cssText = "font-size:13px;font-weight:700;margin-top:8px"; h.textContent = "Bloques (reviennent impossible tant que bloque) :"; box.appendChild(h);
        bl.forEach(function (id) { box.appendChild(row("Spectateur " + id.slice(0, 4), [{ t: "Debloquer", f: function () { rtc.unblock(id); paint(); } }])); });
      }
    }
    setInterval(paint, 3000); paint();
  })();
