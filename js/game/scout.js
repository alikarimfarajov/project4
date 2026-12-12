"use strict";
/* "Portfolio Scout AI": a simulated scout. It runs locally, picking lines with
   simple rules from what really happened in each mini-game. No AI API is used. */
(function (MW) {
  const times = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

  /* Each rule returns a style line, a fact and a 0-1 rating used for ranking. */
  const RULES = {
    stadium({ goals, switches }) {
      const style = goals === 5 ? "Perfect from the penalty spot" : goals === 4 ? "Clinical finisher on the pitch" : "Cool under pressure on the pitch";
      const habit = switches >= 3 ? "kept the keeper guessing by switching zones" : "mostly trusted a favourite zone";
      return { style, fact: `Scored ${goals} of 5 and ${habit}`, rating: goals / 5 };
    },
    kitchen({ plated, accuracy }) {
      const style = accuracy > 0.7 ? "precise hand at the grill" : "steady hand at the grill";
      return { style, fact: `Plated ${plated} of 6 with ${Math.round(accuracy * 100)}% sear accuracy`, rating: accuracy };
    },
    devlab({ solved, averageTime }) {
      const style = averageTime < 6 ? "sharp debugger in the lab" : "careful debugger in the lab";
      return { style, fact: `Fixed ${times(solved, "bug")} at ${averageTime.toFixed(1)} seconds each`, rating: MW.clamp(1.1 - averageTime / 14, 0, 1) };
    },
    airport({ hits, passes, totalPasses }) {
      const style = hits === 0 ? "flawless traveller" : "determined traveller";
      return { style, fact: `Collected ${passes} of ${totalPasses} boarding passes with ${times(hits, "bump")}`, rating: MW.clamp(0.4 + 0.6 * (passes / totalPasses) - hits * 0.15, 0, 1) };
    },
    arcade({ bestCombo, livesLost }) {
      const style = bestCombo >= 4 ? "combo hunter in the arcade" : "patient player in the arcade";
      return { style, fact: `Cleared the wave with a best combo of x${bestCombo} and ${times(livesLost, "lost life").replace("lifes", "lives")}`, rating: MW.clamp(0.5 + bestCombo / 10 - livesLost * 0.15, 0, 1) };
    }
  };
  const capital = (text) => text[0].toUpperCase() + text.slice(1);

  MW.scout = {
    /** Recap for one badge. */
    badge(id, stats) {
      const { style, fact } = RULES[id](stats);
      return `${capital(style)}. ${fact}.`;
    },
    /** Recap for all five: two strongest styles, then one line about persistence. */
    full(results) {
      const ranked = Object.entries(results)
        .map(([id, result]) => ({ id, attempts: result.attempts, ...RULES[id](result.stats) }))
        .sort((a, b) => b.rating - a.rating);
      const retried = [...ranked].sort((a, b) => b.attempts - a.attempts)[0];
      const grit = retried.attempts > 1
        ? `It took ${retried.attempts} tries to earn the ${MW.games[retried.id].badge}, which shows persistence.`
        : "Every badge came on the first try.";
      return `${capital(ranked[0].style)}, ${ranked[1].style}. ${ranked[0].fact}. ${grit} Unlock full profile?`;
    }
  };
})(window.MiniWorld);
