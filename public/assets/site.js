(function () {
  // Menu sur téléphone
  var btn = document.querySelector(".menu-btn");
  var nav = document.getElementById("nav");
  if (btn && nav) {
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // Rubriques ajoutées depuis l'espace maintenance : elles prennent place dans le menu
  var C = window.GTM || {};
  var en = document.documentElement.lang === "en";
  function ajouterMenu(site) {
    if (!site || !site.rubriques) return;
    var page = (C.pages && C.pages.rubrique && C.pages.rubrique[en ? "en" : "fr"]) || "rubrique.html";
    var courant = new URLSearchParams(location.search).get("id");
    var listes = document.querySelectorAll("#nav ul, ul.footer-nav");
    for (var i = 0; i < listes.length; i++) {
      var ul = listes[i];
      if (ul.getAttribute("data-rubriques")) continue;
      ul.setAttribute("data-rubriques", "1");
      var cta = ul.querySelector(".nav-cta");
      site.rubriques.forEach(function (r) {
        if (!r.menu) return;
        var li = document.createElement("li"), a = document.createElement("a");
        a.href = page + "?id=" + encodeURIComponent(r.id);
        a.textContent = en ? r.titre_en : r.titre_fr;
        if (courant === r.id) a.setAttribute("aria-current", "page");
        li.appendChild(a);
        ul.insertBefore(li, cta);
      });
    }
  }
  window.GTMsite = function (cb) {
    if (C.demoSite) return cb(C.demoSite);
    if (!C.api) return cb(null);
    var memo = null;
    try { memo = JSON.parse(localStorage.getItem("gtm-site") || "null"); } catch (e) {}
    if (memo && Date.now() - memo.t < 600000) return cb(memo.d);
    fetch(C.api + "?action=site").then(function (r) { return r.json(); }).then(function (d) {
      try { localStorage.setItem("gtm-site", JSON.stringify({ t: Date.now(), d: d })); } catch (e) {}
      cb(d);
    }).catch(function () { cb(memo ? memo.d : null); });
  };
  window.GTMsite(ajouterMenu);

  // Formulaire « Rejoindre » : prépare un message WhatsApp ou un e-mail,
  // et range aussi la demande dans la liste des membres quand le site est relié au Drive.
  var form = document.getElementById("join-form");
  if (!form) return;
  function enregistrer() {
    if (!C.api) return;
    var v = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ""; };
    try {
      fetch(C.api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, keepalive: true,
        body: JSON.stringify({ action: "join", nom: v("j-nom"), telephone: v("j-tel"), ville: v("j-ville"), lang: en ? "en" : "fr",
          message: [v("j-eglise"), v("j-sujet"), v("j-msg")].filter(Boolean).join(" · ") }) });
    } catch (e) {}
  }
  function message() {
    var lines = [form.getAttribute("data-intro")];
    var fields = form.querySelectorAll("[data-label]");
    for (var i = 0; i < fields.length; i++) {
      var v = (fields[i].value || "").trim();
      if (v) lines.push(fields[i].getAttribute("data-label") + " : " + v);
    }
    return lines.join("\n");
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!form.reportValidity()) return;
    enregistrer();
    var url = "https://wa.me/" + form.getAttribute("data-wa") + "?text=" + encodeURIComponent(message());
    window.location.href = url;
  });
  var mail = document.getElementById("join-mail");
  if (mail) {
    mail.addEventListener("click", function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      enregistrer();
      window.location.href = "mailto:" + form.getAttribute("data-mail") +
        "?subject=" + encodeURIComponent(form.getAttribute("data-subject")) +
        "&body=" + encodeURIComponent(message());
    });
  }
})();

// Application installable et pages disponibles hors connexion
if ("serviceWorker" in navigator && location.protocol === "https:") {
  window.addEventListener("load", function () {
    var root = (window.GTM && window.GTM.root) || "../";
    navigator.serviceWorker.register(root + "sw.js", { scope: root }).catch(function () {});
  });
}
