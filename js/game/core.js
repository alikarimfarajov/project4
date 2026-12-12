"use strict";
/* Shared helpers for the mini-world: colours, maths, drawing, particles, sound.
   Every file adds to one global namespace, so the game also runs when
   play.html is opened straight from disk (ES modules would be blocked there). */
window.MiniWorld = { games: {} };

(function (MW) {
  const COLORS = MW.COLORS = {
    bg: "#07001d", panel: "#150c33", panelLight: "#241a4d", grid: "rgba(176,164,255,.07)",
    white: "#ffffff", soft: "rgba(255,255,255,.75)", lavender: "#b0a4ff",
    cyan: "#38bdf8", emerald: "#22c55e", amber: "#f59e0b", purple: "#a855f7", red: "#fb7185"
  };
  const SANS = 'Sora, system-ui, sans-serif';
  const MONO = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
  const TAU = Math.PI * 2;

  /* ---------- Maths ---------- */
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const shuffle = (list) => {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };
  const ease = (t) => t * t * (3 - 2 * t);
  /** Mix two "#rrggbb" colours. */
  const mix = (a, b, t) => {
    const part = (hex, i) => parseInt(hex.slice(i, i + 2), 16);
    return `rgb(${[1, 3, 5].map((i) => Math.round(lerp(part(a, i), part(b, i), t))).join(",")})`;
  };
  Object.assign(MW, { clamp, lerp, rand, pick, shuffle, ease, mix, TAU });

  /* ---------- Drawing ---------- */
  const draw = MW.draw = {
    /** Rounded rectangle with optional fill and stroke. */
    box(ctx, x, y, w, h, r, fill, stroke, lineWidth = 2) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
    },
    circle(ctx, x, y, r, fill, stroke, lineWidth = 2) {
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0, r), 0, TAU);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
    },
    line(ctx, points, stroke, lineWidth = 2) {
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    },
    poly(ctx, points, fill) {
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    },
    /** Runs fn with a neon glow applied. */
    glow(ctx, color, blur, fn) {
      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = blur;
      fn();
      ctx.restore();
    },
    text(ctx, string, x, y, { size = 16, color = COLORS.white, align = "center", weight = 600, mono = false } = {}) {
      ctx.font = `${weight} ${size}px ${mono ? MONO : SANS}`;
      ctx.textAlign = align;
      ctx.textBaseline = "middle";
      ctx.fillStyle = color;
      ctx.fillText(string, x, y);
    },
    /** Background colour plus the subtle grid used by every scene. */
    backdrop(ctx, w, h, offsetX = 0, offsetY = 0) {
      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(0, 0, w, h);
      ctx.beginPath();
      const step = 40;
      for (let x = -(((offsetX % step) + step) % step); x <= w; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
      for (let y = -(((offsetY % step) + step) % step); y <= h; y += step) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
      ctx.strokeStyle = COLORS.grid;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  };

  /* ---------- Particles ---------- */
  MW.Particles = class {
    constructor(reduced) { this.items = []; this.reduced = reduced; }
    burst(x, y, color, count = 14, speed = 160) {
      if (this.reduced) return;
      for (let i = 0; i < count; i++) {
        const angle = rand(0, TAU), v = rand(0.3, 1) * speed;
        this.items.push({ x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, life: rand(0.35, 0.7), age: 0, size: rand(2, 5), color });
      }
    }
    update(dt) {
      this.items = this.items.filter((p) => {
        p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 220 * dt;
        return p.age < p.life;
      });
    }
    draw(ctx) {
      this.items.forEach((p) => {
        ctx.globalAlpha = 1 - p.age / p.life;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      });
      ctx.globalAlpha = 1;
    }
  };

  /* ---------- Sound: short retro blips made with the Web Audio API ---------- */
  MW.Sound = class {
    constructor() { this.muted = false; this.context = null; }
    /** Browsers only allow audio after a user gesture, so this is called from one. */
    unlock() {
      try {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        this.context = this.context || new Context();
        if (this.context.state === "suspended") this.context.resume().catch(() => {});
      } catch { this.context = null; }
    }
    tone(from, to, length, type = "square", volume = 0.05, delay = 0) {
      const audio = this.context;
      if (this.muted || !audio || audio.state !== "running") return;
      const start = audio.currentTime + delay;
      const oscillator = audio.createOscillator(), gain = audio.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(from, start);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + length);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + length + 0.02);
    }
    play(name) {
      switch (name) {
        case "tick": return this.tone(520, 520, 0.05, "square", 0.025);
        case "select": this.tone(440, 660, 0.09); return this.tone(660, 880, 0.1, "square", 0.05, 0.08);
        case "jump": return this.tone(260, 620, 0.16);
        case "kick": return this.tone(180, 60, 0.14, "triangle", 0.14);
        case "good": this.tone(660, 660, 0.08); return this.tone(990, 990, 0.14, "square", 0.05, 0.08);
        case "bad": return this.tone(220, 70, 0.32, "sawtooth", 0.05);
        case "sizzle": return this.tone(900, 320, 0.12, "sawtooth", 0.03);
        case "bounce": return this.tone(330, 360, 0.05, "square", 0.04);
        case "win": return [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.16, "square", 0.05, i * 0.11));
        case "lose": return [392, 330, 262].forEach((f, i) => this.tone(f, f * 0.96, 0.2, "triangle", 0.09, i * 0.16));
      }
    }
    /** A block hit, pitched up as the combo grows. */
    combo(level) { this.tone(420 + level * 90, 520 + level * 110, 0.08); }
  };
})(window.MiniWorld);
