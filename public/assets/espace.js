/* Espace membre : connexion par compte Google (Firebase Authentication, gratuit).
   Le site n'envoie au programme Google que le jeton de connexion ; le programme vérifie le jeton
   et ne renvoie que la fiche, le groupe et les paiements du membre connecté. */
(function () {
  var C = window.GTM || {};
  var box = document.getElementById("espace");
  if (!box) return;
  var en = box.getAttribute("data-lang") === "en";
  var T = en ? {
    intro: "Your GTM account uses your Google account. No new password to remember.",
    google: "Sign in with Google", wait: "One moment…", out: "Sign out",
    hello: "Hello", profile: "My details", name: "Full name", phone: "Mobile Money number (9 digits)", city: "City",
    lang: "Language", save: "Save", saved: "✓ Saved.", phoneErr: "Please enter a valid Cameroonian number (9 digits, starting with 6).",
    group: "My group", noGroup: "You are not in a group yet. A group leader will add you soon.", leader: "Leader",
    pays: "My payments", noPay: "No payment yet. Payments you make while signed in appear here.",
    pay: "Pay my dues or a gift", st: { paye: "Confirmed", a_verifier: "Being checked", refuse: "Not accepted" },
    status: { compte: "Account created", demande: "Membership request sent", membre: "Member", actif: "Member" },
    err: "The connection dropped. Please try again.", off: "Member accounts are not switched on yet.",
    session: "Your session has ended. Please sign in again."
  } : {
    intro: "Votre compte GTM utilise votre compte Google. Aucun nouveau mot de passe à retenir.",
    google: "Se connecter avec Google", wait: "Un instant…", out: "Se déconnecter",
    hello: "Bonjour", profile: "Mes informations", name: "Nom complet", phone: "Numéro Mobile Money (9 chiffres)", city: "Ville",
    lang: "Langue", save: "Enregistrer", saved: "✓ Enregistré.", phoneErr: "Indiquez un numéro camerounais valide (9 chiffres, commençant par 6).",
    group: "Mon groupe", noGroup: "Vous n'êtes pas encore dans un groupe. Un animateur vous ajoutera bientôt.", leader: "Animateur",
    pays: "Mes paiements", noPay: "Aucun paiement pour l'instant. Les paiements faits en étant connecté s'affichent ici.",
    pay: "Payer ma cotisation ou un don", st: { paye: "Confirmé", a_verifier: "En vérification", refuse: "Non accepté" },
    status: { compte: "Compte créé", demande: "Demande d'adhésion envoyée", membre: "Membre", actif: "Membre" },
    err: "La connexion a été coupée. Réessayez.", off: "Les comptes membres ne sont pas encore activés.",
    session: "Votre session est terminée. Reconnectez-vous."
  };
  var SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
  var auth = null;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function charger(src) {
    return new Promise(function (ok, ko) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
  }
  function appel(corps) {
    return fetch(C.api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(corps) })
      .then(function (r) { return r.json(); });
  }
  function jeton() {
    return auth.currentUser.getIdToken().then(function (t) {
      // Le jeton sert aussi à la page Payer, pour rattacher le paiement au membre (il expire en moins d'une heure).
      try { sessionStorage.setItem("gtm-jeton", JSON.stringify({ t: t, exp: Date.now() + 50 * 60000 })); } catch (e) {}
      return t;
    });
  }
  function montant(n) { return Number(n || 0).toLocaleString(en ? "en-US" : "fr-FR") + " FCFA"; }
  function date(d) { try { return new Date(d).toLocaleDateString(en ? "en-GB" : "fr-FR", { day: "numeric", month: "short", year: "numeric" }); } catch (e) { return ""; } }

  function ecranConnexion(msg) {
    box.innerHTML = (msg ? '<p class="status err">' + esc(msg) + "</p>" : "") +
      "<p>" + esc(T.intro) + "</p>" +
      '<p><button type="button" class="btn btn-google" id="e-google">' + esc(T.google) + "</button></p>";
    document.getElementById("e-google").onclick = function () {
      this.disabled = true; this.textContent = T.wait;
      auth.signInWithRedirect(new firebase.auth.GoogleAuthProvider());
    };
  }

  function ecranMembre(d) {
    var m = d.membre, local = String(m.telephone || "").replace(/^237/, "");
    var lignes = d.paiements.length ? d.paiements.map(function (p) {
      return '<li><span class="p-date">' + esc(date(p.date)) + "</span> · " + esc(p.article.replace(/ x(\d+)$/, " ×$1")) +
        " · <b>" + esc(montant(p.montant)) + '</b> · <span class="p-' + esc(p.statut) + '">' + esc(T.st[p.statut] || p.statut) + "</span></li>";
    }).join("") : "";
    box.innerHTML =
      "<h2>" + esc(T.hello) + (m.nom ? ", " + esc(m.nom) : "") + "</h2>" +
      '<p class="small">' + esc(m.email) + " · " + esc(T.status[m.statut] || m.statut || "") + "</p>" +
      '<div class="step-box"><h2>' + esc(T.group) + "</h2>" +
      (m.groupe ? "<p><b>" + esc(m.groupe.nom) + "</b>" + (m.groupe.ville ? " · " + esc(m.groupe.ville) : "") +
        (m.groupe.animateur ? "<br>" + esc(T.leader) + " : " + esc(m.groupe.animateur) : "") + "</p>" : "<p>" + esc(T.noGroup) + "</p>") + "</div>" +
      '<div class="step-box"><h2>' + esc(T.pays) + "</h2>" +
      (lignes ? '<ul class="paiements">' + lignes + "</ul>" : "<p>" + esc(T.noPay) + "</p>") +
      '<p><a class="btn" href="' + (en ? "pay.html" : "payer.html") + '">' + esc(T.pay) + "</a></p></div>" +
      '<form class="step-box pay" id="e-form" novalidate><h2>' + esc(T.profile) + "</h2>" +
      '<label for="e-nom">' + esc(T.name) + '</label><input id="e-nom" autocomplete="name" value="' + esc(m.nom) + '">' +
      '<label for="e-tel">' + esc(T.phone) + '</label><input id="e-tel" inputmode="numeric" autocomplete="tel-national" value="' + esc(local) + '">' +
      '<label for="e-ville">' + esc(T.city) + '</label><input id="e-ville" value="' + esc(m.ville) + '">' +
      '<label for="e-langue">' + esc(T.lang) + '</label><select id="e-langue"><option value="fr"' + (m.langue === "en" ? "" : " selected") +
      '>Français</option><option value="en"' + (m.langue === "en" ? " selected" : "") + ">English</option></select>" +
      '<p><button type="submit" class="btn" id="e-save">' + esc(T.save) + '</button></p><p class="status" id="e-msg" hidden></p></form>' +
      '<p><button type="button" class="btn btn-ghost" id="e-out">' + esc(T.out) + "</button></p>";
    document.getElementById("e-out").onclick = function () {
      try { sessionStorage.removeItem("gtm-jeton"); } catch (e) {}
      auth.signOut();
    };
    document.getElementById("e-form").onsubmit = function (ev) {
      ev.preventDefault();
      var msg = document.getElementById("e-msg"), btn = document.getElementById("e-save");
      function dire(cls, t) { msg.hidden = false; msg.className = "status " + cls; msg.textContent = t; }
      var tel = document.getElementById("e-tel").value.replace(/\D/g, "");
      if (tel && !/^6\d{8}$/.test(tel)) return dire("err", T.phoneErr);
      btn.disabled = true; dire("wait", T.wait);
      jeton().then(function (t) {
        return appel({ action: "profil", idToken: t, nom: document.getElementById("e-nom").value, telephone: tel,
          ville: document.getElementById("e-ville").value, langue: document.getElementById("e-langue").value });
      }).then(function (r) {
        btn.disabled = false;
        if (r.ok) return dire("ok", T.saved);
        dire("err", r.error === "phone" ? T.phoneErr : r.error === "session" ? T.session : T.err);
      }).catch(function () { btn.disabled = false; dire("err", T.err); });
    };
  }

  function chargerMembre() {
    box.innerHTML = '<p class="soon">' + esc(T.wait) + "</p>";
    jeton().then(function (t) { return appel({ action: "moi", idToken: t }); }).then(function (d) {
      if (d.ok) return ecranMembre(d);
      ecranConnexion(d.error === "session" ? T.session : T.err);
    }).catch(function () { ecranConnexion(T.err); });
  }

  if (C.demo || !C.api) { box.innerHTML = "<p>" + esc(T.off) + "</p>"; return; }
  Promise.all([fetch("/__/firebase/init.json").then(function (r) { return r.json(); }),
    charger(SDK + "firebase-app-compat.js").then(function () { return charger(SDK + "firebase-auth-compat.js"); })])
    .then(function (res) {
      var cfg = res[0];
      cfg.authDomain = location.hostname; // la page de retour de Google est servie par le site lui-même
      if (!firebase.apps.length) firebase.initializeApp(cfg);
      auth = firebase.auth();
      auth.languageCode = en ? "en" : "fr";
      auth.getRedirectResult().catch(function () {});
      auth.onAuthStateChanged(function (u) { if (u) chargerMembre(); else ecranConnexion(); });
    })
    .catch(function () { box.innerHTML = '<p class="status err">' + esc(T.err) + "</p>"; });
})();
