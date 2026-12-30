# THE WORLD News — Website + Android project

A responsive news website/PWA and Capacitor Android project scaffold using the requested red/white THE WORLD identity.

## Included now
- Responsive news homepage, category filters, search and 22-language preference selector.
- Vercel serverless RSS endpoint (`/api/news.js`) for BBC RSS feeds by category.
- Supabase email/password admin sign-in and publishing UI, with Row Level Security SQL.
- PWA manifest/service worker and Capacitor configuration for Android.

## Important status
This is a buildable starter project, not a launched production news service. Current live headlines depend on the external RSS feeds being reachable. The language selector stores a preference; it does not translate article text yet. Browser notification permission is only a permission request; remote push delivery is not configured. No APK is included because an Android SDK/Gradle build environment and signing configuration are required to compile and sign it.

## Run and build the website
1. Install Node.js 20+.
2. In this folder run `npm install`.
3. Run `npm run dev` to preview locally.
4. Run `npm run build` for the production website in `dist/`.
5. Push the project to a Git repository and import it into Vercel. Vercel detects the Vite build; use build command `npm run build` and output directory `dist`.

## Enable admin publishing (Supabase)
1. Create a Supabase project.
2. Run `supabase-schema.sql` in Supabase SQL Editor.
3. Create an admin user in Supabase Authentication.
4. In Supabase, set that user's **app_metadata** to `{ "role": "admin" }` (never use user-editable `user_metadata` for authorization).
5. Put the Supabase Project URL and anon/public key in `SUPABASE_URL` and `SUPABASE_ANON_KEY` at the top of `app.js`. The anon key is intended for browser use; never put a service-role key in frontend code.
6. Deploy again. Public visitors can read published headlines; only authenticated users with the admin app_metadata role can insert/update/delete.

## Android APK build
1. Install Android Studio (including Android SDK, platform tools and a supported JDK) on a computer.
2. In this project run `npm install`.
3. Run `npx cap add android` once to create the Android project.
4. Run `npm run cap:sync` after every website change.
5. Run `npm run android` to open Android Studio.
6. In Android Studio choose **Build → Build Bundle(s) / APK(s) → Build APK(s)** for a test APK. For public distribution, create a signed release APK/AAB via **Build → Generate Signed Bundle / APK** and protect the signing key.
7. The usual debug APK output is `android/app/build/outputs/apk/debug/app-debug.apk`.

The Android app loads the bundled web build. The `/api/news` endpoint is a Vercel serverless function, so a deployed Vercel backend URL or a separately hosted API must be configured for the mobile app to fetch live feeds when running as a native app. For a production Android build, set the Vercel API base URL in the app fetch configuration (see comment in `app.js`) and rebuild/sync.

## Editorial and legal checklist before public launch
- Confirm feed terms, attribution and reuse rights; use licensed feeds for commercial/public redistribution.
- Add a real translation provider and human review for Indian-language editions.
- Configure remote push notifications with a push provider and user consent.
- Add privacy policy, terms, contact/editorial policy, corrections process and moderation.
- Add monitoring, backups, rate limits and abuse protection. Keep secrets in Vercel environment variables/server-side functions.
