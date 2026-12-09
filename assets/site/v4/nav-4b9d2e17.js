// Navigation: menus open on hover (with a short grace period) or on click and keyboard.
// One panel morphs between them: it takes the size of the open menu, slides under its trigger,
// and the content slides in from the side you moved toward.
(function () {
  var nav = document.getElementById('nv');
  if (!nav || !nav.classList.contains('gx')) return;
  var bar = nav.querySelector('.gx-bar'), panel = nav.querySelector('.gx-panel');
  var triggers = [].slice.call(nav.querySelectorAll('.gx-t'));
  var panes = {};
  [].forEach.call(nav.querySelectorAll('.gx-p'), function (p) { panes[p.dataset.menu] = p; });
  var current = null, closeTimer = 0, openTimer = 0;
  // Squircle corners: squircle.js draws them in browsers without native corner-shape.
  [].forEach.call(nav.querySelectorAll('.gx-p, .gx-links a, .gx-tile'), function (el) { el.classList.add('sq'); });
  var fine = matchMedia('(hover: hover) and (pointer: fine)');

  function measure(p) {
    // Size of the content, measured while it is laid out but invisible.
    return { w: Math.ceil(p.offsetWidth), h: Math.ceil(p.offsetHeight) };
  }

  function open(name, viaKeyboard) {
    clearTimeout(closeTimer);
    var p = panes[name], t = nav.querySelector('.gx-t[data-menu="' + name + '"]');
    if (!p || !t) return;
    var prev = current ? triggers.indexOf(nav.querySelector('.gx-t[data-menu="' + current + '"]')) : -1;
    var next = triggers.indexOf(t);
    var size = measure(p);
    // Centred under the menu, kept inside the bar.
    var br = bar.getBoundingClientRect(), tr = t.getBoundingClientRect();
    var cx = tr.left + tr.width / 2 - br.left;
    var x = size.w >= br.width ? (br.width - size.w) / 2 : Math.max(0, Math.min(cx - size.w / 2, br.width - size.w));
    // Opening from closed: place the panel without sliding it in from where the last menu was.
    if (!current) { panel.style.transition = 'none'; }
    panel.style.setProperty('--pw', size.w + 'px');
    panel.style.setProperty('--ph', size.h + 'px');
    panel.style.setProperty('--px', x + 'px');
    panel.style.setProperty('--ox', (cx - x) + 'px');
    panel.style.setProperty('--nx', (tr.left - br.left - x) + 'px');
    panel.style.setProperty('--nw', tr.width + 'px');
    for (var k in panes) {
      var on = k === name;
      if (!on && panes[k].classList.contains('on')) panes[k].style.setProperty('--dx', (next > prev ? -24 : 24) + 'px');
      if (on && current && current !== name) {
        p.style.setProperty('--dx', (next > prev ? 24 : -24) + 'px');
        p.classList.remove('on'); void p.offsetWidth;
      }
      panes[k].classList.toggle('on', on);
      panes[k].setAttribute('aria-hidden', on ? 'false' : 'true');
    }
    triggers.forEach(function (b) { b.setAttribute('aria-expanded', b === t ? 'true' : 'false'); });
    if (!current) { void panel.offsetWidth; panel.style.transition = ''; }
    nav.classList.add('menu-open');
    current = name;
    if (viaKeyboard) { var first = p.querySelector('a'); if (first) first.focus(); }
  }

  function close(now) {
    clearTimeout(openTimer);
    var go = function () {
      nav.classList.remove('menu-open');
      triggers.forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
      current = null;
    };
    clearTimeout(closeTimer);
    if (now) go(); else closeTimer = setTimeout(go, 180);
  }

  triggers.forEach(function (t) {
    var name = t.dataset.menu;
    t.addEventListener('mouseenter', function () {
      if (!fine.matches) return;
      clearTimeout(closeTimer); clearTimeout(openTimer);
      // Opening the first menu waits a beat; moving between menus is instant.
      if (current) open(name); else openTimer = setTimeout(function () { open(name); }, 70);
    });
    t.addEventListener('click', function () {
      if (current === name && !fine.matches) close(true); else open(name);
    });
    t.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(name, true); }
    });
  });
  bar.addEventListener('mouseleave', function () { if (fine.matches) close(); });
  bar.addEventListener('mouseenter', function () { clearTimeout(closeTimer); });
  nav.querySelectorAll('.gx-l, .gx-brand, .gx-end .pill').forEach(function (a) { a.addEventListener('mouseenter', function () { if (fine.matches && current) close(); }); });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !current) return;
    var t = nav.querySelector('.gx-t[data-menu="' + current + '"]');
    close(true); if (t) t.focus();
  });
  document.addEventListener('click', function (e) { if (current && !bar.contains(e.target)) close(true); });
  nav.addEventListener('focusout', function (e) { if (current && !bar.contains(e.relatedTarget)) close(true); });
  addEventListener('resize', function () { if (current) close(true); });

  // Phone sheet: lock the page behind it while it is open, and close it with Escape.
  var burger = nav.querySelector('.burger');
  new MutationObserver(function () {
    document.documentElement.classList.toggle('gx-lock', nav.classList.contains('open'));
  }).observe(nav, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !nav.classList.contains('open')) return;
    nav.classList.remove('open');
    if (burger) { burger.setAttribute('aria-expanded', 'false'); burger.focus(); }
  });
})();
