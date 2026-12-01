// Outils de signature (ECDSA P-256) + chiffrement de la cle privee par mot de passe (PBKDF2 + AES-GCM)
var ZZAuth = (function () {
  var enc = new TextEncoder();
  function b64(buf) { var a = new Uint8Array(buf), s = ""; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  async function deriveKey(pass, salt) {
    var base = await crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt, iterations: 300000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  return {
    b64: b64, unb64: unb64,
    // Cree une paire de cles; renvoie {pub, enc} a mettre dans keys.js
    generate: async function (pass) {
      var kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
      var pub = await crypto.subtle.exportKey("jwk", kp.publicKey);
      var priv = await crypto.subtle.exportKey("jwk", kp.privateKey);
      var salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      var key = await deriveKey(pass, salt);
      var ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, key, enc.encode(JSON.stringify(priv)));
      return { pub: pub, enc: { s: b64(salt), i: b64(iv), c: b64(ct) } };
    },
    // Dechiffre la cle privee avec le mot de passe; renvoie une CryptoKey de signature, ou null si mauvais mot de passe
    unlock: async function (keys, pass) {
      try {
        var key = await deriveKey(pass, unb64(keys.enc.s));
        var pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(keys.enc.i) }, key, unb64(keys.enc.c));
        return await crypto.subtle.importKey("jwk", JSON.parse(new TextDecoder().decode(pt)), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
      } catch (e) { return null; }
    },
    sign: async function (privKey, text) { return b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, privKey, enc.encode(text))); },
    verify: async function (keys, text, sigB64) {
      try {
        var pk = await crypto.subtle.importKey("jwk", keys.pub, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
        return await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pk, unb64(sigB64), enc.encode(text));
      } catch (e) { return false; }
    }
  };
})();
