"use strict";
/* Dev Lab: find the one bug in each snippet before its 12 seconds run out.
   The terminal is real HTML over the canvas, so code stays sharp and the
   answers are ordinary buttons. */
(function (MW) {
  const { draw, COLORS: C } = MW;
  const LIMIT = 12;

  /* Three kinds of bug, two snippets each; a run uses one of each kind.
     A fix replaces one line (1-based). The first fix is the right one and
     the order is shuffled on screen. */
  const SNIPPETS = MW.SNIPPETS = [
    [
      { lang: "JavaScript", problem: "Guests can edit. They shouldn’t.",
        code: ["function canEdit(user) {", "  if (user.role = \"admin\") {", "    return true;", "  }", "  return false;", "}"],
        fixes: [[2, "  if (user.role === \"admin\") {"], [3, "    return false;"], [5, "  return true;"]] },
      { lang: "JavaScript", problem: "isDone(40) says “done”. It should say “running”.",
        code: ["function isDone(progress) {", "  if (progress = 100) {", "    return \"done\";", "  }", "  return \"running\";", "}"],
        fixes: [[2, "  if (progress === 100) {"], [2, "  if (progress = \"100\") {"], [5, "  return \"done\";"]] }
    ],
    [
      { lang: "JavaScript", problem: "sum([1, 2, 3]) gives NaN. It should give 6.",
        code: ["function sum(nums) {", "  let total = 0;", "  for (let i = 0; i <= nums.length; i++) {", "    total += nums[i];", "  }", "  return total;", "}"],
        fixes: [[3, "  for (let i = 0; i < nums.length; i++) {"], [3, "  for (let i = 1; i <= nums.length; i++) {"], [2, "  let total = 1;"]] },
      { lang: "Python", problem: "last_item([4, 7, 9]) crashes. It should give 9.",
        code: ["def last_item(items):", "    index = len(items)", "    return items[index]"],
        fixes: [[2, "    index = len(items) - 1"], [2, "    index = len(items) + 1"], [3, "    return items[0]"]] }
    ],
    [
      { lang: "JavaScript", problem: "average(4, 8) gives undefined. It should give 6.",
        code: ["function average(a, b) {", "  const total = a + b;", "  total / 2;", "}"],
        fixes: [[3, "  return total / 2;"], [3, "  return total;"], [3, "  console.log(total / 2);"]] },
      { lang: "Python", problem: "area(3, 4) gives None. It should give 12.",
        code: ["def area(width, height):", "    result = width * height", "    result"],
        fixes: [[3, "    return result"], [3, "    print(result)"], [3, "    return width"]] }
    ]
  ];

  const make = (tag, className, text) => {
    const element = document.createElement(tag);
    element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };

  MW.games.devlab = class {
    static title = "Bug Fix Sprint";
    static hobby = "Dev Lab · Programming";
    static badge = "Engineer Badge";
    static color = C.cyan;
    static help = "Three snippets, one bug in each. Tap the right fix, or press 1, 2 or 3. You have 12 seconds per snippet, and you need all three.";

    constructor(game) {
      this.game = game;
      this.queue = SNIPPETS.map((kind) => MW.pick(kind));
      this.index = 0;
      this.times = [];
      this.state = "ready"; // ready -> solving -> solved / failed -> done
    }
    start() { this.show(); }
    destroy() {
      this.game.ui.terminal.hidden = true;
      this.game.ui.terminal.replaceChildren();
    }

    show() {
      const { terminal } = this.game.ui, snippet = this.queue[this.index];
      this.state = "solving";
      this.clock = 0;
      this.lastTick = 0;
      this.options = MW.shuffle(snippet.fixes.map(([line, code], i) => ({ line, code, correct: i === 0 })));

      const head = make("div", "terminal-head");
      head.append(make("span", "", `Bug ${this.index + 1} of 3 · ${snippet.lang}`), this.timeText = make("span", "terminal-time"));
      const track = make("div", "terminal-track");
      track.append(this.bar = make("div", "terminal-bar"));
      const pre = make("pre", "terminal-code");
      this.lines = snippet.code.map((line, i) => {
        const row = make("code", "");
        row.append(make("span", "terminal-number", String(i + 1)), line);
        pre.append(row);
        return row;
      });
      const list = make("div", "terminal-options");
      this.buttons = this.options.map((option, i) => {
        const button = make("button", "terminal-option");
        button.type = "button";
        button.append(make("span", "terminal-number", String(i + 1)), make("span", "terminal-line", `Line ${option.line}`), make("code", "", option.code.trim()));
        button.addEventListener("click", () => { if (this.game.active) this.answer(i); });
        list.append(button);
        return button;
      });
      terminal.replaceChildren(head, track, make("p", "terminal-problem", snippet.problem), pre, list);
      terminal.hidden = false;
      terminal.scrollTop = 0;
      this.game.ui.exit.ownerDocument.querySelector("#game canvas").focus({ preventScroll: true });
    }
    key(code) {
      const index = ["1", "2", "3"].indexOf(code.replace(/^(Digit|Numpad)/, ""));
      if (index >= 0) this.answer(index);
    }
    answer(index) {
      if (this.state !== "solving") return;
      const choice = this.options[index], right = this.options.findIndex((o) => o.correct);
      this.buttons[right].classList.add("is-right");
      this.buttons.forEach((button) => button.setAttribute("aria-disabled", "true"));
      if (choice?.correct) {
        this.times.push(this.clock);
        this.lines[choice.line - 1].lastChild.textContent = choice.code;
        this.lines[choice.line - 1].classList.add("is-fixed");
        this.game.sound.play("good");
      } else {
        if (choice) this.buttons[index].classList.add("is-wrong");
        this.game.sound.play("bad");
      }
      this.reason = choice ? "That fix didn’t solve it." : "Time ran out.";
      this.state = choice?.correct ? "solved" : "failed";
      this.game.say(this.state === "solved" ? "Fixed" : this.reason);
      this.wait = this.state === "solved" ? 1.1 : 2.2; // long enough to read the right answer
    }

    update(dt) {
      if (this.state === "solving") {
        this.clock += dt;
        const left = Math.max(0, LIMIT - this.clock);
        this.timeText.textContent = `${left.toFixed(1)}s`;
        this.bar.style.transform = `scaleX(${left / LIMIT})`;
        this.bar.classList.toggle("is-low", left < 4);
        if (left < 4 && Math.ceil(left) !== this.lastTick) { this.lastTick = Math.ceil(left); this.game.sound.play("tick"); }
        if (left === 0) this.answer(-1);
      } else if (this.state === "solved" || this.state === "failed") {
        this.wait -= dt;
        if (this.wait > 0) return;
        if (this.state === "solved" && ++this.index < 3) return this.show();
        const solved = this.times.length;
        const averageTime = this.times.reduce((a, b) => a + b, 0) / (solved || 1);
        this.state = "done";
        this.destroy();
        this.game.finish({
          won: solved === 3, score: this.times.reduce((sum, t) => sum + 150 + Math.round((LIMIT - t) * 15), 0),
          stats: { solved, averageTime }, message: `${this.reason} You fixed ${solved} of 3.`
        });
      }
    }

    draw(ctx) {
      const { W, H, time, reduced } = this.game;
      draw.backdrop(ctx, W, H);
      // Faint falling code behind the terminal
      ctx.globalAlpha = 0.16;
      for (let i = 0; i < 16; i++) {
        const x = ((i + 0.5) / 16) * W, y = ((reduced ? 0 : time * (26 + (i % 5) * 9)) + i * 97) % (H + 60) - 30;
        draw.text(ctx, "{}01<>;="[i % 8], x, y, { size: 20, color: C.cyan, mono: true });
      }
      ctx.globalAlpha = 1;
    }
  };
})(window.MiniWorld);
