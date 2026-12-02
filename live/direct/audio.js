/* ZZAUDIO : mixeur audio du diffuseur. Toutes les sources (son ecran/systeme, micros, entrees) passent par un AudioContext
   commun : gain par entree, mute, limiteur anti-saturation, sortie unique vers le live. Tout reste local au navigateur. */
var ZZAUDIO = (function () {
  var ctx = null, limiter = null, dest = null, inputs = [], onChange = null;
  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -6; limiter.knee.value = 3; limiter.ratio.value = 12; limiter.attack.value = 0.003; limiter.release.value = 0.25;
      dest = ctx.createMediaStreamDestination();
      limiter.connect(dest);
      return true;
    } catch (e) { ctx = null; return false; }
  }
  function addSource(track, label) {
    if (!ensure() || !track) return null;
    try {
      var src = ctx.createMediaStreamSource(new MediaStream([track]));
      var g = ctx.createGain();
      src.connect(g); g.connect(limiter);
      var inp = { src: src, gain: g, track: track, label: label || "Entree", muted: false };
      inputs.push(inp);
      track.onended = function () { removeSource(inp); };
      if (onChange) onChange();
      return inp;
    } catch (e) { return null; }
  }
  function removeSource(inp) {
    var i = inputs.indexOf(inp); if (i < 0) return;
    try { inp.src.disconnect(); inp.gain.disconnect(); } catch (e) {}
    inputs.splice(i, 1);
    if (onChange) onChange();
  }
  function outTrack() { return dest && dest.stream.getAudioTracks()[0] ? dest.stream.getAudioTracks()[0] : null; }
  function setGain(inp, v) { if (inp && inp.gain) inp.gain.gain.value = Math.max(0, Math.min(2, v)); }
  function setMute(inp, m) { if (inp) { inp.muted = !!m; if (inp.gain) inp.gain.gain.value = inp.muted ? 0 : (inp.__vol != null ? inp.__vol : 1); } }
  /* Opus pour la musique : stereo, debit moyen haut, FEC anti-pertes, DTX coupe. Applique a l'offre SDP du diffuseur. */
  function mungeSdp(sdp) {
    try {
      var pts = [], lines = sdp.split("\r\n");
      lines.forEach(function (l) { var m = l.match(/^a=rtpmap:(\d+) opus\/48000/); if (m) pts.push(m[1]); });
      if (!pts.length) return sdp;
      var has = {};
      lines.forEach(function (l) { var m = l.match(/^a=fmtp:(\d+) /); if (m) has[m[1]] = true; });
      pts.forEach(function (pt) { if (!has[pt]) lines.push("a=fmtp:" + pt + " minptime=10"); });
      return lines.map(function (l) {
        var m = l.match(/^a=fmtp:(\d+) (.*)$/);
        if (m && pts.indexOf(m[1]) >= 0) {
          var p = m[2];
          p = p.replace(/;?\s*stereo=\d/g, "").replace(/;?\s*useinbandfec=\d/g, "").replace(/;?\s*usedtx=\d/g, "").replace(/;?\s*maxaveragebitrate=\d+/g, "");
          return "a=fmtp:" + m[1] + " " + p + ";stereo=1;useinbandfec=1;usedtx=0;maxaveragebitrate=160000";
        }
        return l;
      }).join("\r\n");
    } catch (e) { return sdp; }
  }
  return {
    addSource: addSource, removeSource: removeSource, outTrack: outTrack, setGain: setGain, setMute: setMute,
    mungeSdp: mungeSdp, inputs: function () { return inputs; }, ready: function () { return !!ctx; },
    onChange: function (f) { onChange = f; },
    close: function () { try { ctx && ctx.close(); } catch (e) {} ctx = null; limiter = null; dest = null; inputs = []; }
  };
})();
