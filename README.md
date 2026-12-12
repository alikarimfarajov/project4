# Ali Karim Farajov: Personal Portfolio

A responsive personal portfolio built with semantic HTML, CSS and vanilla JavaScript. It has no build step and can be published directly with GitHub Pages.

## Project structure

```text
.
├── index.html              # Home page
├── about.html              # Background, path, skills, how I work, experience
├── projects.html           # Projects 1–4 and personal projects
├── resume.html             # Printable resume
├── css/style.css           # Theme, layout, responsive and print styles
├── js/main.js              # Mobile menu, footer year, printing, scroll reveal
└── assets/images/          # Compressed photos, project artwork and favicon
```

The header and footer are repeated in each HTML file, so change them in all four.

## Adding project details

In `projects.html`, search for `coming soon` to find the projects that still need a title or description.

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
