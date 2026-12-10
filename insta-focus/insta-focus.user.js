// ==UserScript==
// @name         Insta Focus
// @description  Instagram without Reels, Explore or suggestions. Runs only on your phone, sends nothing anywhere.
// @match        *://*.instagram.com/*
// @version      2.0
// @updateURL    https://raw.githubusercontent.com/nathanwa2/projects/insta-focus/insta-focus/insta-focus.user.js
// @downloadURL  https://raw.githubusercontent.com/nathanwa2/projects/insta-focus/insta-focus/insta-focus.user.js
// ==/UserScript==

(function () {
  var USERNAME = "nathanwailly";
  var FEED_HOURS = 24;
  var INBOX = "/direct/inbox/";
  var last = location.pathname;

  // ---------- helpers ----------
  function go(url) { if (location.pathname + location.search !== url) location.replace(url); }
  function hide(el) { if (el && el.style.display !== "none") el.style.setProperty("display", "none", "important"); }
  function up(el, maxH) {
    while (el.parentElement && el.parentElement !== document.body &&
           el.parentElement.getBoundingClientRect().height <= maxH) el = el.parentElement;
    return el;
  }
  function textEls(re, root) {
    var out = [];
    (root || document).querySelectorAll("span, h2, h3, h4, a, button, div[role='button']").forEach(function (el) {
      if (el.children.length > 2) return;
      var t = (el.textContent || "").trim();
      if (t.length < 40 && re.test(t)) out.push(el);
    });
    return out;
  }
  var SUGGESTED = /^(suggesties( voor jou)?|voorgesteld( voor jou)?|voorgestelde (berichten|accounts|reels)|aanbevolen( voor jou)?|suggested( for you| posts| accounts| reels)?|recommended( for you)?)$/i;
  var OPEN_APP = /^(open( in)?( de)? app|openen in( de)? app|app openen|app gebruiken|gebruik de app|use the app|use app|get the app|open instagram)$/i;
  function oneReel(p) { return /^\/reels?\/(?!audio\/)[^\/]+\/?$/.test(p); }
  function isSearch(p) { return p === "/explore/" || p.indexOf("/explore/search") === 0; }

  // ---------- 1. Where you're allowed to go ----------
  function route(p) {
    // The endless Reels feed and Reels audio pages: never.
    if (p === "/reels/" || p === "/reels" || p.indexOf("/reels/audio") === 0) return go(INBOX);
    // One reel someone sent you: fine. Swiping to the next one: back to messages.
    if (oneReel(p) && oneReel(last) && p !== last) return go(INBOX);
    // Explore pages (hashtags, places, the grid) are blocked; search itself is allowed.
    if (p.indexOf("/explore") === 0 && !isSearch(p)) return go(INBOX);
    // Home always opens "Volgend" (only people you follow).
    if (p === "/" && location.search.indexOf("variant=following") === -1) return go("/?variant=following");
  }

  // ---------- 2. Hide what you don't want to see ----------
  function clean() {
    var p = location.pathname;

    // Reels button (found by its icon, so it stays hidden when Instagram changes the link).
    document.querySelectorAll('svg[aria-label="Reels"]').forEach(function (s) {
      if (s.closest("article")) return;
      hide(s.closest('a, [role="link"], [role="button"]') || s);
    });
    document.querySelectorAll('a[href^="/reels"], a[href*="variant=home"]').forEach(function (a) {
      if (!a.closest("article")) hide(a);
    });
    // The Reels tab on someone's profile.
    document.querySelectorAll('a[href$="/reels/"]').forEach(hide);

    textEls(OPEN_APP).forEach(function (el) { hide(up(el, 90)); });
    if (!oneReel(p)) textEls(SUGGESTED).forEach(function (el) { hide(el.closest("article") || up(el, 350)); });

    // Search: only the search field and people. No grid, no reels, no spinner.
    if (isSearch(p)) {
      document.querySelectorAll('a[href^="/p/"], a[href^="/reel/"], a[href^="/reels/"], [role="progressbar"]').forEach(hide);
      document.querySelectorAll("svg[aria-label]").forEach(function (s) {
        if (/laden|loading/i.test(s.getAttribute("aria-label"))) hide(s);
      });
    }

    if (p === "/") {
      document.querySelectorAll("header").forEach(function (h) { if (!h.closest("article")) hide(h); });
      endOfFeed();
    } else {
      var card = document.getElementById("focus-end");
      if (card) card.style.display = "none";
    }

    // Messages list: no back arrow, like the app.
    if (p === INBOX) {
      document.querySelectorAll('svg[aria-label="Terug"], svg[aria-label="Back"]').forEach(function (s) {
        hide(s.closest('a, button, [role="button"]'));
      });
    }

    bottomBar(p === INBOX || isSearch(p));
  }

  // ---------- 3. Home feed ends: "Je bent helemaal bij" ----------
  var reachedEnd = false;
  function endOfFeed() {
    var limit = Date.now() - FEED_HOURS * 3600 * 1000, lastBottom = -1;
    document.querySelectorAll("article").forEach(function (a) {
      var t = a.querySelector("time[datetime]");
      if (t && new Date(t.getAttribute("datetime")).getTime() < limit) { reachedEnd = true; hide(a); }
      else if (a.style.display !== "none") lastBottom = Math.max(lastBottom, a.getBoundingClientRect().bottom);
    });
    if (reachedEnd) document.body.style.paddingBottom = "60vh";
    var card = document.getElementById("focus-end");
    if (!card) {
      card = document.createElement("div");
      card.id = "focus-end";
      card.style.cssText = "position:fixed;left:0;right:0;z-index:99998;display:none;text-align:center;" +
        "font:15px -apple-system,sans-serif;color:#737373;pointer-events:none;";
      card.innerHTML = '<div style="font-size:40px;color:#000">✓</div>' +
        '<div style="font-weight:600;color:#000;margin:8px 0 4px">Je bent helemaal bij</div>' +
        "Je hebt alles van de afgelopen " + FEED_HOURS + " uur gezien.";
      document.body.appendChild(card);
    }
    card.style.top = Math.max(40, lastBottom + 30) + "px";
    card.style.display = reachedEnd && lastBottom < window.innerHeight - 160 ? "block" : "none";
  }

  // ---------- 4. Bottom bar in Messages and Search (Instagram's own icons) ----------
  var ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.5-4.5"/>',
    chat: '<path d="M21.5 2.5 2.5 9.5l7.5 3.2 3.2 7.8z"/><path d="m10 12.7 11.5-10.2"/>',
    profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.4-4 4.4-6 8-6s6.6 2 8 6"/>'
  };
  function loadIcons() { try { return JSON.parse(localStorage.getItem("focusIcons") || "{}"); } catch (e) { return {}; } }
  function saveNativeIcons() {
    var p = location.pathname, saved = loadIcons(), changed = false;
    var map = { home: 'a[href="/"]', search: 'a[href="/explore/"]', chat: 'a[href="' + INBOX + '"]', profile: 'a[href="/' + USERNAME + '/"]' };
    var pageOf = { home: "/", search: "/explore", chat: "/direct", profile: "/" + USERNAME };
    Object.keys(map).forEach(function (k) {
      if (k === "home" ? p === "/" : p.indexOf(pageOf[k]) === 0) return; // copy only the not-selected look
      document.querySelectorAll(map[k]).forEach(function (a) {
        if (a.closest("#focus-bar")) return;
        var r = a.getBoundingClientRect();
        if (!(r.width > 0 && r.top > window.innerHeight - 120)) return;
        var icon = a.querySelector(k === "profile" ? "img" : "svg");
        if (icon && saved[k] !== icon.outerHTML) { saved[k] = icon.outerHTML; changed = true; }
      });
    });
    if (changed) { try { localStorage.setItem("focusIcons", JSON.stringify(saved)); } catch (e) {} }
  }
  function hasNativeNav() {
    var links = document.querySelectorAll('a[href="' + INBOX + '"]');
    for (var i = 0; i < links.length; i++) {
      if (links[i].closest("#focus-bar")) continue;
      var r = links[i].getBoundingClientRect();
      if (r.width > 0 && r.top > window.innerHeight - 100) return true;
    }
    return false;
  }
  function bottomBar(want) {
    var el = document.getElementById("focus-bar");
    if (want && el) return;
    if (!want || hasNativeNav()) { if (el) { el.remove(); document.body.style.paddingBottom = ""; } return; }
    el = document.createElement("div");
    el.id = "focus-bar";
    el.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:99999;display:flex;justify-content:space-around;" +
      "align-items:center;background:#fff;border-top:1px solid #dbdbdb;padding:8px 0 calc(8px + env(safe-area-inset-bottom));";
    var saved = loadIcons();
    [["home", "/?variant=following"], ["search", "/explore/"], ["chat", INBOX], ["profile", "/" + USERNAME + "/"]].forEach(function (x) {
      var a = document.createElement("a");
      a.href = x[1];
      a.style.cssText = "padding:6px 14px;line-height:0;color:#000;";
      a.innerHTML = saved[x[0]] || ('<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#000" ' +
        'stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">' + ICONS[x[0]] + "</svg>");
      el.appendChild(a);
    });
    document.body.appendChild(el);
    document.body.style.paddingBottom = "70px";
  }

  // ---------- 5. No swiping to the next reel ----------
  function blockSwipe(e) {
    if (!oneReel(location.pathname)) return;
    if (e.target.closest && e.target.closest('[role="dialog"]')) return;
    e.preventDefault();
  }
  document.addEventListener("touchmove", blockSwipe, { passive: false, capture: true });

  // ---------- 6. Hide our start screen once Instagram is ready ----------
  function dropSplash() {
    var s = document.getElementById("focus-start");
    if (!s) return;
    if (document.querySelector("main, nav, article, [role='main']")) {
      s.style.transition = "opacity .2s"; s.style.opacity = "0";
      setTimeout(function () { s.remove(); }, 220);
    }
  }

  // ---------- Run: instantly on every change, plus a slow safety check ----------
  var queued = false;
  function fixZoom() {
    var m = document.querySelector('meta[name="viewport"]');
    var want = "width=device-width, initial-scale=1, viewport-fit=cover";
    if (m && m.content !== want) m.content = want;
  }
  function tick() {
    queued = false;
    fixZoom();
    var p = location.pathname;
    route(p);
    last = p;
    try { clean(); saveNativeIcons(); dropSplash(); } catch (e) {}
  }
  function schedule() { if (!queued) { queued = true; requestAnimationFrame(tick); } }
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(schedule, 700);
  tick();
})();
