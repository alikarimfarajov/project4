"use strict";
/* The overworld: a compact plaza with five landmarks to walk up to. */
(function (MW) {
  const { draw, COLORS: C, clamp, TAU } = MW;
  const WORLD = { w: 1200, h: 860 };
  const CENTRE = { x: 600, y: 400 };     // every landmark has a clear path from here
  const RING = 130, PLAYER = 15, SPEED = 250;

  /* ---------- Landmark art, each drawn around (0, 0) ---------- */
  const ART = {
    stadium(ctx, t) {
      draw.box(ctx, -88, -58, 176, 116, 22, C.panelLight, C.emerald, 3);
      draw.glow(ctx, C.emerald, 18, () => draw.box(ctx, -68, -40, 136, 80, 6, "#0f5c33"));
      for (let i = 0; i < 4; i++) { ctx.fillStyle = "rgba(255,255,255,.06)"; ctx.fillRect(-68 + i * 34, -40, 17, 80); }
      ctx.globalAlpha = 0.8;
      draw.box(ctx, -60, -32, 120, 64, 2, null, C.white, 2);
      draw.line(ctx, [[0, -32], [0, 32]], C.white);
      draw.circle(ctx, 0, 0, 13, null, C.white);
      draw.box(ctx, -60, -14, 16, 28, 1, null, C.white);
      draw.box(ctx, 44, -14, 16, 28, 1, null, C.white);
      ctx.globalAlpha = 1;
      [[-88, -58], [88, -58], [-88, 58], [88, 58]].forEach(([x, y], i) => {
        ctx.globalAlpha = 0.1 + 0.03 * Math.sin(t * 2 + i);
        draw.poly(ctx, [[x, y], [x * 0.2, y * 0.1], [x * 0.5, y * -0.3]], C.white); // floodlight beam
        ctx.globalAlpha = 1;
        draw.glow(ctx, C.white, 14, () => draw.box(ctx, x - 8, y - 6, 16, 12, 3, C.white));
      });
    },
    kitchen(ctx, t) {
      draw.box(ctx, -86, -50, 172, 100, 14, C.panelLight, C.amber, 3);
      draw.box(ctx, -74, -38, 84, 76, 8, "#1b1020", "#5a4a3a", 2);
      draw.glow(ctx, C.amber, 12 + 4 * Math.sin(t * 5), () => {
        for (let i = 0; i < 5; i++) draw.line(ctx, [[-66, -28 + i * 14], [2, -28 + i * 14]], C.amber, 3);
      });
      draw.circle(ctx, -46, -12, 13, "#8a4a2b", "#5b2d18", 3);
      draw.circle(ctx, -18, 14, 13, "#8a4a2b", "#5b2d18", 3);
      draw.box(ctx, 22, -36, 50, 34, 5, "#d9c3a0");
      draw.circle(ctx, 36, -19, 8, C.red);
      draw.circle(ctx, 57, -22, 8, C.emerald);
      draw.box(ctx, 26, 8, 42, 8, 3, "#cbd5e1");
      draw.box(ctx, 26, 22, 26, 8, 3, "#cbd5e1");
      for (let i = 0; i < 3; i++) { // steam
        const rise = (t * 0.5 + i / 3) % 1;
        ctx.globalAlpha = 0.35 * (1 - rise);
        draw.circle(ctx, -46 + i * 14 + Math.sin(t * 3 + i) * 4, -34 - rise * 36, 5 + rise * 6, C.white);
      }
      ctx.globalAlpha = 1;
    },
    devlab(ctx, t) {
      draw.box(ctx, -86, 14, 172, 38, 8, C.panelLight, C.cyan, 3);
      [-42, 42].forEach((x, side) => {
        draw.box(ctx, x - 5, 2, 10, 18, 2, "#475569");
        draw.glow(ctx, C.cyan, 16, () => draw.box(ctx, x - 38, -52, 76, 56, 6, "#050b1c", C.cyan, 3));
        for (let i = 0; i < 4; i++) {
          const length = 14 + ((i * 17 + side * 11) % 34);
          ctx.fillStyle = [C.cyan, C.purple, C.emerald, C.amber][(i + side) % 4];
          ctx.fillRect(x - 30 + (i % 2) * 8, -42 + i * 10, length, 4);
        }
        if (Math.sin(t * 5 + side) > 0) { ctx.fillStyle = C.white; ctx.fillRect(x - 30, -4, 6, 4); }
      });
      draw.box(ctx, -32, 26, 52, 14, 3, "#0b1530", "#64748b", 1.5);
      draw.box(ctx, 30, 26, 10, 14, 5, "#0b1530", "#64748b", 1.5);
    },
    airport(ctx, t) {
      draw.box(ctx, -96, 24, 192, 28, 4, "#1f2340", "#475569", 2);
      for (let i = 0; i < 7; i++) { ctx.fillStyle = C.white; ctx.fillRect(-84 + i * 26, 36, 14, 4); }
      draw.box(ctx, -88, -42, 108, 60, 10, C.panelLight, C.cyan, 3);
      for (let i = 0; i < 4; i++) draw.box(ctx, -78 + i * 24, -30, 18, 18, 3, "rgba(56,189,248,.4)");
      draw.box(ctx, -78, -4, 88, 14, 3, "#050b1c");
      ctx.fillStyle = C.amber;
      for (let i = 0; i < 8; i++) if ((i + Math.floor(t * 2)) % 4) ctx.fillRect(-73 + i * 10.5, 0, 7, 5);
      draw.glow(ctx, C.cyan, 14, () => draw.circle(ctx, 60, -16, 30, "#0b2a4a", C.cyan, 3)); // globe
      ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(60, -16, Math.abs(Math.cos(t * 0.6 + i * 1.05)) * 29, 29, 0, 0, TAU);
        ctx.stroke();
      }
      draw.line(ctx, [[30, -16], [90, -16]], "rgba(255,255,255,.5)", 1.5);
      const x = -90 + ((t * 40) % 180);
      draw.poly(ctx, [[x + 14, 38], [x - 8, 32], [x - 4, 38], [x - 8, 44]], C.lavender);
    },
    arcade(ctx, t) {
      draw.glow(ctx, C.purple, 22, () => draw.box(ctx, -46, -62, 92, 124, 12, "#1d0f3d", C.purple, 4));
      draw.box(ctx, -36, -54, 72, 16, 4, C.purple);
      ctx.fillStyle = C.white;
      [-24, -8, 8, 24].forEach((x, i) => { if (Math.sin(t * 4 + i) > -0.4) ctx.fillRect(x - 4, -49, 8, 6); });
      draw.box(ctx, -34, -32, 68, 48, 5, "#050b1c", C.cyan, 2);
      [C.red, C.amber, C.emerald].forEach((color, row) => { ctx.fillStyle = color; for (let i = 0; i < 5; i++) ctx.fillRect(-28 + i * 11.5, -26 + row * 7, 9, 4); });
      draw.circle(ctx, Math.sin(t * 2.2) * 24, 4 - Math.abs(Math.sin(t * 3)) * 6, 2.5, C.white);
      draw.box(ctx, -40, 22, 80, 18, 4, "#2c1a5c");
      draw.line(ctx, [[-20, 32], [-20, 24]], "#cbd5e1", 3);
      draw.circle(ctx, -20, 23, 5, C.red);
      draw.circle(ctx, 8, 31, 4, C.amber);
      draw.circle(ctx, 22, 31, 4, C.cyan);
    }
  };

  const LANDMARKS = [
    { id: "stadium", name: "Stadium", x: 260, y: 200, w: 190, h: 130 },
    { id: "kitchen", name: "Kitchen", x: 940, y: 200, w: 180, h: 108 },
    { id: "devlab", name: "Dev Lab", x: 210, y: 620, w: 180, h: 112 },
    { id: "airport", name: "Airport Terminal", x: 600, y: 690, w: 200, h: 104 },
    { id: "arcade", name: "Retro Arcade", x: 990, y: 620, w: 100, h: 130 }
  ];
  const PLANTERS = [[440, 110], [760, 110], [90, 400], [1110, 400], [400, 790], [800, 790]].map(([x, y]) => ({ x, y, r: 20 }));

  MW.Hub = class {
    constructor(game) {
      this.game = game;
      this.player = { x: 600, y: 400, facing: 1, walking: 0 };
      this.target = null;   // where a tap told the player to walk
      this.near = null;     // landmark whose ring the player is standing in
      this.stuck = 0;
      this.landmarks = LANDMARKS;
    }
    /** Coming back from a mini-game: stay put, but refresh the prompt. */
    resume() { this.target = null; this.near = null; }

    blocked(x, y) {
      if (x < PLAYER + 8 || y < PLAYER + 8 || x > WORLD.w - PLAYER - 8 || y > WORLD.h - PLAYER - 8) return true;
      const inBuilding = LANDMARKS.some((l) => {
        const dx = x - clamp(x, l.x - l.w / 2, l.x + l.w / 2), dy = y - clamp(y, l.y - l.h / 2, l.y + l.h / 2);
        return dx * dx + dy * dy < PLAYER * PLAYER;
      });
      return inBuilding || PLANTERS.some((p) => Math.hypot(x - p.x, y - p.y) < p.r + PLAYER);
    }

    update(dt) {
      const { held } = this.game, p = this.player;
      let dx = held.has("right") - held.has("left"), dy = held.has("down") - held.has("up");
      if (dx || dy) this.target = null;
      else if (this.target) { dx = this.target.x - p.x; dy = this.target.y - p.y; }

      const distance = Math.hypot(dx, dy);
      if (distance > 0) {
        const step = this.target ? Math.min(SPEED * dt, distance) : SPEED * dt;
        const mx = (dx / distance) * step, my = (dy / distance) * step;
        const before = { x: p.x, y: p.y };
        // Axes are tested separately so the player slides along walls.
        if (!this.blocked(p.x + mx, p.y)) p.x += mx;
        if (!this.blocked(p.x, p.y + my)) p.y += my;
        const moved = Math.hypot(p.x - before.x, p.y - before.y);
        if (Math.abs(mx) > 0.2) p.facing = Math.sign(mx);
        p.walking += moved * 0.06;
        if (this.target) {
          this.stuck = moved < step * 0.3 ? this.stuck + dt : 0;
          if (distance < 3 || this.stuck > 0.25) { this.target = this.target.next || null; this.stuck = 0; }
        }
      } else this.target = null;

      const near = LANDMARKS.find((l) => Math.hypot(l.x - p.x, l.y - p.y) < RING) || null;
      // A tap on a building walks there, then stops inside its ring.
      if (near && this.target?.landmark === near) this.target = null;
      if (near !== this.near) {
        this.near = near;
        const { prompt } = this.game.ui;
        prompt.hidden = !near;
        if (near) {
          prompt.textContent = "Press SPACE or Tap to Enter";
          prompt.style.setProperty("--game-color", MW.games[near.id].color);
          this.game.say(`${near.name}. Press Space or tap to enter.`);
          this.game.sound.play("tick");
        }
      }
    }

    action() { if (this.near) this.game.enter(this.near.id); }

    pointer(type, x, y) {
      if (type !== "down") return;
      const camera = this.camera(), wx = x + camera.x, wy = y + camera.y;
      const tapped = LANDMARKS.find((l) => Math.abs(l.x - wx) < l.w / 2 + 14 && Math.abs(l.y - wy) < l.h / 2 + 34);
      if (tapped && tapped === this.near) return this.action();
      const goal = tapped ? { x: tapped.x, y: tapped.y, landmark: tapped } : { x: clamp(wx, 24, WORLD.w - 24), y: clamp(wy, 24, WORLD.h - 24) };
      // If a building is in the way, walk via the open centre of the plaza.
      this.target = this.clearPath(goal) ? goal : { ...CENTRE, next: goal };
      this.stuck = 0;
    }
    clearPath(goal) {
      const { x, y } = this.player, distance = Math.hypot(goal.x - x, goal.y - y);
      for (let d = 10; d < distance; d += 10) {
        const px = x + ((goal.x - x) * d) / distance, py = y + ((goal.y - y) * d) / distance;
        if (goal.landmark && Math.hypot(goal.x - px, goal.y - py) < RING) return true; // reached its ring
        if (this.blocked(px, py)) return false;
      }
      return true;
    }

    camera() {
      const { W, H } = this.game;
      return { x: clamp(this.player.x - W / 2, 0, WORLD.w - W), y: clamp(this.player.y - H / 2, 0, WORLD.h - H) };
    }

    draw(ctx) {
      const { game, player: p } = this, t = game.reduced ? 0 : game.time, camera = this.camera();
      draw.backdrop(ctx, game.W, game.H, camera.x, camera.y);
      ctx.save();
      ctx.translate(-camera.x, -camera.y);

      // Paths from the centre to each landmark
      ctx.lineCap = "round";
      LANDMARKS.forEach((l) => draw.line(ctx, [[600, 400], [l.x, l.y]], "rgba(176,164,255,.09)", 46));
      draw.circle(ctx, 600, 400, 92, "#130a30", "rgba(176,164,255,.35)", 2);
      draw.circle(ctx, 600, 400, 74, null, "rgba(176,164,255,.16)", 2);
      draw.box(ctx, 8, 8, WORLD.w - 16, WORLD.h - 16, 26, null, "rgba(176,164,255,.35)", 2);

      PLANTERS.forEach((planter) => {
        draw.box(ctx, planter.x - 18, planter.y - 18, 36, 36, 8, C.panelLight, "rgba(176,164,255,.3)");
        draw.circle(ctx, planter.x, planter.y, 12, "#1b6b45");
        draw.circle(ctx, planter.x - 4, planter.y - 4, 6, C.emerald);
      });

      LANDMARKS.forEach((l) => {
        const { color } = MW.games[l.id], near = this.near === l, won = game.has(l.id);
        const pulse = 0.5 + 0.5 * Math.sin(t * 3 + l.x);
        ctx.setLineDash(near ? [] : [10, 12]);
        ctx.lineDashOffset = -t * 18;
        ctx.globalAlpha = near ? 1 : 0.4 + pulse * 0.3;
        draw.glow(ctx, color, near ? 26 : 12, () => draw.circle(ctx, l.x, l.y, RING, null, color, near ? 4 : 2.5));
        ctx.setLineDash([]);
        ctx.globalAlpha = near ? 0.12 : 0.05;
        draw.circle(ctx, l.x, l.y, RING, color);
        ctx.globalAlpha = 1;
        ctx.save();
        ctx.translate(l.x, l.y);
        ART[l.id](ctx, t);
        ctx.restore();
        const size = game.font(14);
        draw.text(ctx, won ? `${l.name} ✓` : l.name, l.x, l.y + RING - 34 + size * 0.2, { size, color: won ? color : C.white });
      });

      const goal = this.target?.next || this.target;
      if (goal) draw.circle(ctx, goal.x, goal.y, 8 + 3 * Math.sin(game.time * 8), null, C.lavender, 2.5);
      this.drawPlayer(ctx, p);
      ctx.restore();
      this.drawPointers(ctx, camera);
    }

    drawPlayer(ctx, p) {
      const bob = Math.sin(p.walking * 2) * 2;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = "#000";
      ctx.beginPath(); ctx.ellipse(0, 16, 13, 5, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.scale(p.facing, 1);
      ctx.fillStyle = "#312e81";
      ctx.fillRect(-8, 8 + Math.max(0, bob), 6, 8);
      ctx.fillRect(2, 8 + Math.max(0, -bob), 6, 8);
      draw.glow(ctx, C.lavender, 16, () => draw.box(ctx, -11, -8 + bob * 0.4, 22, 18, 5, C.lavender));
      draw.box(ctx, -10, -26 + bob * 0.4, 20, 18, 5, "#f1c9a5");
      ctx.fillStyle = "#1f1430";
      ctx.fillRect(-10, -27 + bob * 0.4, 20, 7);
      ctx.fillRect(-10, -24 + bob * 0.4, 5, 8);
      ctx.fillRect(1, -17 + bob * 0.4, 3, 4);
      ctx.fillRect(6, -17 + bob * 0.4, 3, 4);
      ctx.restore();
    }

    /** Arrows at the screen edge for landmarks that are out of view (phones). */
    drawPointers(ctx, camera) {
      const { W, H } = this.game;
      LANDMARKS.forEach((l) => {
        const x = l.x - camera.x, y = l.y - camera.y;
        if (x > -20 && y > -20 && x < W + 20 && y < H + 20) return;
        const { color } = MW.games[l.id];
        const ex = clamp(x, 26, W - 26), ey = clamp(y, 26, H - 26);
        ctx.save();
        ctx.translate(ex, ey);
        ctx.rotate(Math.atan2(y - ey, x - ex));
        ctx.globalAlpha = this.game.has(l.id) ? 0.35 : 1;
        draw.glow(ctx, color, 12, () => draw.poly(ctx, [[14, 0], [-9, -11], [-9, 11]], color));
        ctx.restore();
      });
    }
  };
})(window.MiniWorld);
