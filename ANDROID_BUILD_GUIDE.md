# Empire Plaza Delivery Partner — Android APK Build Guide

This repository contains the complete **Capacitor 6 Android project** (`android/`) wrapping the Empire Plaza Delivery Partner UI and connecting directly to `https://empireplaza.pythonanywhere.com/api`.

## Option 1: One-Click Cloud APK Build (No Android Studio Needed)

1. Push this project to GitHub.
2. Open your GitHub repository → **Actions** tab → **Build Android APK** → click **Run workflow**.
3. Wait ~3 minutes, then download **EmpirePlaza-Delivery-Partner-APK** (`app-debug.apk`).
4. Send `app-debug.apk` to your delivery boys' Android phones and tap to install.

## Option 2: Build Locally in Android Studio

```bash
npm install
npm run build:android
npm run cap:open
```

Inside Android Studio:
1. Wait for Gradle Sync to finish.
2. Click **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
3. The installable APK will be saved at `android/app/build/outputs/apk/debug/app-debug.apk`.

## Rider First-Time Setup on Android Phone

- Sign in with rider username & password.
- Tap **Go Online** and allow **Location** + **Notifications**.
- For GPS tracking even when the phone screen is locked, open **Profile → GPS Settings** and set Location to **Allow all the time**.
