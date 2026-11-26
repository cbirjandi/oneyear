/* =====================================================================
   GAME ENGINE — you shouldn't need to edit this file to change the story.
   All dialogue lives in story.js.
   ===================================================================== */
(() => {
  "use strict";

  const S = window.STORY;
  const $ = (sel) => document.querySelector(sel);
  const SAVE_KEY = "oneyear-save-v1";
  const STAT_NAMES = { STR: "Strength", DEX: "Dexterity", CON: "Constitution", INT: "Intelligence", WIS: "Wisdom", CHA: "Charisma" };

  let state = { ch: 0, scene: null, vars: {}, classes: {} };
  const STAT_ORDER = ["STR", "DEX", "CON", "INT", "WIS", "CHA"];
  let typing = null;          // active typewriter
  let currentScene = null;
  let inputLocked = false;

  /* ---------------- Save / load ---------------- */
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {} }
  function loadSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; } }

  /* ---------------- Helpers ---------------- */
  const chapter = () => S.chapters[state.ch];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const capFirst = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);
  // {flowers} inserts a variable; {Flowers} inserts it with a capital first letter
  const fill = (text) => String(text ?? "").replace(/\{(\w+)\}/g, (m, k) => {
    if (k in state.vars) return state.vars[k];
    const low = k.charAt(0).toLowerCase() + k.slice(1);
    if (low in state.vars) return capFirst(state.vars[low]);
    return m;
  });
  const char = (key) => S.characters[key] || { name: key, color: "#999" };

  /* ---------------- Classes & stats ---------------- */
  const party = () => S.party || [];
  const classOf = (key) => (state.classes || {})[key];
  const needsClasses = () => party().some((k) => !S.classes || !S.classes[classOf(k)]);

  function statsFor(key) {
    const c = char(key);
    const out = {};
    STAT_ORDER.forEach((st) => { out[st] = (c.stats && c.stats[st]) || 0; });
    const cls = S.classes && S.classes[classOf(key)];
    if (cls && cls.bonus) Object.entries(cls.bonus).forEach(([st, v]) => { out[st] = (out[st] || 0) + v; });
    return out;
  }

  function applyClassVars() {
    party().forEach((k) => { if (classOf(k)) state.vars[k + "Class"] = classOf(k); });
  }

  // Walk through each party member and let the player pick a class.
  function chooseClasses(done, i = 0) {
    state.classes = state.classes || {};
    if (i >= party().length) { applyClassVars(); save(); closeOverlay(); return done(); }
    const key = party()[i];
    const c = char(key);
    const bonusText = (b) => Object.entries(b || {}).map(([k, v]) => `+${v} ${k}`).join(" · ");
    overlay(`<h3>Choose a class · ${i + 1} of ${party().length}</h3>
      <h2 style="color:${c.color}">${esc(c.name)}</h2>
      <div class="class-grid">${Object.entries(S.classes).map(([name, cl]) => `
        <button class="class-btn" data-class="${esc(name)}">
          <span class="class-emoji">${cl.emoji || "✦"}</span>
          <b>${esc(name)}</b>
          <small>${esc(cl.desc || "")}</small>
          <em>${bonusText(cl.bonus)}</em>
        </button>`).join("")}</div>`);
    $("#overlay .card").classList.add("wide");
    document.querySelectorAll(".class-btn").forEach((b) => {
      b.onclick = () => { state.classes[key] = b.dataset.class; chooseClasses(done, i + 1); };
    });
    document.querySelector(".class-btn").focus();
  }

  function showScreen(id) {
    document.querySelectorAll(".screen").forEach((el) => el.classList.toggle("hidden", el.id !== id));
    $("#hud").classList.toggle("hidden", id === "title-screen");
  }

  function overlay(html) {
    const ov = $("#overlay");
    ov.innerHTML = `<div class="card">${html}</div>`;
    ov.classList.remove("hidden");
    return ov;
  }
  function closeOverlay() { $("#overlay").classList.add("hidden"); $("#overlay").innerHTML = ""; }

  function showError(msg) {
    overlay(`<h2>Story hiccup</h2><p class="error-box">${esc(msg)}</p>
      <p>Check story.js for a typo in a scene name.</p>
      <button class="btn primary" id="err-ok">Back to title</button>`);
    $("#err-ok").onclick = () => { closeOverlay(); titleScreen(); };
  }

  function evalCond(expr) {
    const m = String(expr).match(/^\s*(\w+)\s*(>=|<=|==|!=|>|<)\s*(.+?)\s*$/);
    if (!m) return false;
    const left = state.vars[m[1]];
    let right = m[3].replace(/^["']|["']$/g, "");
    if (!isNaN(right) && right !== "") right = Number(right);
    switch (m[2]) {
      case ">=": return left >= right;
      case "<=": return left <= right;
      case ">":  return left > right;
      case "<":  return left < right;
      case "==": return left == right; // eslint-disable-line eqeqeq
      case "!=": return left != right; // eslint-disable-line eqeqeq
    }
    return false;
  }

  /* ---------------- HUD ---------------- */
  function updateHud() {
    const ch = chapter();
    $("#hud-chapter").textContent = ch ? `Ch. ${ch.number} · ${ch.title}` : "";
    const pov = state.vars._pov ? char(state.vars._pov) : null;
    $("#hud-pov").textContent = pov ? `Playing as ${pov.name}` : "";
    const max = S.ride.bouquetMax;
    const b = state.vars.bouquet ?? max;
    $("#hud-bouquet").textContent = b > 0 ? "💐".repeat(b) : "🥀";
  }

  /* ---------------- Title screen ---------------- */
  function titleScreen() {
    closeOverlay();
    showScreen("title-screen");
    $("#game-title").textContent = S.title;
    $("#game-subtitle").textContent = S.subtitle;
    $("#game-tagline").textContent = S.tagline;
    document.title = `${S.title} — ${S.subtitle}`;

    const saved = loadSave();
    const btns = $("#title-buttons");
    btns.innerHTML = "";
    if (saved && saved.scene && S.chapters[saved.ch]?.scenes[saved.scene]) {
      const cont = document.createElement("button");
      cont.className = "btn primary";
      cont.textContent = "Continue";
      cont.onclick = () => {
        state = saved;
        state.classes = state.classes || {};
        const resume = () => { applyClassVars(); showScreen("story-screen"); goTo(state.scene); };
        needsClasses() ? chooseClasses(resume) : resume();
      };
      btns.appendChild(cont);
    }
    const start = document.createElement("button");
    start.className = saved ? "btn" : "btn primary";
    start.style.textAlign = "center";
    start.textContent = saved ? "Start from the beginning" : "Begin the quest";
    start.onclick = () => { state.classes = {}; chooseClasses(() => startChapter(0)); };
    btns.appendChild(start);

    const list = $("#chapter-list");
    list.innerHTML = S.chapters.length > 1 ? "<h3>Chapters</h3>" : "";
    if (S.chapters.length > 1) {
      S.chapters.forEach((ch, i) => {
        const b = document.createElement("button");
        b.className = "btn";
        b.innerHTML = `<span class="key">${ch.number}</span>${esc(ch.title)}`;
        b.onclick = () => { const go = () => startChapter(i); needsClasses() ? chooseClasses(go) : go(); };
        list.appendChild(b);
      });
    }
  }

  /* ---------------- Chapters ---------------- */
  function startChapter(i) {
    state = { ch: i, scene: null, vars: { ...S.defaults, ...(S.chapters[i].vars || {}) }, classes: state.classes || {} };
    applyClassVars();
    const ch = chapter();
    showScreen("story-screen");
    updateHud();
    overlay(`<h3>Chapter ${ch.number}</h3><div class="chapter-quote">“${esc(ch.title)}”</div>
      <button class="btn primary" id="ch-go">Begin</button>`);
    const go = $("#ch-go");
    go.focus();
    go.onclick = () => { closeOverlay(); goTo(ch.start); };
  }

  /* ---------------- Scene router ---------------- */
  function goTo(id) {
    const scene = chapter().scenes[id];
    if (!scene) return showError(`Scene "${id}" doesn't exist in chapter ${chapter().number}.`);
    state.scene = id;
    currentScene = scene;
    if (scene.set) Object.assign(state.vars, scene.set);

    if (scene.branch) {
      for (const b of scene.branch) {
        if ("else" in b) return goTo(b.else);
        if (evalCond(b.if)) return goTo(b.go);
      }
      return showError(`Scene "${id}" has a branch with no matching option.`);
    }

    save();
    updateHud();

    switch (scene.type) {
      case "perspective": return perspective(scene);
      case "ride": return startRide(scene);
      case "end": return endChapter(scene);
      default: return dialogue(scene);
    }
  }

  /* ---------------- Perspective switch ---------------- */
  function perspective(scene) {
    const c = char(scene.who);
    state.vars._pov = scene.who;
    updateHud();
    showScreen("story-screen");
    overlay(`<h3>${esc(fill(scene.text || "Now playing as"))}</h3>
      <div class="pov-badge" style="background:${c.color};color:${c.color}"><span style="color:#1a1426">${esc(c.initial || c.name[0])}</span></div>
      <h2>${esc(c.name)}</h2>
      ${classOf(scene.who) ? `<p style="margin:0 0 4px">${(S.classes[classOf(scene.who)] || {}).emoji || ""} Level 1 ${esc(classOf(scene.who))}</p>` : ""}
      ${c.title ? `<p style="color:var(--muted);font-style:italic;margin-top:0">${esc(c.title)}</p>` : ""}
      <button class="btn primary" id="pov-go">Play as ${esc(c.name)}</button>`);
    const go = $("#pov-go");
    go.focus();
    go.onclick = () => { closeOverlay(); goTo(scene.next); };
  }

  /* ---------------- Dialogue ---------------- */
  function setBackground(key) {
    const bg = S.backgrounds[key];
    if (!bg) return;
    $("#stage").style.background = bg.sky;
    const art = $("#stage-art");
    if (art.textContent !== bg.art) {
      art.textContent = bg.art;
      art.style.animation = "none"; void art.offsetWidth; art.style.animation = "";
    }
    $("#stage-label").textContent = bg.label || "";
    $("#stage-label").classList.toggle("hidden", !bg.label);
  }

  function dialogue(scene) {
    showScreen("story-screen");
    if (scene.bg) setBackground(scene.bg);

    const speakerKey = scene.speaker || "narrator";
    const c = char(speakerKey);
    const isNarr = speakerKey === "narrator";
    const portrait = $("#portrait");
    portrait.className = isNarr ? "narrator" : "";
    portrait.style.background = isNarr ? "" : c.color;
    portrait.textContent = isNarr ? "✦" : (c.initial || c.name[0]);
    $("#speaker").textContent = c.name || "";
    $("#speaker").style.color = c.color;
    const textEl = $("#text");
    textEl.classList.toggle("narration", isNarr);
    $("#choices").innerHTML = "";
    $("#continue-hint").classList.remove("show");

    typeText(textEl, fill(scene.text), () => afterTyped(scene));
  }

  function typeText(el, str, done) {
    if (typing) clearInterval(typing.timer);
    el.textContent = "";
    let i = 0;
    const chars = Array.from(str); // handles emoji properly
    typing = {
      finish() { clearInterval(this.timer); el.textContent = str; typing = null; done(); },
      timer: setInterval(() => {
        i += 1;
        el.textContent = chars.slice(0, i).join("");
        if (i >= chars.length) typing.finish();
      }, 22)
    };
  }

  function afterTyped(scene) {
    const box = $("#choices");
    box.innerHTML = "";
    const choices = (scene.choices || []).filter((c) => !c.if || evalCond(c.if));
    if (choices.length) {
      choices.forEach((ch, idx) => {
        const b = document.createElement("button");
        b.className = "btn";
        let tag = "";
        if (ch.roll) {
          const statName = STAT_NAMES[ch.roll.stat] || ch.roll.stat;
          tag = `<span class="dice-tag">🎲 ${esc(statName)} DC ${ch.roll.dc}</span>`;
        }
        b.innerHTML = `<span class="key">${idx + 1}</span>${esc(fill(ch.text))}${tag}`;
        b.onclick = (e) => { e.stopPropagation(); pick(ch); };
        box.appendChild(b);
      });
    } else {
      $("#continue-hint").classList.add("show");
    }
  }

  function pick(choice) {
    if (inputLocked) return;
    if (choice.set) Object.assign(state.vars, choice.set);
    if (choice.roll) {
      rollDice(choice.roll, (ok) => goTo(ok ? choice.roll.success : choice.roll.fail));
    } else {
      goTo(choice.next);
    }
  }

  function advance() {
    if (inputLocked || !$("#overlay").classList.contains("hidden")) return;
    if ($("#story-screen").classList.contains("hidden")) return;
    if (typing) return typing.finish();
    if (currentScene && !(currentScene.choices && currentScene.choices.length) && currentScene.next) {
      goTo(currentScene.next);
    }
  }

  /* ---------------- Dice ---------------- */
  function rollDice(roll, cb) {
    inputLocked = true;
    const who = char(roll.who);
    const mod = statsFor(roll.who)[roll.stat] || 0;
    const statName = STAT_NAMES[roll.stat] || roll.stat;
    overlay(`<h3>${esc(who.name)} · ${esc(statName)} check</h3>
      <p style="margin:4px 0;color:var(--muted)">Difficulty ${roll.dc}</p>
      <div class="die rolling" id="die">?</div>
      <div class="roll-math" id="roll-math"></div>
      <div class="roll-result" id="roll-result"></div>
      <button class="btn primary hidden" id="roll-ok">Continue</button>`);
    const die = $("#die");
    const spin = setInterval(() => { die.textContent = 1 + Math.floor(Math.random() * 20); }, 55);
    setTimeout(() => {
      clearInterval(spin);
      const d = 1 + Math.floor(Math.random() * 20);
      const total = d + mod;
      const ok = d === 20 || (d !== 1 && total >= roll.dc);
      state.vars.lastRoll = total;
      die.textContent = d;
      die.classList.remove("rolling");
      if (d === 20) die.classList.add("crit");
      if (d === 1) die.classList.add("fumble");
      const sign = mod >= 0 ? "+" : "−";
      $("#roll-math").textContent = `${d} ${sign} ${Math.abs(mod)} (${roll.stat}) = ${total}  vs  DC ${roll.dc}`;
      const res = $("#roll-result");
      res.textContent = d === 20 ? "Natural 20!" : d === 1 ? "Natural 1..." : ok ? "Success!" : "Failure!";
      res.className = "roll-result " + (ok ? "win" : "lose");
      const btn = $("#roll-ok");
      btn.classList.remove("hidden");
      btn.focus();
      btn.onclick = () => { closeOverlay(); inputLocked = false; cb(ok); };
    }, 1100);
  }

  /* ---------------- End of chapter ---------------- */
  function endChapter(scene) {
    const next = S.chapters[state.ch + 1];
    overlay(`<div class="title-hearts" style="color:var(--rose);letter-spacing:8px">✦ ♥ ✦</div>
      <h2>${esc(fill(scene.title || "Chapter Complete"))}</h2>
      <p>${esc(fill(scene.text || ""))}</p>
      ${!next && scene.teaser ? `<p style="color:var(--muted);font-style:italic">${esc(fill(scene.teaser))}</p>` : ""}
      ${next ? `<button class="btn primary" id="end-next">Chapter ${next.number}: ${esc(next.title)}</button>` : ""}
      <button class="btn ${next ? "" : "primary"}" id="end-title" style="text-align:center">Back to title</button>`);
    if (next) $("#end-next").onclick = () => startChapter(state.ch + 1);
    $("#end-title").onclick = () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} titleScreen(); };
  }

  /* ---------------- Menu ---------------- */
  function openMenu() {
    if (!$("#overlay").classList.contains("hidden") || ride.running) return;
    const sheet = (key) => {
      const c = char(key);
      if (!c.stats && !party().includes(key)) return "";
      const cls = classOf(key);
      const clsLine = cls ? ` · ${(S.classes[cls] || {}).emoji || ""} Level 1 ${esc(cls)}` : "";
      return `<div class="sheet"><b style="color:${c.color}">${esc(c.name)}</b>${clsLine}<br><i style="color:var(--muted)">${esc(c.title || "")}</i>
        <div class="stats">${Object.entries(statsFor(key)).map(([k, v]) => `<div><span>${v >= 0 ? "+" : ""}${v}</span>${k}</div>`).join("")}</div></div>`;
    };
    overlay(`<h2>Menu</h2>
      ${Object.keys(S.characters).map(sheet).join("")}
      <button class="btn primary" id="m-resume">Resume</button>
      <button class="btn" id="m-restart" style="text-align:center">Restart chapter</button>
      <button class="btn" id="m-classes" style="text-align:center">Change classes</button>
      <button class="btn" id="m-title" style="text-align:center">Title screen</button>`);
    $("#m-classes").onclick = () => { state.classes = {}; chooseClasses(() => { updateHud(); if (currentScene) dialogue(currentScene); }); };
    $("#m-resume").onclick = closeOverlay;
    $("#m-restart").onclick = () => startChapter(state.ch);
    $("#m-title").onclick = titleScreen;
  }

  /* =====================================================================
     HORSEBACK RIDE MINI-GAME
     ===================================================================== */
  const ride = { running: false };

  function startRide(scene) {
    const cfg = S.ride;
    showScreen("ride-screen");
    const canvas = $("#ride-canvas");
    const ctx = canvas.getContext("2d");
    const W = 900, H = 340, GROUND = 280, HORSE_X = 120;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const EMOJI_FONT = "'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";

    const g = {
      t: 0, dist: 0, hy: 0, vy: 0, bouquet: cfg.bouquetMax,
      obstacles: [], nextSpawn: 1.4, lastWasAir: false, inv: 0,
      msg: "", msgT: 0, phase: "countdown", countdown: 3, uchiX: null, finishT: 0,
      petals: []
    };
    ride.running = true;
    let last = performance.now();

    const jump = () => {
      if (g.phase === "countdown") return;
      if (g.hy <= 0.5 && g.phase === "ride") g.vy = 680;
    };
    ride.jump = jump;

    function updateTop() {
      const p = Math.min(1, g.t / cfg.seconds);
      $("#ride-fill").style.width = `${p * 100}%`;
      $("#ride-horse").style.left = `${p * 100}%`;
      $("#ride-bouquet").textContent = g.bouquet > 0 ? "💐".repeat(g.bouquet) : "🥀";
      state.vars.bouquet = g.bouquet;
      updateHud();
    }

    function spawn() {
      const elapsed = g.t;
      const canAir = elapsed > 6 && !g.lastWasAir && Math.random() < 0.3;
      if (canAir) {
        g.obstacles.push({ kind: "air", x: W + 30, e: cfg.airObstacles[Math.floor(Math.random() * cfg.airObstacles.length)], w: 40, phase: Math.random() * 6 });
        g.lastWasAir = true;
        g.nextSpawn = 1.25 + Math.random() * 0.6;
      } else {
        g.obstacles.push({ kind: "ground", x: W + 30, e: cfg.groundObstacles[Math.floor(Math.random() * cfg.groundObstacles.length)], w: 38 });
        g.lastWasAir = false;
        const tighten = Math.min(0.35, elapsed / cfg.seconds * 0.35);
        g.nextSpawn = 1.0 + Math.random() * 0.9 - tighten;
      }
    }

    function hit() {
      if (g.inv > 0) return;
      g.inv = 1.2;
      if (g.bouquet > 0) {
        g.bouquet -= 1;
        for (let i = 0; i < 8; i++) g.petals.push({ x: HORSE_X + 50, y: GROUND - g.hy - 60, vx: -60 - Math.random() * 120, vy: -Math.random() * 160, r: Math.random() * 6 });
      }
      g.msg = g.bouquet > 0 ? cfg.hitLines[Math.floor(Math.random() * cfg.hitLines.length)] : "The bouquet is... mostly stems now.";
      g.msgT = 1.6;
      updateTop();
    }

    function update(dt) {
      if (g.phase === "countdown") {
        g.countdown -= dt;
        if (g.countdown <= 0) g.phase = "ride";
        return;
      }
      if (g.phase === "done") return;

      const p = Math.min(1, g.t / cfg.seconds);
      const speed = g.phase === "arrive" ? Math.max(70, Math.min(420, (g.uchiX - 40) * 1.6)) : 330 + 150 * p;
      g.t += dt;
      g.dist += speed * dt;

      // horse physics (hy = height above ground)
      if (g.hy > 0 || g.vy > 0) {
        g.vy -= 1750 * dt;
        g.hy += g.vy * dt;
        if (g.hy <= 0) { g.hy = 0; g.vy = 0; }
      }
      g.inv = Math.max(0, g.inv - dt);
      g.msgT = Math.max(0, g.msgT - dt);

      // spawning
      if (g.phase === "ride") {
        if (g.t < cfg.seconds) {
          g.nextSpawn -= dt;
          if (g.nextSpawn <= 0) spawn();
        } else if (g.obstacles.length === 0) {
          g.phase = "arrive"; g.uchiX = W + 40;
        }
      }

      // obstacles
      for (const o of g.obstacles) {
        o.x -= (o.kind === "air" ? speed * 1.15 : speed) * dt;
        const hx1 = HORSE_X + 8, hx2 = HORSE_X + 58;
        const hTop = GROUND - g.hy - 50, hBot = GROUND - g.hy - 6;
        let oTop, oBot;
        if (o.kind === "ground") { oTop = GROUND - 30; oBot = GROUND; }
        else { const bob = Math.sin(g.t * 6 + o.phase) * 4; oTop = GROUND - 150 + bob; oBot = GROUND - 116 + bob; o.bob = bob; }
        const ox1 = o.x + 6, ox2 = o.x + o.w - 6;
        if (ox2 > hx1 && ox1 < hx2 && hBot > oTop && hTop < oBot) hit();
      }
      g.obstacles = g.obstacles.filter((o) => o.x > -60);

      for (const pt of g.petals) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 300 * dt; }
      g.petals = g.petals.filter((pt) => pt.y < H + 20);

      if (g.phase === "arrive") {
        g.uchiX -= speed * dt;
        if (g.uchiX <= 40) { g.uchiX = 40; g.phase = "done"; finish(); }
      }
      updateTop();
    }

    // ---------- drawing ----------
    const lerp = (a, b, t) => a + (b - a) * t;
    const mix = (c1, c2, t) => {
      const a = c1.match(/\w\w/g).map((h) => parseInt(h, 16));
      const b = c2.match(/\w\w/g).map((h) => parseInt(h, 16));
      return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(",")})`;
    };
    const stars = Array.from({ length: 50 }, () => ({ x: Math.random() * W, y: Math.random() * 160, r: Math.random() * 1.5 + 0.3 }));

    function emoji(e, x, y, size, flip) {
      ctx.save();
      ctx.font = `${size}px ${EMOJI_FONT}`;
      ctx.textBaseline = "bottom";
      if (flip) { ctx.translate(x + size, y); ctx.scale(-1, 1); ctx.fillText(e, 0, 0); }
      else ctx.fillText(e, x, y);
      ctx.restore();
    }

    function draw() {
      const p = Math.min(1, g.t / cfg.seconds);
      // sky: sunset -> dusk
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
      sky.addColorStop(0, mix("f39a5f", "1d1f45", p));
      sky.addColorStop(1, mix("ffd29a", "b0586f", p));
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

      // stars fade in
      ctx.fillStyle = `rgba(255,255,255,${Math.max(0, (p - 0.45) * 1.6)})`;
      for (const s of stars) { ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill(); }

      // sun setting
      ctx.fillStyle = `rgba(255,220,150,${1 - p * 0.7})`;
      ctx.beginPath(); ctx.arc(700, 90 + p * 170, 34, 0, 7); ctx.fill();

      // far hills
      ctx.fillStyle = mix("c46b7a", "3a2a55", p);
      ctx.beginPath(); ctx.moveTo(0, GROUND);
      for (let x = 0; x <= W; x += 10) {
        const wx = x + g.dist * 0.15;
        ctx.lineTo(x, GROUND - 70 - Math.sin(wx * 0.006) * 30 - Math.sin(wx * 0.017) * 12);
      }
      ctx.lineTo(W, GROUND); ctx.fill();

      // city / trees silhouettes
      ctx.fillStyle = mix("8a4a63", "251b3d", p);
      const off = (g.dist * 0.45) % 120;
      for (let i = -1; i < W / 120 + 2; i++) {
        const seed = Math.floor((g.dist * 0.45) / 120) + i;
        const h = 30 + ((seed * 9301 + 49297) % 233280) / 233280 * 60;
        const x = i * 120 - off;
        if (seed % 3 === 0) { ctx.beginPath(); ctx.arc(x + 60, GROUND - 30, 26, 0, 7); ctx.fill(); ctx.fillRect(x + 57, GROUND - 30, 6, 30); }
        else {
          ctx.fillRect(x + 20, GROUND - h, 70, h);
          if (p > 0.5) { // lit windows at dusk
            ctx.fillStyle = `rgba(255,214,130,${(p - 0.5) * 1.6})`;
            for (let wy = GROUND - h + 8; wy < GROUND - 10; wy += 14) for (let wx = x + 28; wx < x + 82; wx += 16) if ((wy + wx + seed) % 3) ctx.fillRect(wx, wy, 6, 6);
            ctx.fillStyle = mix("8a4a63", "251b3d", p);
          }
        }
      }

      // road
      ctx.fillStyle = "#3a2f45"; ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.fillStyle = "#4d3f5c"; ctx.fillRect(0, GROUND, W, 6);
      ctx.fillStyle = "rgba(255,220,150,.6)";
      const dash = g.dist % 80;
      for (let x = -dash; x < W; x += 80) ctx.fillRect(x, GROUND + 30, 40, 4);

      // Uchi at the finish
      if (g.uchiX !== null) {
        const ux = g.uchiX;
        ctx.fillStyle = "#2b2236"; ctx.fillRect(ux, GROUND - 150, 240, 150);
        ctx.fillStyle = "#1a1422"; ctx.fillRect(ux - 10, GROUND - 160, 260, 14);
        ctx.fillStyle = "rgba(255,210,140,.85)";
        ctx.fillRect(ux + 20, GROUND - 110, 50, 40); ctx.fillRect(ux + 170, GROUND - 110, 50, 40);
        ctx.fillStyle = "#5a3b2a"; ctx.fillRect(ux + 100, GROUND - 80, 40, 80);
        ctx.fillStyle = "#f3ead8"; ctx.font = "bold 30px Cinzel, Georgia, serif"; ctx.textAlign = "center";
        ctx.fillText("UCHI", ux + 120, GROUND - 120); ctx.textAlign = "left";
        emoji("🏮", ux + 75, GROUND - 78, 26);
        emoji("🏮", ux + 140, GROUND - 78, 26);
      }

      // obstacles
      for (const o of g.obstacles) {
        if (o.kind === "ground") emoji(o.e, o.x, GROUND + 4, 40);
        else emoji(o.e, o.x, GROUND - 112 + (o.bob || 0), 36, true);
      }

      // horse + bouquet (blink while invulnerable)
      const blink = g.inv > 0 && Math.floor(g.inv * 12) % 2 === 0;
      if (!blink) {
        const bob = g.hy === 0 && g.phase !== "done" && g.phase !== "countdown" ? Math.abs(Math.sin(g.t * 14)) * 3 : 0;
        const y = GROUND - g.hy - bob + 6;
        emoji("🐎", HORSE_X, y, 64, true);
        emoji(g.bouquet > 0 ? "💐" : "🥀", HORSE_X + 46, y - 34, 26);
      }

      // petals
      ctx.fillStyle = "#ec7a98";
      for (const pt of g.petals) { ctx.beginPath(); ctx.ellipse(pt.x, pt.y, 5, 3, pt.r, 0, 7); ctx.fill(); }

      // messages
      ctx.textAlign = "center";
      if (g.phase === "countdown") {
        ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#f3ead8"; ctx.font = "bold 64px Cinzel, Georgia, serif";
        ctx.fillText(Math.ceil(g.countdown), W / 2, H / 2 + 10);
        ctx.font = "20px Lora, Georgia, serif";
        ctx.fillText("Jump over ground obstacles · stay low under birds", W / 2, H / 2 + 50);
      } else if (g.msgT > 0) {
        ctx.globalAlpha = Math.min(1, g.msgT * 2);
        ctx.fillStyle = "#fff"; ctx.font = "italic 22px Lora, Georgia, serif";
        ctx.fillText(g.msg, W / 2, 50);
        ctx.globalAlpha = 1;
      }
      if (g.phase === "arrive" || g.phase === "done") {
        ctx.fillStyle = "#f3ead8"; ctx.font = "bold 30px Cinzel, Georgia, serif";
        ctx.fillText(cfg.finishLine, W / 2, 60);
      }
      ctx.textAlign = "left";
    }

    function frame(now) {
      if (!ride.running) return;
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      update(dt);
      draw();
      if (ride.running) requestAnimationFrame(frame);
    }

    function finish() {
      draw();
      setTimeout(() => {
        ride.running = false;
        state.vars.bouquet = g.bouquet;
        save();
        const b = g.bouquet;
        overlay(`<h2>${esc(cfg.finishLine)}</h2>
          <div style="font-size:40px;margin:10px 0">${b > 0 ? "💐".repeat(b) : "🥀"}</div>
          <p>${b === cfg.bouquetMax ? "Perfect ride! Not a single petal lost." : b > 0 ? `The bouquet survived with ${b} of ${cfg.bouquetMax} blooms.` : "The flowers did not survive. The stems, however, are very brave."}</p>
          <button class="btn primary" id="ride-continue">Walk inside</button>
          <button class="btn" id="ride-retry" style="text-align:center">Ride again</button>`);
        $("#ride-continue").focus();
        $("#ride-continue").onclick = () => { closeOverlay(); showScreen("story-screen"); goTo(scene.next); };
        $("#ride-retry").onclick = () => { closeOverlay(); startRide(scene); };
      }, 500);
    }

    updateTop();
    requestAnimationFrame((t) => { last = t; frame(t); });
  }

  /* ---------------- Input ---------------- */
  document.addEventListener("keydown", (e) => {
    if (ride.running) {
      if (["Space", "ArrowUp", "KeyW"].includes(e.code)) { e.preventDefault(); ride.jump(); }
      return;
    }
    if (e.code === "Escape") return openMenu();
    const ov = $("#overlay");
    if (!ov.classList.contains("hidden")) return; // buttons in overlays handle Enter themselves
    if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); advance(); }
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= 9 && !typing && currentScene?.choices) {
      const visible = currentScene.choices.filter((c) => !c.if || evalCond(c.if));
      if (visible[n - 1]) pick(visible[n - 1]);
    }
  });
  $("#dialogue").addEventListener("click", advance);
  $("#menu-btn").addEventListener("click", openMenu);
  $("#ride-canvas").addEventListener("pointerdown", (e) => { e.preventDefault(); if (ride.running) ride.jump(); });
  $("#jump-btn").addEventListener("pointerdown", (e) => { e.preventDefault(); if (ride.running) ride.jump(); });

  /* ---------------- Boot ---------------- */
  // Testing shortcut: index.html?scene=c1_see_her  (optionally &chapter=1)
  const params = new URLSearchParams(location.search);
  if (params.get("scene")) {
    const chIdx = Math.max(0, (parseInt(params.get("chapter"), 10) || 1) - 1);
    const first = Object.keys(S.classes || {})[0];
    const classes = {};
    party().forEach((k) => { classes[k] = params.get(k) || first; });  // e.g. ?scene=c1_see_her&cameron=Bard
    state = { ch: chIdx, scene: null, vars: { ...S.defaults }, classes };
    applyClassVars();
    showScreen("story-screen");
    goTo(params.get("scene"));
  } else {
    titleScreen();
  }
})();
