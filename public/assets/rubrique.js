(function () {
  var C = window.GTM || {};
  var corps = document.getElementById("r-corps");
  if (!corps) return;
  var en = document.documentElement.lang === "en";
  var id = new URLSearchParams(location.search).get("id") || "";
  var lang = document.querySelector(".lang");
  if (lang && id) lang.href = lang.getAttribute("href").split("?")[0] + "?id=" + encodeURIComponent(id);
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  // Texte simple : paragraphes séparés par une ligne vide, « ## » pour un sous-titre, « - » pour une liste.
  function rendre(t) {
    return String(t || "").split(/\n\s*\n/).map(function (bloc) {
      bloc = bloc.trim();
      if (!bloc) return "";
      if (/^##\s/.test(bloc)) return "<h2>" + esc(bloc.replace(/^##\s*/, "")) + "</h2>";
      var lignes = bloc.split("\n");
      if (lignes.every(function (l) { return /^\s*-\s/.test(l); }))
        return "<ul>" + lignes.map(function (l) { return "<li>" + esc(l.replace(/^\s*-\s*/, "")) + "</li>"; }).join("") + "</ul>";
      return "<p>" + lignes.map(esc).join("<br>") + "</p>";
    }).join("");
  }
  function afficher(r) {
    var titre = en ? r.titre_en : r.titre_fr, resume = en ? r.resume_en : r.resume_fr;
    document.title = titre + " · Global Transformation Movement";
    document.getElementById("r-titre").textContent = titre;
    document.getElementById("r-resume").textContent = resume || "";
    var html = rendre(en ? r.texte_en : r.texte_fr);
    var bouton = en ? r.bouton_en : r.bouton_fr;
    var lien = r.lien || "";
    var m = /^page:([a-z0-9-]+)$/.exec(lien);
    if (m) lien = C.pages && C.pages[m[1]] ? C.pages[m[1]][en ? "en" : "fr"] : "";
    if (bouton && lien) html += '<p><a class="btn" href="' + esc(lien) + '">' + esc(bouton) + "</a></p>";
    corps.innerHTML = (r.image ? '<div class="r-image" id="r-image"></div>' : "") + html;
    if (r.image) fetch(C.api + "?action=media&kind=rubrique&id=" + encodeURIComponent(r.id)).then(function (x) { return x.json(); }).then(function (m) {
      if (m.ok) document.getElementById("r-image").innerHTML = '<img alt="" src="data:' + esc(m.mime) + ";base64," + m.data + '">';
    }).catch(function () {});
  }
  var demo = (C.demoRubriques || []).filter(function (r) { return r.id === id; })[0];
  if (demo) return afficher(demo);
  if (!C.api || !id) { document.getElementById("r-titre").textContent = ""; corps.innerHTML = "<p>" + esc(corps.getAttribute("data-vide")) + "</p>"; return; }
  fetch(C.api + "?action=page&id=" + encodeURIComponent(id)).then(function (x) { return x.json(); }).then(function (r) {
    if (!r.ok) { document.getElementById("r-titre").textContent = ""; corps.innerHTML = "<p>" + esc(corps.getAttribute("data-vide")) + "</p>"; return; }
    afficher(r);
  }).catch(function () { document.getElementById("r-titre").textContent = ""; corps.innerHTML = "<p>" + esc(corps.getAttribute("data-erreur")) + "</p>"; });
})();
