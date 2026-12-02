/* ZZHUD : tableau de bord du diffuseur. Tout est calculé localement, rien n'est envoyé à un tiers.
   Score de santé 0-100, mini-courbes 60 s (débit total + pire RTT), métriques en direct
   (débit, fps, perte, RTT, CPU limité, upload dispo, spectateurs direct/relais), checklist pré-live. */
var ZZHUD = (function () {
  var box = null, scoreEl = null, cv = null, metEl = null, listEl = null, samples = [], MAXS = 60;
  function el(t, c, parent) { var e = document.createElement(t); if (c) e.className = c; if (parent) parent.appendChild(e); return e; }
  function ensure() {
    if (box || !document.getElementById("audiobar")) return;
    box = el("div", "", document.getElementById("audiobar")); box.id = "hud";
    box.style.cssText = "font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#111;border:2px solid #111;padding:6px 10px;margin:6px 0;background:#fff";
    var top = el("div", "", box);
    scoreEl = el("b", "", top); scoreEl.style.cssText = "font-size:16px;margin-right:10px";
    cv = el("canvas", "", top); cv.width = 240; cv.height = 36; cv.style.cssText = "vertical-align:middle;border:1px solid #ccc";
    metEl = el("div", "", box); metEl.style.cssText = "margin-top:4px;line-height:1.5";
    listEl = el("div", "", box); listEl.style.cssText = "margin-top:4px;line-height:1.5";
    setInterval(update, 1000);
  }
  function check(name, ok) { return '<span style="color:' + (ok ? "#0a0" : "#c00") + '">' + (ok ? "OK" : "..") + "</span> " + name; }
  function metric(name, val, ok) { return '<span style="color:' + (ok ? "#111" : "#c00") + '">' + name + " : <b>" + val + "</b></span>"; }
  function update() {
    var snap = window.ZZABR ? ZZABR.snapshot() : null;
    var v = document.getElementById("v"), lvl = document.getElementById("lvl");
    var audioOn = v && v.srcObject && v.srcObject.getAudioTracks().some(function (t) { return t.readyState === "live"; });
    var moving = lvl && lvl.textContent.replace(/[^|]/g, "").length > 0;
    var score = 100, worstRtt = 0, worstLost = 0, anyBad = false, anyRelay = false, anyCpu = false;
    var nDirect = 0, nRelay = 0, fpsSum = 0, fpsN = 0;
    if (snap) {
      snap.viewers.forEach(function (vw) {
        if (vw.rtt != null && vw.rtt > worstRtt) worstRtt = vw.rtt;
        if (vw.lost != null && vw.lost > worstLost) worstLost = vw.lost;
        if (vw.fps) { fpsSum += vw.fps; fpsN++; }
        if (vw.lost > 0.035 || vw.q === "bandwidth" || vw.q === "cpu") anyBad = true;
        if (vw.q === "cpu") anyCpu = true;
        if (vw.relay) { anyRelay = true; nRelay++; } else nDirect++;
      });
      if (anyBad) score -= 30; if (anyRelay) score -= 10;
      if (snap.budget < 1500000) score -= 20;
    }
    if (v && v.srcObject && !audioOn) score -= 40;
    if (score < 0) score = 0;
    samples.push({ k: snap ? snap.kbps : 0, r: worstRtt }); if (samples.length > MAXS) samples.shift();
    scoreEl.textContent = "Sante live : " + score + "/100";
    scoreEl.style.color = score >= 80 ? "#0a0" : (score >= 50 ? "#c80" : "#c00");
    var c = cv.getContext("2d"); c.clearRect(0, 0, cv.width, cv.height);
    var maxK = 1; samples.forEach(function (s) { if (s.k > maxK) maxK = s.k; });
    c.strokeStyle = "#0a0"; c.beginPath();
    samples.forEach(function (s, i) { var x = i * (cv.width / MAXS), y = cv.height - (s.k / maxK) * (cv.height - 4) - 2; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
    c.strokeStyle = "#c00"; c.beginPath();
    samples.forEach(function (s, i) { var x = i * (cv.width / MAXS), y = cv.height - Math.min(s.r, 1000) / 1000 * (cv.height - 4) - 2; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
    var fpsAvg = fpsN ? Math.round(fpsSum / fpsN) : 0;
    metEl.innerHTML = [
      metric("Debit envoye", (snap ? snap.kbps : 0) + " kb/s", true),
      metric("FPS envoyes", fpsAvg, fpsAvg >= 15 || !snap || !snap.viewers.length),
      metric("Perte paquets", (worstLost * 100).toFixed(1) + " %", worstLost <= 0.035),
      metric("Pire RTT", Math.round(worstRtt) + " ms", worstRtt <= 400),
      metric("CPU limite", anyCpu ? "OUI" : "non", !anyCpu),
      metric("Upload dispo", (snap ? Math.round(snap.budget / 1000) : "?") + " kb/s", !snap || snap.budget >= 1500000),
      metric("Spectateurs", nDirect + " direct / " + nRelay + " relais", true)
    ].join(" &middot; ");
    var live = v && v.srcObject;
    listEl.innerHTML = [
      check("Ecran partage", !!live),
      check("Son capte", !!audioOn),
      check("Niveau son bouge", !!moving),
      check("Spectateurs : " + (snap ? snap.viewers.length : 0) + " / max " + (snap ? snap.maxViewers : "?"), true),
      check("Budget upload estime : " + (snap ? Math.round(snap.budget / 1000) : "?") + " kb/s", !snap || snap.budget >= 1500000)
    ].join("<br>");
  }
  return { ensure: ensure };
})();
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { ZZHUD.ensure(); }); else ZZHUD.ensure();
