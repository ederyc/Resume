# Eder Yepez Cuevas — Portfolio

Hosted on GitHub Pages from `main`. The link-preview tags assume it lives at
https://ederyc.github.io/Resume/ (see below).

No build step, no dependencies. Plain HTML, CSS, and JS.

## What's here

**Landing page** (`index.html`, the cream "paper" theme):

- **Hero:** an animated desk-by-the-window scene (from Elaborate Backgrounds) with the
  intro on the sunlit wall: an eyebrow line, "Hey, I'm Eder.", one sentence, and links to
  the work and the resume. The portrait is commented out; bringing it back would need a
  new spot in this layout.
- **Bio and sections shelf:** three 3D voxel objects on a wooden shelf, one per section.
  Clicking one tosses it down the page onto that section's pedestal (`js/shelf.js`).
- **Game Design:** the Magetender feature card, with its tossable 3D ingredients
  (`js/magetender.js`).
- **UX/UI:** Elaborate Backgrounds, Steadyhand and Haul Board, each in a "slab" window
  that plays a live preview when it scrolls into view.
- **Creative Coding:** hidden (commented out in `index.html`, with its nav link and shelf slot) until Lil Music Guy has its preview clip and page.
- Each section header has its shelf object standing on a small wooden plinth, drawn in
  3D with the same models as the shelf (`js/shelf.js`). It sways, turns a little as you
  scroll and hops when clicked; a thrown object lands on it.

**Case-study pages** (dark theme, `css/case-study.css`): `magetender.html`,
`elaborate-backgrounds.html`, `steadyhand.html`, `haul-board.html`.

**404 page** (`404.html`): GitHub Pages shows it for any missing address. A bubble floats,
pops, and drops the Game Design controller onto the floor; clicking the controller blows a
new bubble. It's self-contained (styles and script inline) and resolves its links from the
site root, because it can be served at any depth. The local server doesn't use it for
missing pages, so preview it at `http://localhost:8000/404.html`.

## Run it locally

```
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Adding a project

- **UX/UI:** copy an `<article class="project-row">` in `#ux-ui`. The `.slab` is the
  preview window; give it a poster image and a video, or a live page with `data-live`.
- **Game Design:** the Magetender card is one of a kind; a second game would need a
  `project-row` like the UX/UI ones, or its own card.
- **A case-study page:** copy an existing one, then update its `<title>`, description and
  link-preview tags (below).

## Link previews and icons

Every page has Open Graph tags, so a link pasted into LinkedIn, Slack or iMessage shows a
card. The cards are in `assets/share/` and the icons in `assets/icons/`; both are generated
by `tools/share-cards/make.sh` (macOS: Swift + AppKit, fetches the site's fonts the first
time). To add a project, add a line to that script, run it, and copy the `og:` tags from
another case-study page.

The tags need absolute URLs. If the site moves (a custom domain, a renamed repo), replace
`https://ederyc.github.io/Resume/` in every page.

## Before you publish

- **Resume:** the "Resume" links point to `assets/resume.pdf`. Replace that file (same
  name) to update it.
- **Contact info:** email, LinkedIn, GitHub and Steam are in the footers. The phone number
  is deliberately left off the public site to cut down on scraping and spam.
- **Fonts:** Fraunces, IBM Plex Sans and IBM Plex Mono load from Google Fonts, so they
  need a connection.
