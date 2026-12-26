// Cookie consent banner for Google Analytics, shared by the landing page and
// the game page. The page's <head> sets Consent Mode defaults to "denied" and
// applies a stored choice; this script asks when there is no stored choice
// and lets the visitor change it later (any element with data-cookie-settings
// reopens the banner).
(function () {
  "use strict";

  var KEY = "1oom-web-consent";

  function stored() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }

  function save(value) {
    try { localStorage.setItem(KEY, value); } catch (e) { /* private mode */ }
    if (typeof gtag === "function")
      gtag("consent", "update", {
        analytics_storage: value === "granted" ? "granted" : "denied"
      });
  }

  var css =
    "#cookie-banner{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483647;" +
    "max-width:640px;margin:0 auto;padding:16px 18px;box-sizing:border-box;" +
    "background:#121b2e;color:#e6ebf5;border:1px solid #24324d;border-radius:10px;" +
    "box-shadow:0 12px 40px rgba(0,0,0,.6);font:14px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif}" +
    "#cookie-banner p{margin:0 0 12px}" +
    "#cookie-banner .cb-actions{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}" +
    "#cookie-banner button{font:inherit;cursor:pointer;border-radius:6px;padding:7px 16px;" +
    "border:1px solid #24324d;background:transparent;color:#e6ebf5;margin:0}" +
    "#cookie-banner button.cb-accept{background:#f2b33d;border-color:#f2b33d;color:#070b14;font-weight:600}" +
    "#cookie-banner button:focus-visible{outline:2px solid #8fc8ff;outline-offset:2px}";

  var banner = null;

  function hide() {
    if (banner) {
      banner.remove();
      banner = null;
    }
  }

  function show() {
    if (banner)
      return;
    if (!document.getElementById("cookie-banner-style")) {
      var style = document.createElement("style");
      style.id = "cookie-banner-style";
      style.textContent = css;
      document.head.appendChild(style);
    }
    banner = document.createElement("div");
    banner.id = "cookie-banner";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", "Cookie consent");
    banner.innerHTML =
      "<p>We use Google Analytics cookies to count visits and see how the site " +
      "is used. Nothing is set until you agree. Your game files and saves stay " +
      "in your browser either way.</p>" +
      '<div class="cb-actions">' +
      '<button type="button" class="cb-decline">Decline</button>' +
      '<button type="button" class="cb-accept">Accept</button>' +
      "</div>";
    banner.querySelector(".cb-accept").addEventListener("click", function () {
      save("granted");
      hide();
    });
    banner.querySelector(".cb-decline").addEventListener("click", function () {
      save("denied");
      hide();
    });
    // Keep the game from seeing clicks and keys meant for the banner.
    ["keydown", "keyup", "mousedown", "mouseup", "click"].forEach(function (type) {
      banner.addEventListener(type, function (e) { e.stopPropagation(); });
    });
    document.body.appendChild(banner);
  }

  function init() {
    if (stored() !== "granted" && stored() !== "denied")
      show();
    document.addEventListener("click", function (e) {
      var link = e.target.closest && e.target.closest("[data-cookie-settings]");
      if (link) {
        e.preventDefault();
        show();
      }
    });
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else
    init();
})();
