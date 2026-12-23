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
  function pick(i, go) {
    const it = items[i];
    if (!it) return;
    input.value = it.val;
    items = []; draw();
    if (go && it.go) submit();
    else { input.focus(); suggest(); }
  }
  function submit() {
    const v = input.value;
    input.value = ""; items = []; draw();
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
    if (el) { run(el.dataset.cmd); input.focus({ preventScroll: true }); }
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
      a.textContent = "— " + q.author;
      if (q.source) a.insertAdjacentHTML("beforeend", ` <a class="src" href="https://zenquotes.io/" target="_blank" rel="noopener">via ZenQuotes</a>`);
    });
  }

  const route = () => { const c = fromHash(); if (c) run(c); else landing(); };
  $("brand").addEventListener("click", (e) => {
    e.preventDefault();
    try { history.pushState(null, "", location.pathname); } catch (err) {}
    landing();
    input.focus({ preventScroll: true });
  });
  addEventListener("popstate", route);
  route();
  input.focus({ preventScroll: true });
}
