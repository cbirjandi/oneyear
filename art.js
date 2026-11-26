/* =====================================================================
   PIXEL ART — tiles and sprites drawn with rectangles (16x16 grid).
   ===================================================================== */
(() => {
  "use strict";

  const P = {
    black: "#1a1c2c", purple: "#5d275d", red: "#b13e53", orange: "#ef7d57",
    yellow: "#ffcd75", lime: "#a7f070", green: "#38b764", teal: "#257179",
    navy: "#29366f", blue: "#3b5dc9", sky: "#41a6f6", cyan: "#73eff7",
    white: "#f4f4f4", silver: "#94b0c2", gray: "#566c86", dark: "#333c57",
    wood: "#c28a4e", brown: "#8b5a2b", dkbrown: "#5c3a1e"
  };

  // Tiles the player can't walk through
  const SOLID = new Set(["T", "x", "R", "#", "W", "D", "A", "c", "B", "t"]);

  const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;

  function rect(ctx, ox, oy, s) {
    return (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(ox + x * s, oy + y * s, w * s, h * s); };
  }

  function grass(r, tx, ty) {
    r(0, 0, 16, 16, P.green);
    const h = hash(tx, ty);
    if (h % 3 === 0) { r(3, 5, 1, 2, P.teal); r(4, 4, 1, 2, P.teal); }
    if (h % 5 === 1) { r(11, 10, 1, 2, P.teal); r(12, 9, 1, 2, P.teal); }
    if (h % 7 === 2) r(8, 2, 1, 1, P.lime);
  }

  function tile(ctx, ch, x, y, tx, ty) {
    const r = rect(ctx, x, y, 1);
    switch (ch) {
      case ".": grass(r, tx, ty); break;
      case ",":
        r(0, 0, 16, 16, P.yellow);
        if (hash(tx, ty) % 2) { r(4, 6, 1, 1, P.wood); r(11, 12, 1, 1, P.wood); } else r(9, 3, 1, 1, P.wood);
        break;
      case "f":
        grass(r, tx, ty);
        r(3, 4, 2, 2, P.red); r(10, 3, 2, 2, P.yellow); r(6, 10, 2, 2, P.white); r(12, 11, 2, 2, P.red);
        break;
      case "T":
        grass(r, tx, ty);
        r(7, 11, 2, 4, P.dkbrown);
        r(4, 2, 8, 9, P.teal); r(3, 4, 10, 5, P.teal);
        r(5, 3, 3, 2, P.green); r(4, 5, 2, 2, P.green);
        break;
      case "x":
        grass(r, tx, ty);
        r(0, 6, 16, 2, P.wood); r(0, 11, 16, 2, P.wood);
        r(2, 4, 2, 11, P.brown); r(12, 4, 2, 11, P.brown);
        break;
      case "R":
        r(0, 0, 16, 16, P.red);
        for (let i = 3; i < 16; i += 4) r(0, i, 16, 1, P.purple);
        break;
      case "#":
        r(0, 0, 16, 16, P.silver);
        r(0, 7, 16, 1, P.gray); r(0, 15, 16, 1, P.gray);
        r(5, 0, 1, 7, P.gray); r(12, 8, 1, 7, P.gray);
        break;
      case "W":
        r(0, 0, 16, 16, ty === 0 ? P.dark : P.silver); // dark = indoor wall
        r(3, 3, 10, 9, P.black); r(4, 4, 8, 7, P.cyan); r(7, 4, 1, 7, P.black); r(4, 7, 8, 1, P.black);
        break;
      case "D":
        r(0, 0, 16, 16, P.silver);
        r(4, 2, 8, 14, P.brown); r(5, 3, 6, 13, P.dkbrown); r(9, 9, 1, 1, P.yellow);
        break;
      case "A":
        for (let i = 0; i < 4; i++) r(i * 4, 0, 4, 12, i % 2 ? P.white : P.red);
        r(0, 12, 16, 4, P.green);
        for (let i = 0; i < 4; i++) r(i * 4 + 1, 12, 2, 2, i % 2 ? P.white : P.red);
        break;
      case "c":
        r(0, 0, 16, 16, P.dkbrown); r(0, 0, 16, 5, P.wood); r(0, 5, 16, 1, P.brown);
        if (ty < 4) { r(2, 1, 2, 2, P.red); r(6, 1, 2, 2, P.yellow); r(10, 1, 2, 2, P.white); r(13, 1, 2, 2, P.red); }
        break;
      case "B":
        r(0, 0, 16, 16, P.dark); r(0, 13, 16, 3, P.gray);
        break;
      case "_":
        r(0, 0, 16, 16, P.wood); r(0, 7, 16, 1, P.brown); r(0, 15, 16, 1, P.brown);
        r((tx % 2) * 8 + 3, 0, 1, 7, P.brown); r(((tx + 1) % 2) * 8 + 3, 8, 1, 7, P.brown);
        break;
      case "t":
        tile(ctx, "_", x, y, tx, ty);
        r(1, 3, 14, 11, P.dkbrown); r(1, 3, 14, 9, P.brown);
        r(4, 5, 4, 3, P.white); r(5, 6, 2, 1, P.orange); r(10, 6, 2, 3, P.silver);
        break;
      case "m":
        tile(ctx, "_", x, y, tx, ty);
        r(0, 2, 16, 12, P.red); r(0, 4, 16, 1, P.yellow); r(0, 11, 16, 1, P.yellow);
        break;
      default:
        r(0, 0, 16, 16, P.black);
    }
  }

  // A 16x16 person. frame 0 = standing, 1/2 = walking.
  function person(ctx, x, y, L, frame = 0, s = 1) {
    const r = rect(ctx, x, y, s);
    r(4, 15, 8, 1, "rgba(0,0,0,0.25)");
    // legs + shoes
    r(5, 12, 2, frame === 1 ? 1 : 2, L.pants); r(9, 12, 2, frame === 2 ? 1 : 2, L.pants);
    r(5, frame === 1 ? 13 : 14, 2, 1, P.black); r(9, frame === 2 ? 13 : 14, 2, 1, P.black);
    // body + arms
    r(4, 7, 8, 5, L.shirt);
    r(3, 8, 1, 3, L.shirt); r(12, 8, 1, 3, L.shirt);
    r(3, 11, 1, 1, L.skin); r(12, 11, 1, 1, L.skin);
    if (L.apron) r(5, 8, 6, 4, L.apron);
    // head
    if (L.longHair) { r(3, 2, 2, 8, L.hair); r(11, 2, 2, 8, L.hair); }
    r(5, 2, 6, 5, L.skin);
    r(5, 0, 6, 1, L.hair); r(4, 1, 8, 2, L.hair); r(4, 3, 1, 2, L.hair); r(11, 3, 1, 2, L.hair);
    r(6, 4, 1, 1, P.black); r(9, 4, 1, 1, P.black);
  }

  // A 16x16 horse facing right. Optional rider look and bouquet count.
  function horse(ctx, x, y, frame = 0, s = 1, rider = null, bouquet = -1) {
    const r = rect(ctx, x, y, s);
    const B = P.brown, D = P.dkbrown;
    r(3, 15, 10, 1, "rgba(0,0,0,0.25)");
    if (frame === 0) { r(4, 11, 1, 4, B); r(6, 11, 1, 4, B); r(9, 11, 1, 4, B); r(11, 11, 1, 4, B); }
    else { r(3, 11, 1, 3, B); r(5, 11, 1, 4, B); r(10, 11, 1, 4, B); r(12, 11, 1, 3, B); }
    r(3, 7, 9, 4, B); r(4, 10, 7, 1, D);
    r(10, 4, 3, 4, B); r(11, 2, 4, 3, B); r(14, 4, 2, 2, D);
    r(13, 3, 1, 1, P.black); r(11, 1, 1, 1, B);
    r(9, 3, 1, 4, D); r(10, 2, 1, 2, D);
    r(1, 7, 2, 1, D); r(1, 8, 1, 3, D);
    if (rider) {
      r(6, 7, 1, 2, rider.pants);
      r(5, 3, 3, 4, rider.shirt);
      r(5, 0, 3, 3, rider.skin); r(5, 0, 3, 1, rider.hair);
      r(8, 4, 2, 1, rider.shirt);
    }
    if (bouquet >= 0) {
      r(10, 3, 1, 2, P.green);
      if (bouquet > 0) { r(9, 1, 3, 2, P.red); r(10, 1, 1, 1, P.yellow); }
    }
  }

  // Ride obstacles (drawn at scale s)
  const obstacles = {
    log:   { w: 10, h: 6, draw(r) { r(0, 0, 10, 6, P.brown); r(0, 0, 10, 1, P.wood); r(0, 0, 2, 6, P.wood); r(0, 2, 1, 2, P.dkbrown); } },
    cone:  { w: 6, h: 8,  draw(r) { r(2, 0, 2, 2, P.orange); r(2, 2, 2, 2, P.white); r(1, 4, 4, 2, P.orange); r(0, 6, 6, 2, P.dark); } },
    crate: { w: 7, h: 7,  draw(r) { r(0, 0, 7, 7, P.wood); r(0, 0, 7, 1, P.brown); r(0, 6, 7, 1, P.brown); r(3, 0, 1, 7, P.brown); } },
    bird:  { w: 8, h: 4,  draw(r, f) {
      r(3, 2, 2, 2, P.black);
      if (f) { r(0, 0, 1, 1, P.black); r(1, 1, 2, 1, P.black); r(5, 1, 2, 1, P.black); r(7, 0, 1, 1, P.black); }
      else { r(0, 3, 3, 1, P.black); r(5, 3, 3, 1, P.black); }
    } }
  };
  function obstacle(ctx, kind, x, y, s, frame) {
    obstacles[kind].draw(rect(ctx, x, y, s), frame);
  }

  window.ART = { P, SOLID, tile, person, horse, obstacle, obstacles, rect };
})();
