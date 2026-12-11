# ShagunList — Making Every Shagun Special

A full-stack wedding gift registry web app, installable PWA, and Capacitor Android wrapper where couples manage their wedding wishlist in a private **Couple Dashboard** and share a unique **Guest Invite Code** so only their wedding guests can unlock their list and claim gifts without duplicates.

## Features

- **Couple Dashboard (`/r/:slug/manage`)**: Protected by a couple passcode. Add, edit, or delete gift needs (with priority, price, quantity, store links, and photos), view guest claims & private contact details, release claims, and customize the **Guest Invite Code**.
- **Guest Invite-Code Authentication (`/r/:slug`)**: Guests enter the couple's invite code (either on the home page or on the registry gate) to unlock only that couple's wedding list, claim gifts without duplicates, confirm attendance, and leave wedding wishes.
- **PWA Support**: Installable on Android, iOS, and desktop browsers with offline app-shell caching (`public/manifest.webmanifest` + `public/sw.js`).
- **Capacitor Android Wrapper**: Native Android project in `android/` with `@capacitor/share` and `@capacitor/status-bar`.

## Sample Wedding Registry

- **Couple:** Anubhav & Swati
- **Wedding Date:** 25th February 2027
- **Guest Invite Code:** `ANUB26`
- **Couple Dashboard Passcode:** `2027`

## Running Locally

```bash
npm install
npm run build
npm start
```

Open `http://localhost:3001` in your browser.

For development with Vite hot-reload:

```bash
npm run dev
```

## Running Tests

```bash
npm test
```

## Mobile (Capacitor Android)

```bash
npm run mobile:sync
npm run mobile:android
```

## Deploying Online (Render / Railway)

1. Push this repository to GitHub.
2. Create a Node web service on Render or Railway:
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
3. Attach a persistent disk/volume (e.g., `/data`) and set `DB_PATH=/data/registry.db`.
