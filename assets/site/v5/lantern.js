(function () {
  var scenes = document.querySelector('.ln-scenes');
  var controls = scenes.querySelectorAll('[data-view]');
  var shots = scenes.querySelectorAll('img');
  controls.forEach(function (button, index) {
    button.addEventListener('click', function () {
      scenes.dataset.view = button.dataset.view;
      controls.forEach(function (item, i) {
        item.setAttribute('aria-pressed', i === index);
        shots[i].hidden = i !== index;
      });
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
