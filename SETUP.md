# 🔑 Getting your Google API keys (step by step)

The app works on mock data without any of these. Add them one at a time — each unlocks a real Google
feature. Put them in a file named **`.env.local`** in the project root (copy from `.env.example`).
**Never commit `.env.local`** (it's already gitignored).

---

## 1. Gemini API key (the brain) — ~2 min

1. Go to **https://aistudio.google.com/apikey**
2. Sign in with a Google account → **Create API key** → **Create API key in new project**
3. Copy the key.
4. In `.env.local`:
   ```
   VITE_GEMINI_API_KEY=your_key_here
   ```
> Free tier is generous and enough for the demo. Used by the Triage / Dispatch / Resolution agents.

---

## 2. Google Maps Platform key (maps + geocoding) — ~5 min

1. Go to **https://console.cloud.google.com/** → create / select a project.
2. **APIs & Services → Library** → enable: **Maps JavaScript API**, **Places API**, **Geocoding API**.
3. **APIs & Services → Credentials → Create credentials → API key**. Copy it.
4. (Recommended) Restrict the key to your domain/localhost and to those 3 APIs.
5. In `.env.local`:
   ```
   VITE_GOOGLE_MAPS_API_KEY=your_key_here
   ```
> ⚠️ Maps Platform needs **billing enabled** on the Cloud project, but there's a large monthly free
> credit — a hackathon demo costs ~$0. The moment this key is set, the mock map becomes a real Google Map.

---

## 3. Firebase project (data, auth, storage, hosting) — ~5 min

1. Go to **https://console.firebase.google.com/** → **Add project** (you can reuse the Cloud project above).
2. **Build → Firestore Database → Create database** (start in test mode for the hackathon).
3. **Build → Authentication → Get started** → enable **Google** sign-in.
4. **Build → Storage → Get started** (for uploaded issue photos).
5. **Project settings (⚙) → Your apps → Web (</>)** → register an app → copy the config values into `.env.local`:
   ```
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_PROJECT_ID=...
   ```
6. Install the Firebase CLI when you're ready to deploy:
   ```
   npm install -g firebase-tools
   firebase login
   firebase init hosting
   npm run build && firebase deploy
   ```

---

## Order we'll wire them in
1. **Maps key** → instant visual win (live map).
2. **Gemini key** → replace the mock classifier in `src/store.tsx` with a real Genkit flow.
3. **Firebase** → swap the in-memory store for Firestore + Storage + Auth, then deploy.

Tell me when you have each key and I'll wire that layer.
