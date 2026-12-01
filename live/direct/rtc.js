// Connexion directe (WebRTC) avec signalisation par Supabase Realtime (gratuit)
var ZZRTC = (function () {
  var SUPA_URL = "https://yascqopdkfglhslbnbmw.supabase.co";
  var SUPA_KEY = "sb_publishable_m2IiCyaE3hcW77y4ZNZOew_OwkZESAI";
  var ROOM = "zz-live-7k3q9x2m";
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
  function rid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }

  function host(o) {
    var views = {}, stream = null, sg;
    function count() { return Object.keys(views).filter(function (k) { return views[k].open; }).length; }
    function bc(m) { Object.keys(views).forEach(function (k) { var d = views[k].dc; if (d && d.readyState === "open") d.send(JSON.stringify(m)); }); }
    function pushCount() { var n = count(); o.onViewers(n); bc({ t: "count", n: n }); }
    function drop(id, v) {
      if (views[id] !== v) return;
      try { v.dc && v.dc.close(); } catch (e) {} try { v.pc.close(); } catch (e) {}
      delete views[id]; pushCount();
    }
    function addTracks(v) {
      if (!stream) return;
      stream.getTracks().forEach(function (t) { if (!v.pc.getSenders().some(function (s) { return s.track === t; })) v.pc.addTrack(t, stream); });
    }
    function applyParams(pc) {
      pc.getSenders().forEach(function (snd) {
        if (!snd.track) return;
        try {
          var p = snd.getParameters(); if (!p.encodings || !p.encodings.length) p.encodings = [{}];
          if (snd.track.kind === "video") {
            var w = (snd.track.getSettings && snd.track.getSettings().width) || 1280;
            p.encodings[0].maxBitrate = 2200000; p.encodings[0].maxFramerate = 24; p.encodings[0].scaleResolutionDownBy = Math.max(1, w / 1280);
          } else { p.encodings[0].maxBitrate = 128000; }
          snd.setParameters(p).catch(function () {});
        } catch (e) {}
      });
    }
    function make(id) {
      if (views[id]) { if (Date.now() - views[id].t < 12000) return; drop(id, views[id]); }
      var pc = new RTCPeerConnection(ICE), v = { pc: pc, open: false, pend: [], t: Date.now(), last: 0 };
      views[id] = v;
      pc.onicecandidate = function (e) { if (e.candidate) sg.send({ t: "ice", to: id, from: "host", c: e.candidate }); };
      pc.onnegotiationneeded = async function () {
        try { await pc.setLocalDescription(await pc.createOffer()); sg.send({ t: "offer", to: id, from: "host", sdp: pc.localDescription }); } catch (e) {}
      };
      pc.onconnectionstatechange = function () { if (pc.connectionState === "failed" || pc.connectionState === "closed") drop(id, v); };
      addTracks(v);
      v.dc = pc.createDataChannel("d");
      v.dc.onopen = function () { v.open = true; pushCount(); };
      v.dc.onclose = function () { v.open = false; drop(id, v); };
      v.dc.onmessage = async function (ev) {
        var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (!m) return;
        if (m.t === "hello" && typeof m.nonce === "string" && m.nonce.length < 64 && o.sign) { v.dc.send(JSON.stringify({ t: "auth", sig: await o.sign("zz-live:" + m.nonce) })); return; }
        if (m.t !== "chat") return;
        if (Date.now() - v.last < 800) return; v.last = Date.now();
        var n = String(m.n || "Anonyme").slice(0, 20), x = String(m.x || "").slice(0, 300);
        if (x) o.onChat(n, x);
      };
    }
    function onSig(m) {
      if (!m) return;
      if (m.t === "join" && typeof m.from === "string") { if (count() < 40) make(m.from); return; }
      if (m.to !== "host") return;
      var v = views[m.from]; if (!v) return;
      if (m.t === "answer") {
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
    var n15 = 0; tick(function () { if (sg.status === "SUBSCRIBED" && ++n15 % 3 === 0) sg.send({ t: "hostup" }); }, 5000);
    return {
      broadcast: bc, count: count,
      setStream: function (s) {
        stream = s;
        Object.keys(views).forEach(function (k) {
          var v = views[k];
          if (s) addTracks(v); else v.pc.getSenders().forEach(function (snd) { try { v.pc.removeTrack(snd); } catch (e) {} });
        });
      }
    };
  }

  function viewer(o) {
    var id = rid(), pc = null, dc = null, open = false, pend = [], sg, since = 0;
    function reset() { try { pc && pc.close(); } catch (e) {} pc = null; dc = null; open = false; pend = []; since = 0; }
    function join() { since = Date.now(); sg.send({ t: "join", from: id }); }
    function mk() {
      pc = new RTCPeerConnection(ICE);
      pc.onicecandidate = function (e) { if (e.candidate) sg.send({ t: "ice", to: "host", from: id, c: e.candidate }); };
      pc.ontrack = function (e) { o.onStream(e.streams[0]); e.streams[0].onremovetrack = function () { if (!e.streams[0].getTracks().length) o.onStreamEnd(); }; };
      pc.ondatachannel = function (e) {
        dc = e.channel;
        dc.onopen = function () { open = true; o.onOpen(); };
        dc.onmessage = function (ev) { try { o.onData(JSON.parse(ev.data)); } catch (x) {} };
        dc.onclose = function () { open = false; o.onClosed(); reset(); };
      };
      pc.onconnectionstatechange = function () { if (pc && pc.connectionState === "failed") { o.onClosed(); reset(); } };
    }
    function onSig(m) {
      if (!m) return;
      if (m.t === "hostup") { reset(); o.onClosed(); join(); return; }
      if (m.to !== id) return;
      if (m.t === "offer") {
        if (!pc) mk();
        var p = pc;
        p.setRemoteDescription(m.sdp).then(function () {
          pend.splice(0).forEach(function (c) { p.addIceCandidate(c).catch(function () {}); });
          return p.createAnswer();
        }).then(function (a) { return p.setLocalDescription(a); }).then(function () { sg.send({ t: "answer", to: "host", from: id, sdp: p.localDescription }); }).catch(function () {});
      } else if (m.t === "ice" && pc) {
        if (pc.remoteDescription) pc.addIceCandidate(m.c).catch(function () {}); else pend.push(m.c);
      }
    }
    sg = channel(onSig, function (s) { if (s === "SUBSCRIBED") { o.onServer(true); join(); } else o.onServer(false); });
    tick(function () {
      if (sg.status !== "SUBSCRIBED") return;
      if (!open && (Date.now() - since > 15000)) { reset(); join(); }
    }, 3000);
    return { pc: function () { return pc; }, isOpen: function () { return open; }, send: function (m) { if (dc && dc.readyState === "open") dc.send(JSON.stringify(m)); } };
  }
  return { host: host, viewer: viewer };
})();
