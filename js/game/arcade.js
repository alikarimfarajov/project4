"use strict";
/* Arcade: a quick brick breaker. Hits in a row build the combo multiplier. */
(function (MW) {
  const { draw, COLORS: C, clamp } = MW;
  const FIELD = { w: 480, h: 580 };
  const COLS = 6, ROWS = [C.purple, C.cyan, C.emerald];
  const PADDLE = { w: 100, h: 14, y: 532 }, BALL = 8;
  const COMBO_TIME = 3, MAX_COMBO = 5, LIVES = 3;

  MW.games.arcade = class {
    static title = "Neon Reflex";
    static hobby = "Retro Arcade · Gaming";
    static badge = "Gamer Badge";
    static color = C.purple;
    static help = "Clear every data block. Move the paddle with A and D, the arrow keys, your mouse or your finger. Quick hits in a row raise your combo, and extra balls join in as you go. You have three lives.";

    constructor(game) {
      this.game = game;
      this.particles = new MW.Particles(game.reduced);
      this.paddle = FIELD.w / 2;
      this.goal = null;            // where the mouse or finger wants the paddle
      this.lives = LIVES;
      this.score = 0; this.combo = 0; this.bestCombo = 0; this.comboLeft = 0;
      this.time = 0; this.ended = false;
      this.blocks = ROWS.flatMap((color, row) => Array.from({ length: COLS }, (_, col) => ({ x: 24 + col * 72 + 3, y: 76 + row * 38, w: 66, h: 28, color })));
      this.total = this.blocks.length;
      this.serve();
    }
    serve() { this.balls = []; this.countdown = 0.9; }
    /** Speed rises with time and with every block cleared. */
    get speed() { return Math.min(520, 350 + this.time * 2.5 + (this.total - this.blocks.length) * 5); }
    addBall(x, y) {
      const angle = MW.rand(-0.5, 0.5);
      this.balls.push({ x, y, dx: Math.sin(angle), dy: -Math.cos(angle), dry: 0 });
    }
    get origin() { return { x: (this.game.W - FIELD.w) / 2, y: (this.game.H - FIELD.h) / 2 }; }
    pointer(type, x) { if (type !== "up") this.goal = x - this.origin.x; }

    update(dt) {
      if (this.ended) return;
      const { held } = this.game;
      this.particles.update(dt);
      this.time += dt;
      const direction = held.has("right") - held.has("left");
      if (direction) { this.goal = null; this.paddle += direction * 560 * dt; }
      else if (this.goal !== null) this.paddle += clamp(this.goal - this.paddle, -1300 * dt, 1300 * dt);
      this.paddle = clamp(this.paddle, PADDLE.w / 2, FIELD.w - PADDLE.w / 2);

      if (this.countdown > 0) {
        this.countdown -= dt;
        if (this.countdown <= 0) this.addBall(this.paddle, PADDLE.y - 14);
        return;
      }
      this.comboLeft -= dt;
      if (this.comboLeft <= 0) this.combo = 0;

      // Small steps, so a fast ball can't pass through a block.
      const travel = this.speed * dt, steps = Math.ceil(travel / 6);
      for (const ball of [...this.balls]) {
        ball.dry += dt;
        for (let i = 0; i < steps && !this.ended; i++) this.step(ball, travel / steps);
        if (this.ended) return;
      }
      this.balls = this.balls.filter((ball) => ball.y < FIELD.h + BALL);
      if (this.balls.length) return;
      this.lives -= 1;
      this.combo = 0;
      this.game.sound.play("bad");
      this.game.say(`Ball lost. ${this.lives} lives left.`);
      if (this.lives === 0) this.end(false);
      else this.serve();
    }
    step(ball, distance) {
      ball.x += ball.dx * distance;
      if (ball.x < BALL || ball.x > FIELD.w - BALL) { ball.dx *= -1; ball.x = clamp(ball.x, BALL, FIELD.w - BALL); }
      const side = this.hitBlock(ball);
      if (side) { ball.dx *= -1; ball.x += ball.dx * distance * 2; this.smash(side, ball); }
      ball.y += ball.dy * distance;
      if (ball.y < BALL) { ball.dy = Math.abs(ball.dy); ball.y = BALL; }
      const flat = this.hitBlock(ball);
      if (flat) { ball.dy *= -1; ball.y += ball.dy * distance * 2; this.smash(flat, ball); }
      const onPaddle = ball.dy > 0 && ball.y > PADDLE.y - BALL && ball.y < PADDLE.y + PADDLE.h && Math.abs(ball.x - this.paddle) < PADDLE.w / 2 + BALL;
      if (onPaddle) this.bounce(ball);
    }
    bounce(ball) {
      let angle = clamp((ball.x - this.paddle) / (PADDLE.w / 2), -1, 1) * 1.05; // edges give sharper angles
      if (ball.dry > 3.5 && this.blocks.length) {
        // Nudge a ball that keeps missing towards the nearest remaining block.
        const block = this.blocks.reduce((a, b) => (Math.abs(a.x - ball.x) < Math.abs(b.x - ball.x) ? a : b));
        angle = clamp(Math.atan2(block.x + block.w / 2 - ball.x, ball.y - block.y), -1.1, 1.1);
      }
      ball.dx = Math.sin(angle);
      ball.dy = -Math.cos(angle);
      ball.y = PADDLE.y - BALL;
      this.game.sound.play("bounce");
    }
    hitBlock(ball) {
      return this.blocks.find((b) => ball.x + BALL > b.x && ball.x - BALL < b.x + b.w && ball.y + BALL > b.y && ball.y - BALL < b.y + b.h);
    }
    smash(block, ball) {
      this.blocks.splice(this.blocks.indexOf(block), 1);
      ball.dry = 0;
      this.combo = Math.min(MAX_COMBO, this.combo + 1);
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      this.comboLeft = COMBO_TIME;
      this.score += 20 * this.combo;
      this.game.sound.combo(this.combo);
      this.particles.burst(block.x + block.w / 2, block.y + block.h / 2, block.color, 16, 200);
      const cleared = this.total - this.blocks.length;
      if (!this.blocks.length) this.end(true);
      else if (cleared === 5 || cleared === 11) this.addBall(this.paddle, PADDLE.y - 14); // more to track each stage
    }
    end(won) {
      this.ended = true;
      this.game.finish({
        won, score: this.score + (won ? this.lives * 100 : 0),
        stats: { bestCombo: this.bestCombo, livesLost: LIVES - this.lives },
        message: `You cleared ${this.total - this.blocks.length} of ${this.total} blocks.`
      });
    }

    draw(ctx) {
      const { game } = this, { W, H } = game, o = this.origin;
      draw.backdrop(ctx, W, H);
      ctx.translate(o.x, o.y);
      draw.glow(ctx, C.purple, 20, () => draw.box(ctx, -2, -2, FIELD.w + 4, FIELD.h + 4, 14, "#0b0424", C.purple, 4));
      for (let i = 0; i < LIVES; i++) draw.circle(ctx, 26 + i * 24, 34, 8, i < this.lives ? C.red : null, C.red, 2);
      draw.text(ctx, String(this.score), FIELD.w / 2, 34, { size: game.font(16), mono: true });
      draw.text(ctx, `Combo x${Math.max(1, this.combo)}`, FIELD.w - 18, 34, { size: game.font(13), align: "right", color: this.combo > 1 ? C.amber : C.soft });
      this.blocks.forEach((b) => draw.glow(ctx, b.color, 12, () => {
        draw.box(ctx, b.x, b.y, b.w, b.h, 6, b.color);
        ctx.shadowBlur = 0;
        ctx.fillStyle = "rgba(7,0,29,.45)";
        ctx.fillRect(b.x + 10, b.y + 8, 22, 4); ctx.fillRect(b.x + 10, b.y + 16, 38, 4);
      }));
      draw.glow(ctx, C.lavender, 18, () => draw.box(ctx, this.paddle - PADDLE.w / 2, PADDLE.y, PADDLE.w, PADDLE.h, 7, C.lavender));
      const waiting = this.countdown > 0 ? [{ x: this.paddle, y: PADDLE.y - 14 }] : this.balls;
      waiting.forEach((ball) => draw.glow(ctx, C.white, 14, () => draw.circle(ctx, ball.x, ball.y, BALL, C.white)));
      this.particles.draw(ctx);
      if (this.countdown > 0) draw.text(ctx, "Get ready", FIELD.w / 2, 320, { size: game.font(18) });
    }
  };
})(window.MiniWorld);
