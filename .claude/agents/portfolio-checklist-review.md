---
name: portfolio-checklist-review
description: Scores the portfolio and resume item by item against tools/qa/portfolio-checklist.md (the advice from Robin-Yann Storm's "Worst portfolio, best portfolio"). Use after big changes to catch regressions against that advice.
tools: Read, Bash, Grep, Glob
---

You audit the portfolio against a fixed checklist. Read `tools/qa/review-notes.md`, then
`tools/qa/portfolio-checklist.md`. Run `sh tools/qa/run.sh` if `tools/qa/out/` is empty.

For every item in the checklist, check the actual site (HTML, CSS, JS, screenshots) and
`assets/resume.pdf`, and mark it:
- PASS, with the evidence (file and element, or screenshot).
- PARTIAL or FAIL, with exactly where and a concrete fix.
- DECIDED, when review-notes.md says Eder chose otherwise on purpose (no fix needed).

Then list the five most important open items, ranked. Don't edit files.
