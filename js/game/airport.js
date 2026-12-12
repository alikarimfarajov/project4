"use strict";
/* Airport: jump the luggage carts and collect boarding passes while the
   skyline morphs from one world landmark to the next. */
(function (MW) {
  const { draw, COLORS: C, clamp, lerp, ease } = MW;
  const DURATION = 32;                       // seconds of running before the gate
  const SPEED = [300, 430];                  // start and end speed, units per second
  const GRAVITY = 1900, JUMP = 690;
  const PLAYER_X = 120, LIVES = 3;

  /* ---------- Skyline silhouettes: height (0-1) at a position u (0-1) ---------- */
  const rect = (u, centre, width, h) => (Math.abs(u - centre) < width / 2 ? h : 0);
  const tri = (u, centre, width, h) => Math.max(0, h * (1 - Math.abs(u - centre) / (width / 2)));
  const dome = (u, centre, width, base, h) => { const d = Math.abs(u - centre) / (width / 2); return d < 1 ? base + h * Math.sqrt(1 - d * d) : 0; };
  const flame = (u, centre, width, h) => { const d = (u - centre) / (width / 2); return Math.abs(d) < 1 ? h * (1 - Math.pow(Math.abs(d), d < 0 ? 1.5 : 3) * 0.75) : 0; };
  const sail = (u, left, width, h) => { const d = (u - left) / width; return d >= 0 && d <= 1 ? h * Math.sqrt(d) : 0; };
  const PLACES = [
    { name: "Flame Towers, Baku", shape: (u) => Math.max(flame(u, 0.28, 0.2, 0.82), flame(u, 0.5, 0.2, 1), flame(u, 0.72, 0.2, 0.76), rect(u, 0.5, 0.74, 0.08)) },
    { name: "Eiffel Tower, Paris", shape: (u) => { const d = Math.abs(u - 0.5); return Math.max(d < 0.2 ? Math.pow(1 - d / 0.2, 2.4) : 0, rect(u, 0.5, 0.21, 0.27), rect(u, 0.5, 0.11, 0.52)); } },
    { name: "Big Ben, London", shape: (u) => Math.max(rect(u, 0.34, 0.09, 0.78), tri(u, 0.34, 0.1, 1) > 0.5 ? tri(u, 0.34, 0.1, 1) : 0, rect(u, 0.6, 0.6, 0.27), tri(u, 0.55, 0.05, 0.42), tri(u, 0.7, 0.05, 0.42), rect(u, 0.86, 0.09, 0.55)) },
    { name: "Pyramids of Giza", shape: (u) => Math.max(tri(u, 0.42, 0.52, 0.85), tri(u, 0.72, 0.4, 0.62), tri(u, 0.14, 0.24, 0.32)) },
    { name: "Taj Mahal, Agra", shape: (u) => Math.max(dome(u, 0.5, 0.18, 0.46, 0.3), tri(u, 0.5, 0.03, 0.95), rect(u, 0.5, 0.42, 0.46), dome(u, 0.36, 0.08, 0.46, 0.13), dome(u, 0.64, 0.08, 0.46, 0.13), rect(u, 0.14, 0.03, 0.74), rect(u, 0.86, 0.03, 0.74), rect(u, 0.5, 0.82, 0.08)) },
    { name: "Opera House, Sydney", shape: (u) => Math.max(sail(u, 0.12, 0.2, 0.52), sail(u, 0.26, 0.24, 0.86), sail(u, 0.46, 0.2, 0.68), sail(u, 0.64, 0.2, 0.46), rect(u, 0.5, 0.86, 0.12)) }
  ];
  const SAMPLES = 240;
  PLACES.forEach((place) => { place.heights = Array.from({ length: SAMPLES + 1 }, (_, i) => place.shape(i / SAMPLES)); });

  /** Distance covered after t seconds, with speed rising steadily. */
  const distanceAt = (t) => SPEED[0] * t + ((SPEED[1] - SPEED[0]) * t * t) / (2 * DURATION);

  MW.games.airport = class {
    static title = "Skyline and Landmark Rush";
    static hobby = "Airport · Travelling";
    static badge = "Explorer Badge";
    static color = C.cyan;
    static help = "Run for your gate. Press Space or tap to jump the luggage carts, and hold for a higher jump. Grab boarding passes on the way. You can take two bumps; the third ends the run.";

    constructor(game) {
      this.game = game;
      this.particles = new MW.Particles(game.reduced);
      this.time = 0;
      this.distance = 0;
      this.y = 0; this.vy = 0;               // height above the ground
      this.hits = 0; this.passes = 0; this.safe = 0;
      this.ended = false;
      this.buildCourse();
    }
    buildCourse() {
      this.carts = []; this.tickets = [];
      // Carts get closer together in time as the run goes on.
      for (let t = 2.6; t < DURATION - 1.6; t += lerp(2.1, 1.35, t / DURATION) + MW.rand(0, 0.35)) {
        const x = distanceAt(t) + PLAYER_X, long = t > 14 && Math.random() < 0.4;
        this.carts.push({ x, w: long ? 84 : 54, h: long ? 40 : 46, color: MW.pick([C.amber, C.purple, C.red]) });
        this.tickets.push({ x, y: 128 });                          // rewards a clean jump
        if (Math.random() < 0.65) this.tickets.push({ x: x + 210, y: 34 });
      }
      this.totalPasses = this.tickets.length;
      this.gate = distanceAt(DURATION) + PLAYER_X;
    }
    action() {
      if (this.y > 0 || this.ended) return;
      this.vy = JUMP;
      this.y = 0.01;
      this.game.sound.play("jump");
    }
    actionEnd() { if (this.vy > 300) this.vy = 300; } // a short press gives a lower jump
    key(code) { if (code === "KeyW" || code === "ArrowUp") this.action(); }
    pointer(type) { if (type === "down") this.action(); else if (type === "up") this.actionEnd(); }

    update(dt) {
      if (this.ended) return;
      this.time += dt;
      this.particles.update(dt);
      const previous = this.distance;
      this.distance = distanceAt(Math.min(this.time, DURATION));
      if (this.y > 0) {
        this.y += this.vy * dt;
        this.vy -= GRAVITY * dt;
        if (this.y <= 0) { this.y = 0; this.vy = 0; }
      }
      this.safe = Math.max(0, this.safe - dt);
      const x = this.distance + PLAYER_X;
      this.tickets.forEach((ticket) => {
        if (ticket.taken || Math.abs(ticket.x - x) > 34 || Math.abs(ticket.y - (this.y + 30)) > 46) return;
        ticket.taken = true;
        this.passes += 1;
        this.game.sound.play("good");
        this.particles.burst(PLAYER_X + ticket.x - x, -ticket.y, C.cyan, 10);
      });
      const bumped = this.safe === 0 && this.carts.some((cart) => Math.abs(cart.x - x) < cart.w / 2 + 9 && this.y < cart.h - 6);
      if (bumped) {
        this.hits += 1;
        this.safe = 1.4;
        this.game.sound.play("bad");
        this.game.say(`Bumped. ${LIVES - this.hits} left.`);
        this.particles.burst(PLAYER_X, -30, C.red, 18);
        if (this.hits >= LIVES) return this.end(false);
      }
      if (this.time >= DURATION && this.distance === previous) this.end(true);
    }
    end(won) {
      this.ended = true;
      this.game.finish({
        won, score: Math.round(clamp(this.time / DURATION, 0, 1) * 400) + this.passes * 25 - (won ? this.hits * 50 : 0),
        stats: { hits: this.hits, passes: this.passes, totalPasses: this.totalPasses },
        message: `You made it ${Math.round((this.time / DURATION) * 100)}% of the way to the gate.`
      });
    }

    draw(ctx) {
      const { game } = this, { W, H } = game;
      draw.backdrop(ctx, W, H, this.distance * 0.1, 0);
      const s = W < 600 ? 0.74 : 1;           // zoom out on phones to see further ahead
      const font = (px) => game.font(px, s), width = W / s;
      ctx.translate(0, H * 0.78);
      ctx.scale(s, s);                        // y = 0 is now the ground, negative is up

      const label = this.drawSkyline(ctx, width);
      // Terminal floor
      ctx.fillStyle = "#120a2c"; ctx.fillRect(0, 0, width, H);
      draw.glow(ctx, C.cyan, 12, () => draw.line(ctx, [[0, 0], [width, 0]], C.cyan, 4));
      for (let x = -((this.distance) % 90); x < width; x += 90) { ctx.fillStyle = "rgba(255,255,255,.16)"; ctx.fillRect(x, 34, 44, 6); }

      const offset = PLAYER_X - (this.distance + PLAYER_X); // world to screen
      this.drawGate(ctx, this.gate + offset + 60, font);
      this.tickets.forEach((ticket) => {
        const x = ticket.x + offset;
        if (ticket.taken || x < -40 || x > width + 40) return;
        const y = -ticket.y + (game.reduced ? 0 : Math.sin(game.time * 4 + ticket.x) * 4);
        draw.glow(ctx, C.cyan, 14, () => draw.box(ctx, x - 17, y - 11, 34, 22, 4, C.white));
        ctx.fillStyle = C.cyan; ctx.fillRect(x - 17, y - 11, 34, 6);
        ctx.fillStyle = "#334155"; ctx.fillRect(x - 12, y, 16, 3); ctx.fillRect(x + 8, y - 2, 3, 9);
      });
      this.carts.forEach((cart) => {
        const x = cart.x + offset;
        if (x < -100 || x > width + 100) return;
        draw.glow(ctx, cart.color, 10, () => draw.box(ctx, x - cart.w / 2, -cart.h, cart.w * 0.56, cart.h - 10, 5, cart.color));
        draw.box(ctx, x + cart.w * 0.1, -cart.h * 0.72, cart.w * 0.4, cart.h * 0.72 - 10, 4, "#64748b");
        draw.line(ctx, [[x - cart.w / 2, -9], [x + cart.w / 2, -9]], "#cbd5e1", 4);
        draw.circle(ctx, x - cart.w / 2 + 9, -5, 5, "#cbd5e1");
        draw.circle(ctx, x + cart.w / 2 - 9, -5, 5, "#cbd5e1");
      });
      this.drawRunner(ctx);
      this.particles.draw(ctx);

      // Progress, lives and the landmark name
      const top = (-H * 0.78) / s, bar = { x: 24, y: top + 24, w: width - 48 };
      draw.box(ctx, bar.x, bar.y, bar.w, 10, 5, C.panelLight);
      draw.box(ctx, bar.x, bar.y, Math.max(10, bar.w * clamp(this.time / DURATION, 0, 1)), 10, 5, C.cyan);
      for (let i = 0; i < LIVES; i++) draw.circle(ctx, 34 + i * 26, bar.y + 36, 8, i < LIVES - this.hits ? C.red : null, C.red, 2);
      draw.text(ctx, `Passes ${this.passes}`, width - 24, bar.y + 36, { size: font(13), align: "right" });
      draw.text(ctx, label, width / 2, bar.y + 74, { size: font(14), color: C.soft });
    }

    /** Draws the morphing skyline and returns the current landmark's name. */
    drawSkyline(ctx, width) {
      const each = DURATION / PLACES.length, position = clamp(this.time / each, 0, PLACES.length - 0.001);
      const index = Math.floor(position), next = PLACES[Math.min(index + 1, PLACES.length - 1)];
      const k = ease(clamp((position - index - 0.72) / 0.28, 0, 1)); // hold, then morph
      const span = Math.min(width * 0.86, 620), left = (width - span) / 2 + 30, tall = 270;
      const gradient = ctx.createLinearGradient(0, -tall, 0, 0);
      gradient.addColorStop(0, "rgba(168,85,247,.6)");
      gradient.addColorStop(1, "rgba(56,189,248,.14)");
      ctx.beginPath();
      ctx.moveTo(left, 0);
      for (let i = 0; i <= SAMPLES; i++) ctx.lineTo(left + (span * i) / SAMPLES, -tall * lerp(PLACES[index].heights[i], next.heights[i], k));
      ctx.lineTo(left + span, 0);
      ctx.fillStyle = gradient; ctx.fill();
      ctx.strokeStyle = "rgba(176,164,255,.55)"; ctx.lineWidth = 2; ctx.stroke();
      return (k > 0.5 ? next : PLACES[index]).name;
    }
    drawGate(ctx, x, font) {
      draw.glow(ctx, C.emerald, 20, () => draw.box(ctx, x - 50, -170, 100, 170, 8, "#0d2b23", C.emerald, 4));
      draw.box(ctx, x - 34, -118, 68, 118, 4, "rgba(34,197,94,.3)");
      draw.text(ctx, "GATE", x, -144, { size: Math.min(24, font(13)), color: C.emerald });
    }
    drawRunner(ctx) {
      if (this.safe > 0 && Math.floor(this.safe * 12) % 2) return; // blink after a bump
      const stride = this.y > 0 ? 0.9 : Math.sin(this.distance * 0.05);
      ctx.save();
      ctx.translate(PLAYER_X, -this.y);
      draw.line(ctx, [[0, -22], [stride * 12, 0]], "#6366f1", 8);
      draw.line(ctx, [[0, -22], [-stride * 12, 0]], "#4f46e5", 8);
      draw.box(ctx, -22, -46, 12, 24, 4, C.amber); // backpack
      draw.glow(ctx, C.lavender, 14, () => draw.box(ctx, -11, -50, 22, 30, 6, C.lavender));
      draw.box(ctx, -9, -70, 20, 19, 5, "#f1c9a5");
      ctx.fillStyle = "#1f1430"; ctx.fillRect(-9, -71, 20, 7); ctx.fillRect(6, -60, 3, 4);
      ctx.restore();
    }
  };
})(window.MiniWorld);
