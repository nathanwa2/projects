// ==UserScript==
// @name         Insta Start
// @description  Shows a clean start screen right away instead of a blank page and spinner. Sends nothing anywhere.
// @match        *://*.instagram.com/*
// @run-at       document-start
// @version      2.0
// @updateURL    https://raw.githubusercontent.com/nathanwa2/projects/insta-focus/insta-focus/insta-start.user.js
// @downloadURL  https://raw.githubusercontent.com/nathanwa2/projects/insta-focus/insta-focus/insta-start.user.js
// ==/UserScript==

(function () {
  function show() {
    if (document.getElementById("focus-start") || !document.documentElement) return;
    var s = document.createElement("div");
    s.id = "focus-start";
    s.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:#fff;display:flex;" +
      "align-items:center;justify-content:center;flex-direction:column;";
    s.innerHTML =
      '<div style="width:72px;height:72px;border-radius:20px;background:linear-gradient(135deg,#1e2a44,#3b5bdb);' +
      'display:flex;align-items:center;justify-content:center">' +
      '<div style="width:30px;height:30px;border-radius:50%;border:5px solid #fff"></div></div>';
    document.documentElement.appendChild(s);
    // Safety: never block the page for more than 4 seconds.
    setTimeout(function () { if (s.parentNode) s.remove(); }, 4000);
  }
  show();
  document.addEventListener("DOMContentLoaded", show);
})();
