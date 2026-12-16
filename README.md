# RISE 2027

*Build yourself. Every single day.*

A private, offline-first personal operating system for sleep, prayer (Deen), fitness, study, reading, habits,
nutrition, mind, goals, analytics and digital wellness. It is a React + TypeScript PWA. All data is stored in
your browser's IndexedDB and is never sent to a server.

## Modules

| Tab | What it does |
| --- | --- |
| Home | Live clock, daily completion ring, next-prayer countdown, sleep, exercise, study, screen time, water, habits, upcoming tasks |
| Sleep | Bedtime/wake logging, sleep duration, 7-night chart, consistency score, quality and energy ratings, sleep diary |
| Deen | Five daily prayers with done-marks, location-based times (configurable method), countdown, tasbeeh counter, Quran pages, religious notes |
| Fitness | Workouts and rest days, volleyball/strength/jump training, jump log, body weight history, 14-day training chart |
| Study | Daily study goal, study sessions (English, German, IELTS, CEFR, university), university tasks, vocabulary |
| More | Reading log, habits with streaks, nutrition (meals, water, protein, weight), mind and journal, goals, analytics, digital wellness (manual screen time, limits, focus timer), settings |

Every form saves real records. Every list supports edit and delete. Charts and stats are computed from your stored
records, and there is no sample data.

## Development

Requirements: Node.js 18 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # TypeScript check
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build locally
```

## Deploy to GitHub Pages

The build uses relative asset paths (`base: './'`), so it works on a project site such as
`https://<user>.github.io/<repo>/`.

1. Push the repository to GitHub. Do **not** commit backups or personal data (see `.gitignore`).
2. Build with `npm run build`.
3. Publish the `dist/` folder, for example with `npx gh-pages -d dist`, or with a GitHub Actions workflow
   that runs `npm ci && npm run build` and deploys `dist/` to Pages.
4. In the repository settings, set Pages to serve the branch or workflow you chose.

## Install as an app (PWA)

- **Android (Chrome):** open the site, then menu (⋮) > **Install app** or **Add to Home screen**.
- **iPhone (Safari):** Share > **Add to Home Screen**.

The service worker caches the app shell, so the app opens offline after the first visit. The service worker only
runs in production builds.

## Backup and restore

Your data lives only in this browser on this device. Clearing site data, uninstalling the browser or switching
devices will lose it unless you have a backup.

- **Export:** Settings > Backup & data > **Export JSON backup**. This downloads `rise-2027-backup-YYYY-MM-DD.json`.
- **Import:** Settings > Backup & data > **Import JSON backup**. This replaces all current data after you confirm.
- Backups are plain JSON and contain personal data. Keep them private and never commit them to GitHub.

## Prayer times: please verify

Prayer times are calculated on the device from your coordinates and chosen method. The calculation is accurate to
about a minute for most places, but it is not an official timetable. Compare it with your local authoritative
timetable for the first few days. If it differs, use **Settings > Prayer times > Adjust all times** (±30 minutes).
Times are shown in the UTC offset you set. The countdown uses the device clock, so keep the device on the same zone.

## Known limits (MVP)

- Reminders and notifications: the preference is saved, but scheduled reminders are not active yet. Browsers
  need a push service and permission flow for this, which is planned.
- The focus timer runs while the page is open. A completed session is logged, but a stopped one is not.
- The PWA cannot read other apps' usage. Screen time is logged manually here. Automatic per-app usage requires the
  native Android version (see `ROADMAP.md`).
- The sleep score is a simple heuristic based on bedtime variation. Sleep stages are never estimated without sensor
  data.
- Exam-preparation progress (IELTS/CEFR band tracking) is logged as study sessions and notes, not as a scored
  tracker.

## Project structure

```
src/
  App.tsx                 app shell, routing, bottom navigation, theme
  main.tsx                entry point and service worker registration
  index.css               Tailwind + light/dark theme variables
  lib/
    types.ts              record and settings types, defaults, More menu
    db.ts                 IndexedDB storage, change events, backup/restore with validation
    hooks.ts              useRecords / useSettings / useNow
    prayer.ts             solar-based prayer time calculation
    modules.ts            declarative field and stats definitions for record modules
    utils.ts              dates, durations, statistics helpers
  components/
    ui.tsx                Card, Stats, Ring, Bars
    ModulePage.tsx        generic form + list + edit/delete for a record module
  pages/                  Home, Sleep, Deen, Fitness, Study, More (+subviews), Settings
public/
  manifest.webmanifest    PWA manifest
  sw.js                   service worker (offline shell)
  icon.svg
```

## Adding a new tracker

1. Add the collection name to `COLLECTIONS` in `src/lib/types.ts`.
2. Define a `ModuleDef` (fields, title, optional stats) in `src/lib/modules.ts`.
3. Render `<ModulePage def={YOUR_DEF} />` in the page you want.

The form, validation, list, edit, delete and backup all work automatically for the new collection.
