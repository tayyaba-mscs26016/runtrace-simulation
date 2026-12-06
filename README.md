# RunTrace — interactive simulation website

**Live demo:** https://tayyaba-mscs26016.github.io/runtrace-simulation/

Step-by-step interactive lessons on algorithms and system design. Every animation is a recorded run of a real algorithm on the input you choose.

## Run it
No install needed. The root `index.html` is a **single self-contained file** (HTML, CSS and JavaScript inside one file): double-click it, or open it from GitHub Pages, and it runs. It works offline and needs no other files.

Or serve the folder:

    python -m http.server 8080      # then open http://localhost:8080

## Project layout
- `index.html` — the whole site in one file (generated from the files in `src/`, so it runs anywhere).
- `src/` — the readable source: `index.html`, `style.css`, `lessons.js`, `engine.js`, and `test.js`.

## Lessons (10)
Algorithms: Big-O, Binary search, Sorting (bubble/insertion/selection/quick/merge), Stack-Queue-Bracket checker, Graph search (BFS/DFS), Hash tables.
System design: Load balancing, Caching (FIFO/LRU/LFU), Consistent hashing, Rate limiting (token bucket).

## How it works
- `src/lessons.js` — each lesson's `build(params)` runs the real algorithm and records frames (caption, shapes to draw, counters, highlighted pseudo-code line). Pure functions, no DOM.
- `src/engine.js` — router, step player (play/pause/prev/next/scrub/speed, arrow keys + space), keyed SVG renderer (shapes animate between frames), parameter controls, quiz, progress (localStorage).
- `src/style.css`, `src/index.html` — layout and design.
- `src/test.js` — `cd src && node test.js` checks that every algorithm is correct (all sorts really sort, binary search finds the right index, BFS/DFS visit every node, cache and rate-limiter hand-checked cases, consistent hashing moves fewer keys than mod N, ...).

## Honest notes
- Load balancer, cache and rate-limiter traffic is simulated (seeded random numbers), not real traffic.
- Original project: it reproduces the interaction idea of step-through simulation lessons; no code, text or artwork from any other site was copied.
- Plain HTML/CSS/JS, no build step, no external libraries, works offline.
