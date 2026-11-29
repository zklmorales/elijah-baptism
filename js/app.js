/* ============================================================================
   ELIJAH'S BAPTISM — APP
   Vanilla JS. No build step, no dependencies.
   Reads everything from js/config.js (window.INVITATION_CONFIG).
   ========================================================================== */
(function () {
  "use strict";

  var cfg = window.INVITATION_CONFIG;
  if (!cfg) return;

  var COPY = cfg.copy || {};
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  document.documentElement.classList.add("has-js");

  /* --------------------------------------------------------------------------
     Small helpers
     -------------------------------------------------------------------------- */
  function delay(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }

  function getPath(obj, path) {
    return path.split(".").reduce(function (acc, key) {
      return acc == null ? undefined : acc[key];
    }, obj);
  }

  function fillTokens(text, tokens) {
    return String(text == null ? "" : text).replace(/\{(\w+)\}/g, function (match, key) {
      return Object.prototype.hasOwnProperty.call(tokens, key) ? tokens[key] : match;
    });
  }

  function normalizeName(value) {
    return String(value || "").replace(/\s+/g, " ").trim().toLowerCase();
  }

  var prefersReducedMotion = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };

  /* --------------------------------------------------------------------------
     Safe localStorage wrapper (private browsing can throw)
     -------------------------------------------------------------------------- */
  var KEYS = {
    sound: "elijahBaptism.sound.v1",
    mockRsvps: "elijahBaptism.mock.rsvps.v1",
    mockReservations: "elijahBaptism.mock.reservations.v1"
  };

  var storage = {
    read: function (key, fallback) {
      try {
        var raw = window.localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (err) { return fallback; }
    },
    write: function (key, value) {
      try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* ignore */ }
    },
    readRaw: function (key) {
      try { return window.localStorage.getItem(key); } catch (err) { return null; }
    },
    writeRaw: function (key, value) {
      try { window.localStorage.setItem(key, value); } catch (err) { /* ignore */ }
    }
  };

  /* --------------------------------------------------------------------------
     Dates & timezone
     `event.datetime` is wall-clock time at the venue. Convert it to a real
     instant using the IANA timezone, so guests abroad count down correctly.
     -------------------------------------------------------------------------- */
  function parseWallTime(wall) {
    var match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(String(wall || "").trim());
    if (!match) return null;
    return {
      year: Number(match[1]), month: Number(match[2]), day: Number(match[3]),
      hour: Number(match[4]), minute: Number(match[5]), second: Number(match[6] || 0)
    };
  }

  // Offset of `timeZone` at a given instant, in milliseconds.
  function zoneOffset(utcMs, timeZone) {
    try {
      var dtf = new Intl.DateTimeFormat("en-US", {
        timeZone: timeZone, hourCycle: "h23",
        year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", second: "2-digit"
      });
      var parts = dtf.formatToParts(new Date(utcMs));
      var map = {};
      parts.forEach(function (part) { if (part.type !== "literal") map[part.type] = part.value; });
      var asUTC = Date.UTC(Number(map.year), Number(map.month) - 1, Number(map.day),
                           Number(map.hour) % 24, Number(map.minute), Number(map.second));
      return asUTC - utcMs;
    } catch (err) {
      // Unknown timezone: fall back to the visitor's local offset.
      return -new Date(utcMs).getTimezoneOffset() * 60000;
    }
  }

  function wallTimeToInstant(wall, timeZone) {
    var p = parseWallTime(wall);
    if (!p) return null;
    var base = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    var guess = base;
    // Two passes handle DST boundaries; a third settles odd cases.
    for (var i = 0; i < 3; i++) guess = base - zoneOffset(guess, timeZone);
    return guess;
  }

  function formatInstant(ms, options) {
    var opts = Object.assign({}, options);
    try {
      return new Intl.DateTimeFormat("en-GB", Object.assign({ timeZone: cfg.event.timezone }, opts)).format(new Date(ms));
    } catch (err) {
      return new Intl.DateTimeFormat("en-GB", opts).format(new Date(ms));
    }
  }

  function formatDateLong(ms) {
    return formatInstant(ms, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }
  function formatTime(ms) {
    return formatInstant(ms, { hour: "numeric", minute: "2-digit", hour12: true });
  }
  function formatDateShort(ms) {
    return formatInstant(ms, { day: "numeric", month: "long", year: "numeric" });
  }

  var eventMs = wallTimeToInstant(cfg.event.datetime, cfg.event.timezone);
  var deadlineMs = wallTimeToInstant(cfg.rsvp.deadline, cfg.event.timezone);

  /* --------------------------------------------------------------------------
     Copy, meta, and content fill
     -------------------------------------------------------------------------- */
  function applyCopy() {
    var tokens = { deadline: deadlineMs ? formatDateShort(deadlineMs) : "" };

    $$("[data-copy]").forEach(function (node) {
      var path = node.getAttribute("data-copy");
      var value = getPath(cfg, path);
      if (value == null) value = getPath(COPY, path);
      if (typeof value === "string") node.textContent = fillTokens(value, tokens);
    });

    $$("[data-copy-label]").forEach(function (node) {
      var path = node.getAttribute("data-copy-label");
      var value = getPath(cfg, path);
      if (value == null) value = getPath(COPY, path);
      if (typeof value === "string") node.setAttribute("aria-label", value);
    });

    document.title = COPY.documentTitle || document.title;
    // Keep the accessible name in step with the words printed on the envelope.
    var openLabel = COPY.openLabel || "Open the invitation";
    $("#openInvitation").setAttribute(
      "aria-label",
      openLabel + " for " + cfg.babyName + (COPY.coverDate ? ", " + COPY.coverDate : "")
    );
    $("#dialogClose").setAttribute("aria-label", COPY.dialogClose || "Close");
    $("#fullName").placeholder = COPY.namePlaceholder || "";
    $("#message").placeholder = COPY.messagePlaceholder || "";
    $("#soundToggle").title = (cfg.music && cfg.music.title) || "";

    if (cfg.share) {
      setMeta("og:title", cfg.share.title);
      setMeta("og:description", cfg.share.description);
      setMeta("og:image", cfg.share.image);
      setMeta("og:url", cfg.share.url);
      setMeta("description", cfg.share.description);
    }
  }

  function setMeta(name, content) {
    if (!content) return;
    var el = document.querySelector('meta[property="' + name + '"], meta[name="' + name + '"]');
    if (el) el.setAttribute("content", content);
  }

  function renderDates() {
    if (eventMs) {
      var longDate = formatDateLong(eventMs);
      $("#heroDate").textContent = longDate;
      $("#heroTime").textContent = formatTime(eventMs);
      $("#detailsDate").textContent = longDate;
      $("#detailsTime").textContent = formatTime(eventMs);
    }
    $("#ceremonyVenue").textContent = cfg.event.ceremonyVenue;
    $("#ceremonyAddress").textContent = cfg.event.ceremonyAddress;
    $("#detailsMaps").href = cfg.event.mapsUrl;

    $("#receptionVenue").textContent = cfg.reception.venue;
    $("#receptionAddress").textContent = cfg.reception.address;
    $("#receptionTime").textContent = cfg.reception.time;
    $("#receptionNotes").textContent = cfg.reception.notes;
    $("#receptionMaps").href = cfg.reception.mapsUrl;
  }

  function renderDressCode() {
    $("#dressNote").textContent = cfg.dressCode.note;
    var list = $("#dressSwatches");
    list.textContent = "";
    (cfg.dressCode.swatches || []).forEach(function (swatch) {
      var li = document.createElement("li");
      li.className = "swatch";
      var dot = document.createElement("span");
      dot.className = "swatch__dot";
      dot.style.backgroundColor = swatch.hex;
      dot.setAttribute("aria-hidden", "true");
      var name = document.createElement("span");
      name.className = "swatch__name";
      name.textContent = swatch.name;
      li.appendChild(dot);
      li.appendChild(name);
      list.appendChild(li);
    });
  }

  function renderGodparents() {
    var section = $("#godparents");
    var container = $("#godparentGroups");
    var people = Array.isArray(cfg.godparents) ? cfg.godparents : [];
    container.textContent = "";

    if (!people.length) {
      section.hidden = true;
      return;
    }
    section.hidden = false;

    // Two friendly groups, Ninong and Ninang. Any custom role still lands
    // in a sensible group and keeps its own little badge.
    var groups = {
      ninong: { label: COPY.ninongGroup || "Ninong", people: [] },
      ninang: { label: COPY.ninangGroup || "Ninang", people: [] }
    };
    people.forEach(function (person) {
      var role = String(person.role || "").toLowerCase();
      var key = /ninang|godmother/.test(role) ? "ninang" : "ninong";
      groups[key].people.push(person);
    });

    ["ninong", "ninang"].forEach(function (key) {
      var group = groups[key];
      if (!group.people.length) return;

      var panel = document.createElement("div");
      panel.className = "godparent-group";

      var title = document.createElement("h3");
      title.className = "godparent-group__title";
      var badge = document.createElement("span");
      badge.className = "pill";
      badge.textContent = group.label;
      title.appendChild(badge);
      panel.appendChild(title);

      var ul = document.createElement("ul");
      ul.className = "godparent-list";
      group.people.forEach(function (person) {
        var li = document.createElement("li");
        li.className = "godparent";
        var name = document.createElement("span");
        name.className = "godparent__name";
        name.textContent = person.name;
        var role = document.createElement("span");
        role.className = "godparent__role";
        role.textContent = person.role || COPY.godparentRoleLabel || "Godparent";
        li.appendChild(name);
        li.appendChild(role);
        ul.appendChild(li);
      });
      panel.appendChild(ul);
      container.appendChild(panel);
    });
  }

  /* --------------------------------------------------------------------------
     Photos — integrated crops, with intentional tinted placeholders
     -------------------------------------------------------------------------- */
  function renderPhotos() {
    var photos = Array.isArray(cfg.photos) ? cfg.photos : [];

    $$("[data-photo-slot]").forEach(function (slot) {
      var slotName = slot.getAttribute("data-photo-slot");
      var photo = photos.filter(function (p) { return p.slot === slotName; })[0];
      slot.textContent = "";

      function showPlaceholder() {
        slot.textContent = "";
        var ph = document.createElement("div");
        ph.className = "photo__placeholder";
        var monogram = document.createElement("span");
        monogram.className = "photo__monogram";
        if (slotName === "envelope") {
          // The seal letter is drawn with CSS so it is not read as a stray
          // glyph inside the envelope button's accessible name.
          monogram.className += " photo__monogram--seal";
        } else {
          monogram.textContent = "E";
        }
        ph.appendChild(monogram);
        if (slotName !== "envelope") {
          var note = document.createElement("span");
          note.className = "photo__note";
          note.textContent = COPY.photoPlaceholder || "A photograph will live here";
          ph.appendChild(note);
        }
        slot.appendChild(ph);
      }

      if (photo && photo.src) {
        var img = document.createElement("img");
        img.src = photo.src;
        if (photo.srcset) img.srcset = photo.srcset;
        if (photo.sizes) img.sizes = photo.sizes;
        img.alt = photo.alt || "";
        img.width = photo.width || 1200;
        img.height = photo.height || 1500;
        if (photo.focalPoint) {
          img.style.objectPosition = photo.focalPoint;
          slot.style.setProperty("--focal", photo.focalPoint);
        }
        if (slotName === "hero" || slotName === "envelope") {
          img.loading = "eager";
          img.setAttribute("fetchpriority", slotName === "hero" ? "high" : "auto");
        } else {
          img.loading = "lazy";
          img.decoding = "async";
        }
        // If the generated sizes have not been made yet, fall back to the
        // original once; if that is missing too, paint a friendly placeholder.
        img.addEventListener("error", function () {
          if (img.getAttribute("srcset")) {
            img.removeAttribute("srcset");
            img.removeAttribute("sizes");
            img.src = photo.src;
            return;
          }
          showPlaceholder();
        });
        slot.appendChild(img);
        return;
      }

      showPlaceholder();
    });
  }

  /* --------------------------------------------------------------------------
     Gouache illustrations — decorative, optional, never leave a gap
     -------------------------------------------------------------------------- */
  function renderIllustrations() {
    var items = Array.isArray(cfg.illustrations) ? cfg.illustrations : [];

    $$("[data-art-slot]").forEach(function (slot) {
      var placement = slot.getAttribute("data-art-slot");
      slot.textContent = "";

      items.filter(function (item) { return item.placement === placement; })
        .forEach(function (item) {
          if (!item.src) return;
          var img = document.createElement("img");
          img.className = "art__img art__img--" + item.id + (item.size ? " art__img--" + item.size : "");
          img.src = item.src;
          img.alt = "";
          img.width = 720;
          img.height = 720;
          img.decoding = "async";
          img.loading = (placement === "envelope" || placement === "hero") ? "eager" : "lazy";
          img.setAttribute("aria-hidden", "true");
          img.addEventListener("load", function () { img.classList.add("is-loaded"); });
          img.addEventListener("error", function () { img.remove(); });
          slot.appendChild(img);
        });
    });
  }

  /* --------------------------------------------------------------------------
     Envelope cover
     -------------------------------------------------------------------------- */
  function initCover() {
    var openBtn = $("#openInvitation");
    var cover = $("#cover");
    var page = $("#page");
    var opened = false;
    var timers = [];

    openBtn.addEventListener("click", function () {
      if (opened) return;
      opened = true;

      startMusic();

      openBtn.classList.add("is-opening");
      document.documentElement.classList.add("is-open");
      document.body.classList.remove("is-locked");
      page.removeAttribute("inert");

      var reduced = prefersReducedMotion.matches;
      var finishDelay = reduced ? 0 : 1750;

      timers.push(setTimeout(function () {
        cover.hidden = true;
        var heading = $("#heroTitle");
        if (heading) heading.focus({ preventScroll: true });
        initReveals();
      }, finishDelay));
    }, { once: true });

    // Tapping the prompt or the surrounding cover should open it too.
    cover.addEventListener("click", function (event) {
      if (opened || event.target.closest("#openInvitation")) return;
      openBtn.click();
    });

    window.addEventListener("pagehide", function () {
      timers.forEach(clearTimeout);
    });
  }

  /* Scroll reveals — once only. */
  var revealsStarted = false;
  function initReveals() {
    if (revealsStarted) return;
    revealsStarted = true;
    var items = $$("[data-reveal]");
    if (!("IntersectionObserver" in window) || prefersReducedMotion.matches) {
      items.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.08 });
    items.forEach(function (el) { observer.observe(el); });
  }

  /* --------------------------------------------------------------------------
     Countdown
     -------------------------------------------------------------------------- */
  function initCountdown() {
    var section = $(".countdown");
    var timer = $("#countdown");
    var past = $("#countdownPast");
    var summary = $("#countdownSummary");
    var numbers = {};
    $$(".count__num").forEach(function (el) { numbers[el.getAttribute("data-unit")] = el; });

    if (!eventMs) { section.hidden = true; return; }

    var interval = null;
    var lastSpoken = "";
    var finished = false;

    function pad(value) { return String(value).padStart(2, "0"); }

    function tick() {
      var diff = eventMs - Date.now();
      if (diff <= 0) {
        if (!finished) {
          finished = true;
          timer.hidden = true;
          past.hidden = false;
          summary.textContent = "The baptism day has arrived.";
          if (interval) clearInterval(interval);
        }
        return;
      }

      var totalSeconds = Math.floor(diff / 1000);
      var days = Math.floor(totalSeconds / 86400);
      var hours = Math.floor((totalSeconds % 86400) / 3600);
      var minutes = Math.floor((totalSeconds % 3600) / 60);
      var seconds = totalSeconds % 60;

      numbers.days.textContent = pad(days);
      numbers.hours.textContent = pad(hours);
      numbers.minutes.textContent = pad(minutes);
      numbers.seconds.textContent = pad(seconds);

      // Screen-reader summary updates at most once a minute, and never live.
      var spoken = days + " days, " + hours + " hours and " + minutes + " minutes until the baptism";
      if (spoken !== lastSpoken) {
        lastSpoken = spoken;
        summary.textContent = spoken;
      }
    }

    tick();
    if (!finished) interval = setInterval(tick, 1000);
  }

  /* --------------------------------------------------------------------------
     RSVP
     -------------------------------------------------------------------------- */
  var state = {
    rsvp: null,
    reserved: [],
    registryOptIn: false,
    unlocked: false,
    counts: null,
    countsLoading: false,
    pendingGift: null,
    submitting: false
  };

  // Set once the reservation dialog is wired up (renderGifts runs first).
  var openReserveDialog = null;

  function initRsvp() {
    var form = $("#rsvpForm");
    var nameInput = $("#fullName");
    var guestInput = $("#guestCount");
    var messageInput = $("#message");
    var messageCount = $("#messageCount");
    var guestsField = $("#guestsField");
    var status = $("#rsvpStatus");
    var errorBox = $("#rsvpError");
    var errorText = $("#rsvpErrorText");
    var submitBtn = $("#rsvpSubmit");
    var submitLabel = $("#rsvpSubmitLabel");
    var done = $("#rsvpDone");
    var doneTitle = $("#rsvpDoneTitle");
    var doneBody = $("#rsvpDoneBody");
    var doneNote = $("#rsvpDoneNote");
    var giftOptIn = $("#giftOptIn");
    var deadlineNotice = $("#rsvpDeadlineNotice");
    var maxGuests = Math.max(1, Number(cfg.rsvp.maxGuestsPerRsvp) || 10);

    guestInput.max = String(maxGuests);

    var errors = {
      fullName: { inputs: [nameInput], box: $("#fullNameError") },
      attending: { inputs: $$('input[name="attending"]', form), box: $("#attendingError") },
      guestCount: { inputs: [guestInput], box: $("#guestCountError") },
      message: { inputs: [messageInput], box: $("#messageError") }
    };

    function clearError(key) {
      var group = errors[key];
      group.inputs.forEach(function (input) { input.removeAttribute("aria-invalid"); });
      group.box.hidden = true;
      group.box.textContent = "";
    }
    function setError(key, message) {
      var group = errors[key];
      group.inputs.forEach(function (input) { input.setAttribute("aria-invalid", "true"); });
      group.box.textContent = message;
      group.box.hidden = false;
    }

    // Show / hide the guest count depending on attendance.
    function syncGuests() {
      var attending = form.querySelector('input[name="attending"]:checked');
      var isYes = !!attending && attending.value === "yes";
      guestsField.hidden = !isYes;
      guestInput.required = isYes;
      if (isYes && !guestInput.value) guestInput.value = "1";
    }
    form.addEventListener("change", function (event) {
      if (event.target.name === "attending") {
        syncGuests();
        clearError("attending");
      }
    });

    messageInput.addEventListener("input", function () {
      messageCount.textContent = messageInput.value.length + " / 500";
      if (messageInput.value.length <= 500) clearError("message");
    });
    nameInput.addEventListener("input", function () {
      if (nameInput.value.trim().length >= 2) clearError("fullName");
    });
    guestInput.addEventListener("input", function () { clearError("guestCount"); });

    // Deadline is soft: after it passes we still accept replies.
    if (deadlineMs && Date.now() > deadlineMs) {
      deadlineNotice.textContent = fillTokens(COPY.deadlineNotice, { date: formatDateShort(deadlineMs) });
      deadlineNotice.hidden = false;
    }

    var api = getApi();

    function setSubmitting(isBusy) {
      state.submitting = isBusy;
      submitBtn.disabled = isBusy;
      submitBtn.setAttribute("aria-busy", isBusy ? "true" : "false");
      submitLabel.textContent = isBusy ? COPY.submittingLabel : COPY.submitLabel;
    }

    function hideErrorBox() {
      errorBox.hidden = true;
      errorText.textContent = COPY.networkError;
    }

    function showErrorBox(message) {
      errorText.textContent = message || COPY.networkError;
      errorBox.hidden = false;
    }

    async function submitRsvp() {
      if (state.submitting) return;
      status.textContent = "";
      hideErrorBox();
      Object.keys(errors).forEach(clearError);

      var name = nameInput.value.replace(/\s+/g, " ").trim();
      var attendingInput = form.querySelector('input[name="attending"]:checked');
      var attending = attendingInput ? attendingInput.value : "";
      var guestCount = Number(guestInput.value);
      var message = messageInput.value.trim();
      var problems = [];

      if (name.length < 2 || name.length > 80) problems.push(["fullName", COPY.nameError]);
      if (attending !== "yes" && attending !== "no") problems.push(["attending", COPY.attendingError]);
      if (attending === "yes" && (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > maxGuests)) {
        problems.push(["guestCount", fillTokens(COPY.guestsError, { max: maxGuests })]);
      }
      if (message.length > 500) problems.push(["message", COPY.messageError]);

      if (problems.length) {
        problems.forEach(function (problem) { setError(problem[0], problem[1]); });
        status.textContent = COPY.formInvalid;
        errors[problems[0][0]].inputs[0].focus();
        return;
      }

      // Honeypot: bots fill everything, people never see this field.
      if ($("#company").value.trim() !== "") {
        lockRsvp({ name: name, attending: attending, guestCount: attending === "yes" ? guestCount : null });
        return;
      }

      setSubmitting(true);
      try {
        var result = await api.rsvp({
          action: "rsvp",
          name: name,
          attending: attending,
          guestCount: attending === "yes" ? guestCount : null,
          message: message
        });

        if (result.ok) {
          lockRsvp({ name: name, attending: attending, guestCount: attending === "yes" ? guestCount : null });
        } else if (result.code === "DUPLICATE_RSVP") {
          var existing = result.existing || {};
          lockRsvp({
            name: existing.name || name,
            attending: existing.attending || attending,
            guestCount: existing.guestCount || (attending === "yes" ? guestCount : null)
          }, true);
        } else {
          status.textContent = result.message || COPY.formInvalid;
        }
      } catch (err) {
        showErrorBox();
      } finally {
        if (!state.rsvp) setSubmitting(false);
      }
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      submitRsvp();
    });
    $("#rsvpRetry").addEventListener("click", submitRsvp);

    function lockRsvp(record, returning) {
      state.rsvp = {
        name: record.name,
        attending: record.attending,
        guestCount: record.guestCount || null,
        at: new Date().toISOString()
      };
      status.textContent = "";
      showDone(state.rsvp, { returning: !!returning });

      if (state.rsvp.attending === "yes") unlockRegistry();
    }

    function showDone(record, options) {
      options = options || {};
      form.hidden = true;
      done.hidden = false;
      setSubmitting(false);

      var firstName = String(record.name || "").split(/\s+/)[0] || "friend";
      doneTitle.textContent = fillTokens(COPY.rsvpThanksTitle, { name: firstName });
      doneTitle.setAttribute("tabindex", "-1");
      doneBody.textContent = record.attending === "yes" ? COPY.rsvpThanksYes : COPY.rsvpThanksNo;
      doneNote.textContent = options.returning ? COPY.rsvpReturningNote : "";
      doneNote.hidden = !options.returning;
      giftOptIn.hidden = record.attending === "yes" || state.registryOptIn || state.unlocked;
      doneTitle.focus({ preventScroll: true });
    }

    giftOptIn.addEventListener("click", function () {
      state.registryOptIn = true;
      giftOptIn.hidden = true;
      unlockRegistry();
    });

    if (state.rsvp) {
      showDone(state.rsvp, {});
      if (state.rsvp.attending === "yes") unlockRegistry();
    }
    syncGuests();
    messageCount.textContent = messageInput.value.length + " / 500";
  }

  /* --------------------------------------------------------------------------
     Gift registry
     -------------------------------------------------------------------------- */
  function giftLimit(gift) {
    return gift.type === "money" || gift.maxReservations == null ? null : Number(gift.maxReservations);
  }

  function renderSkeletons() {
    var list = $("#giftList");
    list.textContent = "";
    list.setAttribute("aria-busy", "true");
    for (var i = 0; i < 3; i++) {
      var li = document.createElement("li");
      li.className = "gift gift--skeleton";
      li.setAttribute("aria-hidden", "true");
      li.innerHTML =
        '<div class="gift__main"><span class="skel skel--title"></span>' +
        '<span class="skel skel--line"></span><span class="skel skel--short"></span></div>' +
        '<div class="gift__action"><span class="skel skel--button"></span></div>';
      list.appendChild(li);
    }
  }

  function renderGifts() {
    var list = $("#giftList");
    var counts = state.counts || {};
    list.textContent = "";
    list.setAttribute("aria-busy", "false");

    (cfg.gifts || []).forEach(function (gift) {
      var limit = giftLimit(gift);
      var used = Math.max(0, Number(counts[gift.id]) || 0);
      var left = limit == null ? null : Math.max(0, limit - used);
      var claimed = left !== null && left <= 0;
      var mine = state.reserved.indexOf(gift.id) !== -1;

      var li = document.createElement("li");
      li.className = "gift" + (gift.type === "money" ? " gift--money" : "") + (claimed ? " is-claimed" : "");
      li.setAttribute("data-gift-id", gift.id);

      var main = document.createElement("div");
      main.className = "gift__main";

      var title = document.createElement("h3");
      title.className = "gift__name";
      title.textContent = gift.name;
      main.appendChild(title);

      if (gift.note) {
        var note = document.createElement("p");
        note.className = "gift__note";
        note.textContent = gift.note;
        main.appendChild(note);
      }

      var avail = document.createElement("p");
      avail.className = "gift__avail";
      if (gift.type === "money") {
        var tag = document.createElement("span");
        tag.className = "gift__tag";
        tag.textContent = COPY.moneyTag;
        avail.appendChild(tag);
        var sep = document.createElement("span");
        sep.setAttribute("aria-hidden", "true");
        sep.textContent = "·";
        avail.appendChild(sep);
        avail.appendChild(document.createTextNode(COPY.moneyAvailableLabel));
      } else if (claimed) {
        avail.textContent = COPY.claimedLabel;
      } else if (limit == null) {
        avail.textContent = COPY.unlimitedLabel;
      } else if (left === 1) {
        avail.textContent = COPY.lastOneLabel;
      } else {
        avail.textContent = fillTokens(COPY.availableLabel, { left: left, total: limit });
      }
      main.appendChild(avail);

      var action = document.createElement("div");
      action.className = "gift__action";

      if (mine) {
        var done = document.createElement("span");
        done.className = "gift__done";
        done.textContent = COPY.reservedLabel;
        action.appendChild(done);
      } else {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "button button--quiet";
        button.textContent = claimed ? COPY.claimedLabel : COPY.reserveLabel;
        button.disabled = claimed;
        if (!claimed) {
          button.setAttribute("aria-label", COPY.reserveLabel + ": " + gift.name);
          button.addEventListener("click", function () {
            if (openReserveDialog) openReserveDialog(gift);
          });
        }
        action.appendChild(button);
      }

      li.appendChild(main);
      li.appendChild(action);
      list.appendChild(li);
    });
  }

  function initRegistry() {
    $("#refreshCounts").addEventListener("click", function () { loadCounts(true); });

    var dialog = $("#reserveDialog");
    var confirmBtn = $("#dialogConfirm");
    var confirmLabel = $("#dialogConfirmLabel");
    var actions = $("#dialogActions");
    var dialogGift = $("#dialogGift");
    var dialogBody = $("#dialogBody");
    var dialogStatus = $("#dialogStatus");
    var dialogTitle = $("#dialogTitle");
    var saving = false;

    function openReserve(gift) {
      state.pendingGift = gift;
      $("#dialogEyebrow").hidden = false;
      dialogGift.hidden = false;
      dialogBody.hidden = false;
      actions.hidden = false;
      confirmBtn.disabled = false;
      confirmBtn.hidden = false;
      confirmLabel.textContent = COPY.dialogConfirm;
      dialogStatus.textContent = "";
      dialogTitle.textContent = COPY.dialogTitle;
      dialogGift.textContent = gift.name;
      dialogBody.textContent = fillTokens(COPY.dialogBody, { gift: gift.name });

      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", ""); // very old browser fallback

      setTimeout(function () { confirmBtn.focus(); }, 0);
    }
    openReserveDialog = openReserve;

    function closeReserve() {
      if (typeof dialog.close === "function" && dialog.open) dialog.close();
      else dialog.removeAttribute("open");
    }

    $("#dialogClose").addEventListener("click", closeReserve);
    $("#dialogCancel").addEventListener("click", closeReserve);
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) closeReserve(); // backdrop click
    });
    dialog.addEventListener("close", function () {
      state.pendingGift = null;
      saving = false;
    });

    confirmBtn.addEventListener("click", async function () {
      var gift = state.pendingGift;
      if (!gift || !state.rsvp || saving) return;

      saving = true;
      confirmBtn.disabled = true;
      confirmBtn.setAttribute("aria-busy", "true");
      confirmLabel.textContent = COPY.dialogSubmitting;
      dialogStatus.textContent = "";

      try {
        var result = await getApi().reserve({
          action: "reserve",
          giftId: gift.id,
          guestName: state.rsvp.name
        });

        if (result.ok) {
          markReserved(gift.id);
          showDialogThanks(gift);
          loadCounts(false);
        } else if (result.code === "GIFT_FULL") {
          dialogStatus.textContent = COPY.giftFullMessage;
          confirmBtn.disabled = true;
          confirmLabel.textContent = COPY.claimedLabel;
          loadCounts(false);
        } else if (result.code === "ALREADY_RESERVED") {
          markReserved(gift.id);
          showDialogThanks(gift);
          loadCounts(false);
        } else {
          dialogStatus.textContent = result.message || COPY.giftError;
          confirmBtn.disabled = false;
          confirmLabel.textContent = COPY.dialogConfirm;
        }
      } catch (err) {
        dialogStatus.textContent = COPY.giftError;
        confirmBtn.disabled = false;
        confirmLabel.textContent = COPY.dialogConfirm;
      } finally {
        saving = false;
        confirmBtn.setAttribute("aria-busy", "false");
      }
    });

    function showDialogThanks(gift) {
      dialogTitle.textContent = COPY.dialogThanksTitle;
      dialogTitle.setAttribute("tabindex", "-1");
      dialogBody.textContent = fillTokens(COPY.dialogThanksBody, { gift: gift.name });
      dialogGift.hidden = true;
      actions.hidden = true;
      $("#dialogEyebrow").hidden = true;
      dialogStatus.textContent = "";
      dialogTitle.focus();
    }

    function markReserved(giftId) {
      if (state.reserved.indexOf(giftId) === -1) state.reserved.push(giftId);
    }
  }

    function unlockRegistry() {
    if (state.unlocked) return;
    state.unlocked = true;
    var section = $("#registry");
    section.hidden = false;
    document.body.classList.add("registry-open");
    renderSkeletons();
    $("#registryStatus").textContent = COPY.loadingLabel;
    loadCounts(false);
  }

  async function loadCounts(showSkeleton) {
    if (!state.unlocked || state.countsLoading) return;
    state.countsLoading = true;
    var list = $("#giftList");
    var status = $("#registryStatus");

    if (showSkeleton) {
      renderSkeletons();
      status.textContent = COPY.loadingLabel;
    }
    list.setAttribute("aria-busy", "true");

    try {
      var result = await getApi().status();
      if (!result || !result.ok) throw new Error("status failed");
      state.counts = result.counts || {};
      renderGifts();
      status.textContent = "";
    } catch (err) {
      // Keep the registry usable: the server still enforces every limit.
      status.textContent = COPY.giftError;
      if (state.counts == null) state.counts = {};
      renderGifts();
    } finally {
      state.countsLoading = false;
      list.setAttribute("aria-busy", "false");
    }
  }

  /* --------------------------------------------------------------------------
     API — real Apps Script endpoint, or localStorage mock when unset
     -------------------------------------------------------------------------- */
  function createRemoteApi(url) {
    async function postJson(payload) {
      var response = await fetch(url, {
        method: "POST",
        // text/plain keeps this a "simple request" — no CORS preflight.
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
        redirect: "follow"
      });
      if (!response.ok) throw new Error("HTTP " + response.status);
      var text = await response.text();
      if (!text) throw new Error("Empty response");
      return JSON.parse(text);
    }

    return {
      rsvp: postJson,
      reserve: postJson,
      status: async function () {
        var statusUrl = new URL(url);
        statusUrl.searchParams.set("action", "status");
        var response = await fetch(statusUrl.toString(), { redirect: "follow", cache: "no-store" });
        if (!response.ok) throw new Error("HTTP " + response.status);
        return JSON.parse(await response.text());
      }
    };
  }

  function createMockApi() {
    var giftsById = {};
    (cfg.gifts || []).forEach(function (gift) { giftsById[gift.id] = gift; });
    var maxGuests = Math.max(1, Number(cfg.rsvp.maxGuestsPerRsvp) || 10);

    function readRsvps() { return storage.read(KEYS.mockRsvps, []) || []; }
    function readReservations() { return storage.read(KEYS.mockReservations, []) || []; }

    return {
      rsvp: async function (payload) {
        await delay(550);
        var name = String(payload.name || "").replace(/\s+/g, " ").trim();
        if (name.length < 2 || name.length > 80) {
          return { ok: false, code: "VALIDATION", message: COPY.nameError };
        }
        if (payload.attending !== "yes" && payload.attending !== "no") {
          return { ok: false, code: "VALIDATION", message: COPY.attendingError };
        }
        if (payload.attending === "yes") {
          var count = Number(payload.guestCount);
          if (!Number.isInteger(count) || count < 1 || count > maxGuests) {
            return { ok: false, code: "VALIDATION", message: fillTokens(COPY.guestsError, { max: maxGuests }) };
          }
        }

        var record = readRsvps();
        var key = normalizeName(name);
        var existing = record.filter(function (r) { return normalizeName(r.name) === key; })[0];
        if (existing) {
          return {
            ok: false,
            code: "DUPLICATE_RSVP",
            message: "Already received.",
            existing: { name: existing.name, attending: existing.attending, guestCount: existing.guestCount }
          };
        }
        record.push({
          name: name,
          attending: payload.attending,
          guestCount: payload.attending === "yes" ? Number(payload.guestCount) : null,
          message: String(payload.message || "").slice(0, 500),
          at: new Date().toISOString()
        });
        storage.write(KEYS.mockRsvps, record);
        return { ok: true };
      },

      reserve: async function (payload) {
        await delay(500);
        var gift = giftsById[payload.giftId];
        if (!gift) return { ok: false, code: "GIFT_UNKNOWN", message: "That gift is no longer listed." };

        var guestName = String(payload.guestName || "").replace(/\s+/g, " ").trim();
        if (guestName.length < 2) {
          return { ok: false, code: "VALIDATION", message: "Please reply to the invitation before choosing a gift." };
        }

        var reservations = readReservations();
        var guestKey = normalizeName(guestName);
        var already = reservations.filter(function (r) {
          return r.giftId === gift.id && normalizeName(r.guestName) === guestKey;
        }).length > 0;
        if (already) return { ok: false, code: "ALREADY_RESERVED", message: "Already reserved." };

        var used = reservations.filter(function (r) { return r.giftId === gift.id; }).length;
        var limit = giftLimit(gift);
        if (limit !== null && used >= limit) {
          return { ok: false, code: "GIFT_FULL", message: COPY.giftFullMessage };
        }

        reservations.push({
          giftId: gift.id,
          giftName: gift.name,
          guestName: guestName,
          at: new Date().toISOString()
        });
        storage.write(KEYS.mockReservations, reservations);
        return { ok: true };
      },

      status: async function () {
        await delay(350);
        var counts = {};
        (cfg.gifts || []).forEach(function (gift) { counts[gift.id] = 0; });
        readReservations().forEach(function (r) {
          if (Object.prototype.hasOwnProperty.call(counts, r.giftId)) counts[r.giftId] += 1;
        });
        return { ok: true, counts: counts };
      }
    };
  }

  var apiInstance = null;
  function getApi() {
    if (apiInstance) return apiInstance;
    apiInstance = (cfg.backendUrl && cfg.backendUrl.trim())
      ? createRemoteApi(cfg.backendUrl.trim())
      : createMockApi();
    return apiInstance;
  }

  /* --------------------------------------------------------------------------
     Music
     -------------------------------------------------------------------------- */
  var audio = null;
  var audioStarted = false;
  var muted = storage.readRaw(KEYS.sound) === "muted";

  function initMusic() {
    var button = $("#soundToggle");
    var src = cfg.music && cfg.music.src ? String(cfg.music.src).trim() : "";

    if (!src) {
      button.hidden = true;
      return;
    }

    button.hidden = false;
    audio = new Audio(src);
    audio.loop = true;
    audio.preload = "none";
    audio.volume = 0.4;

    function updateButton() {
      button.setAttribute("aria-pressed", muted ? "false" : "true");
      button.setAttribute("aria-label", muted ? COPY.soundOffLabel : COPY.soundOnLabel);
    }
    updateButton();

    button.addEventListener("click", function () {
      muted = !muted;
      storage.writeRaw(KEYS.sound, muted ? "muted" : "on");
      updateButton();
      if (muted) {
        audio.pause();
      } else if (audioStarted && !document.hidden) {
        audio.play().catch(function () { /* browser may still refuse */ });
      }
    });

    document.addEventListener("visibilitychange", function () {
      if (!audio) return;
      if (document.hidden) {
        audio.pause();
      } else if (audioStarted && !muted) {
        audio.play().catch(function () { /* ignore */ });
      }
    });
  }

  function startMusic() {
    if (!audio || muted) return;
    audioStarted = true;
    audio.play().catch(function () {
      // Autoplay can still be blocked in unusual browsers; stay quiet.
    });
  }

  /* --------------------------------------------------------------------------
     Boot
     -------------------------------------------------------------------------- */
  applyCopy();
  renderDates();
  renderDressCode();
  renderGodparents();
  renderPhotos();
  renderIllustrations();
  initCountdown();
  initMusic();
  initCover();
  initRsvp();
  initRegistry();

  if (!(cfg.backendUrl && cfg.backendUrl.trim())) {
    $("#devBanner").hidden = false;
  }
})();
