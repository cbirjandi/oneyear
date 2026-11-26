/* =====================================================================
   ENGINE — map movement, dialogue, dice, menus, horse ride.
   The story lives in story.js; you shouldn't need to edit this file.
   ===================================================================== */
(() => {
  "use strict";

  const S = window.STORY, ART = window.ART, P = ART.P;
  const $ = (s) => document.querySelector(s);
  const W = 256, H = 192, T = 16;
  const SAVE_KEY = "oneyear-save-v2";
  const STATS = ["STR", "DEX", "CON", "INT", "WIS", "CHA"];
  const STAT_NAMES = { STR: "STRENGTH", DEX: "DEXTERITY", CON: "CONSTITUTION", INT: "INTELLIGENCE", WIS: "WISDOM", CHA: "CHARISMA" };
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  const canvas = $("#game");
  const ctx = canvas.getContext("2d");
  canvas.width = W; canvas.height = H;
  ctx.imageSmoothingEnabled = false;

  let state = newState();
  let mode = "title";       // title | black | map | ride | ridefreeze
  let M = null;             // current map
  let R = null;             // current ride
  let ui = null;            // active input handler { key(action) }
  let D = null;             // active dialogue
  let typing = null;
  let heldDirs = [];
  let needRelease = false;
  let tapDir = null;          // a quick tap still moves one tile
  let playerScreenY = 0;

  /* ---------------- helpers ---------------- */
  function newState(classes) {
    return { ch: 0, map: null, pos: null, vars: { ...S.defaults }, classes: classes || {}, objective: "", pov: null };
  }
  const chapter = () => S.chapters[state.ch];
  const char = (k) => S.characters[k] || { name: k, color: P.white };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const cap = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);
  const fill = (text) => String(text ?? "").replace(/\{(\w+)\}/g, (m, k) => {
    if (k in state.vars) return state.vars[k];
    const low = k.charAt(0).toLowerCase() + k.slice(1);
    return low in state.vars ? cap(state.vars[low]) : m;
  });
  function evalCond(expr) {
    const m = String(expr).match(/^\s*(\w+)\s*(>=|<=|==|!=|>|<)\s*(.+?)\s*$/);
    if (!m) return false;
    const a = state.vars[m[1]];
    let b = m[3].replace(/^["']|["']$/g, "");
    if (b !== "" && !isNaN(b)) b = Number(b);
    return { ">=": a >= b, "<=": a <= b, ">": a > b, "<": a < b, "==": a == b, "!=": a != b }[m[2]]; // eslint-disable-line eqeqeq
  }
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {} }
  function loadSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; } }
  function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }

  /* ---------------- classes & stats ---------------- */
  const party = () => S.party || [];
  const classOf = (k) => (state.classes || {})[k];
  const needsClasses = () => party().some((k) => !S.classes[classOf(k)]);
  function statsFor(k) {
    const base = char(k).stats || {};
    const bonus = (S.classes[classOf(k)] || {}).bonus || {};
    const out = {};
    STATS.forEach((s) => { out[s] = (base[s] || 0) + (bonus[s] || 0); });
    return out;
  }
  function applyClassVars() { party().forEach((k) => { if (classOf(k)) state.vars[k + "Class"] = classOf(k); }); }

  /* ---------------- panels & menus ---------------- */
  function panel(html, cls = "") {
    const p = $("#panel");
    p.className = cls;
    p.innerHTML = `<div class="box">${html}</div>`;
    return p;
  }
  function closePanel() { $("#panel").className = "hidden"; $("#panel").innerHTML = ""; }
  const panelOpen = () => !$("#panel").classList.contains("hidden");

  // Keyboard/touch list with a ▶ cursor
  function listMenu(el, items, onPick, opts = {}) {
    let sel = opts.start || 0, done = false;
    el.innerHTML = items.map((it, i) =>
      `<div class="opt" data-i="${i}">${esc(it.label)}${it.tag ? `<span class="tag">${esc(it.tag)}</span>` : ""}</div>`).join("");
    const els = [...el.children];
    const render = () => { els.forEach((e, i) => e.classList.toggle("sel", i === sel)); if (opts.onMove) opts.onMove(sel); };
    const pick = (i) => { if (done) return; done = true; ui = null; onPick(i); };
    els.forEach((e, i) => {
      e.onpointerenter = () => { sel = i; render(); };
      e.onclick = (ev) => { ev.stopPropagation(); pick(i); };
    });
    ui = { key(a) {
      if (a === "up") { sel = (sel + items.length - 1) % items.length; render(); }
      else if (a === "down") { sel = (sel + 1) % items.length; render(); }
      else if (a === "a") pick(sel);
      else if (a === "b" && opts.back) { done = true; ui = null; opts.back(); }
    } };
    render();
  }

  function spriteCanvas(key) {
    const c = document.createElement("canvas");
    c.width = 16; c.height = 16; c.className = "sprite";
    const look = char(key).look;
    if (look) ART.person(c.getContext("2d"), 0, 0, look, 0);
    return c;
  }

  function showError(msg) {
    hideDialog();
    panel(`<h3>STORY ERROR</h3><p>${esc(msg)}</p><p class="dim">Check story.js for a typo.</p><div class="menu" id="em"></div>`);
    listMenu($("#em"), [{ label: "TITLE SCREEN" }], titleScreen);
  }

  /* ---------------- title / new game ---------------- */
  function titleScreen() {
    mode = "title"; M = null; R = null;
    hideDialog(); hud();
    const saved = loadSave();
    const items = [], acts = [];
    if (saved && saved.map && S.chapters[saved.ch] && S.chapters[saved.ch].maps[saved.map]) {
      items.push({ label: "CONTINUE" }); acts.push(() => continueGame(saved));
    }
    items.push({ label: "NEW GAME" }); acts.push(newGame);
    if (S.chapters.length > 1) S.chapters.forEach((c, i) => {
      items.push({ label: `CHAPTER ${c.number}` });
      acts.push(() => { state = newState(); chooseClasses(() => startChapter(i)); });
    });
    panel(`<h1>${esc(S.title)}</h1><h2>${esc(S.subtitle)}</h2><div class="menu" id="tm"></div>`, "title");
    listMenu($("#tm"), items, (i) => acts[i]());
  }

  function newGame() { state = newState(); chooseClasses(() => startChapter(0)); }

  function continueGame(saved) {
    state = saved;
    state.classes = state.classes || {};
    const go = () => { applyClassVars(); closePanel(); enterMap(state.map, state.pos); };
    needsClasses() ? chooseClasses(go) : go();
  }

  function chooseClasses(done, i = 0) {
    if (i >= party().length) { applyClassVars(); closePanel(); return done(); }
    const key = party()[i], c = char(key), names = Object.keys(S.classes);
    const bonus = (b) => Object.entries(b || {}).map(([k, v]) => `+${v} ${k}`).join("  ");
    panel(`<h3>CHOOSE A CLASS</h3>
      <div class="who"><span id="cs-sprite"></span><h2 style="color:${c.color}">${esc(c.name.toUpperCase())}</h2></div>
      <div class="menu" id="cm"></div>
      <p id="cs-desc" class="desc"></p>`);
    $("#cs-sprite").appendChild(spriteCanvas(key));
    listMenu($("#cm"), names.map((n) => ({ label: n.toUpperCase() })), (j) => {
      state.classes[key] = names[j];
      chooseClasses(done, i + 1);
    }, { onMove: (j) => { const cl = S.classes[names[j]]; $("#cs-desc").innerHTML = `${esc(cl.desc)}<br><span class="good">${bonus(cl.bonus)}</span>`; } });
  }

  function startChapter(i) {
    state = newState(state.classes);
    state.ch = i;
    applyClassVars();
    const ch = chapter();
    mode = "black"; M = null; hud();
    panel(`<h3>CHAPTER ${ch.number}</h3><h2 class="quote">"${esc(ch.title)}"</h2><div class="menu" id="sm"></div>`);
    listMenu($("#sm"), [{ label: "START" }], () => { closePanel(); runScene(ch.start); });
  }

  /* ---------------- maps ---------------- */
  function enterMap(id, pos) {
    const def = chapter().maps[id];
    if (!def) return showError(`Map "${id}" not found.`);
    const layout = S.layouts[def.layout];
    if (!layout) return showError(`Layout "${def.layout}" not found.`);
    const [x, y] = pos || def.start;
    M = { id, def, layout, w: layout[0].length, h: layout.length,
          p: { x, y, tx: x, ty: y, t: 0, moving: false, dir: "down", frame: 0, key: def.player } };
    state.map = id; state.pos = [x, y];
    if (!pos && def.objective) state.objective = def.objective;
    mode = "map"; hideDialog(); hud(); save();
    needRelease = true;
    if (state.pov !== def.player) povCard(def.player);
  }

  function povCard(who) {
    state.pov = who; save();
    const c = char(who), cls = classOf(who);
    panel(`<h3>NOW PLAYING</h3><div class="big" id="pov-sprite"></div>
      <h2 style="color:${c.color}">${esc(c.name.toUpperCase())}</h2>
      ${cls ? `<p class="dim">LV 1 ${esc(cls.toUpperCase())}</p>` : ""}
      <div class="menu" id="pm"></div>`);
    $("#pov-sprite").appendChild(spriteCanvas(who));
    listMenu($("#pm"), [{ label: "START" }], () => { closePanel(); needRelease = true; });
  }

  const things = () => (M.def.things || []).filter((t) => !t.if || evalCond(t.if));
  const thingAt = (x, y) => things().find((t) => t.at[0] === x && t.at[1] === y);
  const tileAt = (x, y) => (M.layout[y] || "")[x];
  const walkable = (x, y) => x >= 0 && y >= 0 && x < M.w && y < M.h && !ART.SOLID.has(tileAt(x, y)) && !thingAt(x, y);

  function interact(th) { if (th.talk) runScene(th.talk); }

  function updateMap(dt) {
    const p = M.p;
    if (p.moving) {
      p.t += dt / 0.14;
      if (p.t < 1) return;
      p.x = p.tx; p.y = p.ty; p.moving = false; p.t = 0;
      state.pos = [p.x, p.y]; save();
    }
    if (ui || D || panelOpen()) return;
    const d = heldDirs[heldDirs.length - 1] || tapDir;
    tapDir = null;
    if (!d) { needRelease = false; return; }
    if (needRelease) return;
    p.dir = d;
    const nx = p.x + DIRS[d][0], ny = p.y + DIRS[d][1];
    const th = thingAt(nx, ny);
    if (th) { needRelease = true; return interact(th); }
    if (walkable(nx, ny)) { p.tx = nx; p.ty = ny; p.moving = true; p.t = 0; p.frame = p.frame === 1 ? 2 : 1; }
  }

  function mapAction() {
    if (!M || M.p.moving) return;
    const [dx, dy] = DIRS[M.p.dir];
    const th = thingAt(M.p.x + dx, M.p.y + dy);
    if (th) interact(th);
  }

  function drawMap(now) {
    const p = M.p;
    const px = p.moving ? p.x + (p.tx - p.x) * p.t : p.x;
    const py = p.moving ? p.y + (p.ty - p.y) * p.t : p.y;
    const mw = M.w * T, mh = M.h * T;
    const cx = Math.round(mw <= W ? (mw - W) / 2 : Math.max(0, Math.min(mw - W, px * T + 8 - W / 2)));
    const cy = Math.round(mh <= H ? (mh - H) / 2 - 8 : Math.max(0, Math.min(mh - H, py * T + 8 - H / 2)));
    ctx.fillStyle = P.black; ctx.fillRect(0, 0, W, H);
    for (let ty = 0; ty < M.h; ty++) {
      for (let tx = 0; tx < M.w; tx++) {
        const sx = tx * T - cx, sy = ty * T - cy;
        if (sx > -T && sx < W && sy > -T && sy < H) ART.tile(ctx, tileAt(tx, ty), sx, sy, tx, ty);
      }
    }
    const ents = things().filter((t) => t.sprite).map((t) => ({ y: t.at[1], draw: () => {
      const sx = t.at[0] * T - cx, sy = t.at[1] * T - cy;
      if (t.sprite === "horse") ART.horse(ctx, sx, sy, Math.floor(now / 600) % 2 ? 0 : 0);
      else ART.person(ctx, sx, sy, char(t.sprite).look, 0);
    } }));
    playerScreenY = py * T - cy;
    ents.push({ y: py, draw: () => ART.person(ctx, Math.round(px * T - cx), Math.round(py * T - cy), char(p.key).look, p.moving ? p.frame : 0) });
    ents.sort((a, b) => a.y - b.y).forEach((e) => e.draw());
  }

  /* ---------------- HUD ---------------- */
  function hud() {
    const show = mode === "map" && state.objective;
    $("#hud").classList.toggle("hidden", !show);
    if (show) $("#hud").textContent = fill(state.objective);
  }

  /* ---------------- scenes & dialogue ---------------- */
  function runScene(id) {
    const sc = chapter().scenes[id];
    if (!sc) return showError(`Scene "${id}" not found.`);
    if (sc.set) Object.assign(state.vars, sc.set);
    if (sc.objective) { state.objective = sc.objective; hud(); }
    if (sc.branch) {
      for (const b of sc.branch) {
        if ("else" in b) return runScene(b.else);
        if (evalCond(b.if)) return runScene(b.go);
      }
      return showError(`Scene "${id}": no branch matched.`);
    }
    if (sc.type === "ride") return startRide(sc.next);
    if (sc.type === "end") return endChapter(sc);
    save();
    showDialog(sc.say || [], () => {
      const choices = (sc.choices || []).filter((c) => !c.if || evalCond(c.if));
      if (choices.length) return showChoices(choices);
      follow(sc.next);
    });
  }

  function follow(next) {
    if (!next) { hideDialog(); needRelease = true; save(); return; }
    if (next.startsWith("map:")) { hideDialog(); return enterMap(next.slice(4)); }
    runScene(next);
  }

  function pickChoice(ch) {
    if (ch.set) Object.assign(state.vars, ch.set);
    if (ch.roll) rollDice(ch.roll, (ok) => follow(ok ? ch.roll.success : ch.roll.fail));
    else follow(ch.next);
  }

  function showDialog(lines, done) {
    if (!lines.length) return done();
    D = { lines, i: 0, done, choosing: false };
    // keep the box out of the way of the player
    $("#dialog").classList.toggle("top", mode === "map" && playerScreenY > H * 0.5);
    $("#dialog").classList.remove("hidden");
    showLine();
    ui = { key(a) { if (a === "a") advance(); } };
  }

  function showLine() {
    const [sp, text] = D.lines[D.i];
    const c = sp ? char(sp) : null;
    const name = $("#dlg-name");
    name.textContent = c ? c.name.toUpperCase() : "";
    name.style.color = c ? c.color : "";
    name.classList.toggle("hidden", !c);
    $("#dlg-choices").innerHTML = "";
    $("#dlg-next").classList.add("hidden");
    $("#dlg-text").classList.toggle("narr", !c);
    typeText(fill(text));
  }

  function typeText(str) {
    const el = $("#dlg-text");
    if (typing) clearInterval(typing.timer);
    const chars = Array.from(str);
    let i = 0;
    el.textContent = "";
    typing = {
      finish() { clearInterval(this.timer); el.textContent = str; typing = null; $("#dlg-next").classList.remove("hidden"); },
      timer: setInterval(() => { i++; el.textContent = chars.slice(0, i).join(""); if (i >= chars.length) typing.finish(); }, 25)
    };
  }

  function advance() {
    if (!D || D.choosing) return;
    if (typing) return typing.finish();
    if (D.i < D.lines.length - 1) { D.i++; showLine(); return; }
    ui = null;
    D.done();
  }

  function showChoices(choices) {
    if (!D) { D = { lines: [["", ""]], i: 0 }; $("#dialog").classList.remove("hidden"); showLine(); }
    D.choosing = true;
    $("#dlg-next").classList.add("hidden");
    const items = choices.map((c) => ({
      label: fill(c.text),
      tag: c.roll ? `${c.roll.stat} ${c.roll.dc}` : ""
    }));
    listMenu($("#dlg-choices"), items, (i) => pickChoice(choices[i]));
  }

  function hideDialog() {
    if (typing) { clearInterval(typing.timer); typing = null; }
    D = null;
    $("#dialog").classList.add("hidden");
    $("#dlg-choices").innerHTML = "";
    if (ui && !panelOpen()) ui = null;
  }

  /* ---------------- dice ---------------- */
  function rollDice(roll, cb) {
    const c = char(roll.who);
    const mod = statsFor(roll.who)[roll.stat] || 0;
    panel(`<h3>${esc(c.name.toUpperCase())}: ${STAT_NAMES[roll.stat] || roll.stat} CHECK</h3>
      <p class="dim">NEED ${roll.dc} OR HIGHER</p>
      <div class="die" id="die">?</div>
      <p id="rmath"></p><p id="rres"></p><div class="menu" id="dm"></div>`);
    ui = { key() {} };
    const die = $("#die");
    const spin = setInterval(() => { die.textContent = 1 + Math.floor(Math.random() * 20); }, 60);
    setTimeout(() => {
      clearInterval(spin);
      const d = 1 + Math.floor(Math.random() * 20);
      const total = d + mod;
      const ok = d === 20 || (d !== 1 && total >= roll.dc);
      die.textContent = d;
      $("#rmath").textContent = `${d} ${mod >= 0 ? "+" : "-"} ${Math.abs(mod)} ${roll.stat} = ${total}`;
      const res = $("#rres");
      res.textContent = d === 20 ? "CRITICAL!" : d === 1 ? "CRITICAL FAIL" : ok ? "SUCCESS" : "FAIL";
      res.className = ok ? "good" : "bad";
      listMenu($("#dm"), [{ label: "OK" }], () => { closePanel(); cb(ok); });
    }, 900);
  }

  /* ---------------- menu ---------------- */
  function openMenu() {
    if (mode !== "map" || ui || D || panelOpen() || M.p.moving) return;
    const sheet = (k) => {
      const c = char(k), cls = classOf(k), st = statsFor(k);
      return `<div class="sheet"><div class="sheet-head" style="color:${c.color}">${esc(c.name.toUpperCase())}<span class="dim">${cls ? ` LV1 ${esc(cls.toUpperCase())}` : ""}</span></div>
        <div class="stats">${STATS.map((s) => `<div>${s}<b>${st[s] >= 0 ? "+" : ""}${st[s]}</b></div>`).join("")}</div></div>`;
    };
    panel(`<h3>MENU</h3>${party().map(sheet).join("")}<div class="menu" id="mm"></div>`);
    listMenu($("#mm"), [{ label: "RESUME" }, { label: "CHANGE CLASSES" }, { label: "RESTART CHAPTER" }, { label: "TITLE SCREEN" }], (i) => {
      if (i === 0) { closePanel(); needRelease = true; }
      if (i === 1) { state.classes = {}; chooseClasses(() => { save(); needRelease = true; }); }
      if (i === 2) startChapter(state.ch);
      if (i === 3) titleScreen();
    }, { back: () => { closePanel(); needRelease = true; } });
  }

  function endChapter(sc) {
    hideDialog();
    const next = S.chapters[state.ch + 1];
    panel(`<h2>${esc(fill(sc.title || "CHAPTER COMPLETE"))}</h2><p>${esc(fill(sc.text || ""))}</p><div class="menu" id="xm"></div>`);
    const items = next ? [{ label: `CHAPTER ${next.number}` }, { label: "TITLE SCREEN" }] : [{ label: "TITLE SCREEN" }];
    listMenu($("#xm"), items, (i) => {
      if (next && i === 0) startChapter(state.ch + 1);
      else { clearSave(); titleScreen(); }
    });
  }

  /* ---------------- horse ride ---------------- */
  const GROUND = 168, HX = 36;
  const SKY = ["#ef7d57", "#b13e53", "#5d275d", "#29366f", "#1a1c2c"];
  const HILL = ["#b13e53", "#5d275d", "#333c57", "#29366f", "#29366f"];
  const STARS = Array.from({ length: 30 }, (_, i) => [(i * 97) % W, (i * 53) % 90 + 4]);

  function startRide(next) {
    hideDialog(); mode = "ride"; M = null; hud();
    const cfg = S.ride;
    R = { next, t: 0, dist: 0, hy: 0, vy: 0, bouquet: cfg.bouquetMax, obs: [], spawn: 1.4, lastAir: false,
          inv: 0, msg: "", msgT: 0, phase: "count", count: 3, uchiX: null, petals: [] };
    ui = { key(a) { if (a === "a" || a === "up") rideJump(); } };
  }

  function rideJump() { if (R && R.phase === "ride" && R.hy <= 0) R.vy = 260; }

  function rideSpawn() {
    const air = R.t > 5 && !R.lastAir && Math.random() < 0.3;
    if (air) {
      R.obs.push({ kind: "bird", x: W + 10, air: true, ph: Math.random() * 6 });
      R.lastAir = true; R.spawn = 1.3 + Math.random() * 0.6;
    } else {
      const kinds = ["log", "cone", "crate"];
      R.obs.push({ kind: kinds[Math.floor(Math.random() * kinds.length)], x: W + 10, air: false });
      R.lastAir = false;
      R.spawn = 1.1 + Math.random() * 0.8 - Math.min(0.35, (R.t / S.ride.seconds) * 0.35);
    }
  }

  function rideHit() {
    if (R.inv > 0) return;
    R.inv = 1.2;
    if (R.bouquet > 0) {
      R.bouquet--;
      for (let i = 0; i < 6; i++) R.petals.push({ x: HX + 22, y: GROUND - R.hy - 28, vx: -30 - Math.random() * 60, vy: -Math.random() * 80 });
    }
    R.msg = R.bouquet > 0 ? "LOST A FEW PETALS" : "THE FLOWERS ARE GONE";
    R.msgT = 1.4;
  }

  function updateRide(dt) {
    const cfg = S.ride;
    if (R.phase === "count") { R.count -= dt; if (R.count <= 0) R.phase = "ride"; return; }
    const p = Math.min(1, R.t / cfg.seconds);
    const speed = R.phase === "arrive" ? Math.max(30, Math.min(160, (R.uchiX - 60) * 1.5)) : 115 + 50 * p;
    R.t += dt; R.dist += speed * dt;
    if (R.hy > 0 || R.vy > 0) { R.vy -= 700 * dt; R.hy += R.vy * dt; if (R.hy <= 0) { R.hy = 0; R.vy = 0; } }
    R.inv = Math.max(0, R.inv - dt); R.msgT = Math.max(0, R.msgT - dt);

    if (R.phase === "ride") {
      if (R.t < cfg.seconds) { R.spawn -= dt; if (R.spawn <= 0) rideSpawn(); }
      else if (!R.obs.length) { R.phase = "arrive"; R.uchiX = W + 10; }
    }
    const hx1 = HX + 6, hx2 = HX + 28, hTop = GROUND - R.hy - 26, hBot = GROUND - R.hy - 2;
    for (const o of R.obs) {
      o.x -= (o.air ? speed * 1.15 : speed) * dt;
      const art = ART.obstacles[o.kind];
      const ow = art.w * 2, oh = art.h * 2;
      if (o.air) { o.bob = Math.round(Math.sin(R.t * 6 + o.ph) * 2); o.y = GROUND - 58 + o.bob; }
      else o.y = GROUND - oh;
      if (o.x + ow - 3 > hx1 && o.x + 3 < hx2 && hBot > o.y + 2 && hTop < o.y + oh) rideHit();
    }
    R.obs = R.obs.filter((o) => o.x > -30);
    for (const pt of R.petals) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 200 * dt; }
    R.petals = R.petals.filter((pt) => pt.y < H);

    if (R.phase === "arrive") {
      R.uchiX -= speed * dt;
      if (R.uchiX <= 62) { R.uchiX = 62; R.phase = "done"; rideFinish(); }
    }
  }

  function drawRide(now) {
    const cfg = S.ride;
    const p = Math.min(1, R.t / cfg.seconds);
    const step = Math.min(4, Math.floor(p * 5));
    ctx.fillStyle = SKY[step]; ctx.fillRect(0, 0, W, H);
    if (step >= 3) { ctx.fillStyle = P.white; STARS.forEach(([x, y]) => ctx.fillRect(x, y, 1, 1)); }
    // sun / moon
    ctx.fillStyle = step >= 3 ? P.white : P.yellow;
    const sy = 30 + step * 10;
    ctx.fillRect(196, sy, 12, 12); ctx.fillRect(194, sy + 2, 16, 8); ctx.fillRect(198, sy - 2, 8, 16);
    // hills (stepped)
    ctx.fillStyle = HILL[step];
    for (let x = 0; x < W; x += 4) {
      const wx = x + R.dist * 0.2;
      const h = 30 + Math.round((Math.sin(wx * 0.02) * 12 + Math.sin(wx * 0.053) * 6) / 2) * 2;
      ctx.fillRect(x, GROUND - h, 4, h);
    }
    // buildings
    const off = Math.floor(R.dist * 0.5) % 64;
    for (let i = -1; i < W / 64 + 2; i++) {
      const seed = Math.floor(R.dist * 0.5 / 64) + i;
      const bh = 20 + ((seed * 37) % 5) * 6, bx = i * 64 - off + 10;
      ctx.fillStyle = P.dark; ctx.fillRect(bx, GROUND - bh, 30, bh);
      ctx.fillStyle = step >= 2 ? P.yellow : P.gray;
      for (let wy = GROUND - bh + 4; wy < GROUND - 4; wy += 6) for (let wx = bx + 4; wx < bx + 28; wx += 8) if ((wx + wy + seed) % 3) ctx.fillRect(wx, wy, 3, 3);
    }
    // road
    ctx.fillStyle = P.dark; ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.fillStyle = P.gray; ctx.fillRect(0, GROUND, W, 2);
    ctx.fillStyle = P.yellow;
    for (let x = -(Math.floor(R.dist) % 24); x < W; x += 24) ctx.fillRect(x, GROUND + 12, 10, 2);
    // Uchi
    if (R.uchiX !== null) {
      const ux = Math.round(R.uchiX) + 40;
      ctx.fillStyle = P.black; ctx.fillRect(ux - 4, GROUND - 74, 108, 8);
      ctx.fillStyle = P.dark; ctx.fillRect(ux, GROUND - 66, 100, 66);
      ctx.fillStyle = P.white; ctx.fillRect(ux + 26, GROUND - 60, 48, 14);
      ctx.fillStyle = P.red; ctx.font = "8px 'Press Start 2P', monospace"; ctx.textAlign = "center";
      ctx.fillText("UCHI", ux + 50, GROUND - 49); ctx.textAlign = "left";
      ctx.fillStyle = P.yellow; ctx.fillRect(ux + 8, GROUND - 38, 22, 16); ctx.fillRect(ux + 70, GROUND - 38, 22, 16);
      ctx.fillStyle = P.brown; ctx.fillRect(ux + 40, GROUND - 32, 20, 32);
      ctx.fillStyle = P.red; ctx.fillRect(ux + 34, GROUND - 40, 4, 6); ctx.fillRect(ux + 62, GROUND - 40, 4, 6);
    }
    // obstacles
    for (const o of R.obs) ART.obstacle(ctx, o.kind, Math.round(o.x), Math.round(o.y), 2, Math.floor(now / 150) % 2);
    // horse + rider
    const blink = R.inv > 0 && Math.floor(R.inv * 10) % 2 === 0;
    if (!blink) {
      const gallop = (R.phase === "ride" || R.phase === "arrive") && R.hy === 0 ? Math.floor(now / 120) % 2 : 0;
      ART.horse(ctx, HX, Math.round(GROUND - R.hy - 32), gallop, 2, char("cameron").look, R.bouquet);
    }
    ctx.fillStyle = P.red;
    for (const pt of R.petals) ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 2, 2);
    // HUD: progress + bouquet
    ctx.fillStyle = P.black; ctx.fillRect(0, 0, W, 14);
    ctx.fillStyle = P.gray; ctx.fillRect(8, 5, 160, 4);
    ctx.fillStyle = P.yellow; ctx.fillRect(8, 5, Math.round(160 * p), 4);
    ctx.fillStyle = P.white; ctx.fillRect(8 + Math.round(160 * p) - 1, 3, 3, 8);
    ctx.font = "8px 'Press Start 2P', monospace";
    ctx.fillStyle = P.white; ctx.fillText("UCHI", 174, 11);
    for (let i = 0; i < cfg.bouquetMax; i++) {
      ctx.fillStyle = i < R.bouquet ? P.red : P.gray;
      ctx.fillRect(214 + i * 12, 3, 6, 6);
      ctx.fillStyle = P.green; ctx.fillRect(216 + i * 12, 9, 2, 3);
    }
    // messages
    ctx.textAlign = "center"; ctx.fillStyle = P.white;
    if (R.phase === "count") {
      ctx.font = "16px 'Press Start 2P', monospace";
      ctx.fillText(String(Math.ceil(R.count)), W / 2, 80);
      ctx.font = "8px 'Press Start 2P', monospace";
      ctx.fillText("JUMP OVER THINGS ON THE ROAD", W / 2, 100);
      ctx.fillText("DON'T JUMP INTO BIRDS", W / 2, 112);
    } else if (R.msgT > 0) {
      ctx.font = "8px 'Press Start 2P', monospace"; ctx.fillText(R.msg, W / 2, 34);
    }
    if (R.phase === "arrive" || R.phase === "done") { ctx.font = "8px 'Press Start 2P', monospace"; ctx.fillText("ARRIVED AT UCHI", W / 2, 34); }
    ctx.textAlign = "left";
  }

  function rideFinish() {
    setTimeout(() => {
      mode = "ridefreeze";
      state.vars.bouquet = R.bouquet;
      save();
      const b = R.bouquet, max = S.ride.bouquetMax;
      panel(`<h3>ARRIVED</h3><p>FLOWERS LEFT: ${b} / ${max}</p><div class="menu" id="rm"></div>`);
      listMenu($("#rm"), [{ label: "GO INSIDE" }, { label: "RIDE AGAIN" }], (i) => {
        closePanel();
        if (i === 0) runScene(R.next);
        else startRide(R.next);
      });
    }, 400);
  }

  /* ---------------- title art ---------------- */
  function drawTitle(now) {
    ctx.fillStyle = P.navy; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = P.white; STARS.forEach(([x, y]) => ctx.fillRect(x, y, 1, 1));
    for (let x = 0; x < W; x += T) for (let y = 128; y < H; y += T) ART.tile(ctx, ".", x, y, x / T, y / T);
    ART.person(ctx, 88, 96, char("cameron").look, 0, 2);
    ART.person(ctx, 136, 96, char("ana").look, 0, 2);
    // pixel heart
    const hy = 104 + (Math.floor(now / 500) % 2);
    const r = ART.rect(ctx, 122, hy, 2);
    r(1, 0, 2, 1, P.red); r(4, 0, 2, 1, P.red); r(0, 1, 7, 2, P.red); r(1, 3, 5, 1, P.red); r(2, 4, 3, 1, P.red); r(3, 5, 1, 1, P.red);
  }

  /* ---------------- main loop ---------------- */
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (mode === "map" && M) updateMap(dt);
    if (mode === "ride" && R) updateRide(dt);
    if (mode === "title") drawTitle(now);
    else if (mode === "map" && M) drawMap(now);
    else if ((mode === "ride" || mode === "ridefreeze") && R) drawRide(now);
    else { ctx.fillStyle = P.black; ctx.fillRect(0, 0, W, H); }
    requestAnimationFrame(loop);
  }

  /* ---------------- input ---------------- */
  const KEYMAP = {
    ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
    Space: "a", Enter: "a", KeyZ: "a", Escape: "b", KeyX: "b", Backspace: "b"
  };
  function press(a) {
    if (ui) return ui.key(a);
    if (mode === "map" && DIRS[a] && !D && !panelOpen()) { needRelease = false; tapDir = a; }
    if (mode === "map") { if (a === "a") mapAction(); if (a === "b") openMenu(); }
  }
  function holdDir(d, on) {
    heldDirs = heldDirs.filter((x) => x !== d);
    if (on) heldDirs.push(d);
  }
  document.addEventListener("keydown", (e) => {
    const a = KEYMAP[e.code];
    if (!a) return;
    e.preventDefault();
    if (DIRS[a]) holdDir(a, true);
    if (!e.repeat) press(a);
  });
  document.addEventListener("keyup", (e) => { const a = KEYMAP[e.code]; if (a && DIRS[a]) holdDir(a, false); });
  window.addEventListener("blur", () => { heldDirs = []; });

  document.querySelectorAll("#dpad button").forEach((b) => {
    const d = b.dataset.dir;
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); holdDir(d, true); press(d); });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => b.addEventListener(ev, () => holdDir(d, false)));
  });
  $("#btn-a").addEventListener("pointerdown", (e) => { e.preventDefault(); press("a"); });
  $("#btn-b").addEventListener("pointerdown", (e) => { e.preventDefault(); press("b"); });
  $("#dialog").addEventListener("click", () => { if (D && !D.choosing) advance(); });
  canvas.addEventListener("pointerdown", () => { if (mode === "ride") rideJump(); });

  /* ---------------- boot ---------------- */
  // Testing: ?scene=meet  or  ?map=uchi_cam   (add &cameron=Bard&ana=Wizard to pick classes)
  const q = new URLSearchParams(location.search);
  if (q.get("scene") || q.get("map")) {
    state = newState();
    party().forEach((k) => { state.classes[k] = q.get(k) || Object.keys(S.classes)[0]; });
    state.ch = Math.max(0, (parseInt(q.get("chapter"), 10) || 1) - 1);
    applyClassVars();
    if (q.get("flowers")) state.vars.flowers = q.get("flowers");
    if (q.get("map")) { state.pov = chapter().maps[q.get("map")]?.player; enterMap(q.get("map")); }
    else { mode = "black"; runScene(q.get("scene")); }
  } else {
    titleScreen();
  }
  requestAnimationFrame(loop);
})();
