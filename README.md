# Ortak Çalışma (Study Together)

A study-buddy app for two people preparing for **YKS**, Turkey's national university entrance exam.
You pair up with a partner using a 6-letter code, and from then on you can see each other's study time,
keep a shared daily streak and motivate each other, even when you live in different cities.

It is a phone-first web app (PWA): open it in the browser and add it to your home screen on iPhone or Android.
The interface is available in Turkish and English.

Live: https://ortak-calisma.web.app

## Features

- **Partner pairing:** create a group and share its 6-letter code. A group has at most two people.
- **Study timer:** start, pause and take breaks. Break time is counted separately. The ring shows a second lap once you pass your goal.
- **Daily goal and shared streak:** at least 2 hours a day. The streak grows only when **both** partners reach their goal.
  You get one "freeze" a week to protect it.
- **Study log:** subject, topic and source (lecture or practice questions, YouTube or a publisher),
  based on the YKS curriculum (TYT/AYT, Türkiye Yüzyılı Maarif Modeli). You can also paste your own subject and topic list.
- **Practice exams:** record your TYT/AYT net scores and follow your progress on charts.
- **Live status:** see when your partner is online, studying or on a break.
- **Chat:** text and voice messages with sent and read receipts.
- **Photo album:** share photos of what you studied, tag them with a subject and react with emoji.
- **Weekly shared topic, cheers, light and dark theme, offline start and calendar reminders.**

## Running it locally

There is no build step: plain HTML, CSS and JavaScript modules. Start any local web server in this folder:

```
python -m http.server 5173
```

Then open `http://localhost:5173/?demo`. Demo mode never connects to Firebase; all data stays in that browser.

## Setting up your own copy

`js/config.js` contains this project's Firebase web settings. To run your own copy, create a free Firebase project,
enable Email/Password sign-in and Firestore, deploy `firestore.rules`, and replace the values in `js/config.js`
with your project's settings. A step-by-step guide (in Turkish) is in `KURULUM.md`.
Everything runs on Firebase's free Spark plan.

## Security

Firebase web settings (including `apiKey`) are not secret; they are sent to every visitor's browser anyway.
The data is protected by `firestore.rules`: a group's chat, album, study logs and profiles are visible only to its members,
and no one can write as someone else or delete someone else's data. The rules are tested in the `tests/` folder:

```
cd tests
npm install
npm test
```

(This needs the Firebase CLI and Java. The tests run on a local emulator and never touch live data.)

## Deploying

The site is hosted on Firebase Hosting and the data is stored in Firestore.

```
firebase deploy --only hosting --project <your-project-id>
```

Bump the `CACHE` version in `sw.js` before each deploy. See `DEVELOPMENT.md` for details.
