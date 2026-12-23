(function () {
  "use strict";
  var STORAGE_KEY = "luci-theme-gemini-mode";
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  var currentSection = "status";

  function detectSection(str) {
    var s = (str || "").toLowerCase();
    if (s.indexOf("system") !== -1 || s.indexOf("系统") !== -1) return "system";
    if (s.indexOf("services") !== -1 || s.indexOf("服务") !== -1) return "services";
    if (s.indexOf("network") !== -1 || s.indexOf("网络") !== -1) return "network";
    if (s.indexOf("vpn") !== -1 || s.indexOf("nas") !== -1 || s.indexOf("docker") !== -1) return "vpn";
    if (s.indexOf("status") !== -1 || s.indexOf("状态") !== -1) return "status";
    return "status";
  }

  function setSection(sec) {
    document.documentElement.setAttribute("data-gm-section", sec || "status");
  }

  function getSavedMode() {
    try {
      var val = localStorage.getItem(STORAGE_KEY);
      if (val === "light" || val === "dark" || val === "auto") return val;
    } catch (e) {}
    return "auto";
  }

  function saveMode(mode) {
    try { localStorage.setItem(STORAGE_KEY, mode); } catch (e) {}
  }

  function resolveDark(mode) {
    if (mode === "dark") return true;
    if (mode === "light") return false;
    return mq ? mq.matches : false;
  }

  function applyTheme(mode) {
    var isDark = resolveDark(mode);
    document.documentElement.setAttribute("data-darkmode", isDark ? "true" : "false");
    document.documentElement.setAttribute("data-gemini-mode", mode);
    updateButton(mode, isDark);
  }

  function applyFavicon() {
    var href = "/luci-static/gemini/favicon.svg";
    document.querySelectorAll('link[rel*="icon"]').forEach(function (el) { el.parentNode.removeChild(el); });
    var link = document.createElement("link");
    link.rel = "icon";
    link.type = "image/svg+xml";
    link.href = href;
    document.head.appendChild(link);
    var apple = document.createElement("link");
    apple.rel = "apple-touch-icon";
    apple.href = href;
    document.head.appendChild(apple);
  }

  var ICONS = {
    auto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M12 7a5 5 0 0 1 0 10"/></svg>',
    light: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    dark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>'
  };
  var LABELS = { auto: "自动", light: "浅色", dark: "深色" };
  var SPARK_SVG = '<svg class="gm-spark-icon" viewBox="0 0 64 64" fill="none" aria-hidden="true"><defs><linearGradient id="gmOwrtRing" x1="14" y1="24" x2="50" y2="54" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#4285F4"/><stop offset="52%" stop-color="#818CF8"/><stop offset="100%" stop-color="#C084FC"/></linearGradient></defs><path d="M 46.5 23.5 A 18.5 18.5 0 1 1 17.5 23.5" stroke="url(#gmOwrtRing)" stroke-width="6" stroke-linecap="butt"/><path d="M 15.6 17.4 A 24.5 24.5 0 0 1 48.4 17.4" stroke="currentColor" stroke-width="4.8" stroke-linecap="butt"/><path d="M 20.5 22.8 A 17.2 17.2 0 0 1 43.5 22.8" stroke="currentColor" stroke-width="4.6" stroke-linecap="butt"/><path d="M 25.5 28.2 A 10.2 10.2 0 0 1 38.5 28.2" stroke="currentColor" stroke-width="4.4" stroke-linecap="butt"/><circle cx="32" cy="35.5" r="3.8" fill="currentColor"/></svg>';
  var modeBtn = null;

  function updateButton(mode, isDark) {
    if (!modeBtn) return;
    modeBtn.innerHTML = ICONS[mode] + "<span>" + LABELS[mode] + "</span>";
    modeBtn.title = "主题模式：" + LABELS[mode] + (mode === "auto" ? (isDark ? "（当前深色）" : "（当前浅色）") : "") + "，点击切换";
  }

  function bindMenuHoverGlow() {
    var nav = document.getElementById("topmenu");
    if (!nav || nav.dataset.gmBound) return;
    nav.dataset.gmBound = "1";
    nav.addEventListener("mouseover", function (e) {
      var li = e.target.closest ? e.target.closest("#topmenu > li") : null;
      if (!li) return;
      var a = li.querySelector("a");
      var hint = (a ? (a.getAttribute("href") || "") + " " + (a.textContent || "") : "");
      setSection(detectSection(hint));
    });
    nav.addEventListener("mouseleave", function () {
      setSection(currentSection);
    });
  }

  function injectHeaderElements() {
    applyFavicon();
    currentSection = detectSection((document.body.getAttribute("data-page") || "") + " " + window.location.pathname);
    setSection(currentSection);
    bindMenuHoverGlow();
    setTimeout(bindMenuHoverGlow, 600);

    var brand = document.querySelector("header .brand");
    if (brand && !brand.querySelector(".gm-spark-icon")) {
      brand.insertAdjacentHTML("afterbegin", SPARK_SVG);
    }
    var target = document.getElementById("indicators") || document.querySelector("header > .fill > .container") || document.querySelector("header");
    if (target && !document.getElementById("gm-mode-toggle")) {
      modeBtn = document.createElement("button");
      modeBtn.id = "gm-mode-toggle";
      modeBtn.type = "button";
      modeBtn.className = "gm-mode-btn";
      modeBtn.addEventListener("click", function () {
        var current = getSavedMode();
        var next = current === "auto" ? "light" : current === "light" ? "dark" : "auto";
        saveMode(next);
        applyTheme(next);
      });
      target.appendChild(modeBtn);
      var m = getSavedMode();
      updateButton(m, resolveDark(m));
    }
  }

  if (mq) {
    var onChange = function () { if (getSavedMode() === "auto") applyTheme("auto"); };
    if (typeof mq.addEventListener === "function") mq.addEventListener("change", onChange);
    else if (typeof mq.addListener === "function") mq.addListener(onChange);
  }
  applyTheme(getSavedMode());
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", injectHeaderElements);
  else injectHeaderElements();
})();
