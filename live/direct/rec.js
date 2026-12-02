/* Enregistrement local du live (page diffuseur). Bouton REC: enregistre le flux ecran+son sur le PC du diffuseur, rien n'est envoye a un tiers. Sauvegarde par morceaux sur disque via File System Access API quand dispo (Chrome/Edge), sinon telechargement a la fin. Format: mp4 si le navigateur sait, sinon webm (YouTube accepte les deux). Format et qualite reglables, indicateur duree + taille, avertissement espace disque. */
(function () {
  if (!window.ZZ_CHAT_HOST) return;
  var btn = null, ind = null, rec = null, writable = null, chunks = [], t0 = 0, timer = 0, mime = "", bytes = 0;
  var QUALS = { haute: { v: 6000000, a: 192000 }, moyenne: { v: 2500000, a: 128000 }, basse: { v: 1000000, a: 96000 } };
  function pickMime(fmt) {
    var mp4 = ['video/mp4;codecs="avc1.42E01E,mp4a.40.2"', "video/mp4"];
    var webm = ['video/webm;codecs=vp9,opus', "video/webm"];
    var c = fmt === "mp4" ? mp4 : fmt === "webm" ? webm : mp4.concat(webm);
    for (var i = 0; i < c.length; i++) { try { if (window.MediaRecorder && MediaRecorder.isTypeSupported(c[i])) return c[i]; } catch (e) {} }
    return "";
  }
  function fmt(ms) { var s = Math.floor(ms / 1000), m = Math.floor(s / 60); return (m < 10 ? "0" : "") + m + ":" + ((s % 60) < 10 ? "0" : "") + (s % 60); }
  function fmtSize(b) { return b >= 1e9 ? (b / 1e9).toFixed(2) + " Go" : Math.max(0.1, b / 1e6).toFixed(1) + " Mo"; }
  function sel(id, label, opts, cur) {
    var w = document.createElement("span"); w.style.cssText = "display:none;align-items:center;gap:4px;font-size:12px;color:#111";
    var l = document.createElement("span"); l.textContent = label; w.appendChild(l);
    var s = document.createElement("select"); s.id = id; s.style.cssText = "font:inherit;padding:1px 2px";
    opts.forEach(function (o) { var op = document.createElement("option"); op.value = o[0]; op.textContent = o[1]; if (o[0] === cur) op.selected = true; s.appendChild(op); });
    w.appendChild(s); return w;
  }
  function build() {
    if (btn) return;
    var bar = document.getElementById("mainbar") || document.querySelector(".bar"); if (!bar) return;
    btn = document.createElement("button"); btn.id = "rec"; btn.className = "sec"; btn.textContent = "REC"; btn.style.display = "none";
    ind = document.createElement("span"); ind.style.cssText = "display:none;align-items:center;gap:7px;color:#c00;font-weight:700";
    ind.innerHTML = '<span style="width:12px;height:12px;background:#c00;display:inline-block"></span><span id="rect">0:00</span><span id="recs" style="color:#111;font-weight:400"></span>';
    var wf = sel("recfmt", "Format:", [["auto", "Auto"], ["mp4", "MP4"], ["webm", "WebM"]], localStorage.getItem("zzRecF") || "auto");
    var wq = sel("recq", "Qualite:", [["haute", "Haute"], ["moyenne", "Moyenne"], ["basse", "Basse"]], localStorage.getItem("zzRecQ") || "haute");
    wf.firstChild.nextSibling.onchange = function (e) { localStorage.setItem("zzRecF", e.target.value); };
    wq.firstChild.nextSibling.onchange = function (e) { localStorage.setItem("zzRecQ", e.target.value); };
    var warn = document.createElement("span"); warn.id = "recwarn"; warn.style.cssText = "display:none;color:#c00;font-weight:700;font-size:12px"; warn.textContent = "Espace disque faible";
    var dl = document.createElement("a"); dl.id = "recdl"; dl.className = "sec"; dl.textContent = "Telecharger la video"; dl.style.cssText = "display:none;text-decoration:none";
    dl.onclick = function () { if (!window.__recBlob) return; var a = document.createElement("a"); a.href = URL.createObjectURL(window.__recBlob.b); a.download = window.__recBlob.n; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 30000); dl.style.display = "none"; };
    bar.appendChild(btn); bar.appendChild(ind); bar.appendChild(wf); bar.appendChild(wq); bar.appendChild(warn); bar.appendChild(dl);
    btn.onclick = toggle;
    setInterval(function () {
      var v = document.getElementById("v"), on = !!(v && v.srcObject);
      btn.style.display = on ? "inline-block" : "none";
      wf.style.display = on && !rec ? "inline-flex" : "none";
      wq.style.display = on && !rec ? "inline-flex" : "none";
      if (!on && rec) stop();
    }, 1000);
  }
  async function checkDisk() {
    var warn = document.getElementById("recwarn"); if (!warn) return;
    warn.style.display = "none";
    try {
      if (navigator.storage && navigator.storage.estimate) {
        var e = await navigator.storage.estimate();
        var free = (e.quota || 0) - (e.usage || 0);
        if (free > 0 && free < 2e9) warn.style.display = "inline";
      }
    } catch (x) {}
  }
  async function start() {
    var v = document.getElementById("v"); if (!v || !v.srcObject || rec) return;
    var fmtWanted = localStorage.getItem("zzRecF") || "auto";
    mime = pickMime(fmtWanted); if (!mime) mime = pickMime("auto");
    if (!mime) { btn.textContent = "REC impossible"; return; }
    var q = QUALS[localStorage.getItem("zzRecQ") || "haute"] || QUALS.haute;
    var ext = mime.indexOf("mp4") >= 0 ? "mp4" : "webm";
    writable = null; chunks = []; bytes = 0;
    checkDisk();
    if (window.showSaveFilePicker) {
      try {
        var d = new Date(), pad = function (x) { return (x < 10 ? "0" : "") + x; };
        var h = await showSaveFilePicker({ suggestedName: "zzzzz-live-" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "-" + pad(d.getHours()) + pad(d.getMinutes()) + "." + ext, types: [{ description: "Video", accept: { [mime.split(";")[0]]: ["." + ext] } }] });
        writable = await h.createWritable();
      } catch (e) { writable = null; /* annule ou impossible: enregistrement en memoire, telechargement a la fin */ }
    }
    try { rec = new MediaRecorder(v.srcObject, { mimeType: mime, videoBitsPerSecond: q.v, audioBitsPerSecond: q.a }); }
    catch (e) { try { rec = new MediaRecorder(v.srcObject); } catch (e2) { btn.textContent = "REC impossible"; rec = null; return; } }
    rec.ondataavailable = async function (e) {
      if (!e.data || !e.data.size) return;
      bytes += e.data.size;
      if (writable) { try { await writable.write(e.data); } catch (x) { chunks.push(e.data); } }
      else chunks.push(e.data);
    };
    rec.onstop = async function () {
      var r = rec; rec = null; clearInterval(timer); ind.style.display = "none"; btn.textContent = "REC";
      if (writable) { try { await writable.close(); } catch (x) {} writable = null; }
      if (chunks.length) {
        var b = new Blob(chunks, { type: mime.split(";")[0] }); chunks = [];
        window.__recBlob = { b: b, n: "zzzzz-live-" + Date.now() + "." + (mime.indexOf("mp4") >= 0 ? "mp4" : "webm") };
        var dl = document.getElementById("recdl"); if (dl) dl.style.display = "inline-block";
      }
      window.__recDone = true;
    };
    window.__recBlob = null; var dlb = document.getElementById("recdl"); if (dlb) dlb.style.display = "none";
    rec.start(5000);
    t0 = Date.now(); ind.style.display = "inline-flex"; btn.textContent = "Stop REC";
    timer = setInterval(function () {
      var el = document.getElementById("rect"); if (el) el.textContent = fmt(Date.now() - t0);
      var es = document.getElementById("recs"); if (es) es.textContent = bytes ? "· " + fmtSize(bytes) : "";
    }, 500);
  }
  function stop() { if (rec && rec.state !== "inactive") rec.stop(); }
  function toggle() { if (rec) stop(); else start(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
