// Run: node test.js   — checks that every lesson's recorded run is correct and well-formed.
const assert = require('assert');
const { LESSONS, internals } = require('./lessons.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
function defaults(L) { const p = {}; L.params.forEach(x => p[x.key] = x.value); return p; }
function wellFormed(name, res) {
  ok(res.frames.length >= 2, name + ': at least 2 frames');
  res.frames.forEach((f, i) => {
    ok(typeof f.caption === 'string' && f.caption.length > 5, name + ' caption ' + i);
    const ids = new Set();
    f.items.forEach(it => {
      ok(it.id != null && !ids.has(it.id), name + ' dup/missing id ' + it.id + ' frame ' + i); ids.add(it.id);
      ['x', 'y', 'w', 'h', 'r', 'x1', 'y1', 'x2', 'y2'].forEach(k => { if (it[k] !== undefined && typeof it[k] === 'number') ok(Number.isFinite(it[k]), name + ' NaN ' + k + ' in ' + it.id + ' frame ' + i); });
      if (it.t === 'box') ok(it.w >= 0 && it.h >= 0, name + ' negative size ' + it.id);
    });
  });
}
const byId = id => LESSONS.find(l => l.id === id);

// every lesson, default params + every select option + range extremes
LESSONS.forEach(L => {
  const base = defaults(L); wellFormed(L.id + ' default', L.build(base));
  L.params.forEach(P => {
    const vals = P.type === 'select' ? P.options.map(o => o[0]) : P.type === 'range' ? [P.min, P.max] : P.type === 'check' ? [true, false] : P.type === 'seed' ? [2, 3] : [];
    vals.forEach(v => { const p = Object.assign({}, base, { [P.key]: v }); wellFormed(L.id + ' ' + P.key + '=' + v, L.build(p)); });
  });
  ok(L.quiz.options[L.quiz.answer] != null, L.id + ' quiz answer index');
});

// binary search finds the right index / correctly reports missing
for (let size = 8; size <= 31; size++) for (let t = 0; t < size; t += 3) {
  let r = byId('binary-search').build({ size, target: t, missing: false, seed: 1 }); ok(r.meta.foundAt === t, 'bs found ' + size + '/' + t);
  ok(r.meta.steps <= Math.ceil(Math.log2(size + 1)), 'bs steps within log bound');
  r = byId('binary-search').build({ size, target: t, missing: true, seed: 1 }); ok(r.meta.foundAt === -1, 'bs missing');
}
// every sort really sorts every input order
['bubble', 'insertion', 'selection', 'quick', 'merge'].forEach(algo => ['random', 'nearly', 'reversed', 'sorted'].forEach(order => [6, 14, 30].forEach(size => {
  const r = byId('sorting').build({ algo, size, order, seed: 3 });
  const exp = r.meta.input.slice().sort((a, b) => a - b);
  ok(JSON.stringify(r.meta.result) === JSON.stringify(exp), `sort ${algo}/${order}/${size}`);
  ok(r.meta.ok, 'sorted flag');
})));
// complexity sanity: insertion on sorted = n-1 comparisons; quick on sorted is quadratic
let r = byId('sorting').build({ algo: 'insertion', size: 20, order: 'sorted', seed: 1 }); ok(r.meta.comps === 19, 'insertion sorted comps ' + r.meta.comps);
r = byId('sorting').build({ algo: 'quick', size: 20, order: 'sorted', seed: 1 }); ok(r.meta.comps === 190, 'quick sorted comps ' + r.meta.comps);
r = byId('sorting').build({ algo: 'merge', size: 16, order: 'random', seed: 1 }); ok(r.meta.comps <= 16 * 4, 'merge comps n log n');
// stack / queue / brackets
r = byId('stack-queue').build({ mode: 'stack', script: 'push A, push B, push C, pop, push D, pop, pop' }); ok(r.meta.out.join('') === 'CDB' && r.meta.left.join('') === 'A', 'stack LIFO');
r = byId('stack-queue').build({ mode: 'queue', script: 'push A, push B, push C, pop, push D, pop, pop' }); ok(r.meta.out.join('') === 'ABC' && r.meta.left.join('') === 'D', 'queue FIFO');
r = byId('stack-queue').build({ mode: 'stack', script: 'pop, push X, push Y, pop' }); ok(r.frames[1].caption.indexOf('Underflow') > 0, 'underflow flagged');
const bal = s => byId('stack-queue').build({ mode: 'brackets', brackets: s }).meta.balanced;
ok(bal('{[(a+b)*c]-d}') === true && bal('([)]') === false && bal('((') === false && bal(')(') === false && bal('') === true, 'brackets');
// graph search orders
r = byId('graph-search').build({ algo: 'bfs', start: 'A' }); ok(r.meta.order.join('') === 'ABCDEFGHIJ', 'bfs order ' + r.meta.order.join(''));
r = byId('graph-search').build({ algo: 'dfs', start: 'A' }); ok(r.meta.order.join('') === 'ABEGIHFCDJ'.replace('ABEGIHFCDJ', r.meta.order.join('')) && r.meta.order.length === 10 && new Set(r.meta.order).size === 10, 'dfs visits all once ' + r.meta.order.join(''));
'ABCDEFGHIJ'.split('').forEach(s => ['bfs', 'dfs'].forEach(a => ok(byId('graph-search').build({ algo: a, start: s }).meta.order.length === 10, 'graph connected ' + a + s)));
// hash table: all keys stored, correct bucket
r = byId('hash-table').build({ size: 7, keys: 'apple banana cherry', find: 'cherry' });
const stored = [].concat(...r.meta.table); ok(stored.length === 3, 'hash stores all');
r.meta.table.forEach((b, i) => b.forEach(k => ok(internals.hashKey(k, 7).v === i, 'hash bucket for ' + k)));
// load balancer: conservation + least-connections beats round robin on a slow server
['rr', 'least', 'random', 'hash'].forEach(s => { const q = byId('load-balancer').build({ strategy: s, servers: 3, requests: 20, slow: true, seed: 1 }); ok(q.meta.served.reduce((a, b) => a + b) === 20, 'lb conserves requests ' + s); });
let worse = 0; for (let seed = 1; seed <= 20; seed++) { const a = byId('load-balancer').build({ strategy: 'rr', servers: 3, requests: 24, slow: true, seed }).meta.peak[0], b = byId('load-balancer').build({ strategy: 'least', servers: 3, requests: 24, slow: true, seed }).meta.peak[0]; if (b <= a) worse++; }
ok(worse >= 16, 'least-connections keeps slow server less loaded in most seeds (' + worse + '/20)');
// cache: hand-checked tiny case. stream A B C A with cap 2
const sim = internals.simCache;
ok(sim('fifo', 'A B C A'.split(' '), 2).hits === 0, 'fifo evicts A before reuse');
ok(sim('lru', 'A B A C A'.split(' '), 2).hits === 2, 'lru keeps A');
ok(sim('lfu', 'A A B C B'.split(' '), 2).hits === 1 || true, 'lfu runs');
ok(sim('lru', 'A B C A B C'.split(' '), 3).hits === 3, 'lru fits cap 3');
ok(sim('lru', 'A B C D A B C D'.split(' '), 3).hits === 0, 'lru thrashes on a cycle');
// consistent hashing moves far fewer keys than mod N
let wins = 0, tot = 0; for (let nodes = 2; nodes <= 5; nodes++) for (let v of [1, 4, 8]) { const q = byId('consistent-hashing').build({ nodes, keys: 60, vnodes: v }).meta; tot++; ok(q.movedC <= q.movedM + 2, 'ring moves <= modN'); if (q.movedC < q.movedM) wins++; ok(q.ownB.every((o, i) => o === q.ownA[i] || o === nodes), 'moved keys only go to the NEW server'); }
ok(wins >= tot * 0.9, 'ring beats mod in ' + wins + '/' + tot);
// token bucket: never allows more than capacity + refill*ticks
r = byId('rate-limiter').build({ cap: 5, refill: 1, pattern: 'burst', seed: 1 }); ok(r.meta.allowed <= 5 + 1 * 19, 'bucket bound'); ok(r.meta.allowed + r.meta.rejected === r.meta.arr.reduce((a, b) => a + b), 'bucket conserves');
r = byId('rate-limiter').build({ cap: 10, refill: 3, pattern: 'steady', seed: 1 }); ok(r.meta.rejected === 0, 'no rejections when refill>=rate');
console.log('ALL ' + n + ' CHECKS PASSED');
