(function () {
  "use strict";
  var CFG = window.RG_CONFIG || {};

  /* Exact question wording. These strings are shown on the page AND used as the
     column keys sent to Google Sheets (answers{}). docs/google-apps-script.gs must list
     the same texts in the same order. */
  var QTXT = {
    timeline: "When are you planning to travel to Nepal?",
    package: "Selected Package",
    duration: "Package Duration",
    pax: "How many people are travelling?",
    pickup: "Pick-up from",
    drop: "Drop at",
    perPerson: "Package Price Per Person (₹)",
    total: "Total Package Price (₹)",
    budget: "Does this package price fit your travel budget?",
    status: "What is your current travel planning status?",
    readiness: "If the package meets your requirements, when would you be ready to confirm your booking?"
  };

  /* ---------- helpers ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var inr = function (n) { return "₹" + Number(n).toLocaleString("en-IN"); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var waLink = function (text) {
    return "https://wa.me/" + CFG.WHATSAPP_NUMBER + "?text=" + encodeURIComponent(text);
  };

  /* ---------- Meta Pixel ---------- */
  var pixelOn = false;
  (function initPixel() {
    var id = (CFG.PIXEL_ID || "").replace(/\D/g, "");
    if (!id) { console.info("[RG] PIXEL_ID not set – tracking disabled."); return; }
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    fbq("init", id);
    fbq("track", "PageView");
    pixelOn = true;
  })();
  function track(name, data, eventId) {
    if (!pixelOn) return;
    if (eventId) fbq("track", name, data || {}, { eventID: eventId });
    else fbq("track", name, data || {});
  }

  /* ---------- state ---------- */
  var state = {
    pkg: CFG.DEFAULT_PACKAGE,
    pax: CFG.DEFAULT_PAX || CFG.MIN_PAX,
    pickup: CFG.PACKAGES[CFG.DEFAULT_PACKAGE].pickups[0],
    drop: CFG.PACKAGES[CFG.DEFAULT_PACKAGE].pickups[0],
    timeline: null,
    budget: null,
    status: null,
    readiness: null,
    readinessOther: ""
  };
  var pkg = function () { return CFG.PACKAGES[state.pkg]; };
  var trav = function (n) { return n + (n === 1 ? " traveller" : " travellers"); };
  var optText = function (key, val) {
    var o = Q[key].opts.filter(function (x) { return x[0] === val; })[0];
    return o ? o[1] : "";
  };
  var readinessText = function () {
    return state.readinessOther;
  };
  var perPerson = function () { return pkg().price; };
  var total = function () { return perPerson() * state.pax; };
  var gst = CFG.GST_PERCENT + "% GST";
  var pkgLabel = function () { return pkg().name; };
  var routeLabel = function () { return state.pickup === state.drop ? state.pickup + " pickup & drop" : state.pickup + " pickup, " + state.drop + " drop"; };

  /* Switch package. Pickup / drop are reset to the new package's valid points so data never mixes. */
  function setPackage(id) {
    if (!CFG.PACKAGES[id] || state.pkg === id) return;
    state.pkg = id;
    var pts = pkg().pickups;
    if (pts.indexOf(state.pickup) === -1) state.pickup = pts[0];
    if (pts.indexOf(state.drop) === -1) state.drop = pts[0];
    renderCalcs();
  }

  $("#yr").textContent = new Date().getFullYear();

  /* ---------- calculator ---------- */
  function pickRow(label, key) {
    var h = '<div class="pickrow"><span>' + label + '</span><div class="seg seg--2" role="radiogroup" aria-label="' + label + '">';
    pkg().pickups.forEach(function (c) {
      h += '<button type="button" role="radio" aria-checked="' + (state[key] === c) + '" class="seg__btn seg__btn--sm' + (state[key] === c ? " is-on" : "") + '" data-' + key + '="' + c + '">' + c + '</button>';
    });
    return h + '</div></div>';
  }

  function pkgBlock() {
    var p = pkg();
    var h = '<div class="selpkg"><span class="selpkg__label">Selected package</span><b>' + p.name + '</b>' +
      '<small>' + p.duration + ' · ' + inr(p.price) + ' per person + ' + gst + '</small></div>';
    if (state.pkg === CFG.DEFAULT_PACKAGE) {
      h += '<button type="button" class="linkbtn" data-set-pkg="ghandruk">Looking for a different itinerary? Switch to ' + CFG.PACKAGES.ghandruk.name + '</button>';
    } else {
      var d = CFG.PACKAGES[CFG.DEFAULT_PACKAGE];
      h += '<button type="button" class="linkbtn" data-set-pkg="' + CFG.DEFAULT_PACKAGE + '">← Back to ' + d.name + ' (' + inr(d.price) + ' + ' + gst + ')</button>';
    }
    return h;
  }

  function calcHTML(mode) {
    var h = '<div class="calc__pkg">' + pkgBlock() + '</div>' +
      '<div class="calc__step"><h3><span>A</span>' + QTXT.pax + '</h3>' +
      '<div class="stepper"><button type="button" data-pax-step="-1" aria-label="Fewer travellers"' + (state.pax <= CFG.MIN_PAX ? " disabled" : "") + '>−</button>' +
      '<div class="stepper__val" aria-live="polite"><b>' + state.pax + '</b><span>People</span></div>' +
      '<button type="button" data-pax-step="1" aria-label="More travellers"' + (state.pax >= CFG.MAX_PAX ? " disabled" : "") + '>+</button></div>' +
      '<p class="calc__custom">More than ' + CFG.MAX_PAX + ' travellers? <u>For a custom quote, call +91 75095 36555</u></p></div>';

    if (pkg().pickups.length === 1) {
      h += '<div class="calc__step"><h3><span>B</span>Pickup &amp; drop point</h3><div class="fixedpick"><span>Pick-up &amp; drop</span><b>' + pkg().pickups[0] + '</b></div></div>';
    } else {
      h += '<div class="calc__step"><h3><span>B</span>Pickup &amp; drop point</h3>' + pickRow(QTXT.pickup, "pickup") + pickRow(QTXT.drop, "drop") + '</div>';
    }

    h += '<div class="result" aria-live="polite">' +
      '<div class="result__row"><span>' + trav(state.pax) + ' · ' + pkgLabel() + '</span><span>' + inr(perPerson()) + ' <small>per person + ' + gst + '</small></span></div>' +
      '<div class="result__total"><span>Total Package Price</span><strong>' + inr(total()) + '</strong><small>for ' + trav(state.pax) + ' · ' + inr(perPerson()) + ' × ' + state.pax + ' · <b>+ ' + gst + ' extra</b></small></div>' +
      '<p class="result__note">Final booking price is subject to confirmation by RG Trip &amp; Holidays.</p></div>';

    h += mode === "funnel"
      ? '<button class="btn btn--primary btn--block" type="button" data-next>Continue with this package</button>'
      : '<button class="btn btn--primary btn--block btn--lg" type="button" data-open-funnel>Check Availability &amp; Get My Quote</button><p class="calc__hint">Takes about 1 minute · No payment required</p>';
    return h;
  }

  var calcRoots = [];
  function bindCalc(root, mode) {
    calcRoots.push({ root: root, mode: mode });
    root.addEventListener("click", function (e) {
      var st = e.target.closest("[data-pax-step]"), pu = e.target.closest("[data-pickup]"), dr = e.target.closest("[data-drop]"), sp = e.target.closest("[data-set-pkg]");
      if (sp) { setPackage(sp.dataset.setPkg); }
      else if (st) { state.pax = Math.min(CFG.MAX_PAX, Math.max(CFG.MIN_PAX, state.pax + +st.dataset.paxStep)); renderCalcs(); }
      else if (pu) { state.pickup = pu.dataset.pickup; renderCalcs(); }
      else if (dr) { state.drop = dr.dataset.drop; renderCalcs(); }
      else if (e.target.closest("[data-open-funnel]")) { openFunnel(); }
      else if (e.target.closest("[data-next]")) { goStep(STEP.BUDGET); }
    });
  }
  function renderCalcs() {
    calcRoots.forEach(function (c) { if (c.root.isConnected) c.root.innerHTML = calcHTML(c.mode); });
  }
  var calcMain = $("#calcMain");
  bindCalc(calcMain, "main");
  renderCalcs();

  /* ViewContent when package section is seen (once) */
  if ("IntersectionObserver" in window) {
    var vcDone = false;
    new IntersectionObserver(function (en, ob) {
      if (!vcDone && en[0].isIntersecting) {
        vcDone = true; ob.disconnect();
        track("ViewContent", { content_name: pkg().name, content_category: "Package", currency: "INR", value: perPerson() });
      }
    }, { threshold: 0.3 }).observe($("#explorer"));
  }

  /* ---------- funnel ---------- */
  var STEP = { TIMELINE: 0, PACKAGE: 1, BUDGET: 2, STATUS: 3, READY: 4, CONTACT: 5 };
  var TOTAL_STEPS = 6;
  var funnel = $("#funnel"), fBody = $("#fBody"), fFill = $("#fFill"), fStep = $("#fStep"), fBack = $("#fBack"), sticky = $("#sticky");
  var nqLocked = false, current = 0, checkoutFired = false, submitted = false, sending = false, lastFocus = null;

  var Q = {
    timeline: { title: QTXT.timeline, opts: [
      ["15", "Within the next 15 days"], ["30", "Within 15–30 days"], ["60", "Within 1–2 months"], ["explore", "Just exploring / No travel plan yet"]] },
    budget: { opts: [
      ["comfortable", "Yes, I'm comfortable with this price."], ["flexible", "My budget is flexible. I'd like to discuss."], ["above", "No, this is above my budget."]] },
    status: { title: QTXT.status, opts: [
      ["ready", "My travel dates are finalized. I'm ready to book."], ["comparing", "I'm comparing packages and planning to book soon."], ["undecided", "I haven't finalized my travel dates yet."]] },
    readiness: { title: QTXT.readiness, opts: [
      ["2-3 days", "Within 2–3 days"], ["7 days", "Within 7 days"], ["15 days", "Within 15 days"], ["other", "Other (type your own)"]] }
  };
  var LABELS = {
    timeline: { "15": "Within the next 15 days", "30": "Within 15–30 days", "60": "Within 1–2 months", "explore": "Just exploring / No travel plan yet" },
    budget: { comfortable: "Yes, comfortable with this price", flexible: "Budget is flexible, wants to discuss", above: "Above budget" },
    status: { ready: "Dates finalized, ready to book", comparing: "Comparing packages, planning to book soon", undecided: "Dates not finalized yet" },
    readiness: { "2-3 days": "Within 2–3 days", "7 days": "Within 7 days", "15 days": "Within 15 days", "other": "Other" }
  };

  function optionsHTML(key) {
    return '<div class="opts">' + Q[key].opts.map(function (o) {
      return '<button type="button" class="opt' + (state[key] === o[0] ? " is-on" : "") + '" data-key="' + key + '" data-val="' + o[0] + '"><span class="opt__dot"></span>' + o[1] + '</button>';
    }).join("") + '</div>';
  }

  function summaryHTML() {
    return '<div class="sum">' +
      '<div class="sum__pkg"><span>Package</span><b>' + pkgLabel() + '</b><small>' + pkg().duration + '</small></div>' +
      '<div class="sum__trip"><div><span>Pick-up</span><b>' + state.pickup + '</b></div><div><span>Drop</span><b>' + state.drop + '</b></div></div>' +
      '<dl class="sum__calc">' +
      '<div><dt>Price per person</dt><dd>' + inr(perPerson()) + '</dd></div>' +
      '<div><dt>Travellers</dt><dd>× ' + state.pax + '</dd></div>' +
      '</dl>' +
      '<div class="sum__total"><div><span>Total package</span><small>' + inr(perPerson()) + ' × ' + trav(state.pax) + ' · + ' + gst + ' extra</small></div><b>' + inr(total()) + '</b></div>' +
      '</div>';
  }

  function render(step) {
    var h = "";
    switch (step) {
      case STEP.TIMELINE:
        h = '<h2 id="fTitle">' + Q.timeline.title + '</h2>' + optionsHTML("timeline"); break;
      case STEP.PACKAGE:
        h = '<h2 id="fTitle">Select your package</h2><div class="calc calc--in" id="calcFunnel">' + calcHTML("funnel") + '</div>'; break;
      case STEP.BUDGET:
        h = '<h2 id="fTitle">' + QTXT.budget + '</h2>' +
          '<div class="budget"><span>' + pkgLabel() + ' · ' + pkg().duration + '<br>' + trav(state.pax) + ' · ' + routeLabel() + '</span><strong>' + inr(total()) + ' <em>+ ' + gst + '</em></strong><small>' + inr(perPerson()) + ' per person + ' + gst + ' · total package price</small></div>' +
          optionsHTML("budget"); break;
      case STEP.STATUS:
        h = '<h2 id="fTitle">' + Q.status.title + '</h2>' + optionsHTML("status"); break;
      case STEP.READY:
        h = '<h2 id="fTitle">' + Q.readiness.title + '</h2>' +
          '<div class="other" id="otherBox"><label for="otherInput">Type your answer</label>' +
          '<input id="otherInput" type="text" maxlength="80" autocomplete="off" placeholder="e.g. Within 5 days / After 2 weeks" value="' + esc(state.readinessOther) + '">' +
          '<p class="err" id="otherErr"></p><button class="btn btn--primary btn--block btn--lg" type="button" id="otherNext">Continue</button></div>'; break;
      case STEP.CONTACT:
        h = '<h2 id="fTitle">Almost done! Where should we send your quote?</h2>' + summaryHTML() +
          '<form id="leadForm" novalidate>' +
          '<label>Full Name<input name="name" type="text" autocomplete="name" placeholder="Your full name" required></label><p class="err" data-err="name"></p>' +
          '<label>WhatsApp Mobile Number<div class="phone"><span>+91</span><input name="phone" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="10-digit mobile number" required></div></label><p class="err" data-err="phone"></p>' +
          '<label>Current City<input name="city" type="text" autocomplete="address-level2" placeholder="e.g. Delhi" required></label><p class="err" data-err="city"></p>' +
          '<label>Email <em class="optl">(optional)</em><input name="email" type="email" inputmode="email" autocomplete="email" placeholder="you@example.com"></label><p class="err" data-err="email"></p>' +
          '<p class="err err--form" id="formErr" role="alert"></p>' +
          '<button class="btn btn--primary btn--block btn--lg" type="submit" id="submitBtn">Submit My Travel Enquiry</button>' +
          '<p class="calc__hint">Our team will contact you with your itinerary and booking details.</p></form>'; break;
    }
    fBody.innerHTML = h;
    if (step === STEP.PACKAGE) bindFunnelCalc();
    if (step === STEP.CONTACT) bindForm();
    fBody.scrollTop = 0;
    var hd = $("h2", fBody); if (hd) { hd.setAttribute("tabindex", "-1"); hd.focus({ preventScroll: true }); }
  }

  function bindFunnelCalc() {
    var el = $("#calcFunnel");
    calcRoots = calcRoots.filter(function (c) { return c.root === calcMain; });
    bindCalc(el, "funnel");
  }

  function goStep(step) {
    current = step;
    fFill.style.width = ((step + 1) / TOTAL_STEPS * 100) + "%";
    fStep.textContent = "Step " + (step + 1) + " of " + TOTAL_STEPS;
    fBack.style.visibility = step === 0 ? "hidden" : "visible";
    render(step);
  }

  function openFunnel() {
    if (!checkoutFired) {
      checkoutFired = true;
      track("InitiateCheckout", { content_name: pkg().name, currency: "INR", value: total() });
    }
    lastFocus = document.activeElement;
    funnel.hidden = false;
    document.body.classList.add("lock");
    var blocked = nqLocked;
    if (CFG.NQ_LOCK_PERSIST !== false) { try { blocked = blocked || sessionStorage.getItem("rg_nq") === "1"; } catch (e) {} }
    if (blocked) { showNonQualified(); return; }
    $(".funnel__bar").hidden = false;
    goStep(STEP.TIMELINE);
  }
  function closeFunnel() {
    if (nqLocked) return;
    funnel.hidden = true;
    document.body.classList.remove("lock");
    renderCalcs();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function showNonQualified(reason) {
    // No contact form, no lead storage, no Meta Lead event.
    // Final screen: no close button, no back, no way to re-enter the form in this session.
    nqLocked = true;
    if (CFG.NQ_LOCK_PERSIST !== false) { try { sessionStorage.setItem("rg_nq", "1"); } catch (e) {} }
    $(".funnel__bar").hidden = true;
    fBody.innerHTML =
      '<div class="end end--nq"><div class="end__icon">🏔️</div><h2 id="fTitle">Thank You for Your Interest in Nepal!</h2>' +
      '<p>Our current Nepal packages are designed for travellers with suitable travel plans and budgets.</p>' +
      '<p>You can explore our packages again whenever you\'re ready to plan your journey.</p>' +
      '</div>';
    current = -1;
  }

  function waMessage(v) {
    return [
      "Hi RG Trip & Holidays! 👋",
      "I just submitted my enquiry for the *" + pkgLabel() + " (" + pkg().duration + ")*.",
      "",
      "*Name:* " + v.name,
      "*City:* " + v.city,
      "*Travellers:* " + state.pax,
      "*Pick-up / Drop:* " + state.pickup + " / " + state.drop,
      "*Price:* " + inr(perPerson()) + " per person + " + gst + " | Total " + inr(total()) + " + " + gst,
      "*Travel plan:* " + LABELS.timeline[state.timeline],
      "*Ready to confirm:* " + readinessText(),
      "",
      "Please share the hotel details, inclusions and the booking process. I'm happy to proceed if it matches my requirements."
    ].join("\n");
  }

  function showSuccess(v) {
    var name = v.name;
    fFill.style.width = "100%";
    fStep.textContent = "Done";
    fBack.style.visibility = "hidden";
    fBody.innerHTML =
      '<div class="end"><div class="end__icon end__icon--ok">✓</div><h2 id="fTitle">Thank you, <span id="sName"></span>!</h2>' +
      '<p>Your Nepal travel enquiry has been received. For the fastest response, send us your details on WhatsApp now.</p>' + summaryHTML() +
      '<a class="btn btn--wa btn--block btn--lg" href="' + waLink(waMessage(v)) + '" target="_blank" rel="noopener">Confirm on WhatsApp for Faster Response</a><p class="calc__hint">Tap to send your details to our travel expert. Your message is already written.</p>' +
      '<button class="btn btn--text" type="button" id="okClose">Close</button></div>';
    $("#sName").textContent = name.split(" ")[0];
    $("#okClose").addEventListener("click", closeFunnel);
    current = -1;
  }

  /* option clicks (timeline / budget / status / readiness) */
  fBody.addEventListener("click", function (e) {
    var b = e.target.closest(".opt");
    if (!b) return;
    var key = b.dataset.key, val = b.dataset.val;
    state[key] = val;
    fBody.querySelectorAll(".opt").forEach(function (x) { x.classList.toggle("is-on", x === b); });
    setTimeout(function () {
      if (key === "timeline") { val === "explore" ? showNonQualified("no-plan") : goStep(STEP.PACKAGE); }
      else if (key === "budget") { val === "above" ? showNonQualified("budget") : goStep(STEP.STATUS); }
      else if (key === "status") goStep(STEP.READY);
      else if (key === "readiness") goStep(STEP.CONTACT);
    }, 180);
  });

  fBody.addEventListener("click", function (e) {
    if (!e.target.closest("#otherNext")) return;
    var v = $("#otherInput").value.trim();
    if (v.length < 3) { $("#otherErr").textContent = "Please type when you'd be ready to confirm."; return; }
    state.readinessOther = v;
    goStep(STEP.CONTACT);
  });

  fBody.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && e.target.id === "otherInput") { e.preventDefault(); $("#otherNext").click(); }
  });

  fBack.addEventListener("click", function () { if (current > 0) goStep(current - 1); });
  $("#fClose").addEventListener("click", closeFunnel);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !funnel.hidden && !nqLocked) closeFunnel(); });

  /* "Choose this package" style buttons select the package; the anchor then scrolls to the calculator */
  document.addEventListener("click", function (e) {
    var pick = e.target.closest("[data-pick]");
    if (pick) setPackage(pick.dataset.pick);
    var t = e.target.closest("#altToggle");
    if (t) {
      var box = $("#altMore"), open = box.hidden;
      box.hidden = !open;
      t.setAttribute("aria-expanded", String(open));
      t.textContent = open ? "Hide Package Details" : "Explore This Package";
    }
  });

  /* ---------- form ---------- */
  /* digits only, max 10; a pasted +91 / 91 / 0 prefix is stripped */
  function tenDigits(v) {
    var d = String(v).replace(/\D/g, "");
    if (d.length === 12 && d.indexOf("91") === 0) d = d.slice(2);
    else if (d.length === 11 && d.charAt(0) === "0") d = d.slice(1);
    return d.slice(0, 10);
  }
  function cleanPhone(v) {
    var d = String(v).replace(/[\s\-().]/g, "");
    d = d.replace(/^\+?91/, "").replace(/^0+/, "");
    return d;
  }
  function validate(f) {
    var errs = {};
    var name = f.name.value.trim(), city = f.city.value.trim(), phone = cleanPhone(f.phone.value);
    if (name.length < 2 || !/^[\p{L}][\p{L}\s.'-]*$/u.test(name)) errs.name = "Please enter your full name.";
    if (!/^[6-9]\d{9}$/.test(phone)) errs.phone = "Enter a valid 10-digit Indian mobile number (starts with 6–9).";
    if (city.length < 2 || !/^[\p{L}][\p{L}\s.,'-]*$/u.test(city)) errs.city = "Please enter your current city.";
    var email = f.email.value.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errs.email = "Please enter a valid email address, or leave it blank.";
    return { errs: errs, name: name, city: city, phone: phone, email: email };
  }
  /* Free-text readiness: "Qualified" only if it clearly says within ~15 days; anything else → manual review */
  function readyWithin15(t) {
    t = String(t || "").toLowerCase();
    if (/\b(today|tomorrow|aaj|kal|immediate(ly)?|asap|right now)\b/.test(t)) return true;
    var m = t.match(/(\d+)\s*(day|days|din)\b/); if (m) return +m[1] <= 15;
    m = t.match(/(\d+)\s*(week|weeks|hafta|hafte)\b/); if (m) return +m[1] * 7 <= 15;
    return /\b(a|one)\s+week\b/.test(t);
  }
  function qualification() {
    var ok = state.budget === "comfortable" && state.status !== "undecided" && readyWithin15(state.readinessOther);
    return ok ? "Qualified" : "Needs Manual Review";
  }

  function bindForm() {
    var f = $("#leadForm");
    f.addEventListener("input", function (e) {
      if (e.target.name === "phone") e.target.value = tenDigits(e.target.value);
      var er = $('[data-err="' + e.target.name + '"]', f); if (er) er.textContent = "";
      e.target.classList.remove("bad");
    });
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (sending || submitted) return;
      var v = validate(f);
      ["name", "phone", "city", "email"].forEach(function (k) {
        $('[data-err="' + k + '"]', f).textContent = v.errs[k] || "";
        f[k].classList.toggle("bad", !!v.errs[k]);
      });
      if (Object.keys(v.errs).length) { var first = f.querySelector(".bad"); if (first) first.focus(); return; }
      submitLead(v, f);
    });
  }

  function submitLead(v, f) {
    var formErr = $("#formErr"), btn = $("#submitBtn");
    formErr.textContent = "";
    if (!CFG.LEAD_WEBHOOK_URL) {
      formErr.textContent = "Lead storage is not configured yet. Please call us on +91 75095 36555 to complete your enquiry.";
      console.error("[RG] LEAD_WEBHOOK_URL is empty in js/config.js – lead NOT saved, Lead event NOT fired.");
      return;
    }
    var eventId = "lead_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
    var status = qualification();
    var lead = { pkgName: pkg().name, total: total() };  // snapshot used for the Lead event after the async save
    // Payload format expected by docs/google-apps-script.gs. Insertion order = sheet column order.
    var answers = {};
    answers[QTXT.timeline] = optText("timeline", state.timeline);
    answers[QTXT.package] = pkg().name;
    answers[QTXT.duration] = pkg().duration;
    answers[QTXT.pax] = state.pax;
    answers[QTXT.pickup] = state.pickup;
    answers[QTXT.drop] = state.drop;
    answers[QTXT.perPerson] = perPerson();
    answers[QTXT.total] = total();
    answers[QTXT.budget] = optText("budget", state.budget);
    answers[QTXT.status] = optText("status", state.status);
    answers[QTXT.readiness] = state.readinessOther;
    var payload = {
      answers: answers,
      name: v.name,
      phone: "+91" + v.phone,
      city: v.city,
      email: v.email,
      leadStatus: status
    };
    sending = true; btn.disabled = true; btn.textContent = "Submitting…";
    var ctl = ("AbortController" in window) ? new AbortController() : null;
    var to = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
    fetch(CFG.LEAD_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      signal: ctl ? ctl.signal : undefined
    }).then(function (res) {
      clearTimeout(to);
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.text().then(function (t) {
        var j = null;
        try { j = JSON.parse(t); } catch (e) { throw new Error("Unexpected response from lead endpoint (not JSON). Check the Web App deployment settings."); }
        if (!j || j.success !== true) throw new Error((j && j.error) || "Lead endpoint did not confirm the save");
      });
    }).then(function () {
      submitted = true; sending = false;
      track("Lead", { content_name: lead.pkgName, currency: "INR", value: lead.total, status: status }, eventId);
      showSuccess(v);
    }).catch(function (err) {
      clearTimeout(to);
      console.error("[RG] Lead submit failed:", err);
      sending = false; btn.disabled = false; btn.textContent = "Submit My Travel Enquiry";
      formErr.textContent = "Your enquiry could not be submitted. Please check your internet connection and tap Submit again, or call us on +91 75095 36555.";
    });
  }

  /* ---------- sticky CTA: hide while hero / pricing section is on screen ---------- */
  if ("IntersectionObserver" in window) {
    var hidden = new Set();
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { x.isIntersecting ? hidden.add(x.target) : hidden.delete(x.target); });
      sticky.classList.toggle("is-hidden", hidden.size > 0);
    }, { threshold: 0.15 });
    [$(".hero__cta"), $("#calcMain")].forEach(function (el) { el && io.observe(el); });
  }
})();
