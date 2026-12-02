/*
  Trensing Tech - shared script.
  API (window.TT):
    TT.lang                current language, "sk" | "en"
    TT.setLang(l)          switch language and persist in localStorage.lang
    TT.t(key)              text for key in the current language (SK = text found in the HTML)
    TT.addEN({key: "..."}) add page-specific English strings (call in an inline script AFTER main.js, before DOMContentLoaded)
    TT.hasEN(key)          true if an English entry exists
    TT.CONTACT             { phone, wa, sms, email }
    TT.waLink(text)        wa.me link with the text URL-encoded (diacritics and newlines safe)
    TT.smsLink(text)       sms: link with prefilled body
    TT.FORM_ENDPOINT       Formspree endpoint (empty until launch)
  Markup: data-i18n (innerHTML), data-i18n-ph (placeholder), data-i18n-aria (aria-label), data-i18n-alt (alt).
*/
(function () {
  "use strict";

  var CONTACT = {
    phone: "+421900000000",              // PLACEHOLDER: real phone number
    wa: "https://wa.me/421900000000",    // PLACEHOLDER: real WhatsApp number
    sms: "sms:+421900000000",            // PLACEHOLDER: real number
    email: "info@trensing.sk"            // PLACEHOLDER: real email
  };

  var EN = {
    "skip": "Skip to content",
    "nav.aria": "Main navigation",
    "nav.menu": "Menu",
    "nav.home": "Home",
    "nav.services": "Services",
    "nav.quiz": "Pick an appliance",
    "nav.faq": "FAQ",
    "nav.request": "Request",
    "hdr.wa": "WhatsApp",
    "hdr.call.aria": "Call us",
    "lang.aria": "Language",
    "bar.aria": "Quick contact",
    "bar.call": "Call",
    "bar.wa": "WhatsApp",
    "bar.sms": "SMS",
    "ftr.tag": "Appliance advice, delivery and installation for your renovation.",
    "ftr.contact": "Contact",
    "ftr.pages": "Pages",
    "ftr.request": "Send a request",
    "ftr.privacy": "Privacy policy",
    "ftr.rights": "All rights reserved.",
    "ftr.note": "Contact details are placeholders until launch."
  };
  var SK = {}, SKPH = {}, SKARIA = {}, SKALT = {};
  var EXTRA = { ph: {}, aria: {}, alt: {} };

  var stored = null;
  try { stored = localStorage.getItem("lang"); } catch (e) {}
  var current = stored === "en" ? "en" : "sk";

  function encode(text) { return encodeURIComponent(String(text == null ? "" : text)); }

  var TT = window.TT = {
    lang: current,
    CONTACT: CONTACT,
    FORM_ENDPOINT: "", // PLACEHOLDER: Formspree endpoint, e.g. "https://formspree.io/f/xxxxxxx"
    t: function (key) {
      if (current === "en" && EN[key] != null) return EN[key];
      return SK[key] != null ? SK[key] : (EN[key] != null ? EN[key] : key);
    },
    hasEN: function (key) { return Object.prototype.hasOwnProperty.call(EN, key); },
    addEN: function (obj) { for (var k in obj) if (Object.prototype.hasOwnProperty.call(obj, k)) EN[k] = obj[k]; },
    waLink: function (text) { return CONTACT.wa + "?text=" + encode(text); },
    smsLink: function (text) { return CONTACT.sms + "?&body=" + encode(text); },
    setLang: setLang
  };

  function collect() {
    document.querySelectorAll("[data-i18n]").forEach(function (n) { var k = n.getAttribute("data-i18n"); if (!(k in SK)) SK[k] = n.innerHTML; });
    document.querySelectorAll("[data-i18n-ph]").forEach(function (n) { var k = n.getAttribute("data-i18n-ph"); if (!(k in SKPH)) SKPH[k] = n.getAttribute("placeholder"); });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (n) { var k = n.getAttribute("data-i18n-aria"); if (!(k in SKARIA)) SKARIA[k] = n.getAttribute("aria-label"); });
    document.querySelectorAll("[data-i18n-alt]").forEach(function (n) { var k = n.getAttribute("data-i18n-alt"); if (!(k in SKALT)) SKALT[k] = n.getAttribute("alt"); });
  }

  function pick(en, sk, key) { return current === "en" && en[key] != null ? en[key] : sk[key]; }

  function apply() {
    document.querySelectorAll("[data-i18n]").forEach(function (n) {
      var k = n.getAttribute("data-i18n");
      var v = current === "en" && EN[k] != null ? EN[k] : SK[k];
      if (v != null) n.innerHTML = v;
    });
    document.querySelectorAll("[data-i18n-ph]").forEach(function (n) { var v = pick(EN, SKPH, n.getAttribute("data-i18n-ph")); if (v != null) n.setAttribute("placeholder", v); });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (n) { var v = pick(EN, SKARIA, n.getAttribute("data-i18n-aria")); if (v != null) n.setAttribute("aria-label", v); });
    document.querySelectorAll("[data-i18n-alt]").forEach(function (n) { var v = pick(EN, SKALT, n.getAttribute("data-i18n-alt")); if (v != null) n.setAttribute("alt", v); });
    document.documentElement.lang = current;
    document.querySelectorAll(".lang button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === current));
    });
    var t = document.querySelector("title[data-i18n]");
    if (t) document.title = t.textContent;
    document.dispatchEvent(new CustomEvent("tt:lang", { detail: { lang: current } }));
  }

  function setLang(l) {
    current = l === "en" ? "en" : "sk";
    TT.lang = current;
    try { localStorage.setItem("lang", current); } catch (e) {}
    collect();
    apply();
  }

  function init() {
    collect();
    document.querySelectorAll(".lang button").forEach(function (b) {
      b.addEventListener("click", function () { setLang(b.getAttribute("data-lang")); });
    });
    var toggle = document.querySelector(".menu-toggle");
    var nav = document.getElementById("site-nav");
    if (toggle && nav) {
      toggle.addEventListener("click", function () {
        var open = nav.classList.toggle("open");
        toggle.setAttribute("aria-expanded", String(open));
      });
      nav.addEventListener("click", function (e) { if (e.target.closest("a")) { nav.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); } });
    }
    TT.lang = current;
    if (current === "en") apply(); else document.documentElement.lang = "sk";
    document.querySelectorAll(".lang button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === current)); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
