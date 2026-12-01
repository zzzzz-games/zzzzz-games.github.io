// Outils de signature (ECDSA P-256). La cle privee reste dans le navigateur du diffuseur, jamais publiee.
var ZZAuth = (function () {
  var enc = new TextEncoder();
  function b64(buf) { var a = new Uint8Array(buf), s = ""; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  return {
    b64: b64, unb64: unb64,
    // Cle de ce navigateur: la cle privee est NON EXPORTABLE et reste dans IndexedDB de cet appareil. Seule la cle publique (JWK) peut etre copiee.
    localOpen: function () {
      return new Promise(function (res, rej) { var r = indexedDB.open("zz-auth", 1); r.onupgradeneeded = function () { r.result.createObjectStore("k"); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; });
    },
    localLoad: async function () {
      try {
        var db = await ZZAuth.localOpen();
        return await new Promise(function (res) { var q = db.transaction("k").objectStore("k").get("host"); q.onsuccess = function () { res(q.result || null); }; q.onerror = function () { res(null); }; });
      } catch (e) { return null; }
    },
    localCreate: async function () {
      var kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign", "verify"]);
      var pub = await crypto.subtle.exportKey("jwk", kp.publicKey);
      var db = await ZZAuth.localOpen();
      await new Promise(function (res, rej) { var tx = db.transaction("k", "readwrite"); tx.objectStore("k").put({ priv: kp.privateKey, pub: pub }, "host"); tx.oncomplete = res; tx.onerror = function () { rej(tx.error); }; });
      return pub;
    },
    sign: async function (privKey, text) { return b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, privKey, enc.encode(text))); },
    verify: async function (keys, text, sigB64) {
      try {
        var pubs = (keys && keys.pubs) || (keys && keys.pub ? [keys.pub] : []);
        for (var i = 0; i < pubs.length; i++) {
          try { var pk = await crypto.subtle.importKey("jwk", pubs[i], { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]); if (await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pk, unb64(sigB64), enc.encode(text))) return true; } catch (e) {}
        }
        return false;
      } catch (e) { return false; }
    }
  };
})();
