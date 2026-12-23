# Ortak Çalışma: development guide

A phone app (PWA) that lets two people study together remotely for YKS, Turkey's university entrance exam.
Partners see each other's study time and keep each other motivated. Subjects and topics follow the YKS curriculum
(Türkiye Yüzyılı Maarif Modeli).

Live: https://ortak-calisma.web.app (Firebase Hosting). The app is used every day and holds real user data.

## Before changing something
- The live Firestore database belongs to real users, so nothing in it is edited, moved or deleted by hand. Try changes in demo mode.
- Old records may not have newer fields. The code treats a missing field as `undefined`, and the meaning of an existing field does not change.
- Only hosting is deployed: `firebase deploy --only hosting --project ortak-calisma`.
  If `firestore.rules` changed, deploy it with `--only firestore:rules`.
- Everything has to fit in Firebase's free Spark plan, so there are no Cloud Functions and no Storage.
- Demo data and tests use the made-up names in `js/names.js`, never real people.

## Tech stack

No build step: plain HTML, CSS and ES modules that run in the browser. No `npm install` is needed for the app.
The Firebase JS SDK is loaded from the gstatic CDN (`firebasejs/10.12.2`) with dynamic `import()`.

| File | Purpose |
| --- | --- |
| `index.html` | App shell. Fonts: Bricolage Grotesque (UI) and Caveat (handwritten notes). |
| `js/app.js` | All screens and UI. Pages live in the `ROUTES` object. |
| `js/store.js` | Data layer. Uses Firestore when Firebase is configured, otherwise an on-device **demo** store with the same interface. |
| `js/logic.js` | Pure calculations: dates, goal hours, streaks, freezes, net scores, time formats. `MIN_GOAL_HOURS = 2`. |
| `js/curriculum.js` | Subject and topic lists (TYT/AYT, Maarif model). |
| `js/sources.js` | Study sources: YouTube and publishers. |
| `js/icons.js` | SVG icons (`icon('coffee')`). |
| `js/doodles.js` | Graph-paper notebook doodles in the background (formulas). |
| `js/fx.js` | Celebrations, haptics, small animations. |
| `js/quotes.js` | Motivational quotes. |
| `js/names.js` | Random default names per language (sign-up and demo). |
| `js/i18n.js` | Language support. English is the default, but a device that already used the app stays in Turkish. In English, Turkish text on screen is translated live from the dictionary (MutationObserver). |
| `js/i18n-en.js` | English dictionary: `exact`, `patterns` (sentences with names or durations) and `tokens` (numbers, months, days, subjects). |
| `js/config.js` | Firebase web settings. Set it to `null` to run in demo mode. |
| `css/style.css` | All styles. Dark theme via `[data-theme="dark"]`. |
| `sw.js` | Service worker: network first, cache as fallback. |
| `manifest.webmanifest`, `icons/` | PWA metadata and app icons. |
| `reminders/*.ics` | Daily reminder calendar files for 17:00 to 23:00 (downloaded from Settings). |
| `firestore.rules` | Security rules. |
| `tests/` | Emulator tests for the rules (`cd tests && npm install && npm test`). They run on the emulator and are not deployed. |
| `KURULUM.md` | Setup-from-scratch guide in Turkish. |

### Pages (hash routing, e.g. `#sayac`)
- Tabs: `home`, `biz` (us), `gelisim` (progress charts), `kayitlar` (history).
- Sub-pages: `sayac` (timer), `calis` (add study), `deneme` (add practice exam), `konu` (weekly shared topic),
  `ayarlar` (settings), `sohbet` (chat), `album` (photo album). Special: `menu` (cover / main menu).
- `showRoute()` renders a page. A page can provide its own top bar with `V.head()` and a cleanup hook with `S.onLeave`.

### Firestore data model
- `users/{uid}`: name, `pairId`, goal history (`goalHistory`), freezes, target department, profile photo (base64, <150 KB),
  `presence` (online / studying / on break), `chatReadAt` (read receipts),
  optional `myCurriculum` (`[{s: subject, t: [topics]}]`) and `myCurriculumText`.
- `pairs/{code}`: 6-letter group code. `members` (at most 2 uids), group name and photo, cheers, weekly topic, custom topics.
  When someone leaves, `closed: true` and `left: {uid: {name, at}}` are written; nobody can join or reopen a closed group.
  - `pairs/{code}/messages`: chat and voice messages.
  - `pairs/{code}/album`: album photos (`thumb` preview, subject/topic, note, emoji reactions).
  - `pairs/{code}/media`: large files. The Spark plan has no Storage, so photos and audio are stored as base64
    split into 700,000-character chunks (Firestore's document limit is 1 MB).
- Logs and exams are read with two queries: the group's records (`pairId`) plus the user's own records (`uid`),
  so someone who moves to a new group keeps their history.
- `logs`: study sessions (`uid`, `pairId`, `date`, `minutes`, subject, topic, source, optional `breakMin`).
- `exams`: practice exam results (TYT/AYT nets).

### Stored on the device (localStorage)
- `ortak-calisma-sayac`: running timer `{acc, runningSince, startedAt, breakSince, breakAcc}`. Keeps counting when the app is closed.
- `ortak-calisma-tema`, `-hatirlatici`, `-kutu-yeri`, `-sohbet-okundu`, `-album-goruldu`, `-guc-goruldu`, `-dil`.
- `ortak-calisma-demo-v5`: demo mode data only.

### External dependencies (all from CDNs, pinned versions)
- Firebase JS SDK 10.12.2 (gstatic).
- `heic-to@1.6.7` (jsDelivr): converts HEIC photos to JPEG. Loaded only when a HEIC file is picked (~3 MB).

## Design rules
- Look: a graph-paper notebook.
- No decorative emoji in the UI. The only exception is emoji reactions on album photos.
- UI text is written in Turkish in the code (plain and friendly). When you add Turkish text, add its English version to `js/i18n-en.js`.
  To find missing translations, open `?demo&i18n-missing`, click around and type `__missing` in the console.
- Mobile first: it must look good at 375 px wide. Animations respect `prefers-reduced-motion`.

## Running locally
```
python -m http.server 5173
```
Open `http://localhost:5173/?demo`. With `?demo` the app never touches Firebase and uses fake on-device data.

## Releasing
- Bump the `CACHE` version in `sw.js` before deploying, otherwise phones may keep old files.
- After deploying, users should fully close and reopen the app. It does not switch versions on its own, so a running timer is never interrupted.
- The Firebase `apiKey` in `js/config.js` is not a secret; `firestore.rules` protects the data.

## Security summary
- A group's chat, album, media, logs, exams and profiles are visible only to the uids in its `members` list.
  Membership is checked against the group document on every request.
- Strangers cannot even read a full or closed group; only an open one-person group can be read and joined with its code.
- No one can write as someone else or delete someone else's messages, photos or logs.
- If you change the rules, run the tests in `tests/` first.
