<div align="center">

<img src="icon.png" alt="Autimate logo" width="110" />

# Autimate

**One app that connects autistic children, their parents and their therapists.**

Children learn through playful mini-games. Parents follow progress and book sessions.
Therapists review the data, leave notes and approve AI-written insights before parents see them.

🏆 *Best Capstone Project — graduation project*

![React Native](https://img.shields.io/badge/React_Native-0.79-61DAFB?logo=react&logoColor=white)
![Expo](https://img.shields.io/badge/Expo-SDK_53-000020?logo=expo&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express_5-339933?logo=node.js&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white)
![Tests](https://img.shields.io/badge/API_tests-19_passing-brightgreen)
![Languages](https://img.shields.io/badge/languages-English_%7C_Arabic-8A2BE2)

</div>

---

## Screenshots

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/01-login.jpg" width="210" /><br/><sub><b>Sign in</b> — parents and therapists</sub></td>
    <td align="center"><img src="docs/screenshots/02-welcome.jpg" width="210" /><br/><sub><b>Home</b> — Child Portal or Parent Portal</sub></td>
    <td align="center"><img src="docs/screenshots/05-games.jpg" width="210" /><br/><sub><b>Child Portal</b> — learning games</sub></td>
    <td align="center"><img src="docs/screenshots/06-emotion-game.jpg" width="210" /><br/><sub><b>Emotion Explorer</b> — in Arabic</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/03-child-profile.jpg" width="210" /><br/><sub><b>Child profile</b> — several children per parent</sub></td>
    <td align="center"><img src="docs/screenshots/04-insights-arabic.jpg" width="210" /><br/><sub><b>Insights + progress</b> — right-to-left Arabic</sub></td>
    <td align="center"><img src="docs/screenshots/07-parent-portal.jpg" width="210" /><br/><sub><b>Parent Portal</b> — therapist directory</sub></td>
    <td align="center"><img src="docs/screenshots/08-booking.jpg" width="210" /><br/><sub><b>Booking</b> — taken slots are crossed out</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/09-appointments.jpg" width="210" /><br/><sub><b>My appointments</b></sub></td>
    <td align="center"><img src="docs/screenshots/10-therapist-portal.jpg" width="210" /><br/><sub><b>Therapist Portal</b> — all children</sub></td>
    <td align="center"><img src="docs/screenshots/11-therapist-review.jpg" width="210" /><br/><sub><b>Therapist review</b> — approve or regenerate</sub></td>
    <td></td>
  </tr>
</table>

---

## What it does

| Portal | For | Features |
|---|---|---|
| 🧒 **Child** | the child | **Daily Routines** (put the steps of the day in order, with the parent's own recorded voice as encouragement), **Emotion Explorer** (recognise feelings from faces), and **Memory Match** (card pairs on an easy 4×4 or hard 5×5 grid). Every finished game is saved as a session. *Sound Safari* is designed but not built yet. |
| 👪 **Parent** | the parent | Several child profiles, per-game progress (sessions, correct/wrong answers, success rate, trend), therapist notes, approved insights in English or Arabic, a therapist directory, booking with real-time slot availability, articles and videos. |
| 🩺 **Therapist** | the specialist | Every child's progress, notes for the family, and a **review step for AI insights**: nothing generated reaches a parent until a therapist approves it. |

### Insights with a human in the loop

```
game sessions ──► per-game summary ──► draft insights ──► therapist reviews ──► parent sees it
                  (accuracy, trend)     (AI or rules)      Approve / Regenerate
```

* The server turns raw sessions into a per-game summary: plays, **accuracy** (correct ÷ all answers) and **trend** (recent half of sessions compared with the earlier half).
* If an AI provider is configured (**Google Gemini**, **Groq** or **OpenRouter**, all with free tiers), it writes 2–4 encouraging, specific observations in the chosen language. The model is told never to give a diagnosis.
* With no AI key, or if the provider is down, a **rule-based fallback** writes insights from the same numbers, so the feature always works. Each insight is labelled with its source.
* Drafts are stored per child and language. Parents can only read the **approved** version.

> Autimate supports professionals. It does not replace them, and nothing in the app is a medical assessment.

---

## Architecture

```mermaid
flowchart LR
    subgraph App["📱 React Native app (Expo)"]
      C[Child Portal<br/>games]
      P[Parent Portal]
      T[Therapist Portal]
      API[services/api.js<br/>adds the JWT to every request]
      C & P & T --> API
    end

    subgraph Server["🖥️ Node.js + Express 5"]
      AUTH[requireAuth + requireRole]
      ACL[loadAccessibleChild<br/>owner or therapist only]
      R[routes: auth · children · sessions<br/>therapists · appointments · users]
      AI[aiService<br/>summary → AI or rules]
      AUTH --> ACL --> R --> AI
    end

    DB[(MySQL 8)]
    LLM[[Gemini / Groq / OpenRouter]]

    API -- HTTPS + Bearer token --> AUTH
    R --> DB
    AI -. optional .-> LLM
```

### Security

The backend was hardened after the original submission. These are the points worth discussing in a review:

* **Logged in by default.** Every route under `/api` requires a valid JWT except `/api/auth/*`. Tokens carry only `{ id, role }`, and the secret must be at least 32 characters.
* **Authorization on every record.** `loadAccessibleChild` lets a parent reach only their own children; a request for anyone else's child returns `403`. Role checks stop parents from approving insights and therapists from booking for families.
* **No account enumeration.** Login compares against a dummy bcrypt hash when the email doesn't exist, so wrong-email and wrong-password take the same time.
* **Safe data handling.** Passwords are bcrypt-hashed, changing one requires the current password, and there is no "list all users" endpoint.
* **Input validation and limits.** Lengths, enums and dates are checked, the JSON body is capped at 100 kB, and rate limits apply to auth (20 per 15 min) and AI routes (10 per min).
* **No leaks.** Errors only return messages written for the client, never stack traces or SQL. Helmet sets security headers, and secrets live only in `.env`.
* **Double-booking prevention.** The app filters out taken slots, and the database has a unique key on `(therapist, date, time)` for two parents tapping at the same moment.

---

## Tech stack

| Layer | Technology |
|---|---|
| Mobile app | React Native 0.79, Expo SDK 53, React Navigation, AsyncStorage, expo-av (audio), expo-image-picker |
| API | Node.js 18+, Express 5, JSON Web Tokens, bcryptjs, Helmet, express-rate-limit |
| Database | MySQL 8 (foreign keys, `ENUM`/`CHECK` constraints, JSON columns, unique booking key) |
| AI | Any OpenAI-compatible API: Google Gemini (default), Groq, OpenRouter. Rule-based fallback built in |
| Tests | Node's built-in test runner + Supertest |

---

## Run it locally

**Requirements:** Node.js 18+, MySQL 8, and the Expo Go app on a phone (or an Android emulator, or a browser).

```bash
git clone https://github.com/MrAdham22/Autimate_project.git
cd Autimate_project
npm install
npm --prefix backend install
```

**1. Configure the API.** Copy the example file and fill in your MySQL password and a random `JWT_SECRET`:

```bash
cp backend/.env.example backend/.env
```

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

For AI-written insights, also set `AI_PROVIDER=gemini` and `AI_API_KEY` to a free key from [Google AI Studio](https://aistudio.google.com/apikey). This is optional: without a key, the rule-based insights are used.

**2. Create the database with demo data:**

```bash
npm run db:setup
```

**3. Start the API and the app** (two terminals):

```bash
npm run api
```

```bash
npm start
```

Scan the QR code with Expo Go, or press `w` to open it in the browser. A phone on the same Wi-Fi finds the API automatically. To point at a deployed API, set `EXPO_PUBLIC_API_URL`.

### Demo accounts

| Role | Login | Password |
|---|---|---|
| Parent (children: Youssef, Salma) | `parent@autimate.app` | `Demo@1234` |
| Therapist | `dr.sara` | `Demo@1234` |

*These exist only in the local demo database created by `npm run db:setup`.*

### Tests

```bash
npm run api:test
```

19 tests check that protected routes reject missing, forged and wrong-role tokens, that a parent can't act as a therapist, that input is validated, and that the insight rules behave (including not crowning a "strength" after one lucky session).

---

## API overview

All routes except `/api/auth/*` need `Authorization: Bearer <token>`.

| Method | Route | Who | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/signup` · `/login` | anyone | Parent account |
| `POST` | `/api/auth/therapist-signup` · `/therapist-login` | anyone | Therapist account |
| `GET` `POST` | `/api/children` | parent: own · therapist: all | List / add child profiles |
| `GET` `PUT` | `/api/children/:id` | owner (PUT) · owner or therapist (GET) | View / edit a profile |
| `GET` | `/api/children/:id/sessions` · `/summary` | owner or therapist | Game history and per-game stats |
| `POST` | `/api/sessions` | parent (own child) | Save a finished game |
| `GET` `POST` | `/api/children/:id/comments` | read: both · write: therapist | Therapist notes |
| `GET` | `/api/children/:id/insights?language=en\|ar` | parent: approved only · therapist: draft | Insights |
| `POST` | `/api/children/:id/insights/approve` · `/regenerate` | therapist | Review insights |
| `POST` | `/api/children/:id/chat` | parent | Ask the AI assistant about the child's progress |
| `GET` | `/api/therapists` | logged in | Directory |
| `GET` | `/api/appointments` · `/available-slots` | parent / therapist | Own bookings, free slots |
| `POST` `DELETE` | `/api/appointments` · `/:id` | parent books · either side cancels | Booking |

---

## Project structure

```
├── App.js                     navigation + session-aware start screen
├── src/
│   ├── config.js              where the app finds the API
│   ├── services/api.js        fetch wrapper: token, errors, auto-logout on 401
│   ├── screens/               parent, therapist and shared screens
│   ├── components/            insights card, booking modal, lists, cards
│   └── games/                 Routine and Emotion games (+ MemoryGameScreen)
├── backend/
│   ├── server.js              middleware order: helmet → auth → routes → errors
│   ├── config/                env validation, MySQL pool
│   ├── middleware/            requireAuth / requireRole, child access check
│   ├── routes/                one file per resource
│   ├── services/              AI provider client, insight summary + rules
│   ├── db/schema.sql          the full schema
│   ├── scripts/setup-db.js    creates the database and demo data
│   └── test/                  security and insight tests
└── docs/screenshots/
```

---

## Roadmap

* Link therapists to the families they actually work with (today a therapist can see every child).
* Refresh tokens and a "log out everywhere" option.
* Full Arabic UI with right-to-left layout everywhere, not only in the games and insights.
* Build the fourth game, **Sound Safari** (everyday sounds ↔ objects).
* Charts of progress over time, and push notifications for upcoming appointments.
* CI pipeline running the API tests on every push.

---

<div align="center">
Built by <b>Adham Elgendy</b> · graduation project
</div>
