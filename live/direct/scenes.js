/* ZZSCENES - moteur de scenes : ecran / cam / ecran+cam (PiP) / pause.
   Tout est local (canvas + captureStream), rien de tiers. La piste video
   sortante ne change JAMAIS pendant le live : seul le dessin du canvas change,
   donc les spectateurs ne subissent aucune renegociation ni coupure. */
window.ZZSCENES = (function () {
  var cv = document.createElement("canvas"); cv.width = 1280; cv.height = 720;
  var ctx = cv.getContext("2d");
  var stream = cv.captureStream(0); /* images poussees a la demande : marche meme onglet en arriere-plan */
  var track = stream.getVideoTracks()[0];
  var sources = {}; /* id -> {video, track} */
  var scene = "pause";
  var bgImg = null;
  /* Filtre image applique aux sources video (ce que voient les spectateurs) :
     "none" | "negatif" | "thermique". La scene PAUSE reste toujours normale. */
  var fxName = "none";
  var FX = {
    none: "none",
    negatif: "invert(1)",
    thermique: "grayscale(1) sepia(1) hue-rotate(-25deg) saturate(4) contrast(1.15)"
  };
  function setBg(dataUrl) {
    bgImg = null;
    if (!dataUrl) return;
    var im = new Image(); im.onload = function () { bgImg = im; }; im.src = dataUrl;
  }
  function mkVideo(t) {
    var v = document.createElement("video"); v.muted = true; v.playsInline = true; v.autoplay = true;
    v.srcObject = new MediaStream([t]); v.play().catch(function () {});
    return v;
  }
  function add(id, t) {
    if (sources[id]) remove(id);
    sources[id] = { video: mkVideo(t), track: t };
  }
  function remove(id) {
    if (!sources[id]) return;
    sources[id].video.srcObject = null; delete sources[id];
  }
  function cover(v, x, y, w, h) {
    if (!v || !v.videoWidth) { ctx.fillStyle = "#000"; ctx.fillRect(x, y, w, h); return; }
    var vr = v.videoWidth / v.videoHeight, r = w / h, sw, sh, sx, sy;
    if (vr > r) { sh = v.videoHeight; sw = sh * r; sx = (v.videoWidth - sw) / 2; sy = 0; }
    else { sw = v.videoWidth; sh = sw / r; sx = 0; sy = (v.videoHeight - sh) / 2; }
    try { ctx.drawImage(v, sx, sy, sw, sh, x, y, w, h); } catch (e) { ctx.fillStyle = "#000"; ctx.fillRect(x, y, w, h); }
  }
  function drawPause(W, H) {
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    if (bgImg && bgImg.naturalWidth) {
      var vr = bgImg.naturalWidth / bgImg.naturalHeight, r = W / H, sw, sh, sx, sy;
      if (vr > r) { sh = bgImg.naturalHeight; sw = sh * r; sx = (bgImg.naturalWidth - sw) / 2; sy = 0; }
      else { sw = bgImg.naturalWidth; sh = sw / r; sx = 0; sy = (bgImg.naturalHeight - sh) / 2; }
      try { ctx.drawImage(bgImg, sx, sy, sw, sh, 0, 0, W, H); } catch (e) {}
      ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(0, 0, W, H);
    }
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = "700 110px Arial, Helvetica, sans-serif";
    ctx.fillText("ZZzzz", W / 2, H / 2 - 40);
    ctx.font = "700 34px Arial, Helvetica, sans-serif"; ctx.fillStyle = "#ff3d0a";
    ctx.fillText("PAUSE - CA REVIENT", W / 2, H / 2 + 60);
  }
  function draw() {
    var W = cv.width, H = cv.height, s = sources;
    var hasScreen = s.screen && s.screen.track.readyState === "live";
    var hasCam = s.cam && s.cam.track.readyState === "live";
    if (scene === "pause" || (!hasScreen && !hasCam)) { drawPause(W, H); }
    else {
      ctx.filter = FX[fxName] || "none";
      if (scene === "cam" && hasCam) cover(s.cam.video, 0, 0, W, H);
      else if (scene === "pip" && hasCam && hasScreen) {
        cover(s.screen.video, 0, 0, W, H);
        var pw = Math.round(W * 0.25), ph = Math.round(pw * 9 / 16), px = W - pw - 24, py = H - ph - 24;
        ctx.filter = "none"; ctx.fillStyle = "#000"; ctx.fillRect(px - 4, py - 4, pw + 8, ph + 8);
        ctx.filter = FX[fxName] || "none"; cover(s.cam.video, px, py, pw, ph);
        ctx.filter = "none"; ctx.strokeStyle = "#ff3d0a"; ctx.lineWidth = 4; ctx.strokeRect(px - 2, py - 2, pw + 4, ph + 4);
      }
      else if (hasScreen) cover(s.screen.video, 0, 0, W, H);
      else cover(s.cam.video, 0, 0, W, H);
      ctx.filter = "none";
    }
    if (track.requestFrame) track.requestFrame();
  }
  /* setInterval (pas rAF) : l'onglet diffuseur est souvent en arriere-plan (Ableton devant).
     Chrome ne bride pas les timers d'un onglet qui joue du son (ZZAUDIO actif). */
  setInterval(draw, 66); /* ~15 images/s, colle au partage d'ecran */
  return {
    add: add, remove: remove,
    has: function (id) { var s = sources[id]; return !!(s && s.track.readyState === "live"); },
    setScene: function (s) { scene = s; },
    scene: function () { return scene; },
    setBg: setBg,
    setFilter: function (f) { fxName = FX[f] ? f : "none"; },
    filter: function () { return fxName; },
    outTrack: function () {
      if (track.readyState === "ended") { stream = cv.captureStream(0); track = stream.getVideoTracks()[0]; }
      return track;
    }
  };
})();
