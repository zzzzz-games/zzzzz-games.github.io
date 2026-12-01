/* Petite balle orange qui rebondit sur l'ecran du live et sur les GIFs (simulation locale sur chaque ecran; les positions des GIFs etant partagees, tout le monde voit les memes rebonds). */
(function () {
  var box = document.querySelector(".video"); if (!box) return;
  var el = document.createElement("div"); el.id = "zzball";
  el.style.cssText = "position:absolute;width:26px;height:26px;border-radius:50%;background:#ff3d0a;border:2px solid #111;z-index:4;pointer-events:none;display:none;left:0;top:0;will-change:transform";
  box.appendChild(el);
  var x = 0, y = 0, vx = 130, vy = 95, R = 15, shown = false, last = 0;
  function tick(t) {
    requestAnimationFrame(tick);
    var r = box.getBoundingClientRect();
    if (r.width < 50 || r.height < 50) { last = t; return; }
    if (!shown) { shown = true; el.style.display = "block"; x = r.width * 0.3; y = r.height * 0.3; }
    var dt = Math.min(0.05, (t - last) / 1000) || 0.016; last = t;
    x += vx * dt; y += vy * dt;
    if (x < R) { x = R; vx = Math.abs(vx); }
    if (x > r.width - R) { x = r.width - R; vx = -Math.abs(vx); }
    if (y < R) { y = R; vy = Math.abs(vy); }
    if (y > r.height - R) { y = r.height - R; vy = -Math.abs(vy); }
    var gifs = document.querySelectorAll("#gifly img");
    for (var i = 0; i < gifs.length; i++) {
      var g = gifs[i].getBoundingClientRect(); if (!g.width) continue;
      var cx = g.left + g.width / 2 - r.left, cy = g.top + g.height / 2 - r.top;
      var dx = x - cx, dy = y - cy, rad = R + Math.max(g.width, g.height) / 2;
      var d2 = dx * dx + dy * dy;
      if (d2 < rad * rad && d2 > 0.01) {
        var d = Math.sqrt(d2), sp = Math.max(280, Math.sqrt(vx * vx + vy * vy) * 1.05);
        vx = dx / d * sp; vy = dy / d * sp;
        x = cx + dx / d * rad; y = cy + dy / d * rad;
      }
    }
    el.style.transform = "translate3d(" + (x - R).toFixed(1) + "px," + (y - R).toFixed(1) + "px,0)";
  }
  requestAnimationFrame(tick);
})();
