'use strict';

// Pure analysis: runs locally, stores nothing.
function analyze(pw) {
  const length = [...pw].length;
  const checks = {
    length: length >= 12,
    upper: /\p{Lu}/u.test(pw),
    lower: /\p{Ll}/u.test(pw),
    number: /\p{N}/u.test(pw),
    special: /[^\p{L}\p{N}]/u.test(pw)
  };
  const variety = ['upper', 'lower', 'number', 'special'].filter(k => checks[k]).length;
  let score = Math.min(length, 20) * 3.5 + variety * 10;

  const plain = pw.toLowerCase().replace(/@/g, 'a').replace(/0/g, 'o').replace(/\$/g, 's');
  const common = /password|qwerty|letmein|welcome|admin|iloveyou|monkey|dragon|abc123/.test(plain) || /123456|111111/.test(pw);
  const repeated = /(.)\1{2,}/u.test(pw) || /^(.{1,4})\1+$/u.test(pw);
  const sequence = /012|123|234|345|456|567|678|789|abc|bcd|cde|def|qwe|asd|zxc/i.test(pw);

  if (repeated) score -= 20;
  if (sequence) score -= 10;
  if (common) score = Math.min(score, 25);
  if (/^(.{1,4})\1+$/u.test(pw)) score = Math.min(score, 30);
  if (length < 8) score = Math.min(score, 30);
  else if (length < 12) score = Math.min(score, 70);
  score = Math.max(0, Math.min(100, Math.round(score)));

  const level = score < 45 ? 'Weak' : score < 65 ? 'Medium' : score < 85 ? 'Strong' : 'Very Strong';

  const tips = [];
  if (!checks.length) tips.push('Make it at least 12 characters long.');
  if (!checks.upper) tips.push('Add an uppercase letter.');
  if (!checks.lower) tips.push('Add a lowercase letter.');
  if (!checks.number) tips.push('Add a number.');
  if (!checks.special) tips.push('Add a special character such as ! # or ?');
  if (common) tips.push('Remove common words and patterns.');
  if (repeated) tips.push('Avoid repeated characters or blocks.');
  if (sequence) tips.push('Avoid sequences such as 123 or abc.');
  if (level !== 'Very Strong' && !tips.length) tips.push('Make it longer with more unrelated words.');

  return { length, checks, score, level, tips };
}

if (typeof document !== 'undefined') {
  const $ = id => document.getElementById(id);
  const input = $('password');
  const box = $('analyzer');
  let speed = 1;
  let timer = null;
  let history = [];

  const fill = (list, items) => list.replaceChildren(...items.map(text => {
    const li = document.createElement('li');
    li.textContent = text;
    return li;
  }));

  function blank(label) {
    $('level').textContent = label;
    $('bar').style.width = '0';
    $('meter').setAttribute('aria-valuenow', '0');
    $('alert').hidden = true;
    box.style.removeProperty('--level');
  }

  function render(result) {
    const color = result.level === 'Weak' ? 'var(--red)' : result.level === 'Medium' ? 'var(--amber)' : 'var(--green)';
    box.classList.remove('scanning');
    box.style.setProperty('--level', color);
    $('level').textContent = result.level;
    $('bar').style.width = Math.max(result.score, 5) + '%';
    $('meter').setAttribute('aria-valuenow', result.score);
    $('alert').hidden = false;
    $('alert').textContent = {
      'Weak': 'Warning: this password is weak. Do not use it.',
      'Medium': 'Fair, but it can be stronger.',
      'Strong': 'Success: this is a strong password.',
      'Very Strong': 'Success: this is a very strong password.'
    }[result.level];
    document.querySelectorAll('#checks li').forEach(li => li.classList.toggle('ok', result.checks[li.dataset.check]));
    $('count').textContent = result.length;
    fill($('suggestions'), result.tips.length ? result.tips : ['Great. Use it for one account only.']);
  }

  function scan() {
    clearTimeout(timer);
    box.classList.remove('scanning');
    if (!input.value) {
      blank('Waiting');
      document.querySelectorAll('#checks li').forEach(li => li.classList.remove('ok'));
      $('count').textContent = '0';
      fill($('suggestions'), ['Start typing to get suggestions.']);
      return;
    }
    const duration = 900 / speed;
    box.style.setProperty('--duration', duration + 'ms');
    box.style.setProperty('--transition', 0.6 / speed + 's');
    blank('Scanning…'); // hide the old result so it never looks current
    void box.offsetWidth; // restart animation
    box.classList.add('scanning');
    timer = setTimeout(() => render(analyze(input.value)), duration);
  }

  function setVisible(show) {
    input.type = show ? 'text' : 'password';
    $('toggle').textContent = show ? 'Hide' : 'Show';
    $('toggle').setAttribute('aria-pressed', String(show));
  }

  function setSpeed(value) {
    speed = value;
    document.querySelectorAll('[data-speed]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.speed) === value)));
  }

  function clearPassword() {
    input.value = '';
    setVisible(false);
    scan();
    input.focus();
  }

  input.addEventListener('input', scan);
  input.addEventListener('change', () => {
    if (!input.value) return;
    const r = analyze(input.value);
    history = [`${new Date().toLocaleTimeString()}: ${r.length} characters, ${r.level}`, ...history].slice(0, 5);
    fill($('history'), history);
  });
  $('toggle').addEventListener('click', () => setVisible(input.type === 'password'));
  $('clear').addEventListener('click', clearPassword);
  $('reset').addEventListener('click', () => {
    clearPassword();
    setSpeed(1);
    history = [];
    fill($('history'), ['No checks yet.']);
  });
  document.querySelectorAll('[data-speed]').forEach(b => b.addEventListener('click', () => {
    setSpeed(Number(b.dataset.speed));
    scan();
  }));
  window.addEventListener('pagehide', () => { input.value = ''; });
}

if (typeof module !== 'undefined') module.exports = { analyze };
