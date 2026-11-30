# Falcon Planner

A planner for Adamson University students, built for irregular students who need to work out which subjects they can take next semester.

## What it does

- **Class schedule.** Paste the Enrolled Subjects table from the student portal to get a weekly timetable, a "now / next class" panel, and warnings when two classes overlap.
- **Next semester planner.** Build up to three plans (A, B, C) from your curriculum. Subjects whose prerequisites you haven't passed are locked. Each plan tracks units against the 24-unit limit and checks class times for overlaps.
- **Curriculum and prerequisites.** Paste your curriculum, tick off what you've passed, and see your progress by year. The prerequisite checker shows the full chain behind any subject and what it unlocks.
- **Professional tracks.** Pick Track 1, 2 or 3 and the IT Professional Track slots count only your track's lecture and lab.
- **Backups.** Everything is saved in your browser. Back it up to a file and restore it on another device.

## Run it

No install or build step. Open `index.html` in a browser, or serve the folder:

```
npx serve .
```

## Deploy

It's a static site, so any static host works:

- **Vercel:** import the GitHub repo, keep the default settings, deploy.
- **GitHub Pages:** Settings → Pages → Deploy from branch → `main`, folder `/ (root)`.

## Files

| File | What's in it |
| --- | --- |
| `index.html` | Page structure |
| `styles.css` | All styles, light and dark themes |
| `app.js` | Parsing, prerequisite engine, planner, rendering |
| `data.js` | Sample BSIT 2026 curriculum and schedule |
| `assets/` | Adamson logos and favicon |

Data stays in the browser's local storage. Nothing is sent to a server.
