# Notes for reviewers

Read this before reviewing the portfolio. It lists what's already decided, so a review spends
its time on what's still open.

## How to see the site
- `sh tools/qa/run.sh` serves the site, checks every page at 390, 768 and 1440 px wide, and saves
  screenshots to `tools/qa/out/`: `<page>-<size>.png` (full page) and
  `<page>-<size>-first-screen.png` (what shows before any scrolling).
- Full-page screenshots resize the window, which can misplace the 3D objects drawn on canvas
  (the shelf and the section pedestals). Judge those from the first-screen shots or a normal
  viewport screenshot, not the full-page ones.
- The resume is `assets/resume.pdf`, built from `~/Projects/JobHunt/resume/resume-portfolio.html`.
- Pages: index.html, about.html, magetender.html, elaborate-backgrounds.html, 404.html.

## Decided (don't re-raise unless something is broken)
- Role: **game designer who prototypes with AI**. Eder is a game designer at heart; AI is how
  the work gets built. The site, the resume header and the footers all say this.
- The resume keeps the GPA and the Panda Express job on purpose.
- Game Health Monitor and Haul Board were taken off the site (Eder, 2026-12-22: too weak).
  Don't suggest bringing them back. Elaborate Backgrounds is being grown into a real product.
- The site is on github.io for now; a custom domain is Eder's call.
- AI help is always credited (Claude Code wrote the code on Elaborate Backgrounds). Being open about that is deliberate.

## Open (worth checking)
- Anything that contradicts itself between the site and the resume.
- Claims without evidence on the page (character art, the Shader Graph UI and accessibility
  work on MageTender have no visuals yet).
- Whether a reviewer can tell, in 90 seconds, what Eder wants to be hired as.

## Rules for every reviewer
- Read only. Don't edit files; report findings and let Eder decide.
- Never invent facts about Eder. If you'd want something added, say what evidence it needs.
- Be specific: page, section, the exact words or element, and what to change.
