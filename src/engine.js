/* RunTrace engine: routing, step player, keyed SVG renderer, params, quiz, progress. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var LESSONS = window.LESSONS;
  var GROUPS = [['algorithms', 'Algorithms'], ['systems', 'System design']];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var el = function (tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (html != null) e.innerHTML = html;
    return e;
  };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  /* ---------- progress (localStorage, always guarded) ---------- */
  var KEY = 'runtrace.done.v1';
  function loadDone() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  var done = loadDone();
  function markDone(id) {
    if (done.indexOf(id) < 0) { done.push(id); try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) { } }
    renderSide(); renderProgress();
  }
  function renderProgress() {
    $('#progtxt').textContent = done.length + ' / ' + LESSONS.length + ' complete';
    $('#progbar').style.width = (100 * done.length / LESSONS.length) + '%';
  }

  /* ---------- sidebar ---------- */
  var current = null;
  function route() {
    var h = location.hash.replace(/^#\/?/, '');
    var parts = h.split('/');
    var id = parts[parts.length - 1];
    return LESSONS.filter(function (l) { return l.id === id; })[0] || null;
  }
  function renderSide() {
    var side = $('#side'); side.innerHTML = '';
    GROUPS.forEach(function (g) {
      side.appendChild(el('h4', null, g[1]));
      LESSONS.filter(function (l) { return l.group === g[0]; }).forEach(function (l) {
        var i = LESSONS.indexOf(l) + 1;
        var a = el('a', { href: '#' + l.id, 'class': (current && current.id === l.id ? 'on ' : '') + (done.indexOf(l.id) >= 0 ? 'done' : '') },
          '<span class="n"><span>' + i + '</span></span>' + esc(l.title));
        side.appendChild(a);
      });
    });
  }

  /* ---------- keyed SVG renderer ---------- */
  function Stage(svg) {
    this.svg = svg; this.map = {}; this.g = document.createElementNS(NS, 'g'); svg.appendChild(this.g);
  }
  Stage.prototype.clear = function () { this.g.innerHTML = ''; this.map = {}; };
  function mk(tag, parent) { var e = document.createElementNS(NS, tag); parent.appendChild(e); return e; }
  Stage.prototype.create = function (it) {
    var g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'it new');
    var rec = { t: it.t, g: g };
    if (it.t === 'box') { rec.rect = mk('rect', g); rec.l1 = mk('text', g); rec.l2 = mk('text', g); }
    else if (it.t === 'circle') { rec.circ = mk('circle', g); rec.l1 = mk('text', g); }
    else if (it.t === 'text') { rec.l1 = mk('text', g); }
    else if (it.t === 'line') { rec.line = mk('line', g); rec.head = mk('polygon', g); }
    [rec.l1, rec.l2].forEach(function (t) { if (t) { t.setAttribute('dominant-baseline', 'central'); t.setAttribute('text-anchor', 'middle'); t.setAttribute('pointer-events', 'none'); } });
    this.g.appendChild(g);
    return rec;
  };
  function setText(t, s, x, y, size, color, weight, anchor) {
    t.textContent = s == null ? '' : s;
    t.setAttribute('x', x); t.setAttribute('y', y);
    t.style.fontSize = size + 'px'; t.style.fill = color; t.style.fontWeight = weight || 500;
    if (anchor) t.setAttribute('text-anchor', anchor);
  }
  Stage.prototype.apply = function (rec, it) {
    var g = rec.g;
    var px = it.t === 'line' ? 0 : (it.x || 0), py = it.t === 'line' ? 0 : (it.y || 0);
    g.style.transform = 'translate(' + px + 'px,' + py + 'px)';
    g.style.opacity = it.op == null ? 1 : it.op;
    var ink = it.color || '#e8edf5';
    if (it.t === 'box') {
      var r = rec.rect;
      r.setAttribute('width', it.w); r.setAttribute('height', it.h); r.style.width = it.w + 'px'; r.style.height = it.h + 'px';
      r.setAttribute('rx', it.r == null ? 9 : it.r);
      r.style.fill = it.fill || '#233250'; r.style.stroke = it.stroke || '#2a3856'; r.style.strokeWidth = (it.sw == null ? 1.5 : it.sw) + 'px';
      if (it.dash) r.setAttribute('stroke-dasharray', it.dash); else r.removeAttribute('stroke-dasharray');
      var two = it.sub != null && it.sub !== '';
      setText(rec.l1, it.label, it.w / 2, two ? it.h / 2 - 8 : it.h / 2, it.size || 15, ink, it.weight || 600);
      setText(rec.l2, it.sub, it.w / 2, it.h / 2 + 10, Math.max(10, (it.size || 15) - 4), it.subColor || '#8d9ab1', 500);
    } else if (it.t === 'circle') {
      var c = rec.circ;
      c.setAttribute('r', it.r); c.style.r = it.r + 'px';
      c.style.fill = it.fill || '#233250'; c.style.stroke = it.stroke || '#2a3856'; c.style.strokeWidth = (it.sw == null ? 1.5 : it.sw) + 'px';
      setText(rec.l1, it.label, 0, 0, it.size || 13, ink, it.weight || 700);
    } else if (it.t === 'text') {
      setText(rec.l1, it.label, 0, 0, it.size || 14, ink, it.weight || 500, it.anchor || 'middle');
    } else if (it.t === 'line') {
      var l = rec.line, col = it.color || '#2a3856', w = it.w || 2;
      l.setAttribute('x1', it.x1); l.setAttribute('y1', it.y1); l.setAttribute('x2', it.x2); l.setAttribute('y2', it.y2);
      l.style.stroke = col; l.style.strokeWidth = w + 'px';
      if (it.dash) l.setAttribute('stroke-dasharray', it.dash); else l.removeAttribute('stroke-dasharray');
      l.setAttribute('stroke-linecap', 'round');
      if (it.arrow) {
        var dx = it.x2 - it.x1, dy = it.y2 - it.y1, len = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / len, uy = dy / len, s = 9 + w;
        var bx = it.x2 - ux * s, by = it.y2 - uy * s;
        rec.head.setAttribute('points', it.x2 + ',' + it.y2 + ' ' + (bx - uy * s * 0.45) + ',' + (by + ux * s * 0.45) + ' ' + (bx + uy * s * 0.45) + ',' + (by - ux * s * 0.45));
        rec.head.style.fill = col; rec.head.style.display = '';
      } else rec.head.style.display = 'none';
    }
  };
  Stage.prototype.render = function (items) {
    var seen = {}, self = this;
    items.forEach(function (it) {
      seen[it.id] = 1;
      var rec = self.map[it.id];
      if (rec && rec.t !== it.t) { rec.g.remove(); rec = null; }
      if (rec && rec.dying) { clearTimeout(rec.dying); rec.dying = 0; }
      if (!rec) { rec = self.create(it); self.map[it.id] = rec; }
      self.apply(rec, it);
      self.g.appendChild(rec.g); // keep draw order = array order
    });
    Object.keys(this.map).forEach(function (id) {
      if (seen[id]) return;
      var rec = self.map[id];
      if (rec.dying) return;
      rec.g.style.opacity = 0;
      rec.dying = setTimeout(function () { rec.g.remove(); delete self.map[id]; }, 260);
    });
  };

  /* ---------- lesson page ---------- */
  var S = null; // live lesson state
  function stopPlay() { if (S && S.timer) { clearTimeout(S.timer); S.timer = null; } if (S) S.playing = false; syncPlay(); }
  function syncPlay() { var b = $('#bPlay'); if (b && S) b.textContent = S.playing ? '❚❚ Pause' : (S.i >= S.frames.length - 1 ? '↻ Replay' : '▶ Play'); }

  function openLesson(L) {
    if (S) stopPlay();
    current = L; renderSide(); renderProgress();
    document.title = L.title + ' — RunTrace';
    var idx = LESSONS.indexOf(L);
    var params = {}; L.params.forEach(function (p) { params[p.key] = p.value; });
    S = { L: L, p: params, frames: [], i: 0, playing: false, timer: null, speed: 1, meta: null };

    var main = $('#main'); main.innerHTML = '';
    main.appendChild(el('div', { 'class': 'crumb' }, esc(L.groupName || '') + ' · ' + esc(L.tag)));
    main.appendChild(el('h1', null, esc(L.title)));
    main.appendChild(el('p', { 'class': 'lead' }, L.intro));

    var lab = el('div', { 'class': 'lab' });
    var left = el('div', { 'class': 'card stagecard' });
    left.innerHTML = '<div class="stage"><svg id="svg" role="img" aria-label="Animated diagram for ' + esc(L.title) + '"></svg></div>' +
      '<div class="caption" id="cap" aria-live="polite"></div>' +
      '<div class="ctrls">' +
      '<button id="bFirst" title="Restart (Home)">⏮</button><button id="bPrev" title="Previous step (←)">◀</button>' +
      '<button id="bPlay" class="play" title="Play / pause (Space)">▶ Play</button>' +
      '<button id="bNext" title="Next step (→)">▶|</button><button id="bLast" title="Jump to end (End)">⏭</button>' +
      '<span class="count" id="count"></span><input id="scrub" type="range" min="0" max="0" value="0" aria-label="Step">' +
      '<select id="speed" aria-label="Speed"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></div>' +
      '<div class="stats" id="stats"></div>';
    var right = el('div', { 'class': 'side2' });
    var pc = el('div', { 'class': 'card pcard' }); pc.innerHTML = '<h3>Try it — change the input</h3><div id="params"></div>';
    var cc = el('div', { 'class': 'card pcard', id: 'codecard' }); cc.innerHTML = '<h3>The algorithm</h3><div class="code" id="code"></div>';
    right.appendChild(pc); right.appendChild(cc);
    lab.appendChild(left); lab.appendChild(right); main.appendChild(lab);

    var below = el('div', { 'class': 'below' });
    below.innerHTML = '<div class="card"><h3>What to notice</h3><ul>' + L.notes.map(function (n) { return '<li>' + n + '</li>'; }).join('') + '</ul>' +
      '<div class="cx">' + L.complexity.map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('') + '</div></div>' +
      '<div class="card quiz" id="quiz"></div>';
    main.appendChild(below);

    var pager = el('div', { 'class': 'pager' });
    var pv = LESSONS[idx - 1], nx = LESSONS[idx + 1];
    pager.innerHTML = (pv ? '<a href="#/' + pv.group + '/' + pv.id + '"><small>← Previous</small>' + esc(pv.title) + '</a>' : '<span></span>') +
      (nx ? '<a class="r" href="#/' + nx.group + '/' + nx.id + '"><small>Next →</small>' + esc(nx.title) + '</a>' : '<span></span>');
    main.appendChild(pager);

    S.stage = new Stage($('#svg'));
    buildParams(); renderQuiz(); rebuild(true);
    bindControls();
    window.scrollTo(0, 0);
  }

  function rebuild(reset) {
    var res = S.L.build(S.p);
    S.frames = res.frames; S.meta = res.meta || null;
    var view = res.view || { w: 900, h: 440 };
    $('#svg').setAttribute('viewBox', '0 0 ' + view.w + ' ' + view.h);
    S.delay = res.delay || S.L.delay || 1000;
    var codeLines = res.code || [];
    var cc = $('#codecard'); cc.style.display = codeLines.length ? '' : 'none';
    var code = $('#code'); code.innerHTML = '';
    codeLines.forEach(function (ln, k) { var d = el('div', { 'data-l': k }); d.textContent = ln; code.appendChild(d); });
    if (reset) S.i = 0; else S.i = Math.min(S.i, S.frames.length - 1);
    S.stage.clear();
    $('#scrub').max = S.frames.length - 1;
    show(S.i);
  }

  function show(i) {
    S.i = Math.max(0, Math.min(S.frames.length - 1, i));
    var f = S.frames[S.i];
    S.stage.render(f.items);
    $('#cap').innerHTML = f.caption;
    $('#count').textContent = (S.i + 1) + ' / ' + S.frames.length;
    $('#scrub').value = S.i;
    var st = $('#stats'); st.innerHTML = '';
    (f.stats || []).forEach(function (s) { st.appendChild(el('span', { 'class': 'chip' }, esc(s[0]) + '<b>' + esc(s[1]) + '</b>')); });
    document.querySelectorAll('#code div').forEach(function (d) { d.classList.toggle('on', f.line != null && +d.getAttribute('data-l') === f.line); });
    syncPlay();
  }

  function tick() {
    if (!S.playing) return;
    if (S.i >= S.frames.length - 1) { stopPlay(); return; }
    show(S.i + 1);
    S.timer = setTimeout(tick, S.delay / S.speed);
  }
  function play() {
    if (S.playing) { stopPlay(); return; }
    if (S.i >= S.frames.length - 1) show(0);
    S.playing = true; syncPlay();
    S.timer = setTimeout(tick, 300);
  }

  function bindControls() {
    $('#bPlay').onclick = play;
    $('#bNext').onclick = function () { stopPlay(); show(S.i + 1); };
    $('#bPrev').onclick = function () { stopPlay(); show(S.i - 1); };
    $('#bFirst').onclick = function () { stopPlay(); show(0); };
    $('#bLast').onclick = function () { stopPlay(); show(S.frames.length - 1); };
    $('#scrub').oninput = function (e) { stopPlay(); show(+e.target.value); };
    $('#speed').onchange = function (e) { S.speed = +e.target.value; };
  }

  document.addEventListener('keydown', function (e) {
    if (!S || !current) return;
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' && e.target.type === 'text') return;
    if (tag === 'select') return;
    if (e.key === 'ArrowRight') { stopPlay(); show(S.i + 1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { stopPlay(); show(S.i - 1); e.preventDefault(); }
    else if (e.key === ' ' && tag !== 'button') { play(); e.preventDefault(); }
    else if (e.key === 'Home') { stopPlay(); show(0); e.preventDefault(); }
    else if (e.key === 'End') { stopPlay(); show(S.frames.length - 1); e.preventDefault(); }
  });

  /* ---------- parameters ---------- */
  function buildParams() {
    var box = $('#params'); box.innerHTML = '';
    var L = S.L, debounce = null;
    function changed(live) {
      clearTimeout(debounce);
      debounce = setTimeout(function () { stopPlay(); refreshVisibility(); rebuild(true); }, live ? 220 : 0);
    }
    var wraps = [];
    L.params.forEach(function (p) {
      var w = el('div', { 'class': 'param' }), id = 'p_' + p.key;
      if (p.type === 'range') {
        w.innerHTML = '<label for="' + id + '">' + esc(p.label) + '<output id="o_' + p.key + '">' + p.value + (p.unit || '') + '</output></label>' +
          '<input id="' + id + '" type="range" min="' + p.min + '" max="' + p.max + '" step="' + (p.step || 1) + '" value="' + p.value + '">';
        w.querySelector('input').oninput = function (e) { S.p[p.key] = +e.target.value; $('#o_' + p.key).textContent = e.target.value + (p.unit || ''); changed(true); };
      } else if (p.type === 'select') {
        w.innerHTML = '<label for="' + id + '">' + esc(p.label) + '</label><select id="' + id + '">' + p.options.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(p.value) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>';
        w.querySelector('select').onchange = function (e) { S.p[p.key] = e.target.value; changed(false); };
      } else if (p.type === 'text') {
        w.innerHTML = '<label for="' + id + '">' + esc(p.label) + '</label><input id="' + id + '" type="text" value="' + esc(p.value) + '" maxlength="' + (p.max || 120) + '" spellcheck="false" autocomplete="off">';
        w.querySelector('input').oninput = function (e) { S.p[p.key] = e.target.value; changed(true); };
      } else if (p.type === 'check') {
        w.innerHTML = '<label class="check" for="' + id + '"><input id="' + id + '" type="checkbox"' + (p.value ? ' checked' : '') + '> ' + esc(p.label) + '</label>';
        w.querySelector('input').onchange = function (e) { S.p[p.key] = e.target.checked; changed(false); };
      } else if (p.type === 'seed') {
        w.innerHTML = '<button class="btn" type="button">' + esc(p.label || '🎲 New random data') + '</button>';
        w.querySelector('button').onclick = function () { S.p[p.key] = (S.p[p.key] || 1) + 1; changed(false); };
      }
      w._p = p; wraps.push(w); box.appendChild(w);
    });
    function refreshVisibility() { wraps.forEach(function (w) { w.style.display = (!w._p.show || w._p.show(S.p)) ? '' : 'none'; }); }
    refreshVisibility();
    if (!L.params.length) box.innerHTML = '<p style="margin:0;color:#8d9ab1">This lesson has no inputs. Just step through it.</p>';
  }

  /* ---------- quiz ---------- */
  function renderQuiz() {
    var Q = S.L.quiz, box = $('#quiz'), answered = false;
    box.innerHTML = '<h3>Check your understanding</h3><p class="q">' + Q.q + '</p>';
    var why = el('div', { 'class': 'why' });
    Q.options.forEach(function (o, k) {
      var b = el('button', { 'class': 'opt', type: 'button' }, esc(o));
      b.onclick = function () {
        if (answered && k !== Q.answer) { /* allow retry after wrong */ }
        var ok = k === Q.answer;
        box.querySelectorAll('.opt').forEach(function (x, j) { x.classList.remove('wrong'); if (ok) { x.disabled = true; if (j === Q.answer) x.classList.add('right'); } });
        if (!ok) b.classList.add('wrong');
        why.innerHTML = ok ? '<span style="color:#4ade80;font-weight:700">Correct.</span> ' + Q.why : '<span style="color:#ff6b6b;font-weight:700">Not quite — try again.</span>';
        if (ok) { answered = true; markDone(S.L.id); }
      };
      box.appendChild(b);
    });
    box.appendChild(why);
    if (done.indexOf(S.L.id) >= 0) why.innerHTML = '<span style="color:#4ade80;font-weight:700">You have already completed this lesson.</span>';
  }

  /* ---------- home ---------- */
  function openHome() {
    if (S) stopPlay(); S = null; current = null; renderSide(); renderProgress();
    document.title = 'RunTrace — watch algorithms and systems run, one step at a time';
    var main = $('#main');
    var html = '<section class="hero"><div class="crumb">Interactive simulation course</div>' +
      '<h1>Watch algorithms and systems run — one step at a time.</h1>' +
      '<p>Ten short lessons. In each one a real algorithm runs on the input <em>you</em> choose, and every frame you see is a snapshot of that run. Step forward, step back, change the data, and see what changes.</p>' +
      '<a class="cta" href="#/' + LESSONS[0].group + '/' + LESSONS[0].id + '">Start lesson 1 →</a></section>';
    GROUPS.forEach(function (g) {
      html += '<div class="grp">' + g[1] + '</div><div class="grid">';
      LESSONS.filter(function (l) { return l.group === g[0]; }).forEach(function (l) {
        html += '<a class="lc" href="#/' + l.group + '/' + l.id + '"><span class="tag">' + esc(l.tag) + (done.indexOf(l.id) >= 0 ? '<span class="ok">✓</span>' : '') + '</span><h3>' + (LESSONS.indexOf(l) + 1) + '. ' + esc(l.title) + '</h3><p>' + esc(l.blurb) + '</p></a>';
      });
      html += '</div>';
    });
    html += '<p class="foot"><b>How it works.</b> Each lesson is a small program that actually executes the algorithm (binary search, quicksort, BFS, LRU, token bucket …), records every step as a frame, and the player replays those frames. Nothing is pre-drawn, so changing an input produces a different run. Shortcuts: <code>←</code> <code>→</code> step, <code>Space</code> play/pause. Progress is saved in this browser only. Original educational project — the data in the system-design lessons is simulated.</p>';
    main.innerHTML = html; window.scrollTo(0, 0);
  }

  /* ---------- boot ---------- */
  function go() {
    var L = route();
    document.body.classList.remove('menu');
    if (L) openLesson(L); else openHome();
  }
  window.addEventListener('hashchange', go);
  $('#burger').onclick = function () { document.body.classList.toggle('menu'); };
  LESSONS.forEach(function (l) { l.groupName = (GROUPS.filter(function (g) { return g[0] === l.group; })[0] || [])[1]; });
  go();
  window.__RT = { get S() { return S; }, show: function (i) { show(i); }, go: go };
})();
