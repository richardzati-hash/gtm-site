(function () {
  var C = window.GTM || {};
  var box = document.getElementById("episodes");
  if (!box) return;
  var ui = box.getAttribute("data-ui-lang") || "fr";
  var current = ui;
  var episodes = [];

  function t(k) { return box.getAttribute("data-" + k) || ""; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function safeUrl(u) { return /^https:\/\//.test(u || "") ? u : ""; }
  function fmtDate(iso) {
    try {
      return new Date(iso).toLocaleDateString(ui === "en" ? "en-GB" : "fr-FR",
        { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    } catch (e) { return ""; }
  }

  function render() {
    var list = episodes.filter(function (e) { return current === "all" || e.lang === current; });
    if (!list.length) { box.innerHTML = '<p class="soon">' + esc(t("empty")) + "</p>"; return; }
    var dayAgo = Date.now() - 36 * 3600 * 1000;
    box.innerHTML = list.map(function (e) {
      var isNew = new Date(e.date).getTime() > dayAgo;
      return '<article class="episode" id="ep-' + esc(e.id) + '" data-id="' + esc(e.id) + '">' +
        '<img class="cover" src="../assets/icone.png" alt="" width="120" height="120"' + (e.hasImage ? ' data-cover="1"' : "") + '>' +
        '<div class="ep-body">' +
        '<p class="ep-meta">' + (isNew ? '<span class="badge">' + esc(t("new")) + "</span> " : "") +
        '<span class="ep-lang">' + (e.lang === "en" ? "EN" : "FR") + "</span> · " + esc(fmtDate(e.date)) + "</p>" +
        "<h3>" + esc(e.title) + "</h3>" +
        (e.desc ? "<p>" + esc(e.desc) + "</p>" : "") +
        '<div class="player-zone"></div>' +
        '<p class="ep-actions">' +
        '<button class="btn btn-sm listen" type="button">▶ ' + esc(t("listen")) + "</button>" +
        '<button class="btn btn-ghost-dark btn-sm dl" type="button">' + esc(t("download")) + "</button>" +
        '<button class="btn btn-ghost-dark btn-sm share" type="button">' + esc(t("share")) + "</button>" +
        "</p></div></article>";
    }).join("");
    var covers = box.querySelectorAll("img[data-cover]");
    for (var c = 0; c < covers.length; c++) (function (img) {
      media(img.closest("article").getAttribute("data-id"), "image").then(function (m) { img.src = m.url; }).catch(function () {});
    })(covers[c]);
    if (location.hash) {
      var el = document.querySelector(location.hash.replace(/[^#\w-]/g, ""));
      if (el) { el.classList.add("focus"); el.scrollIntoView({ block: "start" }); }
    }
  }

  // Audio et images servis par le programme GTM (le Drive ne les laisse pas lire directement)
  var mediaCache = {};
  function media(id, kind) {
    var k = kind + ":" + id;
    if (!mediaCache[k]) {
      if (!C.api) return Promise.reject();
      mediaCache[k] = fetch(C.api + "?action=media&kind=" + kind + "&id=" + encodeURIComponent(id))
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (!d.ok) throw new Error("media");
          var bin = atob(d.data), arr = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          return { url: URL.createObjectURL(new Blob([arr], { type: d.mime })), name: d.name, mime: d.mime };
        });
      mediaCache[k].catch(function () { delete mediaCache[k]; });
    }
    return mediaCache[k];
  }

  // Un seul lecteur à la fois
  document.addEventListener("play", function (ev) {
    var all = document.querySelectorAll("audio");
    for (var i = 0; i < all.length; i++) if (all[i] !== ev.target) all[i].pause();
  }, true);

  box.addEventListener("click", function (ev) {
    var art = ev.target.closest("article");
    if (!art) return;
    var id = art.getAttribute("data-id");
    var e = episodes.filter(function (x) { return x.id === id; })[0];
    if (!e) return;
    var b = ev.target.closest("button");
    if (!b) return;
    if (b.classList.contains("share")) {
      var url = location.href.split("#")[0] + "#ep-" + e.id;
      if (navigator.share) navigator.share({ title: e.title, url: url }).catch(function () {});
      else window.open("https://wa.me/?text=" + encodeURIComponent(e.title + " " + url), "_blank");
      return;
    }
    if (C.demo && C.demo.length) return;
    var label = b.innerHTML;
    b.disabled = true; b.textContent = t("loading-short");
    media(id, "audio").then(function (m) {
      b.disabled = false; b.innerHTML = label;
      if (b.classList.contains("listen")) {
        var zone = art.querySelector(".player-zone");
        if (!zone.firstChild) zone.innerHTML = '<audio controls preload="auto"></audio>';
        var a = zone.querySelector("audio"); a.src = m.url; a.play().catch(function () {});
        b.hidden = true;
      } else {
        var link = document.createElement("a");
        link.href = m.url; link.download = e.title.replace(/[\\/:*?"<>|]+/g, " ") + (m.name.match(/\.[a-z0-9]+$/i) || [".mp3"])[0];
        document.body.appendChild(link); link.click(); link.remove();
      }
    }).catch(function () {
      b.disabled = false; b.innerHTML = label;
      alertBox(art, t("error-audio"));
    });
  });
  function alertBox(art, msg) {
    var p = art.querySelector(".ep-err") || document.createElement("p");
    p.className = "ep-err small"; p.textContent = msg; art.querySelector(".ep-body").appendChild(p);
  }

  var tabs = document.querySelectorAll(".tab");
  for (var i = 0; i < tabs.length; i++) {
    tabs[i].addEventListener("click", function () {
      current = this.getAttribute("data-lang");
      for (var j = 0; j < tabs.length; j++) tabs[j].setAttribute("aria-selected", tabs[j] === this ? "true" : "false");
      render();
    });
  }

  function load() {
    if (C.demo && C.demo.length) { episodes = C.demo; render(); return; }
    if (!C.api) { box.innerHTML = '<p class="soon">' + esc(t("empty")) + "</p>"; return; }
    fetch(C.api + "?action=list&t=" + Date.now())
      .then(function (r) { return r.json(); })
      .then(function (d) { episodes = (d && d.episodes) || []; render(); })
      .catch(function () { box.innerHTML = '<p class="soon">' + esc(t("error")) + "</p>"; });
  }
  load();

  // Notifications
  var nb = document.getElementById("notify-box");
  var fb = C.firebase || {};
  // Sur Firebase Hosting, la configuration publique est servie par /__/firebase/init.json : rien à recopier.
  var canPush = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && C.api && location.protocol === "https:";
  if (!nb || !canPush) return;
  nb.hidden = false;
  var btn = document.getElementById("notify-btn");
  var msg = document.getElementById("notify-msg");
  var M = C.messages && C.messages[ui] || {};
  if (localStorage.getItem("gtm-push") && Notification.permission === "granted") {
    btn.hidden = true; msg.textContent = M.on || "";
  }

  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
  }
  btn.addEventListener("click", function () {
    btn.disabled = true; msg.textContent = M.wait || "";
    var reg;
    Notification.requestPermission().then(function (p) {
      if (p !== "granted") throw new Error("refused");
      return navigator.serviceWorker.register(C.root + "sw.js", { scope: C.root });
    }).then(function (r) {
      reg = r;
      return loadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
    }).then(function () {
      return loadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");
    }).then(function () {
      if (fb.apiKey) return fb;
      return fetch(C.root + "__/firebase/init.json").then(function (r) { if (!r.ok) throw new Error("config"); return r.json(); });
    }).then(function (conf) {
      if (!firebase.apps.length) firebase.initializeApp(conf);
      var opts = { serviceWorkerRegistration: reg };
      if (C.vapidKey) opts.vapidKey = C.vapidKey;
      return firebase.messaging().getToken(opts);
    }).then(function (token) {
      if (!token) throw new Error("token");
      return fetch(C.api, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "subscribe", token: token, lang: ui })
      }).then(function () { localStorage.setItem("gtm-push", token); });
    }).then(function () {
      btn.hidden = true; msg.textContent = M.on || "";
    }).catch(function (e) {
      btn.disabled = false;
      msg.textContent = e && e.message === "refused" ? (M.refused || "") : (M.fail || "");
    });
  });
})();
