/* ZZABR : adaptation dynamique du débit (ne jamais saturer l'upload du diffuseur).
   Budget d'upload global estimé en continu, réparti entre spectateurs ; le son ne se dégrade jamais avant l'image ;
   descente rapide de palier, remontée lente (hystérésis) ; spectateurs en relais TURN → palier bas sans pénaliser les autres. */
var ZZABR = (function () {
  var TIERS = [
    { name: "Max", w: 1920, fps: 30, v: 5000000, a: 160000 },
    { name: "Haut", w: 1600, fps: 30, v: 3000000, a: 128000 },
    { name: "Moyen", w: 1280, fps: 30, v: 1800000, a: 128000 },
    { name: "Bas", w: 960, fps: 24, v: 900000, a: 96000 },
    { name: "Secours", w: 640, fps: 15, v: 400000, a: 96000 }
  ];
  var viewers = {}, budget = 6000000, budgetInit = false, capBps = 0;
  var mode = "auto", manualTier = 0, content = "balanced", stableSince = 0;
  var last = { n: 0, kbps: 0, budget: 0, tierCap: 0 };
  function tierFromBudget(n) {
    if (n < 1) n = 1;
    for (var i = 0; i < TIERS.length; i++) { if ((TIERS[i].v + TIERS[i].a) * n <= budget * 0.8) return i; }
    return TIERS.length - 1;
  }
  function apply(pc, tierIdx) {
    var t = TIERS[Math.max(0, Math.min(TIERS.length - 1, tierIdx))];
    pc.getSenders().forEach(function (snd) {
      if (!snd.track) return;
      try {
        var p = snd.getParameters(); if (!p.encodings || !p.encodings.length) p.encodings = [{}];
        if (snd.track.kind === "video") {
          var w = (snd.track.getSettings && snd.track.getSettings().width) || 1280;
          p.encodings[0].maxBitrate = t.v; p.encodings[0].maxFramerate = t.fps;
          p.encodings[0].scaleResolutionDownBy = Math.max(1, w / t.w);
          try { p.degradationPreference = content === "detail" ? "maintain-resolution" : (content === "motion" ? "maintain-framerate" : "balanced"); } catch (e) {}
          try { snd.track.contentHint = content === "detail" ? "detail" : "motion"; } catch (e) {}
        } else { p.encodings[0].maxBitrate = t.a; }
        snd.setParameters(p).catch(function () {});
      } catch (e) {}
    });
  }
  function tick() {
    var ids = Object.keys(viewers), n = ids.length, minAvail = null, total = 0, done = 0;
    last.n = n;
    if (!n) { last.kbps = 0; return; }
    ids.forEach(function (id) {
      var vw = viewers[id], pc = vw.pc;
      if (!pc || pc.connectionState === "closed") { delete viewers[id]; if (++done === ids.length) finish(ids, minAvail); return; }
      ZZSTATS.sample(pc).then(function (s) {
        done++;
        if (s) {
          vw.last = s; total += s.kbps; vw.relay = s.relay;
          if (!s.relay && s.avail) minAvail = (minAvail == null) ? s.avail : Math.min(minAvail, s.avail);
          if (s.rtt != null) vw.rttBase = (vw.rttBase == null) ? s.rtt : Math.min(vw.rttBase, s.rtt);
          var healthBad = (s.fracLost != null && s.fracLost > 0.035) || s.qLimit === "bandwidth" || s.qLimit === "cpu" || (s.rtt != null && vw.rttBase != null && s.rtt > vw.rttBase * 1.6);
          vw.badNow = !!healthBad;
          if (healthBad) { vw.bad = (vw.bad || 0) + 1; vw.good = 0; } else { vw.good = (vw.good || 0) + 1; vw.bad = 0; }
        }
        if (done === ids.length) finish(ids, minAvail, total);
      });
    });
    function finish(ids, minAvail, total) {
      var now = Date.now(), anyBad = false;
      ids.forEach(function (id) { var vw = viewers[id]; if (vw && vw.badNow) anyBad = true; });
      if (minAvail != null && !budgetInit) { budget = minAvail; budgetInit = true; }
      if (anyBad) { budget = Math.max(400000, Math.round(budget * 0.72)); stableSince = 0; }
      else { if (!stableSince) stableSince = now; if (now - stableSince >= 45000) { budget = Math.min(budget + 250000, minAvail != null ? minAvail : 10000000); stableSince = now; } }
      if (budget < 400000) budget = 400000;
      if (capBps > 0 && budget > capBps) budget = capBps;
      last.kbps = total || 0; last.budget = budget;
      var cap = mode === "manual" ? manualTier : tierFromBudget(n);
      last.tierCap = cap;
      ids.forEach(function (id) {
        var vw = viewers[id]; if (!vw || !vw.pc) return;
        var want = cap;
        if (vw.relay) want = Math.max(want, TIERS.length - 2); // relais TURN : palier Bas ou pire
        if (vw.bad >= 2) { vw.tier = Math.min(TIERS.length - 1, (vw.tier || 0) + 1); vw.bad = 0; vw.good = 0; }
        else if (vw.good >= 15 && vw.tier > want) { vw.tier = vw.tier - 1; vw.good = 0; }
        if (vw.tier == null || vw.tier > want) vw.tier = want;
        if (vw.tier !== vw.applied) { apply(vw.pc, vw.tier); vw.applied = vw.tier; }
      });
    }
  }
  function add(pc) {
    if (!pc || pc.__abrId) return;
    pc.__abrId = "v" + Math.random().toString(36).slice(2, 9);
    viewers[pc.__abrId] = { pc: pc, tier: null, applied: -1, bad: 0, good: 0 };
  }
  function remove(pc) { if (pc && pc.__abrId) delete viewers[pc.__abrId]; }
  return {
    add: add, remove: remove, tick: tick, apply: apply,
    setMode: function (m) { mode = m === "manual" ? "manual" : "auto"; Object.keys(viewers).forEach(function (id) { viewers[id].tier = null; }); },
    setTier: function (i) { manualTier = Math.max(0, Math.min(TIERS.length - 1, i | 0)); },
    setContent: function (c) { content = (c === "detail" || c === "motion") ? c : "balanced"; Object.keys(viewers).forEach(function (id) { viewers[id].applied = -1; }); },
    setCap: function (b) { capBps = (b | 0) > 0 ? (b | 0) : 0; },
    maxViewers: function () { var t = TIERS[TIERS.length - 2]; return Math.max(1, Math.min(40, Math.floor(budget * 0.8 / (t.v + t.a)))); },
    tiers: function () { return TIERS.map(function (t) { return t.name; }); },
    snapshot: function () {
      return { budget: budget, kbps: last.kbps, tierCap: TIERS[last.tierCap] && TIERS[last.tierCap].name, mode: mode, content: content, cap: capBps, maxViewers: this.maxViewers(),
        viewers: Object.keys(viewers).map(function (id) { var vw = viewers[id], s = vw.last || {}; return { id: id, tier: TIERS[vw.applied] ? TIERS[vw.applied].name : "?", relay: !!vw.relay, kbps: s.kbps || 0, fps: s.fps || 0, rtt: s.rtt, lost: s.fracLost, q: s.qLimit }; }) };
    }
  };
})();
