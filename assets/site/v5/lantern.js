(function () {
  var stage = document.querySelector('.ln-stage');
  var tabs = stage.querySelectorAll('[data-view]');
  function showTab(tab) {
    tabs.forEach(function (item) {
      item.setAttribute('aria-pressed', item === tab);
      document.getElementById(item.getAttribute('aria-controls')).hidden = item !== tab;
    });
  }
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () { showTab(tab); });
  });
  stage.querySelector('.ln-recent').addEventListener('click', function () {
    showTab(tabs[0]);
    tabs[0].focus();
  });
  var agents = stage.querySelectorAll('[data-example]');
  agents.forEach(function (agent) {
    agent.addEventListener('click', function () {
      agents.forEach(function (item) { item.setAttribute('aria-pressed', item === agent); });
      stage.querySelector('.ln-compose p').textContent = agent.dataset.example;
    });
  });

  // Local example only. Nothing is submitted to the booking site.
  var card = document.getElementById('lnok');
  var actions = card.querySelector('.ln-acts');
  var result = card.querySelector('.ln-result');
  card.addEventListener('click', function (event) {
    var button = event.target.closest('[data-act]');
    if (!button) return;
    var action = button.dataset.act;
    actions.hidden = action !== 'reset';
    result.hidden = !actions.hidden;
    result.querySelector('span').textContent = action === 'yes' ? 'Booking approved.' : 'Booking on hold.';
    (actions.hidden ? result : actions).querySelector('button').focus({ preventScroll: true });
  });
})();
