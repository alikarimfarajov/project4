"use strict";
/* Kitchen: flip and plate steaks while each one is in its green zone. */
(function (MW) {
  const { draw, COLORS: C, clamp, mix, rand } = MW;
  const GREEN = [55, 82];                  // the perfect-sear window, on a 0-100 heat scale
  const ROUNDS = [{ rate: 13, gap: 2 }, { rate: 19, gap: 1.5 }]; // heat per second, seconds between steaks
  const SLOTS = [120, 320, 520];           // x positions inside a 640 x 520 play area

  MW.games.kitchen = class {
    static title = "Grill Master";
    static hobby = "Kitchen · Cooking";
    static badge = "Chef Badge";
    static color = C.amber;
    static help = "Tap a steak, or press 1, 2 or 3, when its heat bar is green: once to flip it and again to plate it. Space acts on the hottest steak. Plate all six without burning or rushing any.";

    constructor(game) {
      this.game = game;
      this.particles = new MW.Particles(game.reduced);
      this.plated = 0;
      this.accuracies = [];
      this.startRound(0);
    }
    startRound(round) {
      const { rate, gap } = ROUNDS[round];
      this.round = round;
      this.pause = 1.4; // "Round 1" banner
      this.over = 0;
      // Steaks hit the grill one after another, in a random order.
      const order = MW.shuffle([0, 1, 2]);
      this.steaks = SLOTS.map((x, i) => ({ x, wait: order[i] * gap, rate: rate * rand(0.97, 1.05), heat: 0, side: 0, state: "wait", fade: 0, flip: 0 }));
    }
    act(steak) {
      if (this.pause > 0 || !steak || steak.state !== "cook") return;
      const [low, high] = GREEN;
      if (steak.heat < low) return this.ruin(steak, "raw");
      if (steak.heat > high) return this.ruin(steak, "burnt");
      const middle = (low + high) / 2;
      this.accuracies.push(1 - Math.abs(steak.heat - middle) / (high - middle));
      this.particles.burst(steak.x, 220, C.amber, 14);
      if (steak.side === 0) {
        Object.assign(steak, { side: 1, heat: 0, flip: 1 });
        this.game.sound.play("sizzle");
      } else {
        steak.state = "plated";
        this.plated += 1;
        this.game.sound.play("good");
      }
    }
    ruin(steak, state) {
      steak.state = state;
      this.game.sound.play("bad");
      this.game.say(state === "raw" ? "Too early" : "Burnt");
    }
    action() {
      const cooking = this.steaks.filter((s) => s.state === "cook").sort((a, b) => b.heat - a.heat);
      this.act(cooking[0]);
    }
    key(code) {
      const index = ["1", "2", "3"].indexOf(code.replace(/^(Digit|Numpad)/, ""));
      if (index >= 0) this.act(this.steaks[index]);
    }
    pointer(type, x) {
      if (type !== "down") return;
      const s = this.scale, local = (x - (this.game.W - 640 * s) / 2) / s;
      this.act(this.steaks.find((steak) => Math.abs(steak.x - local) < 98));
    }

    update(dt) {
      this.particles.update(dt);
      if (this.pause > 0) { this.pause -= dt; return; }
      this.steaks.forEach((steak) => {
        steak.flip = Math.max(0, steak.flip - dt * 4);
        if (steak.state === "wait") {
          steak.wait -= dt;
          if (steak.wait <= 0) { steak.state = "cook"; this.game.sound.play("sizzle"); }
        } else if (steak.state === "cook") {
          steak.heat += steak.rate * dt;
          if (steak.heat >= 100) this.ruin(steak, "burnt");
        } else steak.fade = Math.min(1, steak.fade + dt * 3);
      });
      if (this.steaks.some((s) => s.state === "wait" || s.state === "cook")) return;
      this.over += dt;
      if (this.over < 0.9) return;
      const clean = this.plated === (this.round + 1) * 3;
      if (clean && this.round === 0) return this.startRound(1);
      const accuracy = this.accuracies.reduce((a, b) => a + b, 0) / (this.accuracies.length || 1);
      this.pause = Infinity;
      this.game.finish({
        won: clean, score: this.plated * 100 + Math.round(accuracy * 400),
        stats: { plated: this.plated, accuracy },
        message: `You plated ${this.plated} of ${(this.round + 1) * 3} cleanly.`
      });
    }

    get scale() { return Math.min(this.game.W / 640, this.game.H / 560); }

    draw(ctx) {
      const { game } = this, { W, H } = game, s = this.scale, font = (px) => game.font(px, s);
      draw.backdrop(ctx, W, H);
      ctx.translate((W - 640 * s) / 2, (H - 520 * s) / 2);
      ctx.scale(s, s);
      const flicker = game.reduced ? 0 : Math.sin(game.time * 9) * 5;
      draw.text(ctx, `Round ${this.round + 1} of 2  ·  Plated ${this.plated}/6`, 320, 34, { size: font(15) });

      // Grill
      draw.box(ctx, 14, 110, 612, 220, 24, "#1b1226", C.amber, 4);
      draw.glow(ctx, C.amber, 18 + flicker, () => { for (let i = 0; i < 7; i++) draw.line(ctx, [[36, 136 + i * 28], [604, 136 + i * 28]], "rgba(245,158,11,.75)", 5); });

      const hottest = this.steaks.filter((k) => k.state === "cook").sort((a, b) => b.heat - a.heat)[0];
      this.steaks.forEach((steak, i) => {
        this.drawSteak(ctx, steak);
        const bar = { x: steak.x - 80, y: 372, w: 160, h: 24 }, at = (heat) => bar.x + (bar.w * clamp(heat, 0, 100)) / 100;
        draw.box(ctx, bar.x, bar.y, bar.w, bar.h, 7, C.panel, steak === hottest ? C.white : "rgba(255,255,255,.3)", 2.5);
        ctx.fillStyle = "rgba(56,189,248,.35)"; ctx.fillRect(bar.x + 3, bar.y + 3, at(GREEN[0]) - bar.x - 3, bar.h - 6);
        ctx.fillStyle = C.emerald; ctx.fillRect(at(GREEN[0]), bar.y + 3, at(GREEN[1]) - at(GREEN[0]), bar.h - 6);
        ctx.fillStyle = "rgba(251,113,133,.65)"; ctx.fillRect(at(GREEN[1]), bar.y + 3, bar.x + bar.w - at(GREEN[1]) - 3, bar.h - 6);
        if (steak.state === "cook") draw.glow(ctx, C.white, 10, () => draw.box(ctx, at(steak.heat) - 4, bar.y - 7, 8, bar.h + 14, 3, C.white));
        const ready = steak.state === "cook" && steak.heat >= GREEN[0] && steak.heat <= GREEN[1];
        const label = { wait: "Next up", plated: "Plated!", raw: "Too early", burnt: "Burnt" }[steak.state] || (ready ? (steak.side ? "Plate it!" : "Flip it!") : `Side ${steak.side + 1}`);
        const color = steak.state === "plated" || ready ? C.emerald : steak.state === "raw" || steak.state === "burnt" ? C.red : C.soft;
        draw.text(ctx, label, steak.x, 428, { size: font(14), color });
        draw.text(ctx, String(i + 1), steak.x, 462, { size: font(12), color: C.soft, mono: true });
      });
      this.particles.draw(ctx);
      if (this.pause > 0 && this.pause < 10) {
        draw.box(ctx, 160, 180, 320, 84, 16, "rgba(7,0,29,.92)", C.amber, 3);
        draw.text(ctx, this.round ? "Round 2: faster!" : "Round 1", 320, 222, { size: font(19), weight: 700 });
      }
    }
    drawSteak(ctx, steak) {
      if (steak.state === "wait") return;
      const burnt = steak.state === "burnt", k = clamp(steak.heat / 100, 0, 1);
      const color = burnt ? "#17100f" : k < 0.6 ? mix("#d9596a", "#9a5530", k / 0.6) : mix("#9a5530", "#2b1812", (k - 0.6) / 0.4);
      ctx.save();
      ctx.globalAlpha = steak.state === "plated" ? 1 - steak.fade : 1;
      ctx.translate(steak.x, 220 - (steak.state === "plated" ? steak.fade * 70 : 0) - Math.sin(steak.flip * Math.PI) * 46);
      ctx.scale(1, Math.max(0.12, Math.abs(Math.cos(steak.flip * Math.PI))));
      ctx.beginPath();
      ctx.ellipse(0, 0, 72, 50, -0.12, 0, MW.TAU);
      ctx.fillStyle = color; ctx.fill();
      ctx.lineWidth = 8; ctx.strokeStyle = burnt ? "#2a1d1a" : mix("#f3d6c8", "#6b3a22", k); ctx.stroke();
      if (steak.side === 1 || k > 0.4) [-26, 0, 26].forEach((x) => draw.line(ctx, [[x - 12, 24], [x + 12, -24]], "rgba(30,12,6,.65)", 7));
      ctx.restore();
      if (steak.state === "cook" && !this.game.reduced) {
        for (let i = 0; i < 3; i++) {
          const rise = (this.game.time * 0.7 + i / 3 + steak.x) % 1;
          ctx.globalAlpha = 0.3 * (1 - rise) * (0.4 + k);
          draw.circle(ctx, steak.x - 24 + i * 24, 170 - rise * 60, 8 + rise * 10, k > 0.82 ? "#6b7280" : C.white);
        }
        ctx.globalAlpha = 1;
      }
    }
  };
})(window.MiniWorld);
