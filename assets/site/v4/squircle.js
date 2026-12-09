/* Squircle fallback for browsers without CSS `corner-shape: squircle`.
 *
 * Include once:  <script src="squircle.js" defer></script>
 * Then any element with class "sq" and a --sq-r radius gets a smooth superellipse
 * corner via clip-path. A 1px border declared in CSS is redrawn as an SVG stroke
 * so it is not cut off at the corners.
 *
 * Exposes window.squirclePath(w, h, r) if you need the path yourself
 * (e.g. for an SVG <path>, a canvas or a mask).
 */
(function () {
  "use strict";

  // One cubic per corner. The curve starts at e = 1.6r from the corner (so curvature
  // ramps in gently, like iOS continuous corners) and its diagonal depth matches a
  // circle of radius r (handle factor k = 0.85).
  function squirclePath(w, h, r) {
    var e = Math.min(r * 1.6, w / 2, h / 2);
    var k = 0.85;
    var c = e * (1 - k); // control-point distance from the corner
    return [
      "M", e, 0,
      "L", w - e, 0,
      "C", w - c, 0, w, c, w, e,
      "L", w, h - e,
      "C", w, h - c, w - c, h, w - e, h,
      "L", e, h,
      "C", c, h, 0, h - c, 0, h - e,
      "L", 0, e,
      "C", 0, c, c, 0, e, 0,
      "Z",
    ].join(" ");
  }
  window.squirclePath = squirclePath;

  var force = window.SQUIRCLE_FORCE_FALLBACK === true; // for testing the fallback in Chromium
  if (!force && window.CSS && CSS.supports && CSS.supports("corner-shape", "squircle")) return;

  var SVGNS = "http://www.w3.org/2000/svg";

  function apply(el) {
    var cs = getComputedStyle(el);
    if (!el.hasAttribute("data-sq-fallback")) {
      // Capture the authored border before the fallback CSS hides it.
      el._sqBorderW = parseFloat(cs.borderTopWidth) || 0;
      el._sqBorderC = cs.borderTopColor;
      el.setAttribute("data-sq-fallback", "");
    }
    var r = parseFloat(cs.getPropertyValue("--sq-r")) || 20;
    var w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    var d = squirclePath(w, h, r);
    el.style.clipPath = "path('" + d + "')";

    if (el._sqBorderW > 0 && el._sqBorderC && el._sqBorderC !== "rgba(0, 0, 0, 0)") {
      var svg = el.querySelector(":scope > svg.sq-stroke");
      if (!svg) {
        svg = document.createElementNS(SVGNS, "svg");
        svg.setAttribute("class", "sq-stroke");
        svg.setAttribute("aria-hidden", "true");
        svg.appendChild(document.createElementNS(SVGNS, "path"));
        el.appendChild(svg);
      }
      svg.setAttribute("viewBox", "0 0 " + w + " " + h);
      var p = svg.firstChild;
      p.setAttribute("d", d);
      p.setAttribute("fill", "none");
      p.setAttribute("stroke", el._sqBorderC);
      // Stroke is centered on the path and the outer half is clipped, so double it.
      p.setAttribute("stroke-width", String(el._sqBorderW * 2));
    }
  }

  var only = force ? '[data-sq-test]' : null;
  var ro = new ResizeObserver(function (entries) {
    entries.forEach(function (en) { apply(en.target); });
  });

  function scan(root) {
    (root.querySelectorAll ? root.querySelectorAll(only ? ".sq" + only : ".sq") : []).forEach(function (el) {
      if (!el._sqObserved) { el._sqObserved = true; ro.observe(el); apply(el); }
    });
  }

  function init() {
    scan(document);
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType !== 1) return;
          if (n.classList && n.classList.contains("sq") && !n._sqObserved) {
            n._sqObserved = true; ro.observe(n); apply(n);
          }
          scan(n);
        });
      });
    }).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
