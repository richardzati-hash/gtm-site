(function () {
  var C = window.GTM || {};
  // Membre connecté dans Mon espace : son jeton rattache le paiement à sa fiche
  function jetonMembre() {
    try { var j = JSON.parse(sessionStorage.getItem("gtm-jeton") || "null"); return j && j.exp > Date.now() ? j.t : undefined; } catch (e) { return undefined; }
  }
  var f = document.getElementById("pay-form");
  if (!f) return;
  var en = f.getAttribute("data-lang") === "en";
  var T = en ? {
    pay: "Pay", choose: "Choose MTN Mobile Money or Orange Money.", name: "Please enter your full name.",
    phone: "Please enter a valid Cameroonian number (9 digits, starting with 6).", gift: "Please enter the gift amount (at least 100 FCFA).",
    off: "Online payment is not switched on yet. For now, please write to us on WhatsApp.",
    wait: "A message is coming to your phone. Type your secret code to confirm the payment.",
    ok: "✓ Payment received. Thank you! Your operator will send you an SMS.", fail: "The payment was not completed. Nothing was taken. You can try again.",
    err: "The connection dropped. Please try again.",
    soon: "is coming soon. For now, please use MTN Mobile Money.", wait2: "A payment was just started with this number. Wait a minute, then try again.",
    once: "paid once", month: "a month", demo: "Demo only: this is how a successful payment will look. No money was moved.",
    m1: "Tap the button below. Your phone dials the MoMo Pay code with the amount already filled in.",
    m1b: "On a computer, dial this code on your phone:", dial: "Pay with MoMo", m2: "Check that the name shown is", m2b: ", then confirm with your MoMo secret code.",
    m3: "Type the transaction reference from the confirmation SMS:", refph: "e.g. 1234567890", cap: "Screenshot of the SMS (optional)",
    send: "I have paid, send my reference", sent: "✓ Thank you! Your payment has been recorded. The treasurer will check it and confirm it.",
    needref: "Please type the transaction reference from the SMS.", dup: "This reference has already been sent.",
    deposit: "Payment by Orange Money"
  } : {
    pay: "Payer", choose: "Choisissez MTN Mobile Money ou Orange Money.", name: "Indiquez votre nom complet.",
    phone: "Indiquez un numéro camerounais valide (9 chiffres, commençant par 6).", gift: "Indiquez le montant du don (au moins 100 FCFA).",
    off: "Le paiement en ligne n'est pas encore activé. Pour l'instant, écrivez-nous sur WhatsApp.",
    wait: "Un message arrive sur votre téléphone. Tapez votre code secret pour confirmer le paiement.",
    ok: "✓ Paiement reçu. Merci ! Votre opérateur vous envoie un SMS.", fail: "Le paiement n'a pas abouti. Rien n'a été prélevé. Vous pouvez réessayer.",
    err: "La connexion a été coupée. Réessayez.",
    soon: "arrive bientôt. Pour l'instant, utilisez MTN Mobile Money.", wait2: "Un paiement vient d'être lancé avec ce numéro. Attendez une minute puis réessayez.",
    once: "une seule fois", month: "par mois", demo: "Démonstration : voici à quoi ressemblera un paiement réussi. Aucun argent n'a bougé.",
    m1: "Appuyez sur le bouton ci-dessous. Votre téléphone compose le code MoMo Pay avec le montant déjà rempli.",
    m1b: "Sur un ordinateur, composez ce code sur votre téléphone :", dial: "Payer avec MoMo", m2: "Vérifiez que le nom affiché est", m2b: ", puis validez avec votre code secret MoMo.",
    m3: "Tapez la référence de la transaction reçue par SMS :", refph: "ex. 1234567890", cap: "Capture du SMS (facultatif)",
    send: "J'ai payé, envoyer ma référence", sent: "✓ Merci ! Votre paiement est enregistré. Le trésorier va le vérifier et le confirmer.",
    needref: "Tapez la référence de la transaction reçue par SMS.", dup: "Cette référence a déjà été envoyée.",
    deposit: "Paiement par Orange Money"
  };
  var pret = null;
  var op = "";
  var $ = function (id) { return document.getElementById(id); };
  function fmt(n) { return n.toLocaleString(en ? "en-US" : "fr-FR").replace(/\u202f|\u00a0/g, " ") + " FCFA"; }
  function current() {
    var r = f.querySelector("input[name=item]:checked");
    var price = +r.getAttribute("data-price"), monthly = r.getAttribute("data-monthly") === "1";
    var months = monthly ? +$("months").value : 1;
    var free = r.getAttribute("data-free") === "1" || r.value === "don";
    var amount = free ? Math.round(+$("gift").value || 0) : price * months;
    return { item: r.value, months: months, amount: amount, monthly: monthly, free: free };
  }
  function refresh() {
    var c = current();
    $("months-box").hidden = !c.monthly;
    $("gift-box").hidden = !c.free;
    $("total").textContent = fmt(c.amount);
    $("pay-btn").textContent = T.pay + " " + fmt(c.amount);
  }
  f.addEventListener("change", refresh);
  $("gift").addEventListener("input", refresh);
  var ops = f.querySelectorAll(".op");
  for (var i = 0; i < ops.length; i++) ops[i].addEventListener("click", function () {
    op = this.getAttribute("data-op");
    for (var j = 0; j < ops.length; j++) ops[j].setAttribute("aria-pressed", ops[j] === this ? "true" : "false");
  });
  function status(kind, msg) { var s = $("pay-status"); s.hidden = false; s.className = "status " + kind; s.textContent = msg; }

  // Paiement sans API : la personne compose le code marchand, puis déclare la référence reçue par SMS.
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]; }); }
  function payerManuel(c, phone, m) {
    var code = m.ussd.replace("{code}", m.code).replace("{montant}", String(c.amount));
    var tel = "tel:" + code.replace(/#/g, "%23");
    var box = $("manual");
    if (!box) { box = document.createElement("div"); box.id = "manual"; box.className = "step-box manual"; $("pay-btn").parentNode.insertBefore(box, $("pay-btn").nextSibling); }
    box.innerHTML = "<h2>4. " + esc(fmt(c.amount)) + "</h2>" +
      "<p>" + esc(T.m1) + '</p><p><a class="btn big-pay" href="' + esc(tel) + '">' + esc(T.dial) + " · " + esc(fmt(c.amount)) + "</a></p>" +
      '<p class="small">' + esc(T.m1b) + ' <b class="ussd">' + esc(code) + "</b></p>" +
      "<p>" + esc(T.m2) + " <b>" + esc(m.nom) + "</b>" + esc(T.m2b) + "</p>" +
      '<label for="m-ref">' + esc(T.m3) + '</label><input id="m-ref" autocomplete="off" placeholder="' + esc(T.refph) + '">' +
      '<label for="m-cap">' + esc(T.cap) + '</label><input id="m-cap" type="file" accept="image/*">' +
      '<p><button type="button" class="btn" id="m-send">' + esc(T.send) + "</button></p>";
    $("pay-status").hidden = true;
    box.scrollIntoView({ behavior: "smooth", block: "start" });
    $("m-send").onclick = function () {
      var ref = $("m-ref").value.trim();
      if (ref.length < 4) return status("err", T.needref);
      var btn = this; btn.disabled = true; status("wait", "…");
      if (C.demoPay) return setTimeout(function () { btn.disabled = false; status("ok", T.demo); }, 1200);
      if (!C.api) { btn.disabled = false; return status("err", T.off); }
      capture($("m-cap").files[0]).then(function (img) {
        return fetch(C.api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "payDeclare", item: c.item, months: c.months, amount: c.amount, operator: op, phone: "237" + phone,
            name: $("p-name").value.trim(), ref: ref, capture: img, lang: en ? "en" : "fr", idToken: jetonMembre() }) });
      }).then(function (r) { return r.json(); }).then(function (d) {
        btn.disabled = false;
        if (d.ok) { btn.hidden = true; return status("ok", T.sent); }
        status("err", d.error === "doublon" ? T.dup : d.error === "ref" ? T.needref : d.error === "phone" ? T.phone : d.error === "wait" ? T.wait2 : T.err);
      }).catch(function () { btn.disabled = false; status("err", T.err); });
    };
  }
  function capture(file) {
    return new Promise(function (ok) {
      if (!file) return ok(null);
      var img = new Image();
      img.onload = function () {
        var w = Math.min(1000, img.width), h = Math.round(img.height * w / img.width), cv = document.createElement("canvas");
        cv.width = w; cv.height = h; cv.getContext("2d").drawImage(img, 0, 0, w, h);
        ok({ data: cv.toDataURL("image/jpeg", 0.75).split(",")[1] });
      };
      img.onerror = function () { ok(null); };
      img.src = URL.createObjectURL(file);
    });
  }

  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var c = current();
    var phone = $("p-phone").value.replace(/\D/g, "").replace(/^237/, "");
    if (c.free && c.amount < 100) return status("err", T.gift);
    if (!op) return status("err", T.choose);
    if (!$("p-name").value.trim()) return status("err", T.name);
    if (!/^6\d{8}$/.test(phone)) return status("err", T.phone);
    var manuel = op === "mtn" ? C.momoPay : C.orangePay;
    var apiPret = C.api && pret && pret[op];
    if (!apiPret && manuel) return payerManuel(c, phone, manuel);
    if (C.demoPay) {
      $("pay-btn").disabled = true; status("wait", T.wait);
      return setTimeout(function () { $("pay-btn").disabled = false; status("ok", T.demo); }, 3500);
    }
    if (!C.api) return status("err", T.off);
    if (!apiPret) return status("err", (op === "orange" ? "Orange Money " : "MTN Mobile Money ") + T.soon);
    $("pay-btn").disabled = true;
    status("wait", T.wait);
    fetch(C.api, {
      method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "pay", item: c.item, months: c.months, amount: c.amount, operator: op, phone: "237" + phone, name: $("p-name").value.trim(), lang: en ? "en" : "fr", idToken: jetonMembre() })
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.ok) {
        $("pay-btn").disabled = false;
        return status("err", d.error === "off" ? T.off : d.error === "phone" ? T.phone : d.error === "wait" ? T.wait2 : T.fail);
      }
      var tries = 0;
      (function poll() {
        tries++;
        fetch(C.api + "?action=payStatus&ref=" + encodeURIComponent(d.reference)).then(function (r) { return r.json(); }).then(function (s) {
          if (s.status === "complete") { $("pay-btn").disabled = false; status("ok", T.ok); }
          else if (s.status === "failed" || s.status === "canceled" || s.status === "expired" || tries > 40) { $("pay-btn").disabled = false; status("err", T.fail); }
          else setTimeout(poll, 4000);
        }).catch(function () { setTimeout(poll, 5000); });
      })();
    }).catch(function () { $("pay-btn").disabled = false; status("err", T.fail); });
  });
  // Les montants viennent de l'onglet Tarifs (réglable par le trésorier) quand le site est relié.
  function fcfa(n) { return fmt(n); }
  if (window.GTMsite) window.GTMsite(function (site) {
    if (!site) return;
    if (site.paiement) pret = site.paiement;
    if (site.momoPay) C.momoPay = site.momoPay;
    if (site.orangePay) C.orangePay = site.orangePay;
    if (!site.tarifs || !site.tarifs.length) return;
    var box = $("items"), esc = function (x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    box.innerHTML = site.tarifs.map(function (t, i) {
      var nom = en ? (t.nom_en || t.nom_fr) : t.nom_fr, det = en ? (t.detail_en || t.detail_fr) : t.detail_fr;
      var prix = t.libre ? det : fcfa(t.montant) + " " + (t.mensuel ? T.month : T.once);
      return '<label class="choice"><input type="radio" name="item" value="' + esc(t.id) + '" data-price="' + (t.libre ? 0 : t.montant) + '" data-monthly="' + (t.mensuel ? 1 : 0) + '" data-free="' + (t.libre ? 1 : 0) + '"' + (i === 0 ? " checked" : "") + '><span><b>' + esc(nom) + "</b><small>" + esc(prix) + "</small></span></label>";
    }).join("");
    var voulu = new URLSearchParams(location.search).get("article");
    var r = voulu && box.querySelector('input[value="' + voulu.replace(/[^a-z0-9-]/gi, "") + '"]');
    if (r) r.checked = true;
    refresh();
  });
  refresh();
})();
