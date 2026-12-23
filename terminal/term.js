{
  const S = window.SITE;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const screen = $("screen"), input = $("in"), ac = $("ac"), loadedEl = $("loaded");

  // ---- securities: the owner plus every project ----
  const secs = [
    { ...S.owner },
    ...S.projects.map((p) => ({ ...p, type: "PROJECT", aliases: [p.id, p.name.toUpperCase()] }))
  ];
  const findSec = (text) => {
    const t = text.trim().toUpperCase();
    return t ? secs.find((s) => s.aliases.some((a) => a === t)) : null;
  };

  let current = secs[0];

  // ---- functions ----
  // on: which security types it runs on; null means it needs no security.
  const FUNCS = {
    DES:  { desc: "Description: bio and key facts", on: ["PERSON", "PROJECT"], run: des },
    GP:   { desc: "Graph: career path over time", on: ["PERSON"], run: gp },
    HIST: { desc: "History: roles, firms and dates", on: ["PERSON"], run: hist },
    PORT: { desc: "Portfolio: projects as holdings", on: ["PERSON"], run: port },
    CN:   { desc: "Company news: articles and writing", on: ["PERSON"], run: cn },
    MSG:  { desc: "Message: email and links", on: ["PERSON"], run: msg },
    WCLK: { desc: "World clock", on: null, run: wclk },
    TOP:  { desc: "Top stories from Hacker News", on: null, run: top, after: topLoad },
    GC:   { desc: "Treasury yield curve", on: null, run: gc, after: gcLoad },
    QUIZ: { desc: "Weekly trivia quiz", on: null, run: quiz, after: quizLoad },
    MENU: { desc: "All functions for the loaded security", on: null, run: menu },
    HELP: { desc: "How to use this terminal", on: null, run: help }
  };
  const FKEYS = ["HELP", "DES", "GP", "HIST", "PORT", "CN", "MSG", "WCLK"];

  // ---- rendering helpers ----
  const header = (title, fn, type) =>
    `<div class="hdr"><h1>${esc(title)}</h1><span class="fn">${esc(fn)}</span><span class="ty">${esc(type || "")} · ${esc(FUNCS[fn]?.desc || "")}</span></div>`;
  const link = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(text)}</a>`;

  function des(sec) {
    if (sec.type === "PROJECT") {
      return header(sec.name, "DES", "PROJECT " + sec.id) +
        `<div class="grid2"><div><p>${esc(sec.desc)}</p><p>${link(sec.page, "Read the full write-up")}</p></div>
        <dl class="kv"><dt>Ticker</dt><dd>${esc(sec.id)}</dd><dt>Dates</dt><dd>${esc(sec.dates)}</dd><dt>Tools</dt><dd>${esc(sec.tags)}</dd></dl></div>
        <h2>Next</h2><p class="dim">Type <b>PORT</b> to see all projects, or <b>EVAN PFEIFER DES</b> to go back.</p>`;
    }
    const o = S.owner;
    return header(o.name, "DES", o.type) +
      `<div class="grid2"><div><p><b>${esc(o.headline)}</b></p>${o.about.map((p) => `<p>${esc(p)}</p>`).join("")}</div>
      <dl class="kv">${o.stats.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}<dt>Location</dt><dd>${esc(o.location)}</dd></dl></div>
      <h2>Related functions</h2>${menuButtons(["GP", "HIST", "PORT", "CN", "MSG"])}`;
  }

  function gp() {
    const h = S.history, n = h.length, W = 800, H = 300, pad = 50;
    const x = (i) => pad + (i * (W - 2 * pad)) / Math.max(n - 1, 1);
    const y = (i) => H - pad - (i * (H - 2 * pad)) / Math.max(n - 1, 1);
    const pts = h.map((_, i) => `${x(i)},${y(i)}`).join(" ");
    const dots = h.map((r, i) => {
      const anchor = i === 0 ? "start" : i === n - 1 ? "end" : "middle";
      return `<circle cx="${x(i)}" cy="${y(i)}" r="6" fill="var(--acc)"/>
        <text x="${x(i)}" y="${y(i) - 16}" fill="var(--ink)" font-size="15" text-anchor="${anchor}">${esc(r.org)}</text>
        <text x="${x(i)}" y="${H - 14}" fill="var(--dim)" font-size="13" text-anchor="${anchor}">${esc(r.start)}</text>`;
    }).join("");
    return header(S.owner.name, "GP", "PERSON") +
      `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Career path chart">
        <line x1="${pad}" y1="${H - pad}" x2="${W - pad}" y2="${H - pad}" stroke="var(--line)"/>
        <polyline points="${pts}" fill="none" stroke="var(--up)" stroke-width="2.5"/>${dots}</svg></div>
        <p class="dim">Each point is a role. Type <b>HIST</b> for the details.</p>`;
  }

  function hist() {
    const rows = S.history.slice().reverse().map((r) =>
      `<tr><td class="${r.end === "NOW" ? "now" : ""}">${esc(r.start)}–${esc(r.end)}</td><td class="tk">${esc(r.org)}</td><td>${esc(r.role)}<div class="dim">${esc(r.note)}</div></td></tr>`).join("");
    return header(S.owner.name, "HIST", "PERSON") +
      `<div style="overflow-x:auto"><table><thead><tr><th>Dates</th><th>Firm</th><th>Role</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  function port() {
    const rows = S.projects.map((p) =>
      `<tr class="row" data-cmd="${esc(p.id)} DES"><td class="tk">${esc(p.id)}</td><td>${esc(p.name)}<div class="dim">${esc(p.tags)}</div></td><td class="dim">${esc(p.dates)}</td></tr>`).join("");
    return header(S.owner.name, "PORT", "PERSON") +
      `<p class="dim">Click a holding, or type its ticker and DES (for example <b>NUMC DES</b>).</p>
      <div style="overflow-x:auto"><table><thead><tr><th>Ticker</th><th>Project</th><th>Dates</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  function cn() {
    const rows = S.news.map((a) => `<tr><td class="dim">${esc(a.date)}</td><td>${link(a.page, a.title)}</td></tr>`).join("");
    if (!S.news.length) return header(S.owner.name, "CN", "PERSON") + `<p class="dim">Nothing yet. Check back soon.</p>`;
    return header(S.owner.name, "CN", "PERSON") + `<table><thead><tr><th>Date</th><th>Headline</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  function msg() {
    return header(S.owner.name, "MSG", "PERSON") +
      `<dl class="kv">${S.owner.links.map(([k, href, text]) => `<dt>${esc(k)}</dt><dd>${link(href, text)}</dd>`).join("")}</dl>`;
  }

  function wclk() {
    return `<div class="hdr"><h1>World clock</h1><span class="fn">WCLK</span><span class="ty">Exchange hours, local time</span></div>
      <div class="big-clocks" id="bigclocks"></div>`;
  }

  // ---- TOP: Hacker News ----
  const ago = (t) => { const m = Math.max(1, Math.round((Date.now() / 1000 - t) / 60)); return m < 60 ? m + "m" : m < 1440 ? Math.round(m / 60) + "h" : Math.round(m / 1440) + "d"; };
  const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return "news.ycombinator.com"; } };
  function top() {
    return `<div class="hdr"><h1>Top stories</h1><span class="fn">TOP</span><span class="ty">Hacker News · live</span></div>
      <div id="topbox"><p class="dim">Loading headlines…</p></div>`;
  }
  async function topLoad() {
    const box = $("topbox");
    try {
      const ids = (await (await fetch("https://hacker-news.firebaseio.com/v0/topstories.json")).json()).slice(0, 30);
      const items = await Promise.all(ids.map((id) => fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`).then((r) => r.json())));
      if (!$("topbox")) return;
      $("topbox").innerHTML = `<div style="overflow-x:auto"><table class="news"><thead><tr><th>#</th><th>Headline</th><th>Pts</th><th>Age</th><th></th></tr></thead><tbody>${items.filter(Boolean).map((it, i) => {
        const disc = `https://news.ycombinator.com/item?id=${encodeURIComponent(it.id)}`;
        return `<tr><td class="dim">${i + 1}</td><td>${link(it.url || disc, it.title)}<div class="dim">${esc(host(it.url || disc))}</div></td><td class="tk">${esc(it.score ?? "")}</td><td class="dim">${esc(ago(it.time))}</td><td>${link(disc, (it.descendants ?? 0) + " cmts")}</td></tr>`;
      }).join("")}</tbody></table></div>`;
    } catch (e) {
      if (box) box.innerHTML = `<p class="err">Couldn't reach Hacker News right now. Try again in a minute.</p>`;
    }
  }

  // ---- GC: Treasury curve (curve.json is refreshed each weekday by a GitHub Action) ----
  function gc() {
    return `<div class="hdr"><h1>US Treasury curve</h1><span class="fn">GC</span><span class="ty">Par yields, %</span></div>
      <div id="gcbox"><p class="dim">Loading curve…</p></div>`;
  }
  async function gcLoad() {
    const box = $("gcbox");
    let c;
    try { const r = await fetch("curve.json", { cache: "no-cache" }); if (!r.ok) throw 0; c = await r.json(); }
    catch (e) { if (box) box.innerHTML = `<p class="dim">Curve data appears after the first nightly update.</p>`; return; }
    if (!$("gcbox")) return;
    const series = [["today", c.today, "var(--acc)"], ["1W ago", c.weekAgo, "var(--key)"], ["1M ago", c.monthAgo, "#6b7079"]].filter((x) => x[1]);
    const all = series.flatMap((x) => x[1].vals).filter((v) => v != null);
    const lo = Math.floor(Math.min(...all) * 4) / 4 - 0.25, hi = Math.ceil(Math.max(...all) * 4) / 4 + 0.25;
    const W = 800, H = 320, L = 50, R = 20, T = 20, B = 40, n = c.tenors.length;
    const x = (i) => L + (i * (W - L - R)) / (n - 1), y = (v) => T + ((hi - v) * (H - T - B)) / (hi - lo);
    const grid = []; for (let v = Math.ceil(lo * 2) / 2; v <= hi; v += 0.5) grid.push(v);
    const lines = series.slice().reverse().map(([, s, col]) => {
      const pts = s.vals.map((v, i) => (v == null ? null : `${x(i)},${y(v)}`)).filter(Boolean).join(" ");
      return `<polyline points="${pts}" fill="none" stroke="${col}" stroke-width="${col === "var(--acc)" ? 3 : 2}"/>`;
    }).join("");
    const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Treasury yield curve chart">
      ${grid.map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${y(v) + 4}" fill="var(--dim)" font-size="13" text-anchor="end">${v.toFixed(1)}</text>`).join("")}
      ${c.tenors.map((t, i) => `<text x="${x(i)}" y="${H - 14}" fill="var(--dim)" font-size="13" text-anchor="middle">${esc(t)}</text>`).join("")}
      ${lines}</svg>`;
    const bp = (a, b) => (a == null || b == null ? "" : Math.round((a - b) * 100));
    const sign = (v) => (v === "" ? "" : `<span style="color:${v > 0 ? "var(--up)" : v < 0 ? "var(--down)" : "var(--dim)"}">${v > 0 ? "+" : ""}${v}</span>`);
    const rows = c.tenors.map((t, i) => `<tr><td class="tk">${esc(t)}</td><td>${c.today.vals[i] ?? ""}</td><td>${sign(bp(c.today.vals[i], c.weekAgo?.vals[i]))}</td><td>${sign(bp(c.today.vals[i], c.monthAgo?.vals[i]))}</td></tr>`).join("");
    $("gcbox").innerHTML = `<div class="legend">${series.map(([k, s, col]) => `<span><i style="background:${col}"></i>${esc(k)} · ${esc(s.date)}</span>`).join("")}</div>
      <div class="chart">${svg}</div>
      <div style="overflow-x:auto"><table><thead><tr><th>Tenor</th><th>Yield</th><th>1W chg (bp)</th><th>1M chg (bp)</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="sample">Source: ${esc(c.source)}</p>`;
  }

  // ---- QUIZ: weekly trivia (quiz.json is refreshed each Monday by a GitHub Action) ----
  let qz = null;
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  function quiz() {
    qPlaying = false; clearInterval(qTimer);
    return `<div class="hdr"><h1>Weekly quiz</h1><span class="fn">QUIZ</span><span class="ty" id="qzweek">Ten questions, new every Monday</span></div>
      <div id="qzbox"><p class="dim">Loading questions…</p></div>`;
  }
  function seeded(str) { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296); }
  async function quizLoad() {
    if (!qz) {
      try { const r = await fetch("quiz.json", { cache: "no-cache" }); if (!r.ok) throw 0; qz = await r.json(); }
      catch (e) {
        try {
          const j = await (await fetch("https://opentdb.com/api.php?amount=10&type=multiple&encode=url3986")).json();
          const d = decodeURIComponent;
          qz = { week: "live", source: "Open Trivia DB", questions: j.results.map((q) => ({ category: d(q.category), question: d(q.question), correct: d(q.correct_answer), wrong: q.incorrect_answers.map(d) })) };
        } catch (e2) { if ($("qzbox")) $("qzbox").innerHTML = `<p class="err">Couldn't load this week's quiz. Try again later.</p>`; return; }
      }
      qz.questions.forEach((q, i) => { const rnd = seeded(qz.week + i); q.opts = [q.correct, ...q.wrong].map((o) => [rnd(), o]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); });
    }
    drawQuiz();
  }
  // One question at a time. A correct answer scores 10 to 30 points depending on speed (max 300).
  const QTIME = 30, QMAX = 30, QMIN = 10;
  let qTimer = null, qStart = 0, qPlaying = false;
  const qKey = () => "quiz-v2-" + qz.week;
  function drawQuiz() {
    const box = $("qzbox"); if (!box) return;
    clearInterval(qTimer);
    if (qz.week !== "live" && $("qzweek")) $("qzweek").textContent = "Week of " + qz.week + " · up to 300 points";
    const st = store.get(qKey()) || { ans: [] };
    const total = st.ans.reduce((t, x) => t + x.pts, 0), n = qz.questions.length, i = st.ans.length;
    const credit = `<p class="sample">Questions from ${link("https://opentdb.com/", "Open Trivia DB")} (CC BY-SA 4.0).</p>`;
    const pn = $("pname");
    if (pn) pn.textContent = i >= n ? "QUIZ · Results" : `QUIZ · Question ${i + 1} of ${n}`;
    if (i >= n) {
      const right = st.ans.filter((x) => x.pts > 0).length;
      box.innerHTML = `<div class="final"><b>${total}</b><span>/ ${n * QMAX}</span></div>
        <p>${right} of ${n} correct. Come back Monday for a new set.</p>
        <div style="overflow-x:auto"><table><thead><tr><th>#</th><th>Question</th><th>Answer</th><th>Pts</th></tr></thead><tbody>${qz.questions.map((q, k) =>
          `<tr><td class="dim">${k + 1}</td><td>${esc(q.question)}</td><td class="${st.ans[k].pts ? "now" : "dim"}">${esc(q.correct)}</td><td class="tk">${st.ans[k].pts}</td></tr>`).join("")}</tbody></table></div>${credit}`;
      return;
    }
    if (!qPlaying) {
      if (pn) pn.textContent = "QUIZ · Start";
      box.innerHTML = `<div class="intro"><p class="qq"><b>${n} questions. ${QTIME} seconds each. Up to ${n * QMAX} points.</b></p>
        <p>A correct answer is worth up to ${QMAX} points, and the faster you answer, the more you get. The clock only runs while a question is on screen.</p>
        ${i ? `<p class="dim">You're on question ${i + 1} with ${total} points so far.</p>` : ""}
        <button type="button" class="next" data-play="1">${i ? "Continue ▸" : "Play ▸"}</button></div>${credit}`;
      box.querySelector("[data-play]").focus({ preventScroll: true });
      return;
    }
    const q = qz.questions[i];
    box.innerHTML = `<div class="qhead"><span>Question ${i + 1} of ${n}</span><span>Score <b id="qscore">${total}</b></span></div>
      <div class="qbar"><i id="qfill"></i></div><p class="dim" id="qpts">${QMAX} points</p>
      <div class="q"><p class="dim">${esc(q.category)}</p><p class="qq"><b>${esc(q.question)}</b></p>
      <div class="opts">${q.opts.map((o) => `<button type="button" data-q="${i}" data-a="${esc(o)}">${esc(o)}</button>`).join("")}</div></div>${credit}`;
    qStart = performance.now();
    const tick = () => {
      const left = Math.max(0, QTIME - (performance.now() - qStart) / 1000);
      const f = $("qfill"), p = $("qpts");
      if (!f) return clearInterval(qTimer);
      f.style.width = (left / QTIME) * 100 + "%";
      p.textContent = left > 0 ? `${qPoints(left)} points · ${Math.ceil(left)}s` : "Time's up";
      if (left <= 0) answer(i, null);
    };
    tick(); qTimer = setInterval(tick, 100);
  }
  const qPoints = (left) => Math.round(QMIN + (QMAX - QMIN) * (left / QTIME));
  function answer(i, a) {
    clearInterval(qTimer);
    const st = store.get(qKey()) || { ans: [] };
    if (st.ans.length !== i) return;
    const q = qz.questions[i], left = Math.max(0, QTIME - (performance.now() - qStart) / 1000);
    const pts = a === q.correct && left > 0 ? qPoints(left) : 0;
    st.ans.push({ a, pts }); store.set(qKey(), st);
    const sc = $("qscore"); if (sc) sc.textContent = st.ans.reduce((t, x) => t + x.pts, 0);
    document.querySelectorAll("#qzbox [data-q]").forEach((b) => {
      b.disabled = true;
      if (b.dataset.a === q.correct) b.classList.add("right"); else if (b.dataset.a === a) b.classList.add("wrong");
    });
    const p = $("qpts"); if (p) p.textContent = pts ? `+${pts} points` : a == null ? "Time's up · 0 points" : "Wrong · 0 points";
    const nb = document.createElement("button");
    nb.type = "button"; nb.className = "next"; nb.dataset.next = "1";
    nb.textContent = i + 1 < qz.questions.length ? "Next question ▸" : "See final score ▸";
    $("qzbox").querySelector(".q").appendChild(nb); nb.focus();
  }
  document.addEventListener("click", (e) => {
    if (!qz) return;
    const b = e.target.closest("[data-q]");
    if (b && !b.disabled) return answer(+b.dataset.q, b.dataset.a);
    if (e.target.closest("[data-play]")) { qPlaying = true; drawQuiz(); return; }
    if (e.target.closest("[data-next]")) { drawQuiz(); screen.scrollTop = 0; }
  });

  function menuButtons(list) {
    return `<div class="menu">${list.map((f) => `<button type="button" data-cmd="${f}"><b>${f}</b><span>${esc(FUNCS[f].desc)}</span></button>`).join("")}</div>`;
  }

  function menu(sec) {
    const list = Object.keys(FUNCS).filter((f) => !FUNCS[f].on || FUNCS[f].on.includes(sec.type));
    return header(sec.name, "MENU", sec.type) + menuButtons(list);
  }

  function help() {
    return `<div class="hdr"><h1>How this works</h1><span class="fn">HELP</span><span class="ty">User guide</span></div>
      <div class="grid2"><div>
        <p>This site is a terminal. You load a <b>security</b>, then run a <b>function</b> on it.</p>
        <p>Type <b>EVAN PFEIFER DES</b> and press Enter. That loads me and opens my description. After that, any function you type runs on me, so <b>GP</b> alone shows my career chart.</p>
        <p>My projects are securities too. Type <b>PORT</b> to list them, then load one by ticker, like <b>NBA DES</b>.</p>
        <p>Suggestions appear as you type. Use the arrow keys and Tab to pick one. The keys along the bottom work as buttons, and F1 to F8 work on a keyboard.</p>
      </div><div>
        <h2 style="margin-top:0">Functions</h2>${menuButtons(Object.keys(FUNCS).filter((f) => f !== "HELP"))}
      </div></div>`;
  }

  // ---- command parsing ----
  function run(raw) {
    const text = raw.toUpperCase().replace(/<?\bGO\b>?/g, " ").replace(/\s+/g, " ").trim();
    if (!text) return;
    const words = text.split(" ");
    const last = words[words.length - 1];
    let fn = FUNCS[last] ? last : null;
    let secText = fn ? words.slice(0, -1).join(" ") : text;
    let sec = current;
    if (secText) {
      sec = findSec(secText);
      if (!sec) return show(`<p class="err">Unknown security or function: ${esc(text)}</p>
        <p class="dim">Try <b>EVAN PFEIFER DES</b>, <b>PORT</b> or <b>HELP</b>.</p>`);
      fn = fn || "DES";
    }
    const f = FUNCS[fn];
    if (f.on && !f.on.includes(sec.type)) {
      return show(`<p class="err">${fn} is not available for ${esc(sec.name)}.</p>${menu(sec)}`);
    }
    current = sec;
    loadedEl.textContent = sec.type === "PERSON" ? sec.name : sec.id + " PROJ";
    $("pname").textContent = (sec.type === "PERSON" ? sec.name : sec.id) + " " + fn + " · " + f.desc;
    show(f.run(sec));
    if (fn === "WCLK") tick();
    if (f.after) f.after(sec);
    try { history.replaceState(null, "", "#" + (sec === secs[0] ? "" : sec.id + "-") + fn.toLowerCase()); } catch (e) {}
  }
  const show = (html) => { screen.innerHTML = html; screen.scrollTop = 0; };

  // ---- autocomplete ----
  let items = [], sel = -1;
  function suggest() {
    const t = input.value.toUpperCase().replace(/\s+/g, " ").trimStart();
    items = [];
    if (t) {
      const words = t.split(" "), lastW = words[words.length - 1], head = words.slice(0, -1).join(" ");
      // securities matching what's typed
      secs.forEach((s) => {
        const a = s.aliases.find((a) => a.startsWith(t.trim()));
        if (a) items.push({ val: a + " ", label: a, desc: s.type === "PERSON" ? "Person · load me" : "Project · " + s.name });
      });
      // functions for the security typed so far (or the loaded one)
      const sec = head ? findSec(head) : current;
      if (sec || !head) {
        Object.keys(FUNCS).forEach((f) => {
          const ok = !FUNCS[f].on || (sec && FUNCS[f].on.includes(sec.type));
          if (ok && f.startsWith(lastW)) items.push({ val: (head ? head + " " : "") + f, label: (head ? head + " " : "") + f, desc: FUNCS[f].desc, go: true });
        });
      }
    }
    items = items.slice(0, 8);
    sel = items.length ? 0 : -1;
    draw();
  }
  function draw() {
    ac.hidden = !items.length;
    ac.innerHTML = items.map((it, i) => `<li role="option" data-i="${i}" aria-selected="${i === sel}"><b>${esc(it.label)}</b><span>${esc(it.desc)}</span></li>`).join("");
  }
  // On touch screens, keep the on-screen keyboard down unless the visitor taps the command line.
  const touch = matchMedia("(pointer: coarse)").matches;
  const focusInput = () => { if (!touch) input.focus({ preventScroll: true }); };
  function pick(i, go) {
    const it = items[i];
    if (!it) return;
    input.value = it.val;
    items = []; draw();
    if (go && (it.go || touch)) submit();
    else { input.focus(); suggest(); }
  }
  function submit() {
    const v = input.value;
    input.value = ""; items = []; draw();
    if (touch) input.blur();
    run(v);
  }

  input.addEventListener("input", suggest);
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" && items.length) { sel = (sel + 1) % items.length; draw(); e.preventDefault(); }
    else if (e.key === "ArrowUp" && items.length) { sel = (sel - 1 + items.length) % items.length; draw(); e.preventDefault(); }
    else if (e.key === "Tab" && items.length) { pick(sel, false); e.preventDefault(); }
    else if (e.key === "Escape") { items = []; draw(); }
  });
  ac.addEventListener("mousedown", (e) => {
    const li = e.target.closest("li");
    if (li) { e.preventDefault(); pick(+li.dataset.i, true); }
  });
  $("cmd").addEventListener("submit", (e) => { e.preventDefault(); submit(); });

  // clickable commands anywhere on screen
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-cmd]");
    if (el) { run(el.dataset.cmd); if (touch) input.blur(); else focusInput(); }
  });

  // ---- function keys ----
  $("fkeys").innerHTML = FKEYS.map((f, i) => `<button type="button" data-cmd="${f}" title="${esc(FUNCS[f].desc)}"><span>F${i + 1}</span>${f}</button>`).join("");
  document.addEventListener("keydown", (e) => {
    const m = /^F([1-8])$/.exec(e.key);
    if (m) { e.preventDefault(); run(FKEYS[m[1] - 1]); }
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && document.activeElement !== input && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) input.focus();
  });

  // ---- clocks ----
  const mins = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
  function clockState(c, now) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: c.tz, hour: "2-digit", minute: "2-digit", second: "2-digit", weekday: "short", hourCycle: "h23" })
      .formatToParts(now).map((p) => [p.type, p.value]));
    const t = +parts.hour * 60 + +parts.minute;
    const open = !["Sat", "Sun"].includes(parts.weekday) && t >= mins(c.open) && t < mins(c.close);
    return { hm: `${parts.hour}:${parts.minute}`, hms: `${parts.hour}:${parts.minute}:${parts.second}`, open };
  }
  function tick() {
    const now = new Date();
    const st = S.clocks.map((c) => [c, clockState(c, now)]);
    $("clocks").innerHTML = st.map(([c, s]) => `<div class="clk ${s.open ? "" : "closed"}" title="${esc(c.code)} market ${s.open ? "open" : "closed"}"><i></i><span>${esc(c.code)}</span><b>${s.hm}</b></div>`).join("");
    const big = $("bigclocks");
    if (big) big.innerHTML = st.map(([c, s]) => `<div class="${s.open ? "" : "closed"}"><span class="dim">${esc(c.code)} · ${s.open ? "Market open" : "Market closed"}</span><b>${s.hms}</b><span class="dim">Hours ${esc(c.open)}–${esc(c.close)}</span></div>`).join("");
  }
  tick();
  setInterval(tick, 1000);

  // ---- start ----
  const fromHash = () => {
    const h = location.hash.slice(1).toUpperCase();
    if (!h) return null;
    const [a, b] = h.split("-");
    return b ? `${a} ${b}` : `EVAN PFEIFER ${a}`;
  };
  // ---- daily quote: quote.json is refreshed each morning by a GitHub Action ----
  const dayIndex = () => { const d = new Date(); return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5); };
  async function quote() {
    try {
      const r = await fetch("quote.json", { cache: "no-cache" });
      if (r.ok) { const q = await r.json(); if (q.text) return q; }
    } catch (e) {}
    return S.quotes[dayIndex() % S.quotes.length];
  }
  // First visit date, kept only in this visitor's browser.
  function sinceLine() {
    let first = null;
    try {
      first = localStorage.getItem("evanberg-first-visit");
      if (!first) {
        const d = new Date();
        localStorage.setItem("evanberg-first-visit", `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
        return "Welcome, new visitor.";
      }
    } catch (e) { return "Welcome, new visitor."; }
    const [y, m] = first.split("-").map(Number);
    const label = new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "short", year: "numeric" });
    return `Thank you for being a visitor since ${label}.`;
  }
  function landing() {
    loadedEl.textContent = "READY ▸";
    $("pname").textContent = "Home";
    show(`<div class="landing"><figure><blockquote id="qt">&nbsp;</blockquote><figcaption id="qa"></figcaption></figure>
      <p class="hint">EVAN PFEIFER DES &lt;GO&gt; &nbsp;·&nbsp; HELP &lt;GO&gt;</p>
      <p class="since">${esc(sinceLine())}</p></div>`);
    input.value = "EVAN PFEIFER DES";
    quote().then((q) => {
      const t = $("qt"), a = $("qa");
      if (!t) return;
      t.textContent = q.text.trim().replace(/^["“]+|["”]+$/g, "");
      a.innerHTML = "— " + (q.source ? `<a href="https://zenquotes.io/" target="_blank" rel="noopener" title="Quote of the day from ZenQuotes">${esc(q.author)}</a>` : esc(q.author));
    });
  }

  const route = () => { const c = fromHash(); if (c) run(c); else landing(); };
  $("brand").addEventListener("click", (e) => {
    e.preventDefault();
    try { history.pushState(null, "", location.pathname); } catch (err) {}
    landing();
    focusInput();
  });
  addEventListener("popstate", route);
  route();
  focusInput();
}
