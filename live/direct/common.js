// ID du diffuseur (identique sur la page spectateur et la page diffuseur)
var HOST_ID = "zzzzz-live-7k3q9x2m";
var ICE = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }, { urls: "stun:stun.cloudflare.com:3478" }, { urls: "turn:global.relay.metered.ca:80", username: "e7f239eb93d636570e487c5a", credential: "xN3aekkpFgTATmxg" }, { urls: "turn:global.relay.metered.ca:80?transport=tcp", username: "e7f239eb93d636570e487c5a", credential: "xN3aekkpFgTATmxg" }, { urls: "turn:global.relay.metered.ca:443", username: "e7f239eb93d636570e487c5a", credential: "xN3aekkpFgTATmxg" }, { urls: "turns:global.relay.metered.ca:443?transport=tcp", username: "e7f239eb93d636570e487c5a", credential: "xN3aekkpFgTATmxg" } ] };
try { if (new URLSearchParams(location.search).get("noturn") === "1") ICE.iceServers = ICE.iceServers.filter(function (s) { return String(s.urls).indexOf("turn") !== 0; }); } catch (e) {} /* ?noturn=1: pour les tests, ne consomme pas le quota TURN */
function addLine(log, name, text, sys) {
  var d = document.createElement("div");
  if (sys) { d.className = "sys"; d.textContent = text; }
  else { var b = document.createElement("b"); b.textContent = name; d.appendChild(b); d.appendChild(document.createTextNode(text)); }
  log.appendChild(d);
  while (log.children.length > 200) log.removeChild(log.firstChild);
  log.scrollTop = log.scrollHeight;
}
