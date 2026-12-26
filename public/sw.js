/* Service worker du site GTM : application installable, pages hors connexion et notifications des podcasts */
var VERSION = "gtm-1798267273";
var FIREBASE = {};
var CORE = ["fr/", "fr/index.html", "en/", "en/index.html", "assets/style.css", "assets/site.js", "assets/logo.png", "assets/icone.png", "offline.html"];

// Notifications : configuration écrite dans config.json, ou à défaut celle que Firebase Hosting sert lui-même.
try {
  importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
  importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");
  if (FIREBASE && FIREBASE.apiKey) firebase.initializeApp(FIREBASE);
  else importScripts("__/firebase/init.js");
  if (firebase.apps.length) firebase.messaging();
} catch (e) {}

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  var url = new URL(req.url);
  // Les adresses /__/ (connexion Google, réglages Firebase) ne passent jamais par le cache
  if (req.method !== "GET" || url.origin !== location.origin || url.pathname.indexOf("/__/") === 0) return;
  e.respondWith(
    fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(VERSION).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () {
      return caches.match(req).then(function (r) {
        return r || (req.mode === "navigate" ? caches.match("offline.html") : undefined);
      });
    })
  );
});
self.addEventListener("notificationclick", function (e) {
  var link = (e.notification.data && (e.notification.data.link || (e.notification.data.FCM_MSG && e.notification.data.FCM_MSG.notification && e.notification.data.FCM_MSG.notification.click_action))) || "fr/podcasts.html";
  e.notification.close();
  e.waitUntil(self.clients.openWindow(link));
});
