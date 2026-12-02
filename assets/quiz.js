/*
  Trensing Tech - appliance picker quiz.
  API: window.Quiz = { state, summary(state, lang) -> multi-line plain text }
  Needs main.js (window.TT) loaded first. Re-renders on the "tt:lang" event.
*/
(function () {
  "use strict";

  var ROOMS = [
    { id: "kitchen", sk: "Kuchyňa", en: "Kitchen" },
    { id: "laundry", sk: "Práčovňa", en: "Laundry room" },
    { id: "bathroom", sk: "Kúpeľňa", en: "Bathroom" },
    { id: "heating", sk: "Kúrenie / klíma / voda", en: "Heating / cooling / water" },
    { id: "smart", sk: "Smart home", en: "Smart home" }
  ];
  var ITEMS = [
    { id: "oven", room: "kitchen", sk: "Rúra", en: "Oven" },
    { id: "hob", room: "kitchen", sk: "Varná doska", en: "Hob" },
    { id: "hood", room: "kitchen", sk: "Digestor", en: "Cooker hood" },
    { id: "fridge", room: "kitchen", sk: "Chladnička", en: "Fridge" },
    { id: "dishwasher", room: "kitchen", sk: "Umývačka riadu", en: "Dishwasher" },
    { id: "assembly", room: "kitchen", sk: "Montáž kuchynskej linky", en: "Kitchen unit assembly" },
    { id: "worktop", room: "kitchen", sk: "Pracovná doska / zástena", en: "Worktop / splashback" },
    { id: "demolition", room: "kitchen", sk: "Demontáž starej kuchyne", en: "Old kitchen removal" },
    { id: "washer", room: "laundry", sk: "Práčka", en: "Washing machine" },
    { id: "dryer", room: "laundry", sk: "Sušička", en: "Tumble dryer" },
    { id: "taps", room: "bathroom", sk: "Batérie a sprcha", en: "Taps and shower" },
    { id: "wc", room: "bathroom", sk: "WC a umývadlo", en: "Toilet and sink" },
    { id: "bathheater", room: "bathroom", sk: "Ohrievač vody", en: "Water heater" },
    { id: "bathwasher", room: "bathroom", sk: "Práčka v kúpeľni", en: "Washing machine in the bathroom" },
    { id: "heatpump", room: "heating", sk: "Tepelné čerpadlo", en: "Heat pump" },
    { id: "boiler", room: "heating", sk: "Kotol", en: "Boiler" },
    { id: "aircon", room: "heating", sk: "Klimatizácia", en: "Air conditioning" },
    { id: "waterheater", room: "heating", sk: "Ohrievač vody", en: "Water heater" },
    { id: "tv", room: "smart", sk: "TV", en: "TV" },
    { id: "smarthome", room: "smart", sk: "Smart home", en: "Smart home system" },
    { id: "wifi", room: "smart", sk: "Wi-Fi sieť", en: "Wi-Fi network" }
  ];
  var HOUSEHOLD = [
    { id: "s", sk: "1–2", en: "1–2" },
    { id: "m", sk: "3–4", en: "3–4" },
    { id: "l", sk: "5+", en: "5+" }
  ];
  var PRIORITY = [
    { id: "price", sk: "Cena", en: "Price" },
    { id: "efficiency", sk: "Úspornosť", en: "Efficiency" },
    { id: "quiet", sk: "Tichý chod", en: "Quiet running" },
    { id: "design", sk: "Dizajn", en: "Design" }
  ];
  var TIMING = [
    { id: "1m", sk: "Do 1 mesiaca", en: "Within 1 month" },
    { id: "3m", sk: "1–3 mesiace", en: "1–3 months" },
    { id: "later", sk: "Neskôr", en: "Later" }
  ];

  var UI = {
    sk: {
      step: "Krok {n} z {t}",
      q1: "Ktoré miestnosti zariaďujete?", h1: "Vyberte jednu alebo viac možností.",
      q2: "Aké spotrebiče potrebujete?", h2: "Zobrazujeme len spotrebiče z vybraných miestností.",
      q3: "Koľko ľudí bude v domácnosti?", h3: "Vyberte jednu možnosť.",
      q4: "Čo je pre vás najdôležitejšie?", h4: "Vyberte jednu možnosť.",
      q5: "Kedy končí rekonštrukcia?", h5: "Vyberte jednu možnosť.",
      back: "Späť", next: "Ďalej", show: "Zobraziť zhrnutie",
      sumH: "Vaše zhrnutie", sumP: "Skontrolujte odpovede a pošlite nám ich. Ozveme sa vám s konkrétnym návrhom.",
      rooms: "Miestnosti", items: "Spotrebiče", household: "Domácnosť", priority: "Priorita", timing: "Termín",
      persons: "osôb",
      send: "Pošlite zhrnutie", wa: "Poslať cez WhatsApp", sms: "Poslať cez SMS", form: "Poslať cez formulár",
      edit: "Zmeniť odpovede", restart: "Začať odznova",
      greet: "Dobrý deň, rekonštruujem a potrebujem poradiť so spotrebičmi:",
      aria: "Priebeh výberu"
    },
    en: {
      step: "Step {n} of {t}",
      q1: "Which rooms are you furnishing?", h1: "Choose one or more.",
      q2: "Which appliances do you need?", h2: "We only show appliances for the rooms you chose.",
      q3: "How many people live in the household?", h3: "Choose one.",
      q4: "What matters most to you?", h4: "Choose one.",
      q5: "When does the renovation finish?", h5: "Choose one.",
      back: "Back", next: "Next", show: "Show summary",
      sumH: "Your summary", sumP: "Check your answers and send them to us. We will reply with a concrete suggestion.",
      rooms: "Rooms", items: "Appliances", household: "Household", priority: "Priority", timing: "Timing",
      persons: "people",
      send: "Send the summary", wa: "Send via WhatsApp", sms: "Send via SMS", form: "Send via the form",
      edit: "Change answers", restart: "Start over",
      greet: "Hello, I am renovating and need advice on appliances:",
      aria: "Quiz progress"
    }
  };

  var TOTAL = 5;
  var state = { step: 1, rooms: [], items: [], household: "", priority: "", timing: "" };

  function lang() { return window.TT && TT.lang === "en" ? "en" : "sk"; }
  function ui(k) { return UI[lang()][k]; }
  function find(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function label(list, id, l) { var o = find(list, id); return o ? o[l] : ""; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function prune() {
    state.items = state.items.filter(function (id) { var it = find(ITEMS, id); return it && state.rooms.indexOf(it.room) !== -1; });
  }

  function lines(s, l) {
    var u = UI[l];
    var out = [];
    var rooms = ROOMS.filter(function (r) { return s.rooms.indexOf(r.id) !== -1; }).map(function (r) { return r[l]; });
    var items = ITEMS.filter(function (it) { return s.items.indexOf(it.id) !== -1 && s.rooms.indexOf(it.room) !== -1; }).map(function (it) { return it[l]; });
    if (rooms.length) out.push([u.rooms, rooms.join(", ")]);
    if (items.length) out.push([u.items, items.join(", ")]);
    if (s.household) out.push([u.household, label(HOUSEHOLD, s.household, l) + " " + u.persons]);
    if (s.priority) out.push([u.priority, label(PRIORITY, s.priority, l)]);
    if (s.timing) out.push([u.timing, label(TIMING, s.timing, l)]);
    return out;
  }

  function summary(s, l) {
    l = l === "en" ? "en" : "sk";
    s = s || state;
    return [UI[l].greet].concat(lines(s, l).map(function (p) { return p[0] + ": " + p[1]; })).join("\n");
  }

  function answered(step) {
    if (step === 1) return state.rooms.length > 0;
    if (step === 2) return state.items.length > 0;
    if (step === 3) return !!state.household;
    if (step === 4) return !!state.priority;
    if (step === 5) return !!state.timing;
    return true;
  }

  var root, focusHeading = false;

  function opt(type, name, o, checked, extraClass) {
    var id = "q-" + name + "-" + o.id;
    return '<div class="q-opt' + (extraClass || "") + '"><input type="' + type + '" name="' + name + '" id="' + id + '" value="' + o.id + '"' + (checked ? " checked" : "") + '>' +
      '<label for="' + id + '" class="q-tile"><span class="q-mark" aria-hidden="true"></span><span class="q-text">' + esc(o[lang()]) + "</span></label></div>";
  }

  function renderStep() {
    var n = state.step, l = lang(), html = "";
    var pct = Math.round(((n - 1) / TOTAL) * 100);
    if (n > TOTAL) { pct = 100; }
    html += '<div class="q-progress">' +
      '<p class="q-step" id="q-step">' + esc(n > TOTAL ? ui("sumH") : ui("step").replace("{n}", n).replace("{t}", TOTAL)) + "</p>" +
      '<div class="q-bar" role="progressbar" aria-label="' + esc(ui("aria")) + '" aria-valuemin="0" aria-valuemax="' + TOTAL + '" aria-valuenow="' + Math.min(n, TOTAL) + '"><span style="width:' + (n > TOTAL ? 100 : pct + Math.round(100 / TOTAL / 2)) + '%"></span></div></div>';

    if (n > TOTAL) {
      var rows = lines(state, l).map(function (p) { return "<div><dt>" + esc(p[0]) + "</dt><dd>" + esc(p[1]) + "</dd></div>"; }).join("");
      var text = summary(state, l);
      html += '<div class="q-body"><h2 class="q-title" id="q-title" tabindex="-1">' + esc(ui("sumH")) + '</h2><p class="q-hint">' + esc(ui("sumP")) + "</p>" +
        '<div class="q-summary card"><dl>' + rows + "</dl></div>" +
        '<h3 class="q-send">' + esc(ui("send")) + "</h3>" +
        '<div class="btn-row q-actions">' +
        '<a class="btn btn-primary btn-lg" id="q-wa" target="_blank" rel="noopener" href="' + esc(TT.waLink(text)) + '">' + esc(ui("wa")) + "</a>" +
        '<a class="btn btn-ghost btn-lg" id="q-sms" href="' + esc(TT.smsLink(text)) + '">' + esc(ui("sms")) + "</a>" +
        '<a class="btn btn-ghost btn-lg" id="q-form" href="dopyt.html?summary=' + encodeURIComponent(text) + '">' + esc(ui("form")) + "</a></div>" +
        '<div class="q-nav q-nav-end"><button type="button" class="btn btn-ghost" id="q-back">' + esc(ui("edit")) + '</button><button type="button" class="q-link" id="q-restart">' + esc(ui("restart")) + "</button></div></div>";
      root.innerHTML = html;
      return;
    }

    html += '<fieldset class="q-body"><legend class="q-title" id="q-title" tabindex="-1">' + esc(ui("q" + n)) + '</legend><p class="q-hint">' + esc(ui("h" + n)) + "</p>";
    if (n === 1) {
      html += '<div class="q-grid">' + ROOMS.map(function (o) { return opt("checkbox", "rooms", o, state.rooms.indexOf(o.id) !== -1); }).join("") + "</div>";
    } else if (n === 2) {
      ROOMS.filter(function (r) { return state.rooms.indexOf(r.id) !== -1; }).forEach(function (r) {
        html += '<div class="q-group"><h3>' + esc(r[l]) + '</h3><div class="q-grid">' +
          ITEMS.filter(function (it) { return it.room === r.id; }).map(function (o) { return opt("checkbox", "items", o, state.items.indexOf(o.id) !== -1); }).join("") + "</div></div>";
      });
    } else {
      var list = n === 3 ? HOUSEHOLD : n === 4 ? PRIORITY : TIMING;
      var key = n === 3 ? "household" : n === 4 ? "priority" : "timing";
      html += '<div class="q-grid' + (n === 4 ? "" : " q-grid-3") + '">' + list.map(function (o) { return opt("radio", key, o, state[key] === o.id); }).join("") + "</div>";
    }
    html += "</fieldset>";
    html += '<div class="q-nav">' + (n > 1 ? '<button type="button" class="btn btn-ghost" id="q-back">' + esc(ui("back")) + "</button>" : "<span></span>") +
      '<button type="button" class="btn btn-primary" id="q-next"' + (answered(n) ? "" : " disabled") + ">" + esc(n === TOTAL ? ui("show") : ui("next")) + "</button></div>";
    root.innerHTML = html;
  }

  function render() {
    renderStep();
    if (focusHeading) {
      var t = document.getElementById("q-title");
      if (t) t.focus({ preventScroll: true });
      var top = root.getBoundingClientRect().top;
      if (top < 0 || top > window.innerHeight * 0.6) root.scrollIntoView({ block: "start" });
      focusHeading = false;
    }
  }

  function go(step) { state.step = step; focusHeading = true; render(); }

  function onChange(e) {
    var t = e.target;
    if (!t || t.tagName !== "INPUT") return;
    var name = t.name, v = t.value;
    if (name === "rooms" || name === "items") {
      var arr = state[name], i = arr.indexOf(v);
      if (t.checked && i === -1) arr.push(v);
      if (!t.checked && i !== -1) arr.splice(i, 1);
      if (name === "rooms") prune();
    } else state[name] = v;
    var next = document.getElementById("q-next");
    if (next) next.disabled = !answered(state.step);
  }

  function onClick(e) {
    var b = e.target.closest("button");
    if (!b || !root.contains(b)) return;
    if (b.id === "q-next" && answered(state.step)) go(state.step + 1);
    else if (b.id === "q-back") go(Math.max(1, state.step - 1));
    else if (b.id === "q-restart") {
      state.rooms = []; state.items = []; state.household = ""; state.priority = ""; state.timing = "";
      go(1);
    }
  }

  function init() {
    root = document.getElementById("quiz");
    if (!root) return;
    root.addEventListener("change", onChange);
    root.addEventListener("click", onClick);
    document.addEventListener("tt:lang", render);
    render();
  }

  window.Quiz = { state: state, summary: summary };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
