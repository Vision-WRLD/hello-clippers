/* SOUTHPAW booking — deterministic, client-side.
   Barber -> service -> day -> slot -> details -> confirmation code.
   Pre-booked slots derive from a hash of (barber, dateKey, slot) so the grid
   is stable per day without a backend. */
(function () {
  "use strict";

  var BARBERS = [
    { id: "marco", name: "Marco “Lefty” Reyes" },
    { id: "dee", name: "Dee Okafor" },
    { id: "sam", name: "Sam Volkov" }
  ];
  var SERVICES = [
    { id: "skin-fade", name: "Skin Fade", price: 40, mins: 45 },
    { id: "classic-cut", name: "Classic Cut", price: 35, mins: 40 },
    { id: "beard-sculpt", name: "Beard Sculpt", price: 30, mins: 30 },
    { id: "hot-towel", name: "Hot Towel Shave", price: 45, mins: 40 },
    { id: "cut-beard", name: "Cut + Beard", price: 60, mins: 70 },
    { id: "full-works", name: "The Full Works", price: 85, mins: 100 }
  ];
  var SLOTS = ["9:00", "9:45", "10:30", "11:15", "12:00", "13:00", "13:45", "14:30", "15:15", "16:00", "16:45", "17:30", "18:15"];
  var CLOSED_DAYS = [0, 1]; // Sun, Mon

  var state = { barber: null, service: null, day: null, slot: null };

  var $ = function (s) { return document.querySelector(s); };

  function hash(str) {
    var h = 5381;
    for (var i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
    return h;
  }

  function nextOpenDays(count) {
    var days = [];
    var d = new Date();
    d.setDate(d.getDate() + 1); // bookings start tomorrow
    while (days.length < count) {
      if (CLOSED_DAYS.indexOf(d.getDay()) === -1) days.push(new Date(d));
      d.setDate(d.getDate() + 1);
    }
    return days;
  }

  var DOW = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function dayKey(d) { return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function dayLabel(d) { return DOW[d.getDay()] + " " + d.getDate() + " " + MON[d.getMonth()]; }

  function chip(html, cls) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "chip" + (cls ? " " + cls : "");
    b.innerHTML = html;
    return b;
  }

  function mark(container, el) {
    container.querySelectorAll(".chip").forEach(function (c) { c.classList.remove("sel"); });
    el.classList.add("sel");
  }

  function renderBarbers() {
    var wrap = $("#pick-barber");
    BARBERS.forEach(function (b) {
      var c = chip(b.name);
      c.addEventListener("click", function () {
        state.barber = b; state.slot = null;
        mark(wrap, c); renderSlots(); sum();
      });
      wrap.appendChild(c);
    });
  }

  function renderServices() {
    var wrap = $("#pick-service");
    SERVICES.forEach(function (s) {
      var c = chip(s.name + "<small>$" + s.price + " · " + s.mins + " min</small>");
      c.addEventListener("click", function () {
        state.service = s;
        mark(wrap, c); sum();
      });
      wrap.appendChild(c);
    });
  }

  function renderDays() {
    var wrap = $("#pick-day");
    nextOpenDays(10).forEach(function (d) {
      var c = chip('<span class="dow">' + DOW[d.getDay()] + '</span><span class="dom">' + d.getDate() + "</span>", "day-chip");
      c.addEventListener("click", function () {
        state.day = d; state.slot = null;
        mark(wrap, c); renderSlots(); sum();
      });
      wrap.appendChild(c);
    });
  }

  function renderSlots() {
    var wrap = $("#pick-slot");
    wrap.innerHTML = "";
    if (!state.day || !state.barber) {
      wrap.innerHTML = '<p class="lede" style="font-size:.9rem">Pick a barber and a day first.</p>';
      return;
    }
    SLOTS.forEach(function (t) {
      var taken = hash(state.barber.id + dayKey(state.day) + t) % 10 < 3; // ~30% pre-booked
      var c = chip(t);
      if (taken) {
        c.disabled = true;
      } else {
        c.addEventListener("click", function () { state.slot = t; mark(wrap, c); sum(); });
      }
      wrap.appendChild(c);
    });
    if (typeof window.revealScan === "function") window.revealScan();
  }

  function sum() {
    $("#sum-barber").textContent = state.barber ? state.barber.name : "—";
    $("#sum-service").textContent = state.service ? state.service.name : "—";
    $("#sum-day").textContent = state.day ? dayLabel(state.day) : "—";
    $("#sum-slot").textContent = state.slot || "—";
    $("#sum-price").textContent = state.service ? "$" + state.service.price : "$0";
  }

  function fieldOk(id, test, msgOk) {
    var f = $(id).closest(".field");
    var ok = test($(id).value.trim());
    f.classList.toggle("bad", !ok);
    return ok;
  }

  function confirmCode() {
    var seed = state.barber.id + state.service.id + dayKey(state.day) + state.slot + $("#bk-name").value.trim().toLowerCase();
    var h = hash(seed).toString(36).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
    while (h.length < 4) h += "7";
    return "SP-" + h;
  }

  $("#bk-go").addEventListener("click", function () {
    var missing = [];
    if (!state.barber) missing.push("barber");
    if (!state.service) missing.push("service");
    if (!state.day) missing.push("day");
    if (!state.slot) missing.push("time");
    var nameOk = fieldOk("#bk-name", function (v) { return v.length >= 2; });
    var phoneOk = fieldOk("#bk-phone", function (v) { return /^[\d\s()+\-]{7,}$/.test(v); });
    var note = $("#bk-note");
    if (missing.length) {
      note.textContent = "Still need: " + missing.join(", ") + ".";
      note.style.display = "block";
      return;
    }
    if (!nameOk || !phoneOk) { note.style.display = "none"; return; }
    note.style.display = "none";
    $("#book-flow").hidden = true;
    $("#book-done").hidden = false;
    $("#done-code").textContent = confirmCode();
    $("#done-line").textContent =
      state.service.name + " with " + state.barber.name + " — " + dayLabel(state.day) + " at " + state.slot + ".";
    window.scrollTo({ top: 0 });
  });

  renderBarbers();
  renderServices();
  renderDays();
  renderSlots();
  sum();
})();
