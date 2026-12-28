/* Training page: the dial and the two-minute check. Nothing is sent or stored. */
(() => {
  const $ = id => document.getElementById(id);
  $('test').addEventListener('click', () => {
    const on = $('dial').classList.toggle('on');
    $('plate').textContent = on ? 'Tested speed: 100' : 'Max speed: 75'; $('test').textContent = on ? 'Put the limit back' : 'Test the limit';
  });
  const QS = [
    'We can show who set this limit, when, and the test data behind it.',
    'We know exactly what goes wrong when the limit is exceeded, and where it shows up first.',
    'Every factor that controls it has been measured, not just discussed.',
    'The limit has been retested since the equipment, product or process last changed.',
    'Someone has put a value on removing it, and checked it against any capital request.'
  ];
  let i = 0, score = 0;
  function ask() { $('qn').textContent = `Question ${i + 1} of ${QS.length}`; $('q').textContent = QS[i]; $('prog').style.width = i / QS.length * 100 + '%'; }
  function result() {
    $('qbox').hidden = true; $('res').hidden = false; $('score').textContent = score; $('mfill').style.width = score * 10 + '%';
    const [v, t] = score <= 3 ? ['This limit looks inherited.', 'Your answers suggest it was set once and hasn’t been tested since. Limits like this are worth reopening first.']
      : score <= 7 ? ['This limit is partly tested.', 'Some of it is understood and some of it is assumed. Finding out which parts rest on evidence is the quickest way to learn whether there is capacity to recover.']
      : ['This limit looks well tested.', 'Try the same five questions on the next limit at your bottleneck, and on any limit that a capital request depends on.'];
    $('verdict').textContent = v; $('vtext').textContent = t; $('verdict').focus();
  }
  document.querySelectorAll('.ans button').forEach(b => b.addEventListener('click', () => { score += +b.dataset.v; i++; i < QS.length ? ask() : result(); }));
  $('again').addEventListener('click', () => { i = score = 0; $('res').hidden = true; $('qbox').hidden = false; ask(); });
  ask();
})();
