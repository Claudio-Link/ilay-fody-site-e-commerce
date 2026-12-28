/* ==========================================================================
   access.js
   Connexion à la gestion : un compte, gardé dans ce navigateur.

   Le mot de passe n'est jamais stocké, seulement son empreinte (PBKDF2).
   Limite à connaître : sans serveur, ce verrou arrête les curieux, pas une
   personne qui sait ouvrir les outils du navigateur. Les données de store.js
   ne sont pas chiffrées, car la caisse doit les lire sans mot de passe.
   ========================================================================== */
(function () {
  "use strict";

  /* true : « Se connecter » ouvre la gestion sans rien vérifier, même champs vides.
     false : identifiant et mot de passe exigés (créés à la première visite). */
  var OPEN = true;

  var app = window.IlayFody, ui = app.ui, h = ui.h;
  var ACCOUNT = "ilayfody_ops_access_v1", SESSION = "ilayfody_ops_session", FAILS = "ilayfody_ops_access_fails";
  var IDLE = 15 * 60e3, ROUNDS = 600000, MIN = 8, FREE_TRIES = 5;
  var ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sans I, L, O, 0, 1

  function json(storage, key) {
    try { return JSON.parse(storage.getItem(key)); } catch (e) { return null; }
  }
  function account() { return json(localStorage, ACCOUNT); }

  /* Empreintes ----------------------------------------------------------------- */
  function hex(bytes) { return Array.prototype.map.call(bytes, function (b) { return b.toString(16).padStart(2, "0"); }).join(""); }
  function bytes(text) { return new Uint8Array(text.match(/../g).map(function (x) { return parseInt(x, 16); })); }
  function random(n) { return crypto.getRandomValues(new Uint8Array(n)); }

  async function digest(secret, salt, rounds) {
    if (!window.crypto || !crypto.subtle) throw new Error("La connexion demande une adresse sécurisée (https) ou localhost.");
    var key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret.normalize("NFC")), "PBKDF2", false, ["deriveBits"]);
    return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: bytes(salt), iterations: rounds }, key, 256)));
  }
  async function seal(secret) {
    var salt = hex(random(16));
    return { salt: salt, rounds: ROUNDS, hash: await digest(secret, salt, ROUNDS) };
  }
  async function matches(secret, sealed) { return await digest(secret, sealed.salt, sealed.rounds) === sealed.hash; }

  function newCode() {
    var out = "";
    while (out.length < 16) {
      var n = random(1)[0];
      if (n < 248) out += ALPHABET[n % 31]; // 248 = 8 × 31 : tirage équitable
    }
    return out.match(/.{4}/g).join("-");
  }
  function cleanCode(text) { return text.toUpperCase().replace(/[^A-Z0-9]/g, ""); }

  /* Crée ou remplace le compte. Renvoie le code de secours, montré une fois. */
  async function saveAccount(user, password) {
    var code = newCode();
    var data = { v: 1, rev: hex(random(8)), user: user, password: await seal(password), recovery: await seal(cleanCode(code)) };
    localStorage.setItem(ACCOUNT, JSON.stringify(data));
    localStorage.removeItem(FAILS);
    return code;
  }

  /* Essais ratés : au-delà de cinq, l'attente double à chaque fois. */
  function waitLeft() {
    var f = json(localStorage, FAILS);
    return f && f.until > Date.now() ? Math.ceil((f.until - Date.now()) / 1000) : 0;
  }
  function failed() {
    var n = ((json(localStorage, FAILS) || {}).n || 0) + 1;
    var wait = n < FREE_TRIES ? 0 : Math.min(15 * 60e3, 30e3 * Math.pow(2, n - FREE_TRIES));
    localStorage.setItem(FAILS, JSON.stringify({ n: n, until: Date.now() + wait }));
  }
  function checkWait() {
    var s = waitLeft();
    if (s) throw new Error("Trop d'essais. Réessayez dans " + (s > 90 ? Math.ceil(s / 60) + " minutes." : s + " secondes."));
  }

  /* Session : cet onglet, jusqu'à 15 minutes sans activité ----------------------- */
  function revision() { return OPEN ? "libre" : (account() || {}).rev; }
  function openSession() { sessionStorage.setItem(SESSION, JSON.stringify({ rev: revision(), at: Date.now() })); }
  function active() {
    var s = json(sessionStorage, SESSION), rev = revision();
    return !!s && !!rev && s.rev === rev && Date.now() - s.at < IDLE;
  }
  function logout() {
    sessionStorage.removeItem(SESSION);
    location.reload(); // vide aussi la page de ses chiffres
  }

  /* Écrans ------------------------------------------------------------------------- */
  function input(props) { return h("input", Object.assign({ required: true, autocapitalize: "none", spellcheck: "false" }, props)); }
  function secret(name, autocomplete) { return input({ type: "password", name: name, autocomplete: autocomplete, maxlength: 128 }); }
  function label(text, el, hint) { return h("label.opening__field", null, text, el, hint && h("small", null, hint)); }
  function reveal(fields) {
    var box = h("input", { type: "checkbox" });
    box.addEventListener("change", function () { fields.forEach(function (f) { f.type = box.checked ? "text" : "password"; }); });
    return h("label.check", null, box, "Afficher le mot de passe");
  }
  function checkNew(one, two) {
    if (one.value.length < MIN) { one.focus(); throw new Error("Choisissez au moins " + MIN + " caractères."); }
    if (one.value !== two.value) { two.focus(); throw new Error("Les deux mots de passe ne sont pas identiques."); }
  }

  /* Formulaire : bloque le double envoi, affiche l'erreur sur place. */
  function form(cls, submitLabel, btn, run, children, after) {
    var error = h("p.form-error", { role: "alert", hidden: true });
    var ok = h("button.btn." + btn, { type: "submit" }, submitLabel);
    return h("form" + cls, { novalidate: true, on: { submit: async function (e) {
      e.preventDefault();
      if (ok.disabled) return;
      ok.disabled = true;
      error.hidden = true;
      try { await run(); } catch (x) {
        error.textContent = x.message;
        error.hidden = false;
        e.target.dispatchEvent(new CustomEvent("refus", { bubbles: true })); // le fody secoue la tête
      }
      ok.disabled = false;
    } } }, children, error, ok, after);
  }

  function guard(start) {
    var gate = ui.$("gate"), host = ui.$("gate-form");

    function enter() {
      openSession();
      gate.hidden = true;
      ui.render(host);
      ui.$("desk").hidden = false;
      watch();
      start();
      ui.$("contenu").focus({ preventScroll: true });
    }
    function show(title, lead, content) {
      ui.render(host, h("h1.opening__title", null, title), h("p.opening__lead", null, lead), content);
      var first = host.querySelector("input, button");
      if (first) first.focus();
    }
    function link(text, run) { return h("button.opening__link", { on: { click: run } }, text); }
    var till = h("a.opening__link", { href: "caisse.html" }, "Aller à la caisse");

    function create() {
      var user = input({ type: "text", name: "username", autocomplete: "username", maxlength: 40 }), one = secret("new", "new-password"), two = secret("again", "new-password");
      show("Créer l'accès", "Première visite : choisissez l'identifiant et le mot de passe qui ouvriront la gestion sur cet appareil.",
        form(".opening__fields", "Créer l'accès", "btn--accent.btn--lg", async function () {
          if (!user.value.trim()) { user.focus(); throw new Error("Indiquez un identifiant."); }
          checkNew(one, two);
          if (account()) return login(); // créé entre-temps dans un autre onglet
          showCode(await saveAccount(user.value.trim(), one.value));
        }, [label("Identifiant", user), label("Mot de passe", one, MIN + " caractères au minimum."), label("Mot de passe, encore une fois", two), reveal([one, two])], till));
    }

    function login() {
      var user = input({ type: "text", name: "username", autocomplete: "username", maxlength: 40 }), pass = secret("password", "current-password");
      show("Bon retour", "Connectez-vous pour ouvrir la gestion.",
        form(".opening__fields", "Se connecter", "btn--accent.btn--lg", async function () {
          if (OPEN) return enter();
          checkWait();
          var a = account();
          var good = await matches(pass.value, a.password);
          if (!good || user.value.trim().toLowerCase() !== a.user.toLowerCase()) {
            failed();
            pass.value = "";
            pass.focus();
            checkWait();
            throw new Error("Identifiant ou mot de passe incorrect.");
          }
          localStorage.removeItem(FAILS);
          enter();
        }, [label("Identifiant", user), label("Mot de passe", pass), reveal([pass])], h("div.opening__links", null, !OPEN && link("Mot de passe oublié ?", recover), till)));
    }

    function recover() {
      var code = input({ type: "text", name: "code", autocomplete: "off", maxlength: 24, placeholder: "XXXX-XXXX-XXXX-XXXX" }), one = secret("new", "new-password"), two = secret("again", "new-password");
      show("Nouveau mot de passe", "Saisissez le code de secours noté à la création de l'accès.",
        form(".opening__fields", "Changer le mot de passe", "btn--accent.btn--lg", async function () {
          checkWait();
          checkNew(one, two);
          var a = account();
          if (!await matches(cleanCode(code.value), a.recovery)) {
            failed();
            code.focus();
            checkWait();
            throw new Error("Ce code de secours n'est pas le bon.");
          }
          showCode(await saveAccount(a.user, one.value));
        }, [label("Code de secours", code), label("Nouveau mot de passe", one, MIN + " caractères au minimum."), label("Nouveau mot de passe, encore une fois", two), reveal([one, two])], link("Revenir à la connexion", login)));
    }

    function showCode(code) {
      show("Notez ce code", "C'est le seul moyen de revenir si vous oubliez le mot de passe. Il ne sera plus affiché. Gardez-le sur papier, loin de la caisse.",
        h("div.opening__fields", null, h("output.code", null, code),
          h("button.btn.btn--accent.btn--lg", { on: { click: enter } }, "C'est noté, ouvrir la gestion")));
    }

    if (active()) {
      enter();
    } else {
      sessionStorage.removeItem(SESSION);
      gate.hidden = false;
      if (OPEN || account()) login(); else create();
    }
    app.initGlass();
  }

  function watch() {
    var last = Date.now();
    function touch() {
      if (Date.now() - last < 5000) return;
      if (!active()) return logout();
      last = Date.now();
      openSession();
    }
    ["pointerdown", "keydown", "scroll", "pointermove"].forEach(function (e) { window.addEventListener(e, touch, { passive: true, capture: true }); });
    window.setInterval(function () { if (!active()) logout(); }, 10000);
    // Ordinateur sorti de veille, retour par « page précédente ».
    document.addEventListener("visibilitychange", function () { if (!document.hidden && !active()) logout(); });
    window.addEventListener("pageshow", function (e) { if (e.persisted && !active()) logout(); });
    window.addEventListener("storage", function (e) { if ((e.key === ACCOUNT || e.key === null) && !active()) logout(); });
    ui.$("logout").addEventListener("click", logout);
  }

  /* Réglages : changer le mot de passe ------------------------------------------------ */
  function changeSheet() {
    var old = secret("password", "current-password"), one = secret("new", "new-password"), two = secret("again", "new-password");
    [old, one, two].forEach(function (f) { f.className = "field__input"; });
    old.setAttribute("data-first", "");
    ui.dialog("Changer le mot de passe", {}, function (close) {
      var body = form(".sheet__body", "Changer le mot de passe", "btn--primary", async function () {
        checkWait();
        checkNew(one, two);
        var a = account();
        if (!await matches(old.value, a.password)) { failed(); old.focus(); checkWait(); throw new Error("Le mot de passe actuel n'est pas le bon."); }
        var code = await saveAccount(a.user, one.value);
        openSession();
        ui.render(body, h("p", null, "Mot de passe changé. L'ancien code de secours ne marche plus, notez le nouveau :"), h("output.code", null, code),
          h("button.btn.btn--primary", { on: { click: close } }, "C'est noté"));
        body.querySelector("button").focus();
      }, [ui.field("Mot de passe actuel", old), ui.field("Nouveau mot de passe", one, MIN + " caractères au minimum."), ui.field("Nouveau mot de passe, encore une fois", two), reveal([old, one, two])]);
      return body;
    });
  }

  app.access = {
    open: OPEN, guard: guard, logout: logout, changeSheet: changeSheet,
    user: function () { return (account() || {}).user; },
    forget: function () { sessionStorage.removeItem(SESSION); }
  };
})();
