// Yune site v5: nav menus, phone menu, switchers, carousels, reveal, install tabs and copy buttons.
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nav = document.getElementById('nv');

  // sticky nav gets a hairline once you scroll
  function onScroll() { nav.classList.toggle('scrolled', scrollY > 8); }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // dropdown menus: click to open, hover on mouse devices, Escape or outside click to close
  var dds = [].slice.call(document.querySelectorAll('.nv-dd'));
  function closeAll(except) { dds.forEach(function (d) { if (d !== except) { d.classList.remove('open'); d.querySelector('button').setAttribute('aria-expanded', 'false'); } }); }
  dds.forEach(function (d) {
    var b = d.querySelector('button'), t = null, hovered = 0;
    function set(o) { closeAll(d); d.classList.toggle('open', o); b.setAttribute('aria-expanded', o); }
    d.addEventListener('focusout', function (event) {
      if (!d.contains(event.relatedTarget)) set(false);
    });
    // a click right after the hover opened it should not close it again
    b.addEventListener('click', function () { if (Date.now() - hovered < 500) return; set(!d.classList.contains('open')); });
    if (matchMedia('(hover: hover)').matches) {
      d.addEventListener('mouseenter', function () { clearTimeout(t); if (!d.classList.contains('open')) hovered = Date.now(); set(true); });
      d.addEventListener('mouseleave', function () { t = setTimeout(function () { set(false); }, 160); });
    }
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.nv-dd')) closeAll(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeAll(); setMenu(false); } });

  // Sample terminal transcripts. The preview never collects credentials.
  var cli = document.querySelector('.cli-demo');
  if (cli) {
    var modes = cli.querySelectorAll('[data-scene]');
    var captions = {
      login: 'Sample account only. No email is sent.',
      ask: 'Ask reads your project and answers without changing files.',
      plan: 'Plan lays out the steps so you can review them before editing.',
      build: 'Build edits files and checks the result. You approve changes first.'
    };
    var next = cli.querySelector('.cli-next');
    var step = 0;
    function updateAccount(signedIn) {
      cli.querySelector('.cli-user').hidden = !signedIn;
      cli.querySelector('.cli-welcome strong').textContent = signedIn ? 'Welcome back, Mira!' : 'Sign in to Yune Code';
    }
    function showScene(scene) {
      cli.dataset.mode = scene;
      modes.forEach(function (button) {
        var selected = button.dataset.scene === scene;
        button.setAttribute('aria-pressed', selected);
        document.getElementById(button.getAttribute('aria-controls')).hidden = !selected;
        if (selected) cli.querySelector('[data-cli-mode]').textContent = scene === 'login' ? 'Demo account' : button.textContent + ' mode';
      });
      cli.querySelector('.cli-caption').textContent = captions[scene];
      step = 0;
      cli.querySelectorAll('[data-step]').forEach(function (row) { row.hidden = true; });
      next.textContent = 'Use demo email →';
      updateAccount(scene !== 'login');
    }
    modes.forEach(function (button) {
      button.addEventListener('click', function () { showScene(button.dataset.scene); });
    });
    next.addEventListener('click', function () {
      step++;
      if (step === 1) {
        cli.querySelector('[data-step="code"]').hidden = false;
        next.textContent = 'Verify demo code →';
      } else if (step === 2) {
        cli.querySelector('[data-step="ready"]').hidden = false;
        next.textContent = 'Try a question →';
        updateAccount(true);
        cli.querySelector('.cli-caption').textContent = 'Signed in for this demo. Start Yune Code in your project folder.';
      } else {
        showScene('ask');
        cli.querySelector('[data-scene="ask"]').focus();
      }
    });
    document.getElementById('show-login').addEventListener('click', function () {
      showScene('login');
      next.focus({ preventScroll: true });
      cli.scrollIntoView({ block: 'start' });
    });
  }

  // phone menu
  var burger = document.querySelector('.burger');
  function setMenu(o) { if (!burger) return; if (o) document.documentElement.style.setProperty('--nvb', Math.round(nav.getBoundingClientRect().bottom) + 'px'); nav.classList.toggle('open', o); document.body.classList.toggle('menu-open', o); burger.setAttribute('aria-expanded', o); }
  if (burger) burger.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  document.querySelectorAll('.mnav a, .nv-end a, .nv .brand').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });

  addEventListener('resize', function () {
    if (nav.classList.contains('open')) setMenu(matchMedia('(max-width: 900px)').matches);
  });

  // Mark the section at the reading edge, just below the sticky header.
  var links = Array.from(document.querySelectorAll('.toc a[href^="#"]'));
  var sections = links.map(function (link) { return document.getElementById(link.hash.slice(1)); });
  if (links.length) {
    var active;
    function trackSection() {
      var current = 0;
      sections.forEach(function (section, index) {
        if (section && section.getBoundingClientRect().top <= 120) current = index;
      });
      if (active === links[current]) return;
      if (active) active.removeAttribute('aria-current');
      active = links[current];
      active.setAttribute('aria-current', 'location');
    }
    addEventListener('scroll', trackSection, { passive: true });
    trackSection();
  }

  // reveal on scroll, once
  var items = document.querySelectorAll('.rv');
  if (reduce || !('IntersectionObserver' in window)) items.forEach(function (el) { el.classList.add('in'); });
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -6% 0px', threshold: .05 });
    items.forEach(function (el) { io.observe(el); });
  }

  // On small screens the panel height follows the selected example.
  // Only advance automatically when there is room for the fixed desktop layout.
  var compact = matchMedia('(max-width: 900px)');

  // a group of options that shows one pane at a time; advances on its own while in view until you pick one
  function group(root, opts, panes, extra, every) {
    var i = 0, timer = null, touched = false, visible = false;
    function show(k) {
      i = (k + opts.length) % opts.length;
      opts.forEach(function (o, n) { o.setAttribute('aria-selected', n === i); if (o.closest('li')) o.closest('li').classList.toggle('on', n === i); });
      panes.forEach(function (p) { p.forEach(function (el, n) { el.classList.toggle('on', n === i); }); });
      if (extra) extra(i);
    }
    function stop() { touched = true; clearInterval(timer); }
    root.addEventListener('focusin', stop);
    opts.forEach(function (o, n) { o.addEventListener('click', function () { stop(); show(n); }); });
    if (!reduce && every && 'IntersectionObserver' in window) {
      function syncTimer() {
        clearInterval(timer);
        if (visible && !touched && !compact.matches) {
          timer = setInterval(function () { show(i + 1); }, every);
        }
      }
      compact.addEventListener('change', syncTimer);
      new IntersectionObserver(function (es) {
        visible = es[0].intersectionRatio >= .4;
        syncTimer();
      }, { threshold: .4 }).observe(root);
    }
    show(0);
    return { show: function (k) { stop(); show(k); }, get i() { return i; } };
  }
  document.querySelectorAll('[data-sw]').forEach(function (root) {
    var opts = [].slice.call(root.querySelectorAll('.sw-opts button'));
    var descriptions = [].slice.call(root.querySelectorAll('.sw-desc > div'));
    var tabs = root.querySelector('.sw-opts');
    function orient() { tabs.setAttribute('aria-orientation', compact.matches ? 'horizontal' : 'vertical'); }
    orient();
    compact.addEventListener('change', orient);
    opts.forEach(function (tab, i) {
      tab.id = 'feature-tab-' + i;
      descriptions[i].id = 'feature-panel-' + i;
      descriptions[i].setAttribute('role', 'tabpanel');
      descriptions[i].setAttribute('aria-labelledby', tab.id);
      tab.setAttribute('aria-controls', descriptions[i].id);
    });
    var features = group(root, opts, [root.querySelectorAll('.sw-pane'), descriptions], function (i) {
      opts.forEach(function (tab, n) { tab.tabIndex = i === n ? 0 : -1; });
    }, 5200);
    tabs.addEventListener('keydown', function (event) {
      var next = features.i;
      if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = opts.length - 1;
      else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next++;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next--;
      else return;
      event.preventDefault();
      features.show(next);
      opts[features.i].focus();
    });
  });
  document.querySelectorAll('[data-car]').forEach(function (root) {
    var opts = [].slice.call(root.querySelectorAll('button.t')), dots = [].slice.call(root.querySelectorAll('.car-dots i'));
    var g = group(root, opts, [[].slice.call(root.querySelectorAll('.car-pane')), dots], null, 5600);
    var prev = root.querySelector('[data-prev]'), next = root.querySelector('[data-next]');
    if (prev) prev.addEventListener('click', function () { g.show(g.i - 1); });
    if (next) next.addEventListener('click', function () { g.show(g.i + 1); });
  });

  // install command: OS tabs and copy
  document.querySelectorAll('.install').forEach(function (box) {
    var code = box.querySelector('code'), tabs = box.querySelectorAll('.in-tabs button');
    tabs.forEach(function (t) { t.addEventListener('click', function () { tabs.forEach(function (x) { x.classList.toggle('on', x === t); x.setAttribute('aria-pressed', x === t); }); code.textContent = t.dataset.cmd; }); });
    if (tabs[1] && /Mac|Linux/.test(navigator.platform)) tabs[1].click();
    var btn = box.querySelector('.in-cmd button');
    if (btn) btn.addEventListener('click', function () {
      (navigator.clipboard ? navigator.clipboard.writeText(code.textContent) : Promise.reject()).then(function () {
        btn.textContent = 'Copied'; btn.classList.add('done'); setTimeout(function () { btn.textContent = 'Copy'; btn.classList.remove('done'); }, 1600);
      }, function () {});
    });
  });
})();
