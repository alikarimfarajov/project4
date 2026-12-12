# Ali Karim Farajov: Personal Portfolio

A responsive personal portfolio built with semantic HTML, CSS and vanilla JavaScript. It has no build step and can be published directly with GitHub Pages.

## Project structure

```text
.
├── index.html              # Home page
├── about.html              # Background, path, skills, how I work, experience
├── projects.html           # Projects 1–4 and personal projects
├── resume.html             # Printable resume (resume.html?print opens the print dialog)
├── play.html               # Mini-world game
├── css/style.css           # Theme, layout, responsive and print styles
├── css/game.css            # Game HUD, pop-ups and code terminal
├── js/main.js              # Mobile menu, footer year, printing, scroll reveal
├── js/game/                # The game, one file per part
└── assets/images/          # Compressed photos, project artwork and favicon
```

The header and footer are repeated in each HTML file, so change them in all five.

## Adding project details

In `projects.html`, search for `coming soon` to find the projects that still need a title or description.

## The game

Plain JavaScript on a canvas, with no libraries or image files. Scripts load in this order:

- `core.js`: shared helpers (drawing, particles, sound)
- `scout.js`: the rules behind the simulated "Portfolio Scout AI"
- `hub.js`: the plaza
- `stadium.js`, `kitchen.js`, `devlab.js`, `airport.js`, `arcade.js`: the mini-games. Difficulty settings are constants at the top of each file.
- `engine.js`: loop, input, HUD and pop-ups

## View locally

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## Publish with GitHub Pages

1. Push the files to the root of a GitHub repository.
2. Open **Settings → Pages**.
3. Choose **Deploy from a branch**, select `main` and `/ (root)`, then save.

All internal links and asset paths are relative, so they also work from a repository subpath.

## Notes

- The font is [Sora](https://fonts.google.com/specimen/Sora), loaded from Google Fonts, with system fonts as a fallback.
- Scroll animations are skipped when reduced motion is on, and content stays visible if JavaScript doesn't run.
