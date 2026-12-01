(function () {
  document.getElementById("links").innerHTML = (window.LINKS || []).map(function (l) { return '<a href="' + l.u + '">' + l.t + '</a>'; }).join("");
  var v = document.getElementById("v"), st = document.getElementById("status"), log = document.getElementById("log"),
      snd = document.getElementById("snd"), info = document.getElementById("info");
  var nameEl = document.getElementById("name"), textEl = document.getElementById("text");
  nameEl.value = localStorage.getItem("zz_name") || "";
  var verified = !ZZ_KEYS, pendingStream = null, nonce = "", rtc, lastSent = 0;
  function setStatus(t) { st.textContent = t; st.style.display = t ? "block" : "none"; }
  function showStream(s) { v.srcObject = s; setStatus(""); v.play().catch(function () {}); snd.style.display = "inline-block"; }
  setStatus("Connexion...");
  rtc = ZZRTC.viewer({
    onServer: function (ok) { if (ok) setStatus("Connexion au live..."); else setStatus("Connexion au serveur..."); },
    onOpen: function () {
      setStatus(v.srcObject ? "" : "Le live n'a pas encore commence. Reste sur la page.");
      verified = !ZZ_KEYS; 
      if (ZZ_KEYS) { nonce = ZZAuth.b64(crypto.getRandomValues(new Uint8Array(16))); rtc.send({ t: "hello", nonce: nonce }); }
      else addLine(log, "", "Connecte au chat", true);
    },
    onStream: function (s) { if (verified) showStream(s); else pendingStream = s; },
    onStreamEnd: function () { v.srcObject = null; setStatus("Le live est termine."); snd.style.display = "none"; },
    onClosed: function () { v.srcObject = null; pendingStream = null; snd.style.display = "none"; info.textContent = ""; setStatus("Pas de live pour le moment. Cette page se reconnecte toute seule."); },
    onData: async function (m) {
      if (!m) return;
      if (m.t === "auth") {
        if (!verified && await ZZAuth.verify(ZZ_KEYS, "zz-live:" + nonce, String(m.sig || ""))) {
          verified = true; addLine(log, "", "Connecte au chat", true);
          if (pendingStream) showStream(pendingStream);
        }
        return;
      }
      if (!verified) return;
      if (m.t === "chat") addLine(log, String(m.n || "").slice(0, 20) + ": ", String(m.x || "").slice(0, 300));
      else if (m.t === "count") info.textContent = m.n + (m.n > 1 ? " spectateurs" : " spectateur");
    }
  });
  snd.onclick = function () { v.muted = !v.muted; snd.textContent = v.muted ? "Activer le son" : "Couper le son"; v.play(); };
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
