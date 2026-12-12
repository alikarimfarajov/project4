"use strict";
/* Stadium: five penalties against a keeper that learns where you shoot. */
(function (MW) {
  const { draw, COLORS: C, clamp, lerp, ease } = MW;
  const ZONES = ["Left", "Centre", "Right"];
  const GOAL = { left: 100, right: 540, top: 110, bottom: 300 }; // inside a 640 x 600 play area
  const SPOT = { x: 320, y: 500 };
  const zoneX = (zone) => lerp(GOAL.left, GOAL.right, (zone + 0.5) / 3);

  /** The keeper's memory: each past shot adds weight to its zone, newest most. */
  class Keeper {
    constructor() { this.shots = []; }
    chances() {
      const weights = [1, 1, 1];
      this.shots.forEach((zone, i) => { weights[zone] += 1.6 * 0.75 ** (this.shots.length - 1 - i); });
      const total = weights[0] + weights[1] + weights[2];
      return weights.map((w) => w / total);
    }
    chooseDive() {
      let roll = Math.random();
      return Math.max(0, this.chances().findIndex((chance) => (roll -= chance) < 0));
    }
    remember(zone) { this.shots.push(zone); }
  }

  MW.games.stadium = class {
    static title = "AI Penalty Shootout";
    static hobby = "Stadium · Football";
    static badge = "Striker Badge";
    static color = C.emerald;
    static help = "Take five penalties. Press Space or tap once to lock your aim and again to lock the power; stay in the green. The keeper remembers your shots, so mix it up. Score 3 to win.";

    constructor(game) {
      this.game = game;
      this.keeper = new Keeper();
      this.particles = new MW.Particles(game.reduced);
      this.outcomes = [];
      this.nextShot();
    }
    nextShot() {
      this.phase = "aim"; // aim -> power -> flight -> result
      this.clock = 0;
      this.aim = -1;      // -1 and 1 are the posts
      this.power = 0;
      this.shot = null;
    }
    get goals() { return this.outcomes.filter(Boolean).length; }

    action() {
      if (this.phase === "aim") {
        this.phase = "power"; this.clock = 0;
        this.game.sound.play("tick");
      } else if (this.phase === "power") this.shoot();
    }
    pointer(type) { if (type === "down") this.action(); }

    shoot() {
      const { aim, power } = this;
      const zone = aim < -1 / 3 ? 0 : aim > 1 / 3 ? 2 : 1;
      const dive = this.keeper.chooseDive();
      this.keeper.remember(zone);
      let outcome = "goal";
      if (power > 0.9) outcome = "over";
      else if (Math.abs(aim) > 1) outcome = "wide";
      else if (dive === zone) outcome = power > 0.75 && Math.random() < 0.3 ? "goal" : "save"; // hard shots can still beat a correct dive
      else if (power < 0.3 && Math.abs(dive - zone) === 1 && Math.random() < 0.6) outcome = "save"; // weak shots let the keeper recover
      const x = lerp(GOAL.left, GOAL.right, (aim + 1) / 2);
      const y = outcome === "over" ? 50 : lerp(GOAL.bottom - 20, GOAL.top + 25, power);
      this.shot = { x, y, zone, dive: outcome === "save" ? zone : dive, outcome };
      this.phase = "flight"; this.clock = 0;
      this.game.sound.play("kick");
    }

    update(dt) {
      this.clock += dt;
      this.particles.update(dt);
      const speed = 1 + this.outcomes.length * 0.16; // meters speed up every shot
      if (this.phase === "aim") this.aim = -Math.cos(this.clock * 2 * speed) * 1.1;
      else if (this.phase === "power") this.power = 0.5 - 0.5 * Math.cos(this.clock * 2.7 * speed);
      else if (this.phase === "flight" && this.clock > 0.55) {
        const scored = this.shot.outcome === "goal";
        this.outcomes.push(scored);
        this.phase = "result"; this.clock = 0;
        this.game.sound.play(scored ? "good" : "bad");
        this.game.say(scored ? "Goal" : "No goal");
        if (scored) this.particles.burst(this.shot.x, this.shot.y, C.emerald, 26, 240);
      } else if (this.phase === "result" && this.clock > 1.3) {
        if (this.outcomes.length < 5) return this.nextShot();
        const { shots } = this.keeper, { goals } = this;
        this.phase = "done";
        this.game.finish({
          won: goals >= 3, score: goals * 200,
          stats: { goals, switches: shots.filter((zone, i) => i && zone !== shots[i - 1]).length },
          message: `You scored ${goals} of 5 and needed 3.`
        });
      }
    }

    draw(ctx) {
      const { game } = this, { W, H } = game;
      draw.backdrop(ctx, W, H);
      const s = Math.min(W / 640, H / 600);
      const font = (px) => game.font(px, s);
      ctx.translate((W - 640 * s) / 2, (H - 600 * s) / 2);
      ctx.scale(s, s);

      // Pitch
      draw.poly(ctx, [[30, GOAL.bottom], [610, GOAL.bottom], [720, 600], [-80, 600]], "#0c3d25");
      draw.poly(ctx, [[130, GOAL.bottom], [510, GOAL.bottom], [570, 430], [70, 430]], "#0f4d2e");
      draw.circle(ctx, SPOT.x, SPOT.y + 10, 5, "rgba(255,255,255,.6)");

      // Goal, net and the three target zones with the keeper's current read
      ctx.strokeStyle = "rgba(255,255,255,.13)"; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = GOAL.left; x <= GOAL.right; x += 22) { ctx.moveTo(x, GOAL.top); ctx.lineTo(x, GOAL.bottom); }
      for (let y = GOAL.top; y <= GOAL.bottom; y += 19) { ctx.moveTo(GOAL.left, y); ctx.lineTo(GOAL.right, y); }
      ctx.stroke();
      const choosing = this.phase === "aim" || this.phase === "power";
      const aimed = this.aim < -1 / 3 ? 0 : this.aim > 1 / 3 ? 2 : 1;
      const width = (GOAL.right - GOAL.left) / 3;
      this.keeper.chances().forEach((chance, i) => {
        draw.box(ctx, GOAL.left + i * width + 5, GOAL.top + 8, width - 10, GOAL.bottom - GOAL.top - 14, 8, choosing && i === aimed ? "rgba(34,197,94,.2)" : "rgba(34,197,94,.05)", "rgba(34,197,94,.45)", 1.5);
        draw.text(ctx, `${ZONES[i]} ${Math.round(chance * 100)}%`, zoneX(i), GOAL.top + 26, { size: font(11), color: C.soft, weight: 400 });
      });
      draw.glow(ctx, C.white, 10, () => draw.line(ctx, [[GOAL.left, GOAL.bottom], [GOAL.left, GOAL.top], [GOAL.right, GOAL.top], [GOAL.right, GOAL.bottom]], C.white, 8));

      this.drawKeeper(ctx);
      this.drawBall(ctx);
      this.particles.draw(ctx);

      // Aim reticle
      if (choosing) {
        const x = lerp(GOAL.left, GOAL.right, (this.aim + 1) / 2), y = 215;
        draw.glow(ctx, C.cyan, 14, () => {
          draw.circle(ctx, x, y, 18, null, C.cyan, 4);
          draw.line(ctx, [[x - 27, y], [x + 27, y]], C.cyan, 3);
          draw.line(ctx, [[x, y - 27], [x, y + 27]], C.cyan, 3);
        });
      }
      // Power meter
      const meter = { x: 570, y: 340, h: 210 };
      draw.box(ctx, meter.x, meter.y, 26, meter.h, 8, C.panel, "rgba(255,255,255,.3)");
      ctx.fillStyle = C.emerald; ctx.globalAlpha = 0.45;
      ctx.fillRect(meter.x + 3, meter.y + meter.h * 0.1, 20, meter.h * 0.6);
      ctx.globalAlpha = 1;
      const py = meter.y + meter.h * (1 - this.power);
      draw.glow(ctx, C.white, 10, () => draw.box(ctx, meter.x - 7, py - 4, 40, 8, 3, C.white));
      draw.text(ctx, "Power", meter.x + 13, meter.y + meter.h + 20, { size: font(11), color: C.soft, weight: 400 });

      // Score dots and status line
      for (let i = 0; i < 5; i++) draw.circle(ctx, 248 + i * 36, 32, 11, i < this.outcomes.length ? (this.outcomes[i] ? C.emerald : C.red) : null, "rgba(255,255,255,.5)", 2);
      const words = { goal: "Goal!", save: "Saved!", over: "Over the bar!", wide: "Off the post!" };
      const status = this.phase === "aim" ? "Lock your aim" : this.phase === "power" ? "Lock your power" : this.phase === "flight" ? "" : words[this.shot?.outcome];
      draw.text(ctx, status || "", 320, 74, { size: font(17), weight: 700, color: this.phase === "result" ? (this.shot.outcome === "goal" ? C.emerald : C.red) : C.white });
      draw.text(ctx, "Percentages: where the keeper expects the shot", 300, 582, { size: font(11), color: C.soft, weight: 400 });
    }

    /** 0 to 1 progress of the current shot's flight. */
    get flight() { return !this.shot ? 0 : this.phase === "flight" ? clamp(this.clock / 0.55, 0, 1) : 1; }

    drawKeeper(ctx) {
      const k = this.flight, dive = this.shot ? this.shot.dive : 1;
      const x = lerp(zoneX(1), zoneX(dive), ease(k)) + (this.shot ? 0 : Math.sin(this.game.time * 3) * 10);
      const high = this.shot?.outcome === "save" ? clamp(this.shot.y, 160, 250) : 235;
      ctx.save();
      ctx.translate(x, lerp(235, high, k));
      ctx.rotate((dive - 1) * 1.1 * k);
      draw.glow(ctx, C.amber, 14, () => draw.box(ctx, -16, -22, 32, 42, 8, C.amber));
      draw.circle(ctx, 0, -36, 13, "#f1c9a5");
      draw.line(ctx, [[-14, -14], [-34, -34 - 8 * k]], C.amber, 9);
      draw.line(ctx, [[14, -14], [34, -34 - 8 * k]], C.amber, 9);
      draw.circle(ctx, -35, -37 - 8 * k, 7, C.white);
      draw.circle(ctx, 35, -37 - 8 * k, 7, C.white);
      ctx.fillStyle = "#1f2937"; ctx.fillRect(-13, 20, 10, 34); ctx.fillRect(3, 20, 10, 34);
      ctx.restore();
    }
    drawBall(ctx) {
      const k = this.flight;
      const x = this.shot ? lerp(SPOT.x, this.shot.x, k) : SPOT.x;
      const y = this.shot ? lerp(SPOT.y, this.shot.y, k) - Math.sin(k * Math.PI) * 30 : SPOT.y;
      const r = lerp(19, 11, k);
      draw.glow(ctx, C.white, 12, () => draw.circle(ctx, x, y, r, C.white));
      for (let i = 0; i < 5; i++) {
        const a = k * 9 + (i * MW.TAU) / 5;
        draw.circle(ctx, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.2, "#1f2937");
      }
    }
  };
})(window.MiniWorld);
