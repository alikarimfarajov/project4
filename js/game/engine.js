"use strict";
/* The engine: canvas sizing, main loop, input, HUD, pop-ups and scene changes.
   A scene is any object with update(dt) and draw(ctx). It may also define
   action(), actionEnd(), key(code), pointer(type, x, y) and destroy(). */
(function (MW) {
  const { draw, clamp } = MW;
  const root = document.getElementById("game");
  const canvas = root?.querySelector("canvas");
  const ctx = canvas?.getContext("2d");
  if (!ctx) return;

  const $ = (name) => root.querySelector(`[data-${name}]`);
  const ui = { count: $("badge-count"), score: $("score"), exit: $("exit"), mute: $("mute"), prompt: $("prompt"), terminal: $("terminal"), modal: $("modal"), live: $("live") };
  const stage = canvas.parentElement;
  const IDS = ["stadium", "kitchen", "devlab", "airport", "arcade"];
  const MOVES = { KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right" };
  const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  const game = MW.game = {
    W: 960, H: 600, cssScale: 1, dpr: 1, // logical view size and how it maps to the screen
    time: 0,
    held: new Set(),                     // directions currently held: up, down, left, right
    sound: new MW.Sound(),
    ui,
    scene: null, currentId: null,        // currentId is set while a mini-game is open
    running: false, visible: true, modalOpen: false, transition: null,
    results: {},                         // id -> { won, score, stats, attempts }

    get reduced() { return reducedQuery.matches; },
    /** Font size in canvas units that looks like `px` CSS pixels on screen. */
    font(px, scale = 1) { return px / (this.cssScale * scale); },
    say(text) { ui.live.textContent = text; },
    has(id) { return Boolean(this.results[id]?.won); },
    get badgeCount() { return IDS.filter((id) => this.has(id)).length; },

    /* ---------- Scene flow ---------- */
    goHub() {
      this.change(() => {
        this.setScene(this.hub, null);
        this.hub.resume();
      });
    },
    enter(id) {
      if (this.transition) return;
      this.sound.play("select");
      this.change(() => this.openGame(id));
    },
    openGame(id) {
      const Game = MW.games[id];
      this.setScene(new Game(this), id);
      this.showModal({
        label: Game.hobby, title: Game.title, text: Game.help, color: Game.color,
        buttons: [{ text: "Start", run: () => this.scene.start?.() }]
      });
    },
    setScene(scene, id) {
      if (this.scene !== scene) this.scene?.destroy?.();
      this.scene = scene;
      this.currentId = id;
      this.held.clear();
      ui.prompt.hidden = true;
      ui.exit.disabled = !id;
    },
    /** Short iris (or plain fade) between scenes. */
    change(swap) { this.transition = { t: 0, swap, swapped: false }; },

    /** Called once by a mini-game when it ends. */
    finish({ won, score, stats, message }) {
      const id = this.currentId, Game = MW.games[id];
      const previous = this.results[id] || { won: false, score: 0, attempts: 0 };
      const firstWin = won && !previous.won;
      // Attempts stop counting once the badge is earned, so replays don't skew the recap.
      const attempts = previous.attempts + (previous.won ? 0 : 1);
      const better = (won && !previous.won) || (won === previous.won && score >= previous.score);
      this.results[id] = better ? { won, score, stats, attempts } : { ...previous, attempts };
      this.updateHud();
      this.sound.play(won ? "win" : "lose");

      const replay = { text: "Play Again", run: () => this.change(() => this.openGame(id)) };
      const plaza = { text: "Back to the plaza", run: () => this.goHub() };
      if (!won) {
        this.showModal({ label: Game.title, title: "Not this time", text: `${message} You can try again as often as you like.`, color: Game.color, buttons: [{ ...replay, text: "Try again" }, plaza] });
      } else if (firstWin && this.badgeCount === IDS.length) {
        this.showModal({
          label: "Portfolio Scout AI (simulated)", title: "All five badges earned", text: MW.scout.full(this.results), color: MW.COLORS.lavender, badges: true,
          buttons: [{ text: "View Projects", href: "projects.html" }, { text: "Download Resume", href: "resume.html?print" }, { text: "Play Again", run: () => this.reset() }, plaza]
        });
      } else {
        this.showModal({
          label: "Portfolio Scout AI (simulated)", title: firstWin ? `${Game.badge} earned` : `${Game.badge} defended`, text: MW.scout.badge(id, stats), color: Game.color, badges: true,
          buttons: [plaza, { text: "View Projects", href: "projects.html" }, { text: "Download Resume", href: "resume.html?print" }, replay]
        });
      }
    },
    reset() {
      this.results = {};
      this.hub = new MW.Hub(this);
      this.updateHud();
      this.goHub();
    },

    /* ---------- HUD and pop-ups ---------- */
    updateHud() {
      ui.count.textContent = `${this.badgeCount}/5`;
      ui.score.textContent = String(Object.values(this.results).reduce((sum, r) => sum + r.score, 0));
      root.querySelectorAll("[data-badge]").forEach((dot) => {
        dot.style.background = this.has(dot.dataset.badge) ? MW.games[dot.dataset.badge].color : "";
      });
    },
    showModal({ label, title, text, color, buttons, badges }) {
      const make = (tag, className, content) => {
        const element = document.createElement(tag);
        element.className = className;
        if (content) element.textContent = content;
        return element;
      };
      const card = make("div", "game-card");
      card.style.setProperty("--game-color", color);
      card.setAttribute("role", "dialog");
      card.setAttribute("aria-labelledby", "game-card-title");
      const heading = make("h2", "", title);
      heading.id = "game-card-title";
      card.append(make("p", "label", label), heading);
      if (badges) {
        const row = make("div", "game-card-badges");
        IDS.forEach((id) => {
          const chip = make("span", this.has(id) ? "is-earned" : "", MW.games[id].badge.replace(" Badge", ""));
          chip.style.setProperty("--game-color", MW.games[id].color);
          row.append(chip);
        });
        card.append(row);
      }
      card.append(make("p", "game-card-text", text));
      const actions = make("div", "game-card-actions");
      const openedAt = performance.now();
      buttons.forEach((button, i) => {
        const element = make(button.href ? "a" : "button", i ? "game-button" : "game-button is-primary", button.text);
        if (button.href) {
          // Open in a new tab so earned badges aren't lost.
          Object.assign(element, { href: button.href, target: "_blank", rel: "noopener" });
        } else {
          element.type = "button";
          element.addEventListener("click", () => {
            // Ignore taps still meant for the mini-game that just ended.
            if (performance.now() - openedAt < 450) return;
            this.hideModal();
            this.sound.unlock();
            this.sound.play("select");
            button.run();
          });
        }
        actions.append(element);
      });
      card.append(actions);
      ui.modal.replaceChildren(card);
      ui.modal.hidden = false;
      ui.modal.scrollTop = 0;
      this.modalOpen = true;
      this.held.clear();
      if (this.running) actions.firstElementChild.focus({ preventScroll: true });
    },
    hideModal() {
      ui.modal.hidden = true;
      ui.modal.replaceChildren();
      this.modalOpen = false;
      canvas.focus({ preventScroll: true });
    },
    /** True while the current scene should move and accept input. */
    get active() { return this.running && this.visible && !this.modalOpen && !this.transition; }
  };

  /* ---------- Responsive canvas ---------- */
  function resize() {
    const portrait = root.clientWidth < 640 && window.innerHeight > window.innerWidth;
    root.classList.toggle("is-portrait", portrait);
    game.W = portrait ? 480 : 960;
    game.H = portrait ? 680 : 600;
    const width = stage.clientWidth || game.W;
    game.cssScale = width / game.W;
    game.dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * game.dpr);
    canvas.height = Math.round((width * game.dpr * game.H) / game.W);
    render();
  }

  /* ---------- Main loop ---------- */
  let last = 0;
  function frame(now) {
    const dt = clamp((now - last) / 1000, 0, 0.05); // capped, so a hidden tab can't cause a jump
    last = now;
    if (game.visible && !document.hidden) {
      game.time += dt;
      const change = game.transition;
      if (change) {
        change.t += dt / 0.7;
        if (change.t >= 0.5 && !change.swapped) { change.swapped = true; change.swap(); }
        if (change.t >= 1) game.transition = null;
      } else if (game.active) {
        game.scene.update(dt);
      }
      render();
    }
    requestAnimationFrame(frame);
  }
  function render() {
    if (!game.scene) return;
    const scale = canvas.width / game.W;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.save();
    game.scene.draw(ctx);
    ctx.restore();
    if (game.transition) {
      const cover = 1 - Math.abs(game.transition.t - 0.5) * 2; // 0 -> 1 -> 0
      ctx.fillStyle = MW.COLORS.bg;
      if (game.reduced) {
        ctx.globalAlpha = clamp(cover * 1.2, 0, 1);
        ctx.fillRect(0, 0, game.W, game.H);
        ctx.globalAlpha = 1;
      } else {
        const radius = Math.hypot(game.W, game.H) / 2 * (1 - clamp(cover * 1.1, 0, 1));
        ctx.beginPath();
        ctx.rect(0, 0, game.W, game.H);
        ctx.arc(game.W / 2, game.H / 2, radius, 0, MW.TAU, true);
        ctx.fill();
      }
    }
  }

  /* ---------- Keyboard: only handled while focus is inside the game ---------- */
  const isControl = (target) => target instanceof Element && target.closest("button, a");
  root.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const direction = MOVES[event.code], space = event.code === "Space";
    if (event.code.startsWith("Arrow") || (space && !isControl(event.target))) event.preventDefault(); // no page scrolling
    if (!game.active) return;
    if (direction) game.held.add(direction);
    if (event.repeat) return;
    if (event.code === "Escape" && game.currentId) return game.goHub();
    if (space && !isControl(event.target)) game.scene.action?.();
    else game.scene.key?.(event.code);
  });
  window.addEventListener("keyup", (event) => {
    if (MOVES[event.code]) game.held.delete(MOVES[event.code]);
    if (event.code === "Space" && game.active) game.scene.actionEnd?.();
  });
  window.addEventListener("blur", () => game.held.clear());

  /* ---------- Mouse and touch ---------- */
  const sendPointer = (type) => (event) => {
    if (!event.isPrimary || (type === "down" && event.button > 0)) return;
    if (type === "down") {
      canvas.focus({ preventScroll: true });
      game.sound.unlock();
    }
    if (!game.active) return;
    const box = canvas.getBoundingClientRect();
    game.scene.pointer?.(type, ((event.clientX - box.left) / box.width) * game.W, ((event.clientY - box.top) / box.height) * game.H);
  };
  canvas.addEventListener("pointerdown", sendPointer("down"));
  canvas.addEventListener("pointermove", sendPointer("move"));
  window.addEventListener("pointerup", sendPointer("up"));
  window.addEventListener("pointercancel", sendPointer("up"));

  ui.prompt.addEventListener("click", () => { canvas.focus({ preventScroll: true }); if (game.active) game.scene.action?.(); });
  ui.exit.addEventListener("click", () => {
    if (!game.currentId || game.transition) return;
    game.hideModal();
    game.goHub();
  });
  ui.mute.addEventListener("click", () => {
    game.sound.muted = !game.sound.muted;
    ui.mute.setAttribute("aria-pressed", String(game.sound.muted));
    ui.mute.textContent = game.sound.muted ? "Muted" : "Mute";
    if (!game.modalOpen) canvas.focus({ preventScroll: true });
  });

  /* ---------- Start ---------- */
  game.hub = new MW.Hub(game);
  game.scene = game.hub;
  game.updateHud();
  game.showModal({
    label: "Mini-world", title: "Five hobbies, five badges", color: MW.COLORS.lavender,
    text: "Move with WASD, the arrow keys or by tapping where you want to go. Walk up to a place, then press Space or tap to enter.",
    buttons: [{ text: "Start playing", run: () => {
      game.running = true;
      root.classList.add("is-running");
      const box = root.getBoundingClientRect();
      if (box.top < 90 || box.bottom > window.innerHeight) root.scrollIntoView({ block: "start", behavior: game.reduced ? "auto" : "smooth" });
    } }]
  });
  new ResizeObserver(resize).observe(stage);
  if ("IntersectionObserver" in window) {
    // Pause when the game is scrolled out of view.
    new IntersectionObserver(([entry]) => { game.visible = entry.isIntersecting; }).observe(stage);
  }
  document.fonts?.ready.then(render);
  resize();
  requestAnimationFrame((now) => { last = now; frame(now); });
})(window.MiniWorld);
