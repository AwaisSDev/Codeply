// Point the big Download button at the right file for this computer.
(function () {
  var btn = document.getElementById('gy-main');
  if (!btn) return;
  function selectBuild() {
    var ua = navigator.userAgent, pf = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
    var label = btn.querySelector('span'), os = '';
    if (/iPhone|iPad|iPod|Android/i.test(ua) || (/Mac/i.test(pf) && navigator.maxTouchPoints > 1)) {
      if (btn.hash === '#builds') {
        label.textContent = 'Choose a desktop build';
        var allBuilds = btn.parentElement.querySelector('.btn-line[href="#builds"]');
        if (allBuilds) allBuilds.remove();
      }
      return;
    }
    if (/Win/i.test(pf) || /Windows/i.test(ua)) os = 'win';
    else if (/Mac/i.test(pf) || /Mac OS X/i.test(ua)) os = 'mac';
    else if (/Linux/i.test(pf)) os = 'linux';
    var link = os && document.querySelector('#gy-alt a[data-os="' + os + '"]');
    if (link && link.hasAttribute('href')) {
      btn.href = link.href;
      label.textContent = 'Download for ' + { win: 'Windows', mac: 'Mac', linux: 'Linux' }[os];
      link.classList.add('mine');
    } else if (os === 'linux' && document.getElementById('code')) {
      label.textContent = 'Get Yune Code for Linux';
      btn.href = '#code';
    }
  }

  var status = document.getElementById('ln-availability');
  if (!status) return selectBuild();

  // Enable only the desktop files that GitHub lists on the latest public release.
  var repo = 'AwaisSDev/lantern';
  fetch('https://api.github.com/repos/' + repo + '/releases/latest', { signal: AbortSignal.timeout(8000) })
    .then(function (response) {
      if (response.status === 404) return { assets: [] };
      if (!response.ok) throw new Error('Release lookup failed');
      return response.json();
    })
    .then(function (release) {
      var files = document.querySelectorAll('[data-file]');
      var available = 0;
      files.forEach(function (file) {
        if (!release.assets.some(function (asset) { return asset.name === file.dataset.file; })) return;
        file.href = 'https://github.com/' + repo + '/releases/latest/download/' + file.dataset.file;
        available++;
      });
      document.getElementById('ln-notes').hidden = !available;
      status.hidden = available === files.length;
      status.textContent = available ? 'Some installers are currently unavailable.' : 'Lantern installers are currently unavailable.';
      if (available) selectBuild();
      else btn.parentElement.hidden = true;
    })
    .catch(function () {
      status.textContent = 'Couldn’t check for installers. Refresh to try again.';
    });
})();
