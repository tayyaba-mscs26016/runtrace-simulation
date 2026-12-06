/* RunTrace lessons. Each build(p) really runs the algorithm and records frames:
   frame = { caption, items:[...], stats:[[k,v]...], line }   (items are drawn by engine.js)
   Pure functions, no DOM, so they can be unit-tested in Node. */
(function (root) {
  'use strict';

  var C = { ink: '#e8edf5', mute: '#8d9ab1', panel: '#152037', line: '#2a3856', dim: '#233250', amber: '#f5b83d', teal: '#3dd6c6', coral: '#ff6b6b', blue: '#5aa2ff', violet: '#a78bfa', green: '#4ade80', slate: '#4b6290', dark: '#1b1405', panel2: '#1a2744' };
  var PAL = [C.amber, C.teal, C.coral, C.blue, C.violet, C.green, '#f472b6'];
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function rng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function shuffle(arr, rand) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function box(id, x, y, w, h, o) { return Object.assign({ t: 'box', id: id, x: x, y: y, w: w, h: h }, o); }
  function txt(id, x, y, label, o) { return Object.assign({ t: 'text', id: id, x: x, y: y, label: label }, o); }
  function circ(id, x, y, r, o) { return Object.assign({ t: 'circle', id: id, x: x, y: y, r: r }, o); }
  function seg(id, x1, y1, x2, y2, o) { return Object.assign({ t: 'line', id: id, x1: x1, y1: y1, x2: x2, y2: y2 }, o); }
  function words(s, max, sep) { return String(s == null ? '' : s).split(sep || /[,\s]+/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, max); }
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
  var VIEW = { w: 900, h: 440 };

  /* ======================================================= 1. BIG-O */
  var FNS = [
    { name: 'O(1)', f: function () { return 1; }, col: C.green },
    { name: 'O(log n)', f: function (n) { return Math.max(1, Math.ceil(Math.log2(n))); }, col: C.teal },
    { name: 'O(n)', f: function (n) { return n; }, col: C.blue },
    { name: 'O(n log n)', f: function (n) { return n * Math.max(1, Math.ceil(Math.log2(n))); }, col: C.violet },
    { name: 'O(n²)', f: function (n) { return n * n; }, col: C.coral }
  ];
  function linearCount(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); var c = 0; for (i = 0; i < n; i++) { c++; if (a[i] === n) break; } return c; }
  function binaryCount(n) { var lo = 0, hi = n - 1, c = 0; while (lo <= hi) { var m = (lo + hi) >> 1; c++; if (m < n) lo = m + 1; else hi = m - 1; } return c; }

  function buildBigO(p) {
    var maxN = +p.maxN, log = p.scale === 'log', sizes = [];
    for (var n = 1; n <= maxN; n *= 2) sizes.push(n);
    var frames = sizes.map(function (n, idx) {
      var top = n * n, items = [];
      items.push(txt('h', 30, 28, 'Operations needed for n = ' + fmt(n) + (log ? '   (bars use a log scale)' : '   (bars are to scale)'), { anchor: 'start', size: 14, color: C.mute }));
      FNS.forEach(function (F, k) {
        var v = F.f(n), frac = log ? (Math.log10(v) + 0.4) / (Math.log10(top) + 0.4) : v / top;
        var w = Math.max(4, frac * 560), y = 52 + k * 52;
        items.push(txt('l' + k, 30, y + 17, F.name, { anchor: 'start', size: 16, weight: 700, color: F.col }));
        items.push(box('b' + k, 150, y, w, 34, { fill: F.col, stroke: 'none', sw: 0, r: 7 }));
        items.push(txt('v' + k, 150 + w + 10, y + 17, fmt(v), { anchor: 'start', size: 15, color: C.ink, weight: 600 }));
      });
      var lc = linearCount(n), bc = binaryCount(n);
      items.push(box('real', 30, 330, 840, 86, { fill: C.panel, stroke: C.line, r: 12 }));
      items.push(txt('rt', 50, 352, 'Real run, worst case, on a sorted list of ' + fmt(n) + ' items', { anchor: 'start', size: 13, color: C.mute }));
      items.push(txt('rl', 50, 380, 'Linear search: ' + fmt(lc) + ' comparisons', { anchor: 'start', size: 18, weight: 700, color: C.blue }));
      items.push(txt('rb', 470, 380, 'Binary search: ' + fmt(bc) + ' comparisons', { anchor: 'start', size: 18, weight: 700, color: C.teal }));
      items.push(txt('rr', 50, 402, bc === lc ? 'Same cost at n = 1 — no difference yet.' : (lc / bc >= 10 ? Math.round(lc / bc) : (lc / bc).toFixed(1)) + '× fewer comparisons with binary search', { anchor: 'start', size: 13, color: C.mute }));
      var cap;
      if (idx === 0) cap = 'With <b>one</b> item every algorithm does about the same work. Big-O is about what happens as <b>n grows</b>. Press ▶ to double n again and again.';
      else if (n <= 8) cap = 'n = <b>' + n + '</b>. The curves are only starting to separate. Look at the <b>O(n²)</b> row: it already needs ' + fmt(n * n) + ' operations.';
      else cap = 'n = <b>' + fmt(n) + '</b>. O(n²) needs <b>' + fmt(n * n) + '</b> operations but O(log n) only <b>' + FNS[1].f(n) + '</b>. ' + (log ? 'On a log scale the gaps look small — read the numbers.' : 'On a true scale the slow bars squash the fast ones to a sliver.');
      return { caption: cap, items: items, line: n === 1 ? 0 : 1, stats: [['n', fmt(n)], ['n² ÷ n log n', (top / FNS[3].f(n)).toFixed(1) + '×']] };
    });
    return { frames: frames, view: VIEW, delay: 1500, code: ['linear_search(a, x):', '  for item in a: compare   # up to n', 'binary_search(a, x):', '  halve the range each step  # ~log2 n'] };
  }

  /* ======================================================= 2. BINARY SEARCH */
  function buildBinary(p) {
    var size = +p.size, rand = rng(7 + (+p.seed || 1) * 13), a = [], v = 3 + Math.floor(rand() * 3);
    for (var i = 0; i < size; i++) { a.push(v); v += 2 + Math.floor(rand() * 5); }
    var idx = Math.min(+p.target, size - 1), X = p.missing ? a[idx] + 1 : a[idx];
    var cw = Math.min(52, Math.floor(860 / size)), x0 = (900 - size * cw) / 2, cy = 150, ch = 56;
    function scene(lo, hi, mid, found, ptr, caption, line, steps) {
      var items = [txt('goal', 450, 52, 'Looking for  ' + X, { size: 24, weight: 700, color: C.amber })];
      for (var k = 0; k < size; k++) {
        var inWin = k >= lo && k <= hi, fill = C.panel, stroke = C.line, col = C.ink, op = 1;
        if (found === k) { fill = C.green; stroke = C.green; col = '#052e16'; }
        else if (k === mid) { fill = C.amber; stroke = C.amber; col = C.dark; }
        else if (!inWin) { fill = C.dim; col = C.mute; op = 0.42; }
        else stroke = C.blue;
        items.push(box('c' + k, x0 + k * cw + 2, cy, cw - 4, ch, { label: a[k], fill: fill, stroke: stroke, color: col, op: op, size: cw < 34 ? 12 : 15 }));
        items.push(txt('i' + k, x0 + k * cw + cw / 2, cy + ch + 14, k, { size: 11, color: C.mute }));
      }
      if (ptr) {
        var px = function (k) { return x0 + Math.max(0, Math.min(size - 1, k)) * cw + cw / 2; };
        items.push(txt('plo', px(lo), cy + ch + 40, '▲ lo', { size: 13, weight: 700, color: C.blue }));
        if (mid != null) items.push(txt('pmid', px(mid), cy + ch + 64, '▲ mid', { size: 13, weight: 700, color: C.amber }));
        items.push(txt('phi', px(hi), cy + ch + 88, '▲ hi', { size: 13, weight: 700, color: C.violet }));
      }
      var lin = idx + 1;
      return { caption: caption, items: items, line: line, stats: [['steps', steps], ['linear search would need', p.missing ? size : lin], ['worst case', Math.ceil(Math.log2(size + 1))]] };
    }
    var frames = [], lo = 0, hi = size - 1, steps = 0, foundAt = -1;
    frames.push(scene(0, size - 1, null, -1, false, 'A <b>sorted</b> list of ' + size + ' numbers. We want <b>' + X + '</b>' + (p.missing ? ' (which is <b>not</b> in the list)' : '') + '. Binary search keeps a window <code>[lo, hi]</code> that must contain the answer.', 0, 0));
    while (lo <= hi) {
      var mid = (lo + hi) >> 1; steps++;
      frames.push(scene(lo, hi, mid, -1, true, 'Look at the middle: <code>mid = ⌊(' + lo + ' + ' + hi + ') / 2⌋ = ' + mid + '</code>, and <code>a[' + mid + '] = ' + a[mid] + '</code>.', 2, steps));
      if (a[mid] === X) { foundAt = mid; frames.push(scene(lo, hi, mid, mid, true, '<span class="ok">Found it!</span> <code>a[' + mid + '] = ' + X + '</code> after only <b>' + steps + '</b> comparison' + (steps > 1 ? 's' : '') + '.', 3, steps)); break; }
      if (a[mid] < X) { frames.push(scene(mid + 1, hi, mid, -1, true, '<b>' + a[mid] + ' &lt; ' + X + '</b>, so ' + X + ' can only be to the right. Throw away the left half: <code>lo = mid + 1 = ' + (mid + 1) + '</code>.', 4, steps)); lo = mid + 1; }
      else { frames.push(scene(lo, mid - 1, mid, -1, true, '<b>' + a[mid] + ' &gt; ' + X + '</b>, so ' + X + ' can only be to the left. Throw away the right half: <code>hi = mid − 1 = ' + (mid - 1) + '</code>.', 5, steps)); hi = mid - 1; }
    }
    if (foundAt < 0) frames.push(scene(lo, hi, null, -1, false, '<span class="bad">The window is empty (lo &gt; hi).</span> ' + X + ' is not in the list. It took <b>' + steps + '</b> comparisons — still about log₂(n).', 6, steps));
    return { frames: frames, view: { w: 900, h: 330 }, delay: 1100, code: ['lo = 0, hi = n - 1', 'while lo <= hi:', '  mid = floor((lo + hi) / 2)', '  if a[mid] == x: return mid', '  if a[mid] < x: lo = mid + 1', '  else: hi = mid - 1', 'return not found'], meta: { foundAt: foundAt, expected: p.missing ? -1 : idx, a: a, steps: steps } };
  }

  /* ======================================================= 3. SORTING */
  var MARK = { cmp: C.amber, swap: C.coral, pivot: C.violet, min: C.teal, write: C.blue, key: C.teal, wall: C.teal };
  function buildSort(p) {
    var n = +p.size, rand = rng(11 + (+p.seed || 1) * 17), base = [];
    for (var i = 0; i < n; i++) base.push(Math.round(8 + i * (88 / (n - 1))));
    var data = p.order === 'sorted' ? base : p.order === 'reversed' ? base.slice().reverse() : p.order === 'nearly' ? (function () { var d = base.slice(); for (var k = 0; k < Math.max(1, Math.floor(n / 8)); k++) { var j = Math.floor(rand() * (n - 1)); var t = d[j]; d[j] = d[j + 1]; d[j + 1] = t; } return d; })() : shuffle(base, rand);
    var a = data.slice(), rec = [], comps = 0, moves = 0, sorted = {}, algo = p.algo;
    function snap(cap, marks, line, range) { rec.push({ arr: a.slice(), marks: marks || {}, sorted: Object.assign({}, sorted), comps: comps, moves: moves, cap: cap, line: line, range: range }); }
    function swap(i, j) { var t = a[i]; a[i] = a[j]; a[j] = t; moves++; }
    var code;
    snap('Here is the unsorted list. The bar height is the value. Let\'s sort it with <b>' + ({ bubble: 'bubble sort', insertion: 'insertion sort', selection: 'selection sort', quick: 'quicksort', merge: 'merge sort' })[algo] + '</b>.', {}, 0);
    if (algo === 'bubble') {
      code = ['repeat n-1 times:', '  for j in 0 .. n-2-i:', '    if a[j] > a[j+1]:', '      swap(a[j], a[j+1])', '  stop early if nothing swapped'];
      for (var pass = 0; pass < n - 1; pass++) {
        var swapped = false;
        for (var j = 0; j < n - 1 - pass; j++) {
          comps++; var mk = {}; mk[j] = 'cmp'; mk[j + 1] = 'cmp';
          snap('Compare <b>' + a[j] + '</b> and <b>' + a[j + 1] + '</b>.', mk, 2);
          if (a[j] > a[j + 1]) { var l = a[j], r = a[j + 1]; swap(j, j + 1); mk = {}; mk[j] = 'swap'; mk[j + 1] = 'swap'; snap(l + ' &gt; ' + r + ' — out of order, so <b>swap</b> them.', mk, 3); swapped = true; }
        }
        sorted[n - 1 - pass] = 1;
        if (!swapped) { for (var q = 0; q < n; q++) sorted[q] = 1; snap('A whole pass with <b>no swaps</b> — the list is sorted, so we can stop early.', {}, 4); break; }
        snap('The largest remaining value has “bubbled” to its final place (green).', {}, 4);
      }
    } else if (algo === 'insertion') {
      code = ['for i in 1 .. n-1:', '  j = i', '  while j > 0 and a[j-1] > a[j]:', '    swap(a[j-1], a[j]); j -= 1'];
      sorted[0] = 1;
      for (var i2 = 1; i2 < n; i2++) {
        var jj = i2, mk2 = {}; mk2[i2] = 'key';
        snap('Take <b>' + a[i2] + '</b> and slide it left into the sorted part (green).', mk2, 0);
        while (jj > 0) {
          comps++; mk2 = {}; mk2[jj - 1] = 'cmp'; mk2[jj] = 'cmp';
          if (a[jj - 1] > a[jj]) { var u = a[jj - 1], w = a[jj]; snap('Compare <b>' + u + '</b> with <b>' + w + '</b>.', mk2, 2); swap(jj - 1, jj); mk2 = {}; mk2[jj - 1] = 'swap'; mk2[jj] = 'swap'; snap(u + ' &gt; ' + w + ' — shift it right.', mk2, 3); jj--; }
          else { snap('<b>' + a[jj - 1] + '</b> ≤ <b>' + a[jj] + '</b> — it is already in the right place, stop.', mk2, 2); break; }
        }
        for (var s = 0; s <= i2; s++) sorted[s] = 1;
      }
    } else if (algo === 'selection') {
      code = ['for i in 0 .. n-2:', '  min = i', '  for j in i+1 .. n-1:', '    if a[j] < a[min]: min = j', '  swap(a[i], a[min])'];
      for (var i3 = 0; i3 < n - 1; i3++) {
        var mn = i3, mk3 = {}; mk3[mn] = 'min';
        snap('Find the smallest value in the unsorted part. Start with <b>' + a[mn] + '</b> as the minimum.', mk3, 1);
        for (var j3 = i3 + 1; j3 < n; j3++) {
          comps++; mk3 = {}; mk3[j3] = 'cmp'; mk3[mn] = 'min';
          var better = a[j3] < a[mn];
          snap('Is <b>' + a[j3] + '</b> smaller than the current minimum <b>' + a[mn] + '</b>? ' + (better ? '<b>Yes</b> — new minimum.' : 'No.'), mk3, 3);
          if (better) mn = j3;
        }
        if (mn !== i3) { swap(i3, mn); mk3 = {}; mk3[i3] = 'swap'; mk3[mn] = 'swap'; snap('Swap the minimum into position ' + i3 + '.', mk3, 4); }
        sorted[i3] = 1;
      }
      sorted[n - 1] = 1;
    } else if (algo === 'quick') {
      code = ['quicksort(l, r):', '  pivot = a[r]; i = l', '  for j in l .. r-1:', '    if a[j] < pivot: swap(a[i], a[j]); i += 1', '  swap(a[i], a[r])   # pivot is now final', '  quicksort(l, i-1); quicksort(i+1, r)'];
      var qs = function (l, r) {
        if (l > r) return;
        if (l === r) { sorted[l] = 1; return; }
        var piv = a[r], ii = l, mkq = {}; mkq[r] = 'pivot';
        snap('Pick the last item, <b>' + piv + '</b>, as the <b>pivot</b>. Everything smaller should end up left of it.', mkq, 1, [l, r]);
        for (var jq = l; jq < r; jq++) {
          comps++; mkq = {}; mkq[r] = 'pivot'; mkq[jq] = 'cmp'; mkq[ii] = 'wall';
          var lt = a[jq] < piv;
          snap('Is <b>' + a[jq] + '</b> &lt; pivot <b>' + piv + '</b>? ' + (lt ? '<b>Yes</b> — it belongs in the left group.' : 'No — leave it for the right group.'), mkq, 3, [l, r]);
          if (lt) { if (ii !== jq) { swap(ii, jq); mkq = {}; mkq[r] = 'pivot'; mkq[ii] = 'swap'; mkq[jq] = 'swap'; snap('Swap it to the front of the left group.', mkq, 3, [l, r]); } ii++; }
        }
        if (ii !== r) swap(ii, r);
        sorted[ii] = 1; mkq = {};
        snap('Put the pivot <b>' + piv + '</b> in its final place (position ' + ii + '). Now sort the two sides separately.', mkq, 4, [l, r]);
        qs(l, ii - 1); qs(ii + 1, r);
      };
      qs(0, n - 1);
    } else {
      code = ['merge_sort(l, r):', '  split in halves, sort each', 'merge(left, right):', '  while both have items:', '    take the smaller front item', '  copy what is left over'];
      var ms = function (l, r) {
        if (l >= r) return;
        var m = (l + r) >> 1; ms(l, m); ms(m + 1, r);
        var L = a.slice(l, m + 1), R = a.slice(m + 1, r + 1), i = 0, j = 0, k = l;
        snap('Merge the sorted halves <b>[' + l + '..' + m + ']</b> and <b>[' + (m + 1) + '..' + r + ']</b>.', {}, 2, [l, r]);
        while (i < L.length && j < R.length) {
          comps++; var mkm = {}; mkm[k] = 'cmp';
          var takeL = L[i] <= R[j], val = takeL ? L[i] : R[j];
          snap('Front of left = <b>' + L[i] + '</b>, front of right = <b>' + R[j] + '</b>. The smaller is <b>' + val + '</b>.', mkm, 4, [l, r]);
          a[k] = val; moves++; if (takeL) i++; else j++;
          mkm = {}; mkm[k] = 'write'; snap('Write <b>' + val + '</b> into position ' + k + '.', mkm, 4, [l, r]); k++;
        }
        while (i < L.length) { a[k] = L[i++]; moves++; var m1 = {}; m1[k] = 'write'; snap('Copy leftover <b>' + a[k] + '</b>.', m1, 5, [l, r]); k++; }
        while (j < R.length) { a[k] = R[j++]; moves++; var m2 = {}; m2[k] = 'write'; snap('Copy leftover <b>' + a[k] + '</b>.', m2, 5, [l, r]); k++; }
        if (l === 0 && r === n - 1) for (var z = 0; z < n; z++) sorted[z] = 1;
      };
      ms(0, n - 1);
    }
    for (var z2 = 0; z2 < n; z2++) sorted[z2] = 1;
    var ok = a.every(function (v, i) { return i === 0 || a[i - 1] <= v; });
    snap('<span class="ok">Sorted!</span> It took <b>' + comps + '</b> comparisons and <b>' + moves + '</b> ' + (algo === 'merge' ? 'writes' : 'swaps') + ' for n = ' + n + '. (n² / 2 would be ' + fmt(n * n / 2) + '; n·log₂n is about ' + fmt(n * Math.log2(n)) + '.)', {}, 0);
    var W = 820, gap = n > 20 ? 2 : 4, bw = (W - (n - 1) * gap) / n, baseY = 385, sc = 3.5;
    var frames = rec.map(function (f) {
      var items = [];
      if (f.range) items.push(box('rng', 40 + f.range[0] * (bw + gap) - 5, 36, (f.range[1] - f.range[0] + 1) * (bw + gap) - gap + 10, 360, { fill: 'rgba(90,162,255,.07)', stroke: 'rgba(90,162,255,.35)', sw: 1, r: 12 }));
      for (var i = 0; i < n; i++) {
        var h = f.arr[i] * sc, col = f.marks[i] ? MARK[f.marks[i]] : (f.sorted[i] ? C.green : C.slate);
        items.push(box('b' + i, 40 + i * (bw + gap), baseY - h, bw, h, { fill: col, stroke: 'none', sw: 0, r: 3 }));
        if (n <= 20) items.push(txt('v' + i, 40 + i * (bw + gap) + bw / 2, baseY - h - 11, f.arr[i], { size: 11, color: C.mute }));
      }
      return { caption: f.cap, items: items, line: f.line, stats: [['comparisons', f.comps], [algo === 'merge' ? 'writes' : 'swaps', f.moves], ['n', n]] };
    });
    return { frames: frames, view: VIEW, delay: 220, code: code, meta: { result: a.slice(), input: data, comps: comps, moves: moves, ok: ok } };
  }

  /* ======================================================= 4. STACK / QUEUE / BRACKETS */
  function buildStackQueue(p) {
    var mode = p.mode, frames = [], uid = 0, CAP = 8;
    function colorFor(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return PAL[h % PAL.length]; }
    if (mode === 'brackets') return buildBrackets(p);
    var ops = String(p.script || '').split(/[,;\n]+/).map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 16);
    var els = [], log = [], isStack = mode === 'stack';
    function scene(cap, line, extra, popped) {
      var items = [];
      if (isStack) {
        items.push(box('well', 330, 40, 160, CAP * 42 + 16, { fill: 'rgba(0,0,0,.18)', stroke: C.line, r: 12 }));
        items.push(txt('wl', 410, 410, 'STACK (last in, first out)', { size: 12, color: C.mute }));
        els.forEach(function (e, k) { items.push(box('e' + e.id, 338, 40 + 8 + (CAP - 1 - k) * 42, 144, 38, { label: e.v, fill: colorFor(e.v), stroke: 'none', color: C.dark, size: 16 })); });
        if (els.length) items.push(txt('top', 520, 40 + 8 + (CAP - els.length) * 42 + 19, '◀ top', { anchor: 'start', size: 15, weight: 700, color: C.amber }));
        else items.push(txt('empty', 410, 200, 'empty', { size: 16, color: C.mute }));
        if (popped) items.push(box('e' + popped.id, 560, 120, 100, 38, { label: popped.v, fill: C.coral, stroke: 'none', color: C.dark, size: 16 }), txt('outl', 610, 100, 'popped', { size: 12, color: C.coral, weight: 700 }));
      } else {
        items.push(box('well', 60, 170, 780, 100, { fill: 'rgba(0,0,0,.18)', stroke: C.line, r: 12 }));
        items.push(txt('wl', 450, 296, 'QUEUE (first in, first out)', { size: 12, color: C.mute }));
        els.forEach(function (e, k) { items.push(box('e' + e.id, 72 + k * 94, 188, 84, 64, { label: e.v, fill: colorFor(e.v), stroke: 'none', color: C.dark, size: 18 })); });
        if (els.length) { items.push(txt('front', 72 + 42, 160, '▼ front', { size: 14, weight: 700, color: C.amber })); items.push(txt('rear', 72 + (els.length - 1) * 94 + 42, 160, '▼ rear', { size: 14, weight: 700, color: C.teal })); }
        else items.push(txt('empty', 450, 220, 'empty', { size: 16, color: C.mute }));
        if (popped) items.push(box('e' + popped.id, 40, 80, 84, 50, { label: popped.v, fill: C.coral, stroke: 'none', color: C.dark, size: 16 }), txt('outl', 82, 64, 'left the queue', { size: 12, color: C.coral, weight: 700 }));
      }
      items.push(txt('lg', 30, isStack ? 330 : 340, 'Output so far:', { anchor: 'start', size: 13, color: C.mute }));
      log.forEach(function (v, k) { items.push(box('o' + k, 30 + k * 50, isStack ? 346 : 356, 44, 30, { label: v, fill: C.dim, stroke: C.line, size: 13 })); });
      frames.push({ caption: cap, items: items, line: line, stats: [['size', els.length], ['capacity', CAP], ['operations done', frames.length]] });
    }
    scene('An empty ' + (isStack ? '<b>stack</b>: you can only add or remove at the <b>top</b>.' : '<b>queue</b>: add at the <b>rear</b>, remove from the <b>front</b>.') + ' We will run <b>' + ops.length + '</b> operation' + (ops.length === 1 ? '' : 's') + '.', 0);
    ops.forEach(function (op) {
      var m = /^(push|enqueue|add)\s+(.+)$/i.exec(op), d = /^(pop|dequeue|remove|poll)$/i.exec(op);
      if (m) {
        var v = m[2].slice(0, 4);
        if (els.length >= CAP) { scene('<span class="bad">Overflow!</span> <code>' + esc(op) + '</code> — the structure is full (capacity ' + CAP + '), so nothing is added.', 1); return; }
        els.push({ id: ++uid, v: v });
        scene('<code>' + (isStack ? 'push' : 'enqueue') + '(' + esc(v) + ')</code> — ' + (isStack ? 'it goes on <b>top</b>.' : 'it joins the <b>rear</b>.'), 1);
      } else if (d) {
        if (!els.length) { scene('<span class="bad">Underflow!</span> <code>' + esc(op) + '</code> on an empty ' + (isStack ? 'stack' : 'queue') + ' — nothing to remove.', 2); return; }
        var e = isStack ? els.pop() : els.shift(); log.push(e.v);
        scene('<code>' + (isStack ? 'pop' : 'dequeue') + '()</code> returns <b>' + esc(e.v) + '</b> — ' + (isStack ? 'the <b>most recent</b> push comes out first (LIFO).' : 'the one that waited <b>longest</b> comes out first (FIFO).'), 2, e);
      } else scene('Skipping <code>' + esc(op) + '</code> — not a valid operation. Use <code>push X</code> and <code>pop</code> (or <code>enqueue X</code> / <code>dequeue</code>).', 0);
    });
    return { frames: frames, view: VIEW, delay: 1000, code: isStack ? ['stack = []', 'push(x):  stack.append(x)   # add on top', 'pop():    return stack.pop()  # take from top'] : ['queue = []', 'enqueue(x): queue.append(x)   # add at rear', 'dequeue():  return queue.pop(0)  # take from front'], meta: { out: log.slice(), left: els.map(function (e) { return e.v; }) } };
  }

  function buildBrackets(p) {
    var s = String(p.brackets || '').slice(0, 24), pairs = { ')': '(', ']': '[', '}': '{' }, openers = '([{', stack = [], frames = [], bad = -1, n = Math.max(s.length, 1);
    var cw = Math.min(60, Math.floor(820 / n)), x0 = (900 - n * cw) / 2;
    function scene(pos, cap, line, flag) {
      var items = [];
      for (var i = 0; i < s.length; i++) {
        var fill = C.panel, stroke = C.line, col = C.ink;
        if (i === pos) { fill = flag === 'bad' ? C.coral : flag === 'ok' ? C.green : C.amber; stroke = fill; col = C.dark; }
        else if (i < pos) { col = C.mute; }
        items.push(box('c' + i, x0 + i * cw + 2, 60, cw - 4, 46, { label: s[i], fill: fill, stroke: stroke, color: col, size: 18, op: i < pos ? 0.55 : 1 }));
      }
      if (pos >= 0 && pos < s.length) items.push(txt('ptr', x0 + pos * cw + cw / 2, 128, '▲ reading', { size: 13, weight: 700, color: C.amber }));
      items.push(box('well', 360, 140, 180, 290, { fill: 'rgba(0,0,0,.18)', stroke: C.line, r: 12 }));
      items.push(txt('wl', 560, 300, 'STACK of unmatched openers', { anchor: 'start', size: 12, color: C.mute }));
      stack.forEach(function (e, k) { items.push(box('s' + e.i, 370, 146 + (7 - k) * 35, 160, 31, { label: e.ch, fill: C.violet, stroke: 'none', color: C.dark, size: 17 })); });
      frames.push({ caption: cap, items: items, line: line, stats: [['read', Math.max(0, Math.min(pos + 1, s.length)) + ' / ' + s.length], ['stack depth', stack.length]] });
    }
    scene(-1, 'Does every opening bracket have a matching closing one, in the right order? A <b>stack</b> answers this: push each opener, and when a closer arrives it must match the <b>top</b>.', 0);
    for (var i = 0; i < s.length && bad < 0; i++) {
      var ch = s[i];
      if (openers.indexOf(ch) >= 0) { stack.push({ ch: ch, i: i }); scene(i, '<b>' + esc(ch) + '</b> is an opener — <b>push</b> it.', 2); }
      else if (pairs[ch]) {
        var top = stack.length ? stack[stack.length - 1] : null;
        if (top && top.ch === pairs[ch]) { scene(i, '<b>' + esc(ch) + '</b> closes — the top is <b>' + esc(top.ch) + '</b>. They match, so <b>pop</b>.', 3, 'ok'); stack.pop(); }
        else { bad = i; scene(i, '<span class="bad">Mismatch.</span> <b>' + esc(ch) + '</b> needs a <b>' + esc(pairs[ch]) + '</b> on top, but the stack ' + (top ? 'has <b>' + esc(top.ch) + '</b>' : 'is <b>empty</b>') + '. Not balanced.', 4, 'bad'); }
      } else scene(i, '<b>' + esc(ch) + '</b> is not a bracket — ignore it.', 1);
    }
    if (bad < 0) {
      if (!stack.length) scene(s.length, '<span class="ok">Balanced!</span> The whole string was read and the stack ended <b>empty</b>.', 5);
      else scene(s.length, '<span class="bad">Not balanced.</span> The string ended but <b>' + stack.length + '</b> opener' + (stack.length > 1 ? 's are' : ' is') + ' still waiting for a closer.', 5);
    }
    return { frames: frames, view: VIEW, delay: 1000, code: ['stack = []', 'for ch in text:', '  if ch is an opener: push(ch)', '  elif ch is a closer:', '    if stack empty or top != match(ch): return False', 'return stack is empty'], meta: { balanced: bad < 0 && stack.length === 0 } };
  }

  /* ======================================================= 5. GRAPH SEARCH (BFS / DFS) */
  var NODES = { A: [110, 90], B: [250, 60], C: [250, 190], D: [110, 260], E: [410, 110], F: [410, 270], G: [570, 60], H: [570, 200], I: [730, 120], J: [730, 280] };
  var EDGES = [['A', 'B'], ['A', 'C'], ['A', 'D'], ['B', 'E'], ['C', 'F'], ['D', 'F'], ['E', 'G'], ['E', 'H'], ['F', 'H'], ['G', 'I'], ['H', 'I'], ['H', 'J']];
  function neighbours(v) { var r = []; EDGES.forEach(function (e) { if (e[0] === v) r.push(e[1]); else if (e[1] === v) r.push(e[0]); }); return r.sort(); }
  function buildGraph(p) {
    var bfs = p.algo === 'bfs', start = p.start, frames = [], state = {}, order = [], parent = {}, tree = {}, ds = [], cur = null;
    Object.keys(NODES).forEach(function (k) { state[k] = 'new'; });
    function scene(cap, line, exploring) {
      var items = [];
      EDGES.forEach(function (e, k) {
        var key = e[0] + e[1], isTree = tree[key] || tree[e[1] + e[0]], hot = exploring && ((exploring[0] === e[0] && exploring[1] === e[1]) || (exploring[0] === e[1] && exploring[1] === e[0]));
        items.push(seg('e' + k, NODES[e[0]][0], NODES[e[0]][1], NODES[e[1]][0], NODES[e[1]][1], { color: hot ? C.amber : isTree ? C.green : C.line, w: hot || isTree ? 4 : 2 }));
      });
      Object.keys(NODES).forEach(function (k) {
        var st = state[k], fill = C.panel, stroke = C.line, col = C.ink;
        if (k === cur) { fill = C.coral; stroke = C.coral; col = C.dark; }
        else if (st === 'done') { fill = C.teal; stroke = C.teal; col = C.dark; }
        else if (st === 'front') { fill = C.amber; stroke = C.amber; col = C.dark; }
        items.push(circ('n' + k, NODES[k][0], NODES[k][1], 24, { label: k, fill: fill, stroke: stroke, color: col, size: 17 }));
      });
      items.push(box('dsb', 40, 340, 820, 84, { fill: 'rgba(0,0,0,.18)', stroke: C.line, r: 12 }));
      items.push(txt('dsl', 56, 358, bfs ? 'QUEUE  (front → back)' : 'STACK  (top is the left end)', { anchor: 'start', size: 12, color: C.mute }));
      ds.forEach(function (v, k) { items.push(box('d' + k + v, 56 + k * 46, 372, 38, 38, { label: v, fill: C.amber, stroke: 'none', color: C.dark, size: 16 })); });
      if (!ds.length) items.push(txt('dse', 450, 392, 'empty', { size: 14, color: C.mute }));
      frames.push({ caption: cap, items: items, line: line, stats: [['visited', order.length + ' / 10'], [bfs ? 'queue size' : 'stack size', ds.length], ['order', order.join(' ') || '–']] });
    }
    scene('A graph of 10 nodes. We will explore it from <b>' + start + '</b> using <b>' + (bfs ? 'breadth-first search (BFS) with a queue' : 'depth-first search (DFS) with a stack') + '</b>. ' + (bfs ? 'BFS explores level by level.' : 'DFS dives as deep as it can before backing up.'), 0);
    state[start] = 'front'; ds.push(start); parent[start] = null;
    scene('Put the start node <b>' + start + '</b> into the ' + (bfs ? 'queue' : 'stack') + '.', 1);
    var entries = [{ v: start, from: null }];
    while (ds.length) {
      var item;
      if (bfs) { var v = ds.shift(); item = { v: v, from: parent[v] }; }
      else { item = entries.pop(); ds.shift(); }
      var u = item.v;
      if (!bfs && state[u] === 'done') { cur = null; scene('<b>' + u + '</b> was already visited — skip it.', 3); continue; }
      cur = u; state[u] = 'done'; order.push(u);
      if (item.from) tree[item.from + u] = 1;
      scene((bfs ? 'Take <b>' + u + '</b> from the front of the queue' : 'Pop <b>' + u + '</b> from the top of the stack') + ' and <b>visit</b> it' + (item.from ? ' (reached from ' + item.from + ')' : '') + '.', 3);
      var nb = neighbours(u), added = [];
      nb.forEach(function (w) {
        if (bfs) { if (state[w] === 'new') { state[w] = 'front'; parent[w] = u; ds.push(w); added.push(w); scene('Neighbour <b>' + w + '</b> is new — add it to the back of the queue.', 5, [u, w]); } }
        else if (state[w] !== 'done') { added.push(w); }
      });
      if (!bfs && added.length) {
        added.slice().reverse().forEach(function (w) { entries.push({ v: w, from: u }); });
        ds = entries.map(function (e) { return e.v; }).reverse(); added.forEach(function (w) { if (state[w] === 'new') state[w] = 'front'; });
        scene('Push the unvisited neighbours <b>' + added.join(', ') + '</b>. The <b>last</b> pushed is on top, so the first neighbour is explored next.', 5, [u, added[0]]);
      }
      if (bfs && !added.length) scene('<b>' + u + '</b> has no new neighbours.', 5);
      cur = null;
    }
    scene('<span class="ok">Done.</span> Visit order: <b>' + order.join(' → ') + '</b>. ' + (bfs ? 'Notice nodes are visited in order of distance from ' + start + ' — BFS finds the <b>fewest-hops</b> path.' : 'Notice how DFS went deep first — it does <b>not</b> find shortest paths.'), 0);
    return { frames: frames, view: VIEW, delay: 1000, code: bfs ? ['queue = [start]; mark start', 'while queue not empty:', '  v = queue.pop_front()', '  visit(v)', '  for w in neighbours(v):', '    if w is new: mark it; queue.push_back(w)'] : ['stack = [start]', 'while stack not empty:', '  v = stack.pop()', '  if v visited: continue', '  visit(v)', '  for w in neighbours(v): stack.push(w)'], meta: { order: order } };
  }

  /* ======================================================= 6. HASH TABLE */
  function hashKey(key, m) { var v = 0, trace = []; for (var i = 0; i < key.length; i++) { v = (v * 31 + key.charCodeAt(i)) % m; trace.push([key[i], key.charCodeAt(i), v]); } return { v: v, trace: trace }; }
  function buildHash(p) {
    var m = +p.size, keys = [], seen = {};
    words(p.keys, 14).forEach(function (k) { k = k.slice(0, 9); if (!seen[k]) { seen[k] = 1; keys.push(k); } });
    var table = []; for (var i = 0; i < m; i++) table.push([]);
    var frames = [], collisions = 0, count = 0, rowH = m <= 9 ? 38 : 31, hot = -1, hl = null, tr = null, uid = 0, ids = [];
    for (i = 0; i < m; i++) ids.push([]);
    function scene(cap, line, found) {
      var items = [], longest = Math.max.apply(null, table.map(function (b) { return b.length; }));
      for (var r = 0; r < m; r++) {
        var y = 14 + r * rowH, on = r === hot;
        items.push(box('r' + r, 24, y, 36, rowH - 6, { label: r, fill: on ? C.amber : C.dim, stroke: on ? C.amber : C.line, color: on ? C.dark : C.mute, size: 14 }));
        table[r].forEach(function (k, c) {
          var isHit = found && found.r === r && found.c === c, scanning = hl && hl.r === r && hl.c === c;
          items.push(box('k' + ids[r][c], 82 + c * 104, y, 92, rowH - 6, { label: k, fill: isHit ? C.green : scanning ? C.amber : C.panel, stroke: isHit ? C.green : scanning ? C.amber : C.blue, color: isHit || scanning ? C.dark : C.ink, size: 14 }));
          if (c === 0) items.push(seg('a' + ids[r][c], 60, y + (rowH - 6) / 2, 82, y + (rowH - 6) / 2, { color: C.line, w: 2 }));
          else items.push(seg('a' + ids[r][c], 82 + (c - 1) * 104 + 92, y + (rowH - 6) / 2, 82 + c * 104, y + (rowH - 6) / 2, { color: C.line, w: 2, arrow: true }));
        });
      }
      if (tr) {
        items.push(txt('th', 640, 24, 'hash("' + tr.key + '") step by step', { size: 13, color: C.mute, weight: 700 }));
        tr.trace.slice(0, 9).forEach(function (t, k) { items.push(txt('t' + k, 640, 52 + k * 24, t[0] + ' (' + t[1] + ')  →  h = ' + t[2], { size: 13, color: k === tr.trace.length - 1 ? C.amber : C.ink, weight: k === tr.trace.length - 1 ? 700 : 500, anchor: 'middle' })); });
        if (tr.trace.length > 9) items.push(txt('tm', 640, 52 + 9 * 24, '… (' + (tr.trace.length - 9) + ' more letters)', { size: 12, color: C.mute }));
      }
      items.push(txt('fx', 640, 330, 'h = (h × 31 + code) mod ' + m, { size: 12, color: C.mute }));
      frames.push({ caption: cap, items: items, line: line, stats: [['keys', count], ['load factor', (count / m).toFixed(2)], ['collisions', collisions], ['longest chain', longest]] });
    }
    scene('A hash table with <b>' + m + '</b> buckets (rows). A <b>hash function</b> turns each key into a bucket number so we can jump straight to it. Press ▶ to insert ' + keys.length + ' keys.', 0);
    keys.forEach(function (k) {
      var H = hashKey(k, m); tr = { key: k, trace: H.trace }; hot = H.v;
      scene('Hash <b>"' + esc(k) + '"</b>: mix its letters together and take the remainder → bucket <b>' + H.v + '</b>.', 1);
      var coll = table[H.v].length > 0; if (coll) collisions++;
      table[H.v].push(k); ids[H.v].push(++uid); count++;
      scene(coll ? '<span class="bad">Collision!</span> Bucket ' + H.v + ' already holds <b>' + esc(table[H.v][0]) + '</b>. We <b>chain</b> the new key after it — nothing is lost, but lookups in this bucket get slower.' : '<b>"' + esc(k) + '"</b> goes into the empty bucket ' + H.v + '. One step to store it.', 2);
    });
    var target = words(p.find, 1)[0];
    if (target) {
      target = target.slice(0, 9); var H2 = hashKey(target, m); tr = { key: target, trace: H2.trace }; hot = H2.v; hl = null;
      scene('<b>Lookup:</b> where is <b>"' + esc(target) + '"</b>? Hash it again — same answer: bucket <b>' + H2.v + '</b>. We only need to look in that one bucket.', 3);
      var chain = table[H2.v], hit = -1;
      for (var c = 0; c < chain.length; c++) {
        hl = { r: H2.v, c: c }; var eq = chain[c] === target;
        scene('Compare with <b>' + esc(chain[c]) + '</b> … ' + (eq ? '<span class="ok">match!</span>' : 'no match.'), 4, eq ? { r: H2.v, c: c } : null);
        if (eq) { hit = c; break; }
      }
      hl = null;
      if (!chain.length) scene('Bucket ' + H2.v + ' is empty, so <b>"' + esc(target) + '"</b> is <span class="bad">not in the table</span> — found out in a single step.', 4);
      else if (hit < 0) scene('End of the chain: <b>"' + esc(target) + '"</b> is <span class="bad">not in the table</span>. We checked ' + chain.length + ' item' + (chain.length > 1 ? 's' : '') + ', not all ' + count + '.', 4);
      else scene('<span class="ok">Found</span> after checking ' + (hit + 1) + ' of ' + count + ' stored keys — that is the power of hashing.', 4, { r: H2.v, c: hit });
    }
    return { frames: frames, view: { w: 900, h: Math.max(440, 14 + m * rowH + 10) }, delay: 1000, code: ['index = hash(key) mod m', 'insert: bucket[index].append(key)', 'lookup: scan only bucket[index]', '        compare keys one by one'], meta: { table: table, collisions: collisions } };
  }

  /* ======================================================= 7. LOAD BALANCER */
  function buildLB(p) {
    var S = +p.servers, N = +p.requests, rand = rng(5 + (+p.seed || 1) * 31), strat = p.strategy, names = 'ABCDE'.split('').slice(0, S);
    var active = names.map(function () { return []; }), served = names.map(function () { return 0; }), peak = names.map(function () { return 0; }), rr = 0, frames = [];
    var boxH = 70, gap = 8, y0 = (440 - (S * (boxH + gap) - gap)) / 2;
    function sy(k) { return y0 + k * (boxH + gap); }
    function scene(cap, req, target, newId, line) {
      var items = [];
      items.push(box('cl', 30, 190, 150, 60, { label: req ? 'Client ' + req.client : 'Clients', sub: req ? 'request #' + req.id : '', fill: C.panel, stroke: C.line, size: 15 }));
      items.push(box('lb', 330, 190, 130, 60, { label: 'Load balancer', sub: { rr: 'round robin', least: 'least connections', random: 'random', hash: 'IP hash' }[strat], fill: C.panel2 || C.dim, stroke: C.amber, size: 14 }));
      items.push(seg('l0', 180, 220, 330, 220, { color: req ? C.amber : C.line, w: 3, arrow: !!req }));
      names.forEach(function (nm, k) {
        var hotS = target === k;
        items.push(seg('ls' + k, 460, 220, 610, sy(k) + boxH / 2, { color: hotS ? C.amber : C.line, w: hotS ? 4 : 2, arrow: hotS }));
        var slow = p.slow && k === 0;
        items.push(box('s' + k, 610, sy(k), 270, boxH, { label: 'Server ' + nm + (slow ? '  (slow ×3)' : ''), fill: C.panel, stroke: hotS ? C.amber : slow ? C.coral : C.line, size: 14, sw: hotS ? 2.5 : 1.5 }));
        items.push(txt('sc' + k, 868, sy(k) + 16, 'served ' + served[k], { anchor: 'end', size: 12, color: C.mute }));
        active[k].slice(0, 11).forEach(function (r, j) { items.push(circ('r' + r.id, 630 + j * 21, sy(k) + 50, 8, { fill: r.id === newId ? C.teal : C.amber, stroke: 'none', r: r.id === newId ? 9 : 8 })); });
        if (active[k].length > 11) items.push(txt('ov' + k, 868, sy(k) + 52, '+' + (active[k].length - 11), { anchor: 'end', size: 13, color: C.coral, weight: 700 }));
        items.push(txt('ac' + k, 630, sy(k) + 30, active[k].length + ' active', { anchor: 'start', size: 12, color: active[k].length >= 6 ? C.coral : C.mute, weight: active[k].length >= 6 ? 700 : 500 }));
      });
      frames.push({ caption: cap, items: items, line: line, stats: [['requests', served.reduce(function (a, b) { return a + b; }, 0) + ' / ' + N], ['peak load', peak.map(function (v, k) { return names[k] + ':' + v; }).join('  ')]] });
    }
    scene('Requests arrive from clients. The <b>load balancer</b> must pick one of <b>' + S + '</b> servers for each (strategy: <b>' + ({ rr: 'round robin', least: 'least connections', random: 'random', hash: 'IP hash' })[strat] + '</b>).' + (p.slow ? ' <b>Server A is 3× slower</b>, so its requests stay active 3× longer.' : '') + ' Dots are requests currently being served.', null, null, null, 0);
    for (var t = 0; t < N; t++) {
      active.forEach(function (a, k) { active[k] = a.filter(function (r) { return r.end > t; }); });
      var client = 'c' + (1 + Math.floor(rand() * 6)), base = 3 + Math.floor(rand() * 5), pick, why;
      var loads = active.map(function (a) { return a.length; });
      if (strat === 'rr') { pick = rr % S; rr++; why = 'Round robin: request #' + (t + 1) + ' → next server in turn → <b>' + names[pick] + '</b>.'; }
      else if (strat === 'least') { pick = loads.indexOf(Math.min.apply(null, loads)); why = 'Least connections: active = [' + loads.join(', ') + '] → fewest is <b>' + names[pick] + '</b>.'; }
      else if (strat === 'random') { pick = Math.floor(rand() * S); why = 'Random: rolled the dice → <b>' + names[pick] + '</b> (active = [' + loads.join(', ') + ']).'; }
      else { var h = 0; for (var q = 0; q < client.length; q++) h = (h * 31 + client.charCodeAt(q)) >>> 0; pick = h % S; why = 'IP hash: hash(' + client + ') mod ' + S + ' = ' + pick + ' → <b>' + names[pick] + '</b>. The same client always lands on the same server.'; }
      var dur = base * (p.slow && pick === 0 ? 3 : 1);
      active[pick].push({ id: t + 1, end: t + dur }); served[pick]++;
      peak[pick] = Math.max(peak[pick], active[pick].length);
      scene('<b>t = ' + t + '.</b> ' + why + ' It will take ' + dur + ' ticks.', { id: t + 1, client: client }, pick, t + 1, 1);
    }
    var mx = Math.max.apply(null, peak), tot = served.reduce(function (a, b) { return a + b; }, 0);
    scene('<span class="ok">Finished.</span> Peak simultaneous load per server: <b>' + peak.map(function (v, k) { return names[k] + '=' + v; }).join(', ') + '</b>. ' + (mx >= 2 * Math.max(1, Math.min.apply(null, peak)) ? 'The load is <b>uneven</b> — one server worked far harder than another.' : 'The load is fairly <b>even</b>.') + (p.slow && strat === 'rr' ? ' Round robin ignores speed, so slow server A piled up requests. Try <b>least connections</b>.' : ''), null, null, null, 0);
    return { frames: frames, view: VIEW, delay: 1100, code: ['on each request:', '  round robin : i = (i + 1) mod S', '  least conn. : pick fewest active', '  random      : pick any server', '  ip hash     : hash(client) mod S', 'forward the request to it'], meta: { peak: peak, served: served, total: tot } };
  }

  /* ======================================================= 8. CACHE (FIFO / LRU / LFU) */
  function simCache(policy, stream, cap) {
    var cache = [], steps = [], hits = 0, tick = 0;
    stream.forEach(function (k) {
      tick++;
      var e = cache.filter(function (x) { return x.k === k; })[0], hit = !!e, evicted = null;
      if (hit) { hits++; e.f++; e.last = tick; }
      else {
        if (cache.length >= cap) {
          var victim;
          if (policy === 'fifo') victim = cache.slice().sort(function (a, b) { return a.born - b.born; })[0];
          else if (policy === 'lru') victim = cache.slice().sort(function (a, b) { return a.last - b.last; })[0];
          else victim = cache.slice().sort(function (a, b) { return a.f - b.f || a.last - b.last; })[0];
          evicted = victim.k; cache = cache.filter(function (x) { return x !== victim; });
        }
        cache.push({ k: k, f: 1, last: tick, born: tick });
      }
      var order = cache.slice().sort(function (a, b) { return policy === 'fifo' ? a.born - b.born : policy === 'lru' ? a.last - b.last : (a.f - b.f || a.last - b.last); });
      steps.push({ k: k, hit: hit, evicted: evicted, state: order.map(function (x) { return { k: x.k, f: x.f }; }), hits: hits });
    });
    return { steps: steps, hits: hits, rate: stream.length ? hits / stream.length : 0 };
  }
  function buildCache(p) {
    var cap = +p.cap, policy = p.policy, stream = words(p.stream, 24).map(function (s) { return s.toUpperCase().slice(0, 3); });
    var sim = simCache(policy, stream, cap), frames = [], PN = { fifo: 'FIFO', lru: 'LRU', lfu: 'LFU' };
    var cw = Math.min(36, Math.floor(860 / Math.max(stream.length, 1))), x0 = (900 - stream.length * cw) / 2;
    var RULE = { fifo: 'evict the entry that has been in the cache the <b>longest</b>', lru: 'evict the entry that was <b>used least recently</b>', lfu: 'evict the entry used the <b>fewest times</b> (ties → least recent)' };
    function scene(idx, cap2, line, ev, summary) {
      var items = [], st = idx >= 0 ? sim.steps[idx] : null;
      stream.forEach(function (k, i) {
        var fill = C.panel, stroke = C.line, col = C.ink;
        if (i < idx) { var s = sim.steps[i]; fill = s.hit ? 'rgba(74,222,128,.25)' : 'rgba(255,107,107,.25)'; stroke = s.hit ? C.green : C.coral; }
        if (i === idx) { var h = st.hit; fill = h ? C.green : C.coral; stroke = fill; col = C.dark; }
        items.push(box('q' + i, x0 + i * cw + 1, 50, cw - 2, 38, { label: k, fill: fill, stroke: stroke, color: col, size: cw < 28 ? 11 : 14 }));
      });
      items.push(txt('ql', 30, 30, 'Requests, in order', { anchor: 'start', size: 12, color: C.mute }));
      var sx = 450 - (cap * 110) / 2;
      items.push(txt('cl', 450, 150, PN[policy] + ' cache — ' + cap + ' slot' + (cap > 1 ? 's' : ''), { size: 13, color: C.mute, weight: 700 }));
      for (var s2 = 0; s2 < cap; s2++) items.push(box('slot' + s2, sx + s2 * 110, 170, 100, 84, { fill: 'rgba(0,0,0,.18)', stroke: C.line, dash: '5 4', r: 12, sw: 1.2 }));
      if (st) st.state.forEach(function (e, k) { var isNew = e.k === st.k; items.push(box('e' + e.k, sx + k * 110, 170, 100, 84, { label: e.k, sub: policy === 'lfu' ? 'used ' + e.f + '×' : '', fill: isNew ? (st.hit ? C.green : C.coral) : C.panel2 || C.dim, stroke: isNew ? (st.hit ? C.green : C.coral) : C.blue, color: isNew ? C.dark : C.ink, subColor: isNew ? C.dark : C.mute, size: 22 })); });
      if (st && st.state.length) items.push(txt('nx', sx + 50, 276, '▲ evicted next', { size: 12, color: C.amber, weight: 700 }));
      if (ev) items.push(box('ev', 410, 318, 80, 50, { label: ev, fill: C.coral, stroke: 'none', color: C.dark, size: 18, op: 0.9 }), txt('evl', 450, 384, 'evicted', { size: 12, color: C.coral, weight: 700 }));
      if (summary) {
        var all = ['fifo', 'lru', 'lfu'].map(function (q) { return { q: q, r: simCache(q, stream, cap).rate }; });
        all.forEach(function (a, k) {
          items.push(txt('sn' + k, 140, 330 + k * 28, PN[a.q], { anchor: 'end', size: 14, weight: 700, color: a.q === policy ? C.amber : C.mute }));
          items.push(box('sb' + k, 156, 318 + k * 28, Math.max(3, a.r * 500), 20, { fill: a.q === policy ? C.amber : C.slate, stroke: 'none', r: 5 }));
          items.push(txt('sv' + k, 166 + Math.max(3, a.r * 500), 328 + k * 28, Math.round(a.r * 100) + '%', { anchor: 'start', size: 13, color: C.ink, weight: 600 }));
        });
      }
      frames.push({ caption: cap2, items: items, line: line, stats: [['hits', st ? st.hits : 0], ['misses', st ? idx + 1 - st.hits : 0], ['hit rate', st ? Math.round(100 * st.hits / (idx + 1)) + '%' : '–']] });
    }
    scene(-1, 'A cache is small and fast; the data behind it is big and slow. When the cache is full we must <b>evict</b> something. <b>' + PN[policy] + '</b> says: ' + RULE[policy] + '. Requests arrive left to right.', 0);
    sim.steps.forEach(function (s, i) {
      var cap2 = '<b>' + s.k + '</b> requested → ' + (s.hit ? '<span class="ok">HIT</span> — already in the cache (fast).' : '<span class="bad">MISS</span> — fetch it from the slow store' + (s.evicted ? ' and evict <b>' + s.evicted + '</b> because the cache is full.' : ' and keep a copy (a free slot was available).'));
      scene(i, cap2, s.hit ? 1 : 2, s.evicted, false);
    });
    scene(sim.steps.length - 1, '<span class="ok">Done:</span> hit rate with ' + PN[policy] + ' = <b>' + Math.round(sim.rate * 100) + '%</b>. The bars show how the three policies fare on <b>this exact stream</b> — change the stream or size and watch the winner change.', 0, null, true);
    return { frames: frames, view: VIEW, delay: 1000, code: ['on request(k):', '  if k in cache: HIT, update bookkeeping', '  else: MISS', '    if cache is full: evict one entry', '    load k into the cache'], meta: { fifo: simCache('fifo', stream, cap), lru: simCache('lru', stream, cap), lfu: simCache('lfu', stream, cap) } };
  }

  /* ======================================================= 9. CONSISTENT HASHING */
  function fnv(str) { var h = 0x811c9dc5; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0; }  /* FNV-1a + murmur3 finaliser so similar names spread out */
  function ringOwner(ring, hv) { for (var i = 0; i < ring.length; i++) if (ring[i].pos >= hv) return ring[i].node; return ring[0].node; }
  function makeRing(nodes, vn) { var r = []; for (var n = 0; n < nodes; n++) for (var v = 0; v < vn; v++) r.push({ node: n, pos: fnv('S' + (n + 1) + '#' + v) }); return r.sort(function (a, b) { return a.pos - b.pos; }); }
  function buildRing(p) {
    var N = +p.nodes, K = +p.keys, V = +p.vnodes, frames = [], R = 150, cx = 300, cy = 225;
    var keys = []; for (var i = 0; i < K; i++) keys.push({ name: 'key' + (i + 1), h: fnv('key' + (i + 1)) });
    var ringA = makeRing(N, V), ringB = makeRing(N + 1, V);
    var ownA = keys.map(function (k) { return ringOwner(ringA, k.h); }), ownB = keys.map(function (k) { return ringOwner(ringB, k.h); });
    var movedC = 0, movedM = 0; keys.forEach(function (k, i) { if (ownA[i] !== ownB[i]) movedC++; if (k.h % N !== k.h % (N + 1)) movedM++; });
    function pos(h, rad) { var ang = h / 4294967296 * Math.PI * 2 - Math.PI / 2; return [cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad]; }
    function scene(cap, o) {
      var items = [circ('ring', cx, cy, R, { fill: 'none', stroke: C.line, sw: 2, label: '' }), txt('r0', cx, cy - R - 14, '0', { size: 11, color: C.mute }), txt('rc', cx, cy - 6, 'hash ring', { size: 14, color: C.mute, weight: 700 }), txt('rc2', cx, cy + 14, '0 … 2³²−1', { size: 11, color: C.mute })];
      o.ring.forEach(function (e, k) { var q = pos(e.pos, R); items.push(circ('v' + k + '_' + e.node, q[0], q[1], V > 1 ? 8 : 13, { fill: PAL[e.node % PAL.length], stroke: '#0c1320', sw: 2, label: V > 1 ? '' : 'S' + (e.node + 1), color: C.dark, size: 11 })); if (V > 1 && e.pos === ringFirst(o.ring, e.node)) { var l = pos(e.pos, R + 26); items.push(txt('vl' + e.node, l[0], l[1], 'S' + (e.node + 1), { size: 13, weight: 700, color: PAL[e.node % PAL.length] })); } });
      if (o.keys) keys.forEach(function (k, i) {
        var q = pos(k.h, R + (V > 1 ? 0 : 0)), own = o.owner ? o.owner[i] : -1, moved = o.moved && ownA[i] !== ownB[i];
        items.push(circ('k' + i, q[0], q[1], moved ? 6.5 : 4.5, { fill: own >= 0 ? PAL[own % PAL.length] : C.mute, stroke: moved ? '#fff' : 'none', sw: moved ? 2 : 0, label: '' }));
      });
      var cnt = []; for (var n = 0; n < (o.nodes || N); n++) cnt.push(0);
      if (o.owner) o.owner.forEach(function (x) { cnt[x]++; });
      if (o.dist) {
        items.push(txt('dh', 700, 70, 'keys per server', { size: 13, color: C.mute, weight: 700 }));
        cnt.forEach(function (c, n) { items.push(txt('dn' + n, 620, 108 + n * 36, 'S' + (n + 1), { anchor: 'end', size: 14, weight: 700, color: PAL[n % PAL.length] })); items.push(box('db' + n, 632, 94 + n * 36, Math.max(3, c / Math.max(1, K) * 230), 24, { fill: PAL[n % PAL.length], stroke: 'none', r: 5 })); items.push(txt('dv' + n, 640 + Math.max(3, c / Math.max(1, K) * 230), 106 + n * 36, c, { anchor: 'start', size: 13, color: C.ink })); });
      }
      if (o.compare) {
        items.push(txt('ch', 700, 70, 'keys that had to move', { size: 13, color: C.mute, weight: 700 }));
        items.push(txt('cn1', 620, 112, 'ring', { anchor: 'end', size: 14, weight: 700, color: C.teal })); items.push(box('cb1', 632, 98, Math.max(3, movedC / K * 230), 26, { fill: C.teal, stroke: 'none', r: 5 })); items.push(txt('cv1', 640 + Math.max(3, movedC / K * 230), 111, movedC + ' (' + Math.round(100 * movedC / K) + '%)', { anchor: 'start', size: 13, color: C.ink }));
        items.push(txt('cn2', 620, 156, 'hash mod N', { anchor: 'end', size: 14, weight: 700, color: C.coral })); items.push(box('cb2', 632, 142, Math.max(3, movedM / K * 230), 26, { fill: C.coral, stroke: 'none', r: 5 })); items.push(txt('cv2', 640 + Math.max(3, movedM / K * 230), 155, movedM + ' (' + Math.round(100 * movedM / K) + '%)', { anchor: 'start', size: 13, color: C.ink }));
      }
      frames.push({ caption: cap, items: items, line: o.line, stats: [['servers', o.nodes || N], ['keys', o.keys ? K : 0], ['virtual nodes / server', V]] });
    }
    function ringFirst(ring, node) { for (var i = 0; i < ring.length; i++) if (ring[i].node === node) return ring[i].pos; return -1; }
    scene('Servers and keys are both hashed onto the <b>same circle</b>. Each of the <b>' + N + '</b> servers gets a position from the hash of its name' + (V > 1 ? ' (<b>' + V + ' virtual nodes</b> each, to even things out)' : '') + '.', { ring: ringA, nodes: N, line: 0 });
    scene('Now hash the <b>' + K + '</b> keys (grey dots) onto the same ring.', { ring: ringA, nodes: N, keys: true, line: 1 });
    scene('Each key walks <b>clockwise</b> to the first server it meets and belongs to that server (dot colour). With ' + (V > 1 ? 'virtual nodes' : 'few servers') + ' the split is ' + (V > 1 ? 'usually fairer' : 'often <b>uneven</b> — try more virtual nodes') + '.', { ring: ringA, nodes: N, keys: true, owner: ownA, dist: true, line: 2 });
    scene('<b>Add server S' + (N + 1) + '.</b> It takes its own spot(s) on the ring…', { ring: ringB, nodes: N + 1, keys: true, owner: ownA, line: 3 });
    scene('…and only the keys <b>between the new server and the one before it</b> change owner (white outline): <b>' + movedC + ' of ' + K + '</b>. All other keys stay exactly where they were.', { ring: ringB, nodes: N + 1, keys: true, owner: ownB, moved: true, dist: true, line: 4 });
    scene('Compare with the naive rule <code>hash(key) mod N</code>: going from ' + N + ' to ' + (N + 1) + ' servers would move <b>' + movedM + ' of ' + K + '</b> keys (' + Math.round(100 * movedM / K) + '%), versus <b>' + Math.round(100 * movedC / K) + '%</b> on the ring. For a cache, every moved key is a miss — that is why large systems use consistent hashing.', { ring: ringB, nodes: N + 1, keys: true, owner: ownB, moved: true, compare: true, line: 5 });
    return { frames: frames, view: VIEW, delay: 1800, code: ['ring = sorted(hash(server) for each server)', 'owner(key):', '  h = hash(key)', '  first server position >= h (wrap around)', 'add server -> only its arc changes owner', 'naive: owner = hash(key) mod N  (reshuffles most keys)'], meta: { movedC: movedC, movedM: movedM, K: K, ownA: ownA, ownB: ownB } };
  }

  /* ======================================================= 10. TOKEN BUCKET RATE LIMITER */
  function buildBucket(p) {
    var cap = +p.cap, refill = +p.refill, T = 20, rand = rng(3 + (+p.seed || 1) * 19), arr = [];
    for (var t = 0; t < T; t++) {
      if (p.pattern === 'steady') arr.push(2);
      else if (p.pattern === 'burst') arr.push(t === 6 || t === 15 ? 9 : 1);
      else { var r = rand(); arr.push(r < 0.35 ? 0 : r < 0.65 ? 1 : r < 0.82 ? 2 : r < 0.94 ? 4 : 8); }
    }
    var tokens = cap, okTot = 0, noTot = 0, hist = [], frames = [];
    function scene(tt, cap2, line, n, allowed) {
      var items = [];
      items.push(txt('bt', 30, 28, 'TOKEN BUCKET  (capacity ' + cap + ', refill ' + refill + ' per tick)', { anchor: 'start', size: 13, color: C.mute, weight: 700 }));
      for (var i = 0; i < cap; i++) {
        var full = i < Math.floor(tokens + 1e-9), part = !full && i === Math.floor(tokens + 1e-9) && tokens - Math.floor(tokens + 1e-9) > 0.01;
        var X = 60 + (i % 5) * 44, Y = 74 + Math.floor(i / 5) * 44;
        items.push(circ('tk' + i, X, Y, 17, { fill: full ? C.amber : part ? 'rgba(245,184,61,.35)' : 'rgba(0,0,0,.18)', stroke: full || part ? C.amber : C.line, sw: 1.5, label: full ? '●' : '', color: C.dark, size: 10 }));
      }
      items.push(txt('tl', 30, 74 + Math.ceil(cap / 5) * 44 + 8, 'tokens: ' + (Math.round(tokens * 10) / 10), { anchor: 'start', size: 15, weight: 700, color: C.amber }));
      if (n != null) {
        items.push(txt('al', 380, 36, 'tick ' + tt + ': ' + n + ' request' + (n === 1 ? '' : 's') + ' arrive', { anchor: 'start', size: 13, color: C.mute, weight: 700 }));
        for (var k = 0; k < n; k++) { var okr = k < allowed; items.push(box('rq' + k, 380 + (k % 5) * 64, 54 + Math.floor(k / 5) * 34, 56, 26, { label: okr ? 'OK' : '429', fill: okr ? C.green : C.coral, stroke: 'none', color: C.dark, size: 12 })); }
      }
      var bx = 400, base = 424, unit = 11;
      items.push(txt('hh', 30, 238, 'History (each column is one tick)', { anchor: 'start', size: 12, color: C.mute }));
      hist.forEach(function (h, k) {
        var x = 40 + k * 41;
        if (h.a) items.push(box('ha' + k, x, base - h.a * unit, 30, h.a * unit, { fill: C.green, stroke: 'none', r: 3 }));
        if (h.r) items.push(box('hr' + k, x, base - (h.a + h.r) * unit, 30, h.r * unit, { fill: C.coral, stroke: 'none', r: 3 }));
        items.push(txt('hx' + k, x + 15, base + 12, k, { size: 10, color: C.mute }));
      });
      frames.push({ caption: cap2, items: items, line: line, stats: [['allowed', okTot], ['rejected (429)', noTot], ['reject rate', okTot + noTot ? Math.round(100 * noTot / (okTot + noTot)) + '%' : '–']] });
    }
    scene(0, 'A <b>token bucket</b> limits how fast a client can call an API. The bucket holds up to <b>' + cap + '</b> tokens and gains <b>' + refill + '</b> per tick. Each request must <b>spend one token</b>; with no token it is rejected (HTTP 429). It starts full.', 0, null, 0);
    for (var tt = 0; tt < T; tt++) {
      var before = tokens; if (tt > 0) tokens = Math.min(cap, tokens + refill);
      var n = arr[tt], allowed = Math.min(n, Math.floor(tokens + 1e-9)); tokens -= allowed; okTot += allowed; noTot += n - allowed;
      hist.push({ a: allowed, r: n - allowed });
      var cap2 = '<b>Tick ' + tt + '.</b> ' + (tt > 0 ? 'Refill: ' + (Math.round(before * 10) / 10) + ' → ' + (Math.round((tokens + allowed) * 10) / 10) + ' tokens. ' : '') + n + ' request' + (n === 1 ? '' : 's') + ' arrive: ' + (n === 0 ? 'quiet tick, tokens pile up (up to the cap).' : n - allowed > 0 ? '<span class="ok">' + allowed + ' allowed</span>, <span class="bad">' + (n - allowed) + ' rejected</span> — the bucket ran out.' : '<span class="ok">all ' + allowed + ' allowed</span>.');
      scene(tt, cap2, n - allowed > 0 ? 3 : 2, n, allowed);
    }
    scene(T - 1, '<span class="ok">Summary:</span> <b>' + okTot + '</b> allowed, <b>' + noTot + '</b> rejected. The long-run rate is capped at <b>' + refill + '</b> per tick, but a full bucket lets a <b>burst of up to ' + cap + '</b> through at once. Try a bigger capacity or a slower refill.', 0, 0, 0);
    frames[frames.length - 1].items = frames[frames.length - 2].items; // keep final picture
    return { frames: frames, view: VIEW, delay: 800, code: ['each tick:', '  tokens = min(capacity, tokens + refill)', '  for each request:', '    if tokens >= 1: tokens -= 1; allow', '    else: reject (429)'], meta: { allowed: okTot, rejected: noTot, arr: arr } };
  }

  /* ======================================================= registry */
  var LESSONS = [
    {
      id: 'big-o', group: 'algorithms', tag: 'Growth rates', title: 'Big-O: how work grows', blurb: 'Double the input again and again and watch five growth rates pull apart.',
      intro: 'Big-O describes how an algorithm\'s work <b>grows</b> as the input grows — not how fast your laptop is. Step through input sizes (n = 1, 2, 4, 8 …) and watch the bars. The panel at the bottom runs two <b>real</b> searches and counts their comparisons.',
      params: [{ key: 'maxN', type: 'select', label: 'Largest input size', value: '64', options: [['16', 'n up to 16'], ['64', 'n up to 64'], ['256', 'n up to 256'], ['1024', 'n up to 1,024']] }, { key: 'scale', type: 'select', label: 'Bar scale', value: 'linear', options: [['linear', 'Linear (honest)'], ['log', 'Logarithmic (readable)']] }],
      build: buildBigO, delay: 1500,
      notes: ['At n = 1 every growth rate costs about the same. The <b>difference only appears as n grows</b>.', 'On the linear scale O(n²) crushes everything else — the others become slivers. That is the point.', 'Binary search needs only <b>⌊log₂ n⌋ + 1</b> comparisons: 1,024 items → 11.'],
      complexity: ['O(1) constant', 'O(log n) halving', 'O(n) one pass', 'O(n log n) good sorts', 'O(n²) nested loops'],
      quiz: { q: 'If you double n, what happens to the work of an O(n²) algorithm?', options: ['It doubles', 'It becomes 4× larger', 'It stays the same', 'It grows by 2 operations'], answer: 1, why: '(2n)² = 4n². Doubling the input quadruples the work — which is why O(n²) falls apart on big inputs.' }
    },
    {
      id: 'binary-search', group: 'algorithms', tag: 'Searching', title: 'Binary search', blurb: 'Find an item in a sorted list by throwing away half of it each step.',
      intro: 'If a list is <b>sorted</b>, you do not have to check every item. Look at the middle: if it is too small, everything to its left is too small as well, so discard the whole left half. Repeat. Pick a target below and step through the real run.',
      params: [{ key: 'size', type: 'range', label: 'List size', min: 8, max: 31, value: 16 }, { key: 'target', type: 'range', label: 'Target position', min: 0, max: 30, value: 11 }, { key: 'missing', type: 'check', label: 'Search for a value that is NOT in the list', value: false }, { key: 'seed', type: 'seed', value: 1, label: '🎲 New numbers' }],
      build: buildBinary,
      notes: ['The window <code>[lo, hi]</code> shrinks by about <b>half</b> every comparison.', 'Greyed cells are <b>ruled out without ever being looked at</b>.', 'Even for a value that is missing, the search ends after ~log₂ n steps.'],
      complexity: ['Time O(log n)', 'Space O(1)', 'Needs sorted input'],
      quiz: { q: 'A sorted list has 1,000,000 items. At most how many comparisons does binary search need?', options: ['About 20', 'About 1,000', 'About 500,000', '1,000,000'], answer: 0, why: '2²⁰ ≈ 1,048,576, so a million items can be halved down to nothing in about 20 steps.' }
    },
    {
      id: 'sorting', group: 'algorithms', tag: 'Sorting', title: 'Sorting algorithms', blurb: 'Bubble, insertion, selection, quick and merge sort — same data, very different work.',
      intro: 'Five classic sorting algorithms, each recorded comparison by comparison. Bars are values. Pick an algorithm, change the size or the starting order, and compare the counters. Try <b>insertion sort on a nearly sorted list</b>, then <b>quicksort on a sorted one</b>.',
      params: [{ key: 'algo', type: 'select', label: 'Algorithm', value: 'quick', options: [['bubble', 'Bubble sort'], ['insertion', 'Insertion sort'], ['selection', 'Selection sort'], ['quick', 'Quicksort'], ['merge', 'Merge sort']] }, { key: 'size', type: 'range', label: 'Number of bars', min: 6, max: 30, value: 14 }, { key: 'order', type: 'select', label: 'Starting order', value: 'random', options: [['random', 'Random'], ['nearly', 'Nearly sorted'], ['reversed', 'Reversed'], ['sorted', 'Already sorted']] }, { key: 'seed', type: 'seed', value: 1, label: '🎲 Shuffle again' }],
      build: buildSort, delay: 220,
      notes: ['Bubble, insertion and selection do roughly <b>n²/2</b> comparisons; quick and merge do about <b>n log n</b>.', 'Insertion sort is <b>fast on nearly-sorted</b> data (almost no work), but slow on reversed data.', 'Quicksort with a last-item pivot is <b>slow on already-sorted</b> input — a bad pivot splits the list badly.'],
      complexity: ['Bubble / insertion / selection O(n²)', 'Quick avg O(n log n), worst O(n²)', 'Merge O(n log n)'],
      quiz: { q: 'On an already-sorted list, which of these does the fewest comparisons?', options: ['Selection sort', 'Bubble sort with no early exit', 'Insertion sort', 'Quicksort with the last item as pivot'], answer: 2, why: 'Insertion sort only compares each item with its left neighbour once (n−1 comparisons). Selection always does ~n²/2, and last-pivot quicksort hits its worst case.' }
    },
    {
      id: 'stack-queue', group: 'algorithms', tag: 'Data structures', title: 'Stack, queue & bracket checker', blurb: 'Last-in-first-out vs first-in-first-out, plus a real job for a stack.',
      intro: 'A <b>stack</b> hands back the <i>newest</i> item (like a pile of plates); a <b>queue</b> hands back the <i>oldest</i> (like a line at a counter). Type your own operations, or switch to the <b>bracket checker</b> to see a stack do real work.',
      params: [{ key: 'mode', type: 'select', label: 'What to run', value: 'stack', options: [['stack', 'Stack (LIFO)'], ['queue', 'Queue (FIFO)'], ['brackets', 'Bracket checker (stack at work)']] }, { key: 'script', type: 'text', label: 'Operations (comma separated)', value: 'push A, push B, push C, pop, push D, pop, pop', max: 140, show: function (q) { return q.mode !== 'brackets'; } }, { key: 'brackets', type: 'text', label: 'Text to check', value: '{[(a+b)*c]-d}', max: 24, show: function (q) { return q.mode === 'brackets'; } }],
      build: buildStackQueue,
      notes: ['Same pushes, different pops: the stack returns <b>C, D, B…</b>, the queue returns <b>A, B, C…</b>.', 'Try <code>pop</code> on an empty structure — real programs must handle underflow.', 'In the checker, try <code>([)]</code>: the brackets are paired but in the wrong <b>order</b>.'],
      complexity: ['push / pop O(1)', 'enqueue / dequeue O(1)', 'Bracket check O(n)'],
      quiz: { q: 'Which structure serves items in the same order they arrived?', options: ['Stack', 'Queue', 'Both', 'Neither'], answer: 1, why: 'A queue is FIFO — first in, first out. A stack is LIFO, so it reverses the order.' }
    },
    {
      id: 'graph-search', group: 'algorithms', tag: 'Graphs', title: 'Graph search: BFS vs DFS', blurb: 'Explore a network level by level or dive deep first — only the data structure differs.',
      intro: 'Both searches visit every node reachable from a start. The <b>only</b> difference is the container for nodes still to visit: a <b>queue</b> gives <i>breadth-first</i> search, a <b>stack</b> gives <i>depth-first</i>. Switch the algorithm and the start node and compare the visit order.',
      params: [{ key: 'algo', type: 'select', label: 'Algorithm', value: 'bfs', options: [['bfs', 'Breadth-first (queue)'], ['dfs', 'Depth-first (stack)']] }, { key: 'start', type: 'select', label: 'Start node', value: 'A', options: 'ABCDEFGHIJ'.split('').map(function (c) { return [c, c]; }) }],
      build: buildGraph,
      notes: ['BFS visits nodes in order of <b>distance</b> from the start, so it finds <b>fewest-hops</b> paths.', 'DFS races down one branch to the end, then backtracks.', 'Green edges are the “discovery tree” each search builds.'],
      complexity: ['Time O(V + E)', 'Space O(V)', 'BFS = shortest path (unweighted)'],
      quiz: { q: 'Which search finds the path with the fewest edges in an unweighted graph?', options: ['Depth-first search', 'Breadth-first search', 'Both always do', 'Neither'], answer: 1, why: 'BFS reaches all nodes 1 hop away, then 2 hops, and so on, so the first time it reaches a node is via a shortest path.' }
    },
    {
      id: 'hash-table', group: 'algorithms', tag: 'Data structures', title: 'Hash tables & collisions', blurb: 'Jump straight to a bucket — and see what happens when two keys collide.',
      intro: 'A hash table turns a key into a bucket number so lookups take about one step instead of scanning everything. When two keys hash to the same bucket (a <b>collision</b>) they are <b>chained</b>. Change the number of buckets or the keys and watch the load factor.',
      params: [{ key: 'size', type: 'range', label: 'Number of buckets', min: 5, max: 13, value: 7 }, { key: 'keys', type: 'text', label: 'Keys (comma or space separated)', value: 'apple, banana, cherry, mango, grape, lemon, melon, peach', max: 120 }, { key: 'find', type: 'text', label: 'Key to look up afterwards', value: 'melon', max: 12 }],
      build: buildHash,
      notes: ['The hash function is <b>deterministic</b>: the same key always maps to the same bucket.', 'With few buckets and many keys, chains grow and lookups slow down — the <b>load factor</b> (keys ÷ buckets) tells you when.', 'A lookup only scans <b>one chain</b>, not the whole table.'],
      complexity: ['Average lookup O(1)', 'Worst case O(n) (all in one bucket)', 'Load factor = n / m'],
      quiz: { q: 'Two different keys hash to the same bucket. What does a chained hash table do?', options: ['Overwrites the first key', 'Rejects the second key', 'Stores both in that bucket’s list', 'Rebuilds the whole table'], answer: 2, why: 'Chaining keeps a small list per bucket, so both keys are stored. Lookups then compare keys one by one inside that list.' }
    },
    {
      id: 'load-balancer', group: 'systems', tag: 'Scaling', title: 'Load balancing', blurb: 'Spread requests across servers — and see why “fair” is not always “even”.',
      intro: 'One server cannot handle millions of users, so a <b>load balancer</b> shares requests among many. Each strategy is a real rule running on seeded random traffic. Tick <b>“Server A is slow”</b> and compare <b>round robin</b> with <b>least connections</b>. (Traffic is simulated.)',
      params: [{ key: 'strategy', type: 'select', label: 'Strategy', value: 'rr', options: [['rr', 'Round robin'], ['least', 'Least connections'], ['random', 'Random'], ['hash', 'IP hash (sticky)']] }, { key: 'servers', type: 'range', label: 'Servers', min: 2, max: 5, value: 3 }, { key: 'requests', type: 'range', label: 'Requests', min: 8, max: 32, value: 20 }, { key: 'slow', type: 'check', label: 'Server A is 3× slower', value: true }, { key: 'seed', type: 'seed', value: 1, label: '🎲 New traffic' }],
      build: buildLB,
      notes: ['<b>Round robin</b> is simple and fair in <i>count</i> but ignores how busy or slow each server is.', '<b>Least connections</b> sends work where there is spare capacity, so it adapts when one server lags.', '<b>IP hash</b> keeps a client on one server (useful for sessions) but can be lopsided.'],
      complexity: ['Round robin O(1)', 'Least connections O(S)', 'Adds one network hop'],
      quiz: { q: 'One server is much slower than the rest. Which strategy copes best?', options: ['Round robin', 'Random', 'Least connections', 'They all behave the same'], answer: 2, why: 'Least connections notices the slow server’s requests are piling up (high active count) and stops sending it new work.' }
    },
    {
      id: 'cache', group: 'systems', tag: 'Caching', title: 'Caching: FIFO, LRU & LFU', blurb: 'Which entry do you throw out when the cache is full?',
      intro: 'A cache keeps recently needed data close, but it is small. When it is full, the <b>eviction policy</b> decides what goes. Enter your own request stream and compare <b>FIFO</b>, <b>LRU</b> and <b>LFU</b>. The final frame ranks all three on the same stream.',
      params: [{ key: 'policy', type: 'select', label: 'Eviction policy', value: 'lru', options: [['fifo', 'FIFO (oldest first)'], ['lru', 'LRU (least recently used)'], ['lfu', 'LFU (least frequently used)']] }, { key: 'cap', type: 'range', label: 'Cache slots', min: 2, max: 6, value: 3 }, { key: 'stream', type: 'text', label: 'Request stream (space separated)', value: 'A B C A B D A B C E A B', max: 100 }],
      build: buildCache,
      notes: ['<b>LRU</b> bets that what you used recently you will use again — usually a good bet.', '<b>FIFO</b> ignores usage, so it can evict a very popular item just because it is old.', 'No policy wins on every stream; try <code>A B C D A B C D</code> with 3 slots.'],
      complexity: ['Lookup O(1) with a hash map', 'LRU needs a linked list', 'Hit rate = hits ÷ requests'],
      quiz: { q: 'Which entry does LRU evict when the cache is full?', options: ['The one added first', 'The one used the fewest times', 'The one not used for the longest time', 'A random one'], answer: 2, why: 'LRU = Least Recently Used: it removes the entry whose last access is the oldest.' }
    },
    {
      id: 'consistent-hashing', group: 'systems', tag: 'Sharding', title: 'Consistent hashing', blurb: 'Add a server without reshuffling every key.',
      intro: 'To spread data over servers you could use <code>hash(key) mod N</code> — but changing N moves almost every key. <b>Consistent hashing</b> places servers and keys on a ring so a new server only takes over one slice. Use <b>virtual nodes</b> to even out the split.',
      params: [{ key: 'nodes', type: 'range', label: 'Servers before adding one', min: 2, max: 5, value: 3 }, { key: 'keys', type: 'range', label: 'Keys', min: 10, max: 60, value: 30 }, { key: 'vnodes', type: 'range', label: 'Virtual nodes per server', min: 1, max: 8, value: 1 }],
      build: buildRing, delay: 1800,
      notes: ['Hashes are real (FNV-1a with a mixing step), so positions are fixed for given names — the unevenness is genuine.', 'After adding a server, compare the <b>teal</b> bar (ring) with the <b>red</b> bar (mod N).', 'Raise virtual nodes: each server gets several spots, so the load evens out.'],
      complexity: ['Lookup O(log n) on the ring', 'Moves ≈ K / N keys on average', 'Used in caches & databases'],
      quiz: { q: 'Why is consistent hashing better than hash(key) mod N when adding a server?', options: ['It uses less memory', 'Only a small fraction of keys have to move', 'It never gives an uneven load', 'It does not need hashing'], answer: 1, why: 'On the ring a new server only takes keys from its neighbour’s arc (about 1/N of them); mod N reshuffles most keys, causing a storm of cache misses.' }
    },
    {
      id: 'rate-limiter', group: 'systems', tag: 'Reliability', title: 'Rate limiting: token bucket', blurb: 'Allow bursts, cap the long-run rate, reject the rest with 429.',
      intro: 'APIs protect themselves from floods with a <b>rate limiter</b>. In a <b>token bucket</b>, tokens drip in at a steady rate and each request spends one. A full bucket allows a <b>burst</b>; an empty bucket rejects with <b>429 Too Many Requests</b>. (Traffic is simulated.)',
      params: [{ key: 'cap', type: 'range', label: 'Bucket capacity (burst size)', min: 2, max: 10, value: 5 }, { key: 'refill', type: 'range', label: 'Refill per tick', min: 0.5, max: 3, step: 0.5, value: 1 }, { key: 'pattern', type: 'select', label: 'Traffic pattern', value: 'burst', options: [['steady', 'Steady (2 per tick)'], ['burst', 'Quiet with two big bursts'], ['random', 'Random']] }, { key: 'seed', type: 'seed', value: 1, label: '🎲 New random traffic' }],
      build: buildBucket, delay: 800,
      notes: ['A <b>bigger bucket</b> absorbs larger bursts; a <b>higher refill</b> raises the sustained rate.', 'Quiet ticks let tokens <b>pile up</b> — but only up to the capacity.', 'Under steady 2/tick traffic and refill 1/tick, about half the requests are rejected once the bucket drains.'],
      complexity: ['O(1) per request', 'Two numbers of state per client', 'Used by most public APIs'],
      quiz: { q: 'What does a larger bucket capacity allow?', options: ['A higher long-run average rate', 'Larger bursts to pass at once', 'Faster refill', 'Fewer requests overall'], answer: 1, why: 'The refill rate sets the long-run average; the capacity only sets how many tokens can be saved up for a burst.' }
    }
  ];

  var API = { LESSONS: LESSONS, internals: { rng: rng, simCache: simCache, hashKey: hashKey, fnv: fnv, makeRing: makeRing, ringOwner: ringOwner, neighbours: neighbours } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.LESSONS = LESSONS; root.RT_API = API;
})(typeof window !== 'undefined' ? window : globalThis);
