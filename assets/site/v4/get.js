// Point the big Download button at the right file for this computer.
(function () {
  var btn = document.getElementById('gy-main');
  if (!btn) return;
  var ua = navigator.userAgent, pf = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  var label = btn.querySelector('span'), os = '';
  if (/Win/i.test(pf) || /Windows/i.test(ua)) os = 'win';
  else if (/iPhone|iPad|Android/i.test(ua)) os = '';
  else if (/Mac/i.test(pf) || /Mac OS X/i.test(ua)) os = 'mac';
  else if (/Linux/i.test(pf)) os = 'linux';
  var link = os && document.querySelector('#gy-alt a[data-os="' + os + '"]');
  if (link) {
    btn.href = link.href;
    label.textContent = 'Download for ' + { win: 'Windows', mac: 'Mac', linux: 'Linux' }[os];
    link.classList.add('mine');
  } else if (os === 'linux') {
    label.textContent = 'Get Yune Code for Linux';
    btn.href = '#code';
  }
})();
