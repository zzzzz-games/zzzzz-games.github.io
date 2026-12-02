// Connexion directe (WebRTC) avec signalisation par Supabase Realtime (gratuit)
var ZZRTC = (function () {
  try { ICE.iceCandidatePoolSize = 2; } catch (e) {}
  var SUPA_URL = "https://yascqopdkfglhslbnbmw.supabase.co";
  var SUPA_KEY = "sb_publishable_m2IiCyaE3hcW77y4ZNZOew_OwkZESAI";
  var ROOM = "zz-live-7k3q9x2m" + (new URLSearchParams(location.search).get("room") ? "-" + new URLSearchParams(location.search).get("room").replace(/[^a-z0-9]/gi, "").slice(0, 12) : "");
  function channel(onSig, onStatus) {
    var api = { status: "", send: function (p) { try { return api.ch.send({ type: "broadcast", event: "sig", payload: p }); } catch (e) {} } };
    var sb = window.supabase.createClient(SUPA_URL, SUPA_KEY, { realtime: { worker: true } });
    api.sb = sb;
    api.ch = sb.channel(ROOM, { config: { broadcast: { self: false } } });
    api.ch.on("broadcast", { event: "sig" }, function (m) { try { onSig(m.payload); } catch (e) {} });
    api.ch.subscribe(function (s) { api.status = s; if (onStatus) onStatus(s); });
    return api;
  }
  function tick(fn, ms) {
    try { var w = new Worker(URL.createObjectURL(new Blob(["setInterval(function(){postMessage(1)}," + ms + ")"], { type: "text/javascript" }))); w.onmessage = fn; }
    catch (e) { setInterval(fn, ms); }
  }
  function gathered(pc, ms) {
    return new Promise(function (res) {
      if (pc.iceGatheringState === "complete") return res();
      var t = setTimeout(done, ms);
      function done() { pc.removeEventListener("icegatheringstatechange", ch); clearTimeout(t); res(); }
      function ch() { if (pc.iceGatheringState === "complete") done(); }
      pc.addEventListener("icegatheringstatechange", ch);
    });
  }
  function rid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }

  function host(o) {
    var views = {}, stream = null, sg;
    var vidOff = false, blocked = {};
    try { (JSON.parse(localStorage.getItem("zzHostBlock") || "[]") || []).forEach(function (x) { blocked[String(x).slice(0, 24)] = 1; }); } catch (e) {}
    function saveBlocked() { try { localStorage.setItem("zzHostBlock", JSON.stringify(Object.keys(blocked))); } catch (e) {} }
    function count() { return Object.keys(views).filter(function (k) { return views[k].open; }).length; }
    function bc(m) { Object.keys(views).forEach(function (k) { var d = views[k].dc; if (d && d.readyState === "open") d.send(JSON.stringify(m)); }); }
    function log(t) { if (o.onLog) o.onLog(t); }
    function pushCount() { var n = count(); o.onViewers(n); bc({ t: "count", n: n }); }
    function drop(id, v) {
      if (views[id] !== v) return;
      if (window.ZZABR && v.pc) ZZABR.remove(v.pc);
      try { v.dc && v.dc.close(); } catch (e) {} try { v.pc.close(); } catch (e) {}
      delete views[id];
      callQ = callQ.filter(function (x) { return x.id !== id; });
      if (callCur && callCur.id === id) callCut(); else qSend();
      pushCount();
    }
    /* ---- Mode radio : appel en direct d'un spectateur, UN seul a l'antenne, rien d'audible avant acceptation du diffuseur ---- */
    var callQ = [], callCur = null, callPc = null, lastCut = {};
    function qSend() {
      callQ.forEach(function (x, i) { var v = views[x.id]; if (v && v.dc && v.dc.readyState === "open") { try { v.dc.send(JSON.stringify({ t: "callst", s: "wait", pos: i + 1 })); } catch (e) {} } });
      if (o.onCallQ) o.onCallQ(callQ.slice(), callCur ? { id: callCur.id, n: callCur.n } : null);
    }
    function callAsk(id, n) {
      if (callCur && callCur.id === id) return;
      if (Date.now() - (lastCut[id] || 0) < 60000) return; /* anti-spam : 60 s apres un refus ou une coupure */
      if (callQ.some(function (x) { return x.id === id; }) || callQ.length >= 20) return;
      callQ.push({ id: id, n: String(n || "Anonyme").slice(0, 20) });
      log("demande d'antenne : " + String(n || "un spectateur").slice(0, 20) + " (panneau ANTENNE, a toi de choisir).");
      qSend();
    }
    function callRefuse(id) {
      if (!callQ.some(function (x) { return x.id === id; })) return;
      callQ = callQ.filter(function (x) { return x.id !== id; }); lastCut[id] = Date.now();
      var v = views[id]; if (v && v.dc && v.dc.readyState === "open") { try { v.dc.send(JSON.stringify({ t: "callst", s: "off" })); } catch (e) {} }
      qSend();
    }
    function callAccept(id) {
      if (callCur) { log("un intervenant est deja a l'antenne : coupe-le d'abord, un seul a la fois."); return; }
      var it = callQ.filter(function (x) { return x.id === id; })[0]; if (!it) return;
      var v = views[id]; if (!v || !v.dc || v.dc.readyState !== "open") { callQ = callQ.filter(function (x) { return x.id !== id; }); qSend(); return; }
      callQ = callQ.filter(function (x) { return x.id !== id; });
      callCur = it; callPc = new RTCPeerConnection(ICE); var me = callPc;
      callPc.onicecandidate = function (e) { if (e.candidate && callPc === me) { try { v.dc.send(JSON.stringify({ t: "call-ice", c: e.candidate })); } catch (x) {} } };
      callPc.ontrack = function (e) { if (callPc === me && o.onCallAudio) o.onCallAudio(e.streams[0], it.id, it.n); };
      callPc.onconnectionstatechange = function () { if (callPc === me && (callPc.connectionState === "failed" || callPc.connectionState === "closed")) callCut(); };
      callPc.addTransceiver("audio", { direction: "recvonly" });
      callPc.createOffer().then(function (of) { return callPc.setLocalDescription(of); }).then(function () { return gathered(callPc, 1500); }).then(function () {
        if (callPc !== me || !callCur || callCur.id !== id) return;
        try { v.dc.send(JSON.stringify({ t: "call-off", sdp: callPc.localDescription })); } catch (e) {}
      }).catch(function () { callCut(); });
      try { v.dc.send(JSON.stringify({ t: "callst", s: "on" })); } catch (e) {}
      bc({ t: "callon", n: it.n });
      log(it.n + " passe a l'antenne : tout le monde l'entend. Tu peux le couper a tout moment (panneau ANTENNE).");
      qSend();
    }
    function callCut() {
      if (!callCur) return;
      var it = callCur; callCur = null; lastCut[it.id] = Date.now();
      try { callPc && callPc.close(); } catch (e) {} callPc = null;
      var v = views[it.id]; if (v && v.dc && v.dc.readyState === "open") { try { v.dc.send(JSON.stringify({ t: "callst", s: "off" })); } catch (e) {} }
      bc({ t: "calloff" });
      if (o.onCallAudioEnd) o.onCallAudioEnd(it.id);
      log(it.n + " n'est plus a l'antenne.");
      qSend();
    }
    /* Quota TURN gratuit limite: si la connexion d'un spectateur passe par le relais TURN, on reduit le debit video pour economiser le quota */
    function checkRelay(v, id) {
      if (!v.pc || views[id] !== v) return;
      v.pc.getStats().then(function (st) {
        var m = {}, sel = null; st.forEach(function (s) { m[s.id] = s; if (s.type === "transport" && s.selectedCandidatePairId) sel = s.selectedCandidatePairId; });
        var pr = sel && m[sel]; if (!pr) return; var l = m[pr.localCandidateId], rm = m[pr.remoteCandidateId];
        var relay = !!((l && l.candidateType === "relay") || (rm && rm.candidateType === "relay"));
        if (relay !== !!v.pc.__relay) { v.pc.__relay = relay; log("spectateur " + id.slice(0, 4) + " : " + (relay ? "connexion par relais de secours (sa qualite est reduite, les autres spectateurs ne sont pas touches, rien a faire)" : "connexion directe (bonne qualite)")); applyParams(v.pc); }
      }).catch(function () {});
    }
    function addTracks(v) {
      if (!stream) return;
      stream.getTracks().forEach(function (t) { if (!v.pc.getSenders().some(function (s) { return s.track === t; })) v.pc.addTrack(t, stream); });
      if (vidOff) vsend(v.pc, null);
    }
    function vsend(pc, track) { /* mode son seul: la piste video n'est plus envoyee (le micro/son continue), sans renegociation */
      try { pc.getTransceivers().forEach(function (tr) { if (tr.receiver && tr.receiver.track && tr.receiver.track.kind === "video" && tr.sender) tr.sender.replaceTrack(track).catch(function () {}); }); } catch (e) {}
    }
    function applyParams(pc) {
      pc.getSenders().forEach(function (snd) {
        if (!snd.track) return;
        try {
          var p = snd.getParameters(); if (!p.encodings || !p.encodings.length) p.encodings = [{}];
          if (snd.track.kind === "video") {
            var w = (snd.track.getSettings && snd.track.getSettings().width) || 1280;
            if (pc.__relay) { p.encodings[0].maxBitrate = 450000; p.encodings[0].maxFramerate = 10; p.encodings[0].scaleResolutionDownBy = Math.max(1, w / 640); } else { p.encodings[0].maxBitrate = 5500000; p.encodings[0].maxFramerate = 20; p.encodings[0].scaleResolutionDownBy = 1; try { p.degradationPreference = "maintain-resolution"; } catch (e) {} } try { snd.track.contentHint = "detail"; } catch (e) {}
          } else { p.encodings[0].maxBitrate = pc.__relay ? 96000 : 128000; }
          snd.setParameters(p).catch(function () {});
        } catch (e) {}
      });
    }
    function make(id) {
      if (views[id]) { if (!views[id].open && Date.now() - views[id].t < 12000) return; drop(id, views[id]); }
      var pc = new RTCPeerConnection(ICE), v = { pc: pc, open: false, pend: [], t: Date.now(), last: 0, cands: [], offer: null, answered: false };
      if (window.ZZABR) ZZABR.add(pc);
      views[id] = v;
      
      pc.onnegotiationneeded = async function () {
        try { var off = await pc.createOffer(); if (window.ZZAUDIO && ZZAUDIO.mungeSdp) off = { type: off.type, sdp: ZZAUDIO.mungeSdp(off.sdp) }; await pc.setLocalDescription(off); await gathered(pc, 1500); v.answered = false; v.offer = pc.localDescription; v.sent = true; sg.send({ t: "offer", to: id, from: "host", sdp: pc.localDescription }); } catch (e) {}
      };
      pc.onconnectionstatechange = function () { if (pc.connectionState === "failed" || pc.connectionState === "closed") { log("spectateur " + id.slice(0, 4) + " : connexion coupee. S'il revient, il se reconnectera tout seul, rien a faire."); drop(id, v); } };
      pc.oniceconnectionstatechange = function () {
        var etat = { checking: "connexion en cours...", connected: "connecte", completed: "connecte", disconnected: "connexion instable : reprise automatique en cours, rien a faire", failed: "connexion echouee : reprise automatique en cours, rien a faire" }[pc.iceConnectionState];
        if (etat) log("spectateur " + id.slice(0, 4) + " : " + etat);
        if (pc.iceConnectionState === "disconnected") setTimeout(function () { if (views[id] === v && pc.iceConnectionState === "disconnected") { try { pc.restartIce(); } catch (e) {} } }, 3000);
      };
      pc.onicecandidate = function (e) { if (e.candidate && v.sent) sg.send({ t: "ice", to: id, from: "host", c: e.candidate }); };
      addTracks(v);
      v.dc = pc.createDataChannel("d");
      v.dc.onopen = function () { v.open = true; pushCount(); setTimeout(function () { checkRelay(v, id); }, 3000); var rci = setInterval(function () { if (views[id] !== v || !v.open) clearInterval(rci); else checkRelay(v, id); }, 15000); try { if (vidOff) v.dc.send(JSON.stringify({ t: "mode", m: "audio" })); } catch (e) {} try { var av = o.avatar && o.avatar(); if (av) v.dc.send(JSON.stringify({ t: "avatar", d: av })); var bg = o.bg && o.bg(); if (bg) v.dc.send(JSON.stringify({ t: "bg", d: bg })); var bn = o.ban && o.ban(); if (bn) v.dc.send(JSON.stringify({ t: "ban", d: bn })); } catch (e) {} };
      v.dc.onclose = function () { v.open = false; drop(id, v); };
      v.dc.onmessage = async function (ev) {
        var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (!m) return;
        if (m.t === "hello" && typeof m.nonce === "string" && m.nonce.length < 64 && o.sign) { v.dc.send(JSON.stringify({ t: "auth", sig: await o.sign("zz-live:" + m.nonce) })); try { var av = o.avatar && o.avatar(); if (av) v.dc.send(JSON.stringify({ t: "avatar", d: av })); var bg = o.bg && o.bg(); if (bg) v.dc.send(JSON.stringify({ t: "bg", d: bg })); var bn = o.ban && o.ban(); if (bn) v.dc.send(JSON.stringify({ t: "ban", d: bn })); } catch (e) {} return; }
        if (m.t === "vq") { v.vq = { fps: +m.fps || 0, loss: +m.loss || 0, jit: +m.jit || 0, at: Date.now() }; return; }
        if (m.t === "callreq") { callAsk(id, m.n); return; }
        if (m.t === "callx") { if (callCur && callCur.id === id) callCut(); else callRefuse(id); return; }
        if (m.t === "call-ans") { if (callCur && callCur.id === id && callPc) callPc.setRemoteDescription(m.sdp).catch(function () {}); return; }
        if (m.t === "call-ice") { if (callCur && callCur.id === id && callPc && callPc.remoteDescription) callPc.addIceCandidate(m.c).catch(function () {}); return; }
        if (m.t !== "chat") return;
        if (Date.now() - v.last < 800) return; v.last = Date.now();
        var n = String(m.n || "Anonyme").slice(0, 20), x = String(m.x || "").slice(0, 300);
        if (x) o.onChat(n, x);
      };
    }
    function onSig(m) {
      if (!m) return;
      if (m.t === "join" && typeof m.from === "string") { if (blocked[m.from]) { sg.send({ t: "banned", to: m.from }); return; } if (count() < (window.ZZABR ? ZZABR.maxViewers() : 40)) { make(m.from); if (views[m.from] && typeof m.chat === "string") views[m.from].chat = m.chat.slice(0, 16); } return; }
      if (m.to !== "host") return;
      var v = views[m.from]; if (!v) return;
      if (m.t === "answer") {
        if (v.answered) return; v.answered = true;
        v.pc.setRemoteDescription(m.sdp).then(function () { applyParams(v.pc); v.pend.splice(0).forEach(function (c) { v.pc.addIceCandidate(c).catch(function () {}); }); }).catch(function () {});
      } else if (m.t === "ice") {
        if (v.pc.remoteDescription) v.pc.addIceCandidate(m.c).catch(function () {}); else v.pend.push(m.c);
      }
    }
    var lastOk = Date.now();
    function start() {
      sg = channel(onSig, function (s) {
        if (s === "SUBSCRIBED") { lastOk = Date.now(); o.onState(true, "Serveur : connecte"); sg.send({ t: "hostup" }); }
        else o.onState(false, "Serveur : reconnexion (" + s + ")...");
      });
    }
    start();
    tick(function () {
      if (sg.status === "SUBSCRIBED") { lastOk = Date.now(); return; }
      if (Date.now() - lastOk > 25000) { try { sg.sb.removeAllChannels(); } catch (e) {} lastOk = Date.now(); start(); }
    }, 5000);
    tick(function () { Object.keys(views).forEach(function (k) { var v = views[k]; if (!v.open && Date.now() - v.t > 45000) drop(k, v); }); }, 5000);
    tick(function () {
      Object.keys(views).forEach(function (k) {
        var v = views[k]; if (v.open || sg.status !== "SUBSCRIBED") return;
        if (!v.answered && v.offer) sg.send({ t: "offer", to: k, from: "host", sdp: v.offer });
      });
    }, 4000);
    var n15 = 0; tick(function () { if (sg.status === "SUBSCRIBED" && ++n15 % 3 === 0) sg.send({ t: "hostup" }); }, 5000);
    tick(function () { if (window.ZZABR) ZZABR.tick(); Object.keys(views).forEach(function (k) { var v = views[k]; if (v.open && v.dc) { try { v.dc.send(JSON.stringify({ t: "hb", ts: Date.now() })); } catch (e) {} } }); }, 2000);
    return {
      broadcast: bc, count: count,
      viewers: function () { return Object.keys(views).map(function (id) { var v = views[id]; return { id: id, open: v.open, abr: (v.pc && v.pc.__abrId) || "", vq: v.vq || null, chat: v.chat || "" }; }); },
      blockedList: function () { return Object.keys(blocked); },
      kick: function (id) { var v = views[id]; if (v) { log("spectateur " + id.slice(0, 4) + " : retire par toi. Il peut revenir quand il veut."); drop(id, v); } },
      block: function (id) {
        blocked[id] = 1; saveBlocked(); var v = views[id];
        if (v) { try { if (v.dc && v.dc.readyState === "open") v.dc.send(JSON.stringify({ t: "banned" })); } catch (e) {} log("spectateur " + id.slice(0, 4) + " : bloque par toi. Il ne peut plus revenir tant qu'il est bloque."); var vv = v; setTimeout(function () { drop(id, vv); }, 400); }
      },
      unblock: function (id) { delete blocked[id]; saveBlocked(); },
      callAccept: callAccept, callRefuse: callRefuse, callCut: callCut,
      callState: function () { return { q: callQ.slice(), cur: callCur ? { id: callCur.id, n: callCur.n } : null }; },
      setVideo: function (on) {
        vidOff = !on; var vt = stream && stream.getVideoTracks()[0];
        Object.keys(views).forEach(function (k) { vsend(views[k].pc, on ? (vt || null) : null); });
        bc({ t: "mode", m: on ? "video" : "audio" });
      },
      videoOn: function () { return !vidOff; },
      setStream: function (s) {
        stream = s;
        if (s) s.getTracks().forEach(function (t) {
          var quoi = t.kind === "audio" ? "le son" : "l'image";
          if (!t.onended) t.onended = function () { log("Attention : " + quoi + " s'est coupe" + (t.kind === "audio" ? " : verifie ta source audio." : " : les spectateurs voient l'ecran d'attente. Pour relancer : Arreter le live puis DEMARRER, et repartage ton ecran.")); };
          t.onmute = function () { log("Attention : " + quoi + " n'arrive plus (rien ne joue ?)."); };
          t.onunmute = function () { log(quoi + " est revenu."); };
        });
        Object.keys(views).forEach(function (k) {
          var v = views[k];
          if (s) addTracks(v); else v.pc.getSenders().forEach(function (snd) { try { v.pc.removeTrack(snd); } catch (e) {} });
        });
      }
    };
  }

  function viewer(o) {
    var id = rid(), pc = null, dc = null, open = false, pend = [], sg, since = 0, cands = [], lastOffer = "", answer = null, ansSent = false, weakSince = 0, lastHb = 0, banned = false, joined0 = false, joinTimer = 0;
    var callPc = null, callTrack = null, callOn = false;
    function dsend(m) { if (dc && dc.readyState === "open") dc.send(JSON.stringify(m)); }
    function callClose() {
      if (callPc) { try { callPc.close(); } catch (e) {} callPc = null; }
      if (callTrack) { try { callTrack.stop(); } catch (e) {} callTrack = null; }
      if (callOn) { callOn = false; if (o.onCallState) o.onCallState("off", 0); }
    }
    async function callMsg(m) {
      if (m.t === "callst") { if (m.s === "off") callClose(); if (o.onCallState) o.onCallState(m.s, m.pos | 0); return; }
      if (m.t === "call-off") {
        callClose();
        var tr = null;
        try { tr = o.callMic ? await o.callMic() : null; } catch (e) { tr = null; }
        if (!tr) { dsend({ t: "callx" }); return; }
        callPc = new RTCPeerConnection(ICE); var me = callPc; callTrack = tr;
        callPc.onicecandidate = function (e) { if (e.candidate && callPc === me) dsend({ t: "call-ice", c: e.candidate }); };
        callPc.onconnectionstatechange = function () { if (callPc === me && (callPc.connectionState === "failed" || callPc.connectionState === "closed")) callClose(); };
        callPc.addTrack(tr, new MediaStream([tr]));
        tr.onended = function () { callClose(); };
        try {
          await callPc.setRemoteDescription(m.sdp);
          var an = await callPc.createAnswer(); await callPc.setLocalDescription(an);
          await gathered(callPc, 1500);
          if (callPc === me) { dsend({ t: "call-ans", sdp: callPc.localDescription }); callOn = true; if (o.onCallState) o.onCallState("onair", 0); }
        } catch (e) { callClose(); dsend({ t: "callx" }); }
        return;
      }
      if (m.t === "call-ice") { if (callPc && callPc.remoteDescription) callPc.addIceCandidate(m.c).catch(function () {}); return; }
      if (o.onAirInfo) o.onAirInfo(m); /* callon / calloff / calllvl : infos d'antenne pour tous */
    }
    function reset() { callClose(); try { pc && pc.close(); } catch (e) {} pc = null; dc = null; open = false; pend = []; since = 0; cands = []; lastOffer = ""; answer = null; }
    function join() { if (banned) return; since = Date.now(); sg.send({ t: "join", from: id, chat: (window.ZZ_CHAT_ID || "") }); joined0 = true; }
    /* anti-tempete : apres une coupure du diffuseur, tous les spectateurs recoivent hostup en meme temps ; on etale les rejoins sur 0-3 s pour ne pas saturer la signalisation */
    function rejoin() {
      if (banned) return;
      if (!joined0) { join(); return; }
      clearTimeout(joinTimer);
      since = Date.now();
      joinTimer = setTimeout(join, Math.floor(Math.random() * 3000));
    }
    function mk() {
      pc = new RTCPeerConnection(ICE); ansSent = false; var me = pc;
      pc.onicecandidate = function (e) { if (e.candidate && ansSent && pc === me) sg.send({ t: "ice", to: "host", from: id, c: e.candidate }); };
      
      pc.ontrack = function (e) { o.onStream(e.streams[0]); e.streams[0].onremovetrack = function () { if (!e.streams[0].getTracks().length) o.onStreamEnd(); }; };
      pc.ondatachannel = function (e) {
        dc = e.channel;
        dc.onopen = function () { open = true; o.onOpen(); };
        dc.onmessage = function (ev) { var m; try { m = JSON.parse(ev.data); } catch (x) { return; } if (m && m.t === "hb") { lastHb = Date.now(); return; } if (m && m.t === "banned") { banned = true; if (o.onBanned) o.onBanned(); reset(); return; } if (m && (m.t === "call-off" || m.t === "call-ice" || m.t === "callst" || m.t === "callon" || m.t === "calloff" || m.t === "calllvl")) { callMsg(m); return; } try { o.onData(m); } catch (x) {} };
        dc.onclose = function () { open = false; if (banned) { reset(); return; } o.onClosed(); reset(); };
      };
      pc.onconnectionstatechange = function () { if (pc && pc.connectionState === "failed") { o.onClosed(); reset(); } };
      pc.oniceconnectionstatechange = function () { if (pc && pc.iceConnectionState === "disconnected") { if (!weakSince) weakSince = Date.now(); if (o.onWeak) o.onWeak(); } else if (pc && pc.iceConnectionState === "connected") { weakSince = 0; if (o.onGood) o.onGood(); } };
    }
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" && !banned && sg && sg.status === "SUBSCRIBED" && (!pc || !open || pc.connectionState !== "connected")) { reset(); o.onClosed(); rejoin(); } });
    function onSig(m) {
      if (!m) return;
      if (m.t === "hostup") { if (banned) return; if (!pc || (!open && Date.now() - since > 10000) || pc.connectionState === "failed" || pc.connectionState === "closed") { reset(); o.onClosed(); rejoin(); } return; }
      if (m.to !== id) return;
      if (m.t === "banned") { banned = true; if (o.onBanned) o.onBanned(); reset(); return; }
      if (m.t === "offer") {
        if (o.onOffer) o.onOffer();
        var key = JSON.stringify(m.sdp);
        if (pc && key === lastOffer) { if (answer) sg.send({ t: "answer", to: "host", from: id, sdp: answer }); return; }
        lastOffer = key;
        if (!pc) mk();
        var p = pc;
        p.setRemoteDescription(m.sdp).then(function () {
          pend.splice(0).forEach(function (c) { p.addIceCandidate(c).catch(function () {}); });
          return p.createAnswer();
        }).then(function (a) { return p.setLocalDescription(a); }).then(function () { return gathered(p, 1500); }).then(function () { answer = p.localDescription; ansSent = true; sg.send({ t: "answer", to: "host", from: id, sdp: answer }); }).catch(function () {});
      } else if (m.t === "ice" && pc) {
        if (pc.remoteDescription) pc.addIceCandidate(m.c).catch(function () {}); else pend.push(m.c);
      }
    }
    sg = channel(onSig, function (s) { if (s === "SUBSCRIBED") { o.onServer(true); join(); } else o.onServer(false); });
    tick(function () {
      if (sg.status !== "SUBSCRIBED") return;
      if (pc && !open && answer) sg.send({ t: "answer", to: "host", from: id, sdp: answer });
      if (!open && (Date.now() - since > 35000)) { reset(); rejoin(); }
      if (pc && pc.iceConnectionState === "disconnected" && weakSince && Date.now() - weakSince > 15000) { reset(); o.onClosed(); rejoin(); }
      if (open && lastHb && Date.now() - lastHb > 8000) { reset(); o.onClosed(); rejoin(); }
    }, 4000);
    return { pc: function () { return pc; }, isOpen: function () { return open; }, send: function (m) { if (dc && dc.readyState === "open") dc.send(JSON.stringify(m)); },
      callAsk: function (n) { if (open) dsend({ t: "callreq", n: String(n || "").slice(0, 20) }); },
      callBye: function () { dsend({ t: "callx" }); callClose(); } };
  }
  return { host: host, viewer: viewer };
})();
