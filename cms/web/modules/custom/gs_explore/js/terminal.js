(function () {
  var root = document.querySelector('[data-qe-terminal]');
  if (!root) { return; }
  var screen = root.querySelector('[data-qe-screen]');
  var form = root.querySelector('[data-qe-form]');
  var commands = {};
  try { commands = JSON.parse(root.getAttribute('data-commands') || '{}'); } catch (e) { commands = {}; }
  function write(line) {
    screen.textContent += (screen.textContent ? '\n' : '') + line;
  }
  function run(raw) {
    var cmd = String(raw || '').trim().toUpperCase();
    if (!cmd) { return; }
    write('QUERY> ' + cmd);
    if (commands[cmd]) { write(commands[cmd]); }
    else { write('UNKNOWN DIRECTIVE. ENTER HELP.'); }
    try {
      fetch('/explore/event', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ type: 'terminal_command', path: '/terminal', detail: cmd }), credentials: 'same-origin' }).catch(function () {});
    } catch (e) {}
  }
  root.querySelectorAll('[data-cmd]').forEach(function (btn) {
    btn.addEventListener('click', function () { run(btn.getAttribute('data-cmd')); });
  });
  if (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var input = form.querySelector('[name=cmd]');
      run(input && input.value);
      if (input) { input.value = ''; }
    });
  }
})();
