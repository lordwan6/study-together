<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/cover-dark.png">
  <img src="docs/images/cover-light.png" width="100%" alt="Ortak Çalışma cover on graph paper: the slogan &quot;Study apart, keep one streak&quot; next to three phones showing the home page, the running study timer and the page the two partners share.">
</picture>

# Ortak Çalışma (Study Together)

A study-buddy app for two people preparing for **YKS**, Turkey's national university entrance exam.
You pair up with a partner using a 6-letter code, and from then on you can see each other's study time,
keep a shared daily streak and motivate each other, even when you live in different cities.

It is a phone-first web app (PWA): open it in the browser and add it to your home screen on iPhone or Android.
The interface is available in Turkish and English.

Live: https://ortak-calisma.web.app

## Screens

<table>
  <tr>
    <td align="center" valign="top" width="33%">
      <img src="docs/images/screen-home.png" width="230" alt="Home page: two rings with both partners' study time today, a 4-day shared streak, the days of the week and a Start studying button."><br>
      <b>Home</b><br>
      <sub>Today's study time for both of you, the shared streak and this week.</sub>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="docs/images/screen-timer.png" width="230" alt="Study timer running at 47 minutes, with the orange ring about three quarters full and buttons to pause, finish or take a break."><br>
      <b>Timer</b><br>
      <sub>The ring fills toward your daily goal. Breaks are counted separately.</sub>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="docs/images/screen-us.png" width="230" alt="Us page: both partners side by side, a note that Sam is studying now, a 4-day shared streak and buttons for a boost, chat and album."><br>
      <b>Us</b><br>
      <sub>Your partner's live status, the streak you share, chat and album.</sub>
    </td>
  </tr>
  <tr>
    <td align="center" valign="top" width="33%">
      <img src="docs/images/screen-progress.png" width="230" alt="Progress page: a line chart of TYT net scores rising to 65.75 and bars comparing each subject with its goal."><br>
      <b>Progress</b><br>
      <sub>TYT and AYT net scores, and how far each subject is from your goal.</sub>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="docs/images/screen-chat.png" width="230" alt="Chat between the two partners with text messages and a 7-second voice message."><br>
      <b>Chat</b><br>
      <sub>Text and voice messages with sent and read receipts.</sub>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="docs/images/screen-menu-dark.png" width="230" alt="Main menu in the dark theme: a boost note from Sam and a calendar page counting 545 days until YKS."><br>
      <b>Dark theme</b><br>
      <sub>The main menu, with a note from your partner and the exam countdown.</sub>
    </td>
  </tr>
</table>

The screenshots are from demo mode. The people and the data in them are made up.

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
