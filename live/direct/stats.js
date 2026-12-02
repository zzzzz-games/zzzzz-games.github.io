/* ZZSTATS : mesures WebRTC par spectateur (getStats). Aucune donnée envoyée à un tiers, tout reste dans le navigateur du diffuseur. */
var ZZSTATS = (function () {
  function sample(pc) {
    return pc.getStats().then(function (st) {
      var m = {}; st.forEach(function (s) { m[s.id] = s; });
      var out = { bytes: 0, fps: 0, frames: 0, qLimit: "", rtt: null, avail: null, fracLost: null, jitter: null, relay: false, ts: Date.now() };
      var sel = null, localId = null;
      st.forEach(function (s) {
        if (s.type === "outbound-rtp" && s.kind === "video") { out.bytes = s.bytesSent || 0; out.fps = s.framesPerSecond || 0; out.frames = s.framesEncoded || 0; out.qLimit = s.qualityLimitationReason || ""; }
        if (s.type === "transport" && s.selectedCandidatePairId) sel = s.selectedCandidatePairId;
        if (s.type === "candidate-pair" && s.state === "succeeded" && s.nominated) sel = sel || s.id;
      });
      var pair = sel && m[sel];
      if (pair) {
        if (pair.currentRoundTripTime != null) out.rtt = pair.currentRoundTripTime * 1000;
        if (pair.availableOutgoingBitrate != null) out.avail = pair.availableOutgoingBitrate;
        localId = pair.localCandidateId;
        var l = m[pair.localCandidateId], r = m[pair.remoteCandidateId];
        out.relay = !!((l && l.candidateType === "relay") || (r && r.candidateType === "relay"));
      }
      st.forEach(function (s) {
        if (s.type === "remote-inbound-rtp" && s.kind === "video") { if (s.fractionLost != null) out.fracLost = s.fractionLost; if (s.jitter != null) out.jitter = s.jitter * 1000; if (out.rtt == null && s.roundTripTime != null) out.rtt = s.roundTripTime * 1000; }
      });
      var prev = pc.__stPrev;
      pc.__stPrev = { bytes: out.bytes, ts: out.ts };
      out.kbps = prev ? Math.max(0, Math.round((out.bytes - prev.bytes) * 8 / (out.ts - prev.ts))) : 0;
      return out;
    }).catch(function () { return null; });
  }
  return { sample: sample };
})();
