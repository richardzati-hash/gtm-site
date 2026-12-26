/* Fil d'actualité de l'accueil : chaque capsule publiée dans l'Espace auteur s'y ajoute seule,
   la plus récente en haut. Pour y mettre plus tard d'autres annonces, ajouter des éléments
   { type, date, titre, ... } à la liste "items" avant render(). */
(function () {
  var C = window.GTM || {};
  var box = document.getElementById("fil-actu");
  if (!box) return;
  var lang = box.getAttribute("data-lang") || "fr";
  var MAX = 6;
  var items = [];

  function t(k) { return box.getAttribute("data-" + k) || ""; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function quand(iso) {
    try {
      var d = new Date(iso), j = new Date(); j.setHours(0, 0, 0, 0);
      var jours = Math.round((j - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
      if (jours === 0) return lang === "en" ? "Today" : "Aujourd'hui";
      if (jours === 1) return lang === "en" ? "Yesterday" : "Hier";
      return d.toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { weekday: "long", day: "numeric", month: "long" });
    } catch (e) { return ""; }
  }

  function render() {
    if (!items.length) { box.innerHTML = '<p class="soon">' + esc(t("vide")) + "</p>"; return; }
    var recent = Date.now() - 36 * 3600 * 1000;
    box.innerHTML = '<ol class="fil-liste">' + items.slice(0, MAX).map(function (e) {
      var neuf = new Date(e.date).getTime() > recent;
      var lien = t("podcasts") + "#ep-" + encodeURIComponent(e.id);
      return '<li class="fil-item" data-id="' + esc(e.id) + '">' +
        '<p class="fil-meta">' + (neuf ? '<span class="badge">' + esc(t("nouveau")) + "</span> " : "") +
        esc(t("capsule")) + ' · <span class="ep-lang">' + (e.lang === "en" ? "EN" : "FR") + "</span> · " + esc(quand(e.date)) + "</p>" +
        '<h3><a href="' + esc(lien) + '">' + esc(e.title) + "</a></h3>" +
        (e.desc ? '<p class="fil-desc">' + esc(e.desc) + "</p>" : "") +
        '<div class="player-zone"></div>' +
        '<p class="ep-actions"><button class="btn btn-sm listen" type="button">▶ ' + esc(t("ecouter")) + "</button> " +
        '<a class="btn btn-ghost-dark btn-sm" href="' + esc(lien) + '">' + esc(t("ouvrir")) + "</a></p></li>";
    }).join("") + "</ol>";
  }

  box.addEventListener("click", function (ev) {
    var b = ev.target.closest("button.listen");
    if (!b || !C.api) return;
    var li = b.closest(".fil-item"), id = li.getAttribute("data-id"), label = b.innerHTML;
    b.disabled = true; b.textContent = "…";
    fetch(C.api + "?action=media&kind=audio&id=" + encodeURIComponent(id))
      .then(function (r) { return r.json(); })
      .then(function (d) {
        // Le programme renvoie l'audio encodé ; on le transforme en fichier lisible
        if (!d || !d.ok) throw new Error("media");
        var bin = atob(d.data), arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        var m = { url: URL.createObjectURL(new Blob([arr], { type: d.mime })) };
        var zone = li.querySelector(".player-zone");
        zone.innerHTML = '<audio controls preload="auto"></audio>';
        var a = zone.querySelector("audio"); a.src = m.url; a.play().catch(function () {});
        b.hidden = true;
      })
      .catch(function () {
        b.disabled = false; b.innerHTML = label;
        var p = li.querySelector(".ep-err") || document.createElement("p");
        p.className = "ep-err small"; p.textContent = t("erreur_audio"); li.appendChild(p);
      });
  });

  function load() {
    if (!C.api) { render(); return; }
    fetch(C.api + "?action=list&t=" + Date.now())
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var eps = (d && d.episodes) || [];
        // Le plus récent en haut
        items = eps.slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
        render();
      })
      .catch(function () { box.innerHTML = '<p class="soon">' + esc(t("erreur")) + "</p>"; });
  }
  load();
  // Quand on revient sur l'appli, le fil se met à jour
  document.addEventListener("visibilitychange", function () { if (!document.hidden) load(); });
})();
