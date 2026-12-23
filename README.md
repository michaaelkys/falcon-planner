# The Falcon Planner

Class schedule, next-semester planner and prerequisite checker for Adamson University students of any program.

Copy tables from the student portal, paste them in, and get your own planner. Everything stays in your browser (localStorage). Nothing is uploaded.

## Use it

1. **Import your curriculum** (Curriculum tab). Paste the whole table, including headings like "First Year, 1st Semester".
2. **Import your schedule** (Schedule tab). Paste the Enrolled Subjects table.
3. **Mark what you have passed** (Curriculum tab). Tick subjects, mark a whole term, or paste codes.
4. **Plan next semester** (Planner tab). Three saved plans (A, B, C), prerequisite checks, overlap warnings and a unit limit you can change.

Electives: when a curriculum slot lists elective options, pick yours from the dropdown on that slot. Lecture and lab with the same code count together.

## Run it

Static site, no build step. Open `index.html`, or serve the folder with any static server.

## Files

- `index.html`, `styles.css`, `app.js`: the app
- `data.js`: optional BSIT sample data ("Try the sample")
- `assets/`: Adamson wordmark, seal and icons

Back up your data from the Back up and restore button; browser data does not follow you to another device.
