// Shared by index.html and every lecture page. Questions come from questions.js (SRC, Q).
(function () {
  const KEY_DONE = 'cns574-notes-done', KEY_VIEW = 'cns574-notes-view';
  function load(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  const view = load(KEY_VIEW, {});
  const state = { mode: view.mode || 'all', reveal: !!view.reveal, hideDone: !!view.hideDone };
  const done = new Set(load(KEY_DONE, []));
  function saveDone() { store(KEY_DONE, Array.from(done)); }
  function saveView() { store(KEY_VIEW, state); }

  const per = {};
  Q.forEach(function (x) {
    per[x.t] = (per[x.t] || 0) + 1;
    x.id = x.t + '-' + per[x.t];
    x.past = x.s.filter(function (c) { return c !== 'P' && c !== 'LO'; });
    x.lo = x.s.indexOf('LO') !== -1;
  });
  function show(x) {
    if (state.mode === 'lo' && !x.lo) return false;
    if (state.mode === 'past' && x.past.length === 0) return false;
    if (state.hideDone && done.has(x.id)) return false;
    return true;
  }
  function card(x) {
    const el = document.createElement('article');
    el.className = 'q' + (done.has(x.id) ? ' isdone' : '');
    const chips = x.s.map(function (c) { return '<span class="chip' + (c === 'P' ? '' : c === 'LO' ? ' lo' : ' past') + '">' + SRC[c] + '</span>'; }).join('');
    const rep = x.past.length >= 2 ? '<span class="chip rep">asked ' + x.past.length + '×</span>' : '';
    el.innerHTML = '<div class="pts">' + (x.p ? '[' + x.p + ' pts.]' : '') + '</div><div class="body"><div class="qt">' + x.q + '</div><div class="meta">' + chips + rep +
      '<label class="done"><input type="checkbox" id="d-' + x.id + '"' + (done.has(x.id) ? ' checked' : '') + '> Got it</label></div>' +
      '<details' + (state.reveal ? ' open' : '') + '><summary>Model answer</summary><div class="ans">' + x.a + '</div></details></div>';
    el.querySelector('input').addEventListener('change', function (e) {
      if (e.target.checked) done.add(x.id); else done.delete(x.id);
      saveDone();
      if (state.hideDone) render(); else { el.classList.toggle('isdone', e.target.checked); counts(); }
    });
    return el;
  }
  function progress(lec) {
    const qs = Q.filter(function (x) { return x.t === lec; });
    return [qs.filter(function (x) { return done.has(x.id); }).length, qs.length];
  }
  function counts() {
    const c = document.getElementById('count');
    if (c) {
      let shown = 0;
      document.querySelectorAll('.qs').forEach(function (box) { if (!box.hidden) shown += box.querySelectorAll('article.q').length; });
      c.textContent = (state.mode === 'none' ? 'Notes only' : shown + ' shown') + ' · ' + done.size + ' of ' + Q.length + ' done overall';
    }
    document.querySelectorAll('[data-lec] .pc').forEach(function (pc) {
      const p = progress(pc.closest('[data-lec]').dataset.lec);
      pc.textContent = p[1] ? p[0] + '/' + p[1] : '';
    });
    const tot = document.getElementById('total');
    if (tot) tot.textContent = done.size + ' of ' + Q.length + ' practice questions marked done';
  }
  function render() {
    ['all', 'lo', 'past', 'none'].forEach(function (m) { const b = document.getElementById('b-' + m); if (b) b.setAttribute('aria-pressed', String(state.mode === m)); });
    const br = document.getElementById('b-reveal'), bd = document.getElementById('b-done');
    if (br) br.setAttribute('aria-pressed', String(state.reveal));
    if (bd) bd.setAttribute('aria-pressed', String(state.hideDone));
    document.querySelectorAll('.qs').forEach(function (box) {
      const lec = box.dataset.lec;
      const all = Q.filter(function (x) { return x.t === lec; });
      box.textContent = '';
      if (state.mode === 'none' || !all.length) { box.hidden = true; return; }
      box.hidden = false;
      const list = all.filter(show);
      const h = document.createElement('h3');
      h.id = 'practice';
      h.innerHTML = 'Practice questions <span>' + list.length + ' of ' + all.length + '</span>';
      box.appendChild(h);
      if (!list.length) { const p = document.createElement('p'); p.className = 'empty'; p.textContent = 'No questions in this lecture match the current filter.'; box.appendChild(p); }
      list.forEach(function (x) { box.appendChild(card(x)); });
    });
    counts();
  }
  function bind(id, fn) { const b = document.getElementById(id); if (b) b.onclick = function () { fn(); saveView(); render(); }; }
  bind('b-all', function () { state.mode = 'all'; });
  bind('b-lo', function () { state.mode = 'lo'; });
  bind('b-past', function () { state.mode = 'past'; });
  bind('b-none', function () { state.mode = 'none'; });
  bind('b-reveal', function () { state.reveal = !state.reveal; });
  bind('b-done', function () { state.hideDone = !state.hideDone; });
  render();

  // Keep the current lecture visible in the (separately scrolling) sidebar.
  const nav = document.querySelector('nav.toc'), curLink = document.querySelector('nav.toc a[aria-current="page"]');
  if (nav && curLink && nav.scrollHeight > nav.clientHeight) {
    nav.scrollTop = curLink.getBoundingClientRect().top - nav.getBoundingClientRect().top - 120;
  }

  // Highlight the subsection being read in the sidebar.
  const links = {};
  document.querySelectorAll('nav.toc .subs a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
  const heads = Object.keys(links).map(function (id) { return document.getElementById(id); }).filter(Boolean);
  if (heads.length) {
    let ticking = false;
    const spy = function () {
      ticking = false;
      const line = window.innerHeight * 0.3;
      let cur = heads[0];
      heads.forEach(function (h) { if (h.getBoundingClientRect().top <= line) cur = h; });
      Object.keys(links).forEach(function (k) { links[k].classList.toggle('on', k === cur.id); });
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, { passive: true });
    spy();
  }
  document.addEventListener('keydown', function (e) {
    if (e.target.closest && e.target.closest('input, textarea, summary')) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const rel = e.key === 'ArrowLeft' ? 'prev' : e.key === 'ArrowRight' ? 'next' : null;
    const a = rel && document.querySelector('a[rel="' + rel + '"]');
    if (a) location.href = a.getAttribute('href');
  });
})();
