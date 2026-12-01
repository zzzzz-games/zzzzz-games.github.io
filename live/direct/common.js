// ID du diffuseur (identique sur la page spectateur et la page diffuseur)
var HOST_ID = "zzzzz-live-7k3q9x2m";
var ICE = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }] };
function addLine(log, name, text, sys) {
  var d = document.createElement("div");
  if (sys) { d.className = "sys"; d.textContent = text; }
  else { var b = document.createElement("b"); b.textContent = name; d.appendChild(b); d.appendChild(document.createTextNode(text)); }
  log.appendChild(d);
  while (log.children.length > 200) log.removeChild(log.firstChild);
  log.scrollTop = log.scrollHeight;
}
