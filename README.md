# [My Name] — Personal Portfolio

A responsive personal portfolio built with semantic HTML, CSS, and vanilla JavaScript. It has no build step or runtime dependencies and can be published directly with GitHub Pages.

## Project structure

```text
.
├── index.html              # Home page
├── about.html              # Background, skills, and activities
├── projects.html           # Project write-ups
├── resume.html             # Printable resume summary
├── css/
│   └── style.css           # Shared theme, layout, and responsive styles
├── js/
│   └── main.js             # Mobile menu, current year, and print action
└── assets/
    └── images/             # Local SVG artwork placeholders
```

## Personalize it

Search the HTML files for bracketed prompts such as `[My Name]`, `[My University/School]`, or `[Title of Project 1]` and replace them with accurate details. Update `YOUR-USERNAME`, `YOUR-REPO`, and `YOUR-EMAIL@example.com` in the social and contact links.

The images in `assets/images/` are local SVG placeholders, so they load without extra downloads. Replace `profile.svg`, `project1.svg`, `hour-of-code.svg`, `robotics.svg`, and `project4.svg` with your own images, then update the corresponding `src` values in the HTML. You can use names such as `profile.jpg`, `project1.png`, `hour-of-code.png`, `robotics.png`, and `project4.png` if preferred.

## View locally

Open `index.html` in a browser, or start a simple local server in this folder:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## Publish with GitHub Pages

1. Push the project files to the root of a GitHub repository.
2. In the repository, open **Settings → Pages**.
3. Choose **Deploy from a branch**, select the branch (usually `main`) and `/ (root)`, then save.
4. Open the published Pages URL after deployment finishes.

All internal links and asset paths are relative, so they work from a repository subpath such as `username.github.io/repo-name/`.

## Technologies

- HTML5 for semantic page structure and accessible navigation
- CSS for the dark theme, responsive layouts, and print styling
- Vanilla JavaScript for the mobile menu, current year, and resume print action
