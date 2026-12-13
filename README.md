<p align="center">
  <img src="./assets/CineWave-brand-assets/approved/desktop-logo-light.png" width="320" alt="CineWave" />
</p>

<h1 align="center">CineWave</h1>

<p align="center">
  A responsive streaming, casting, and offline media app built for <strong>Android</strong>, <strong>Android TV</strong>, <strong>Tablets</strong>, and <strong>iOS 26+</strong>.
</p>

---

## Features

- **Adaptive Multi-Device UI:** Fluid, resolution-aware layouts tuned with Apple Human Interface Guidelines for compact phones, large phones, foldables, tablets (with adaptive navigation rail), and 10-foot **Android TV** D-pad focus navigation.
- **Stream & Offline Downloads:** Queue background and multi-connection downloads with resume support, offline episode management, and local folder playback.
- **Casting & Playback:** Supports **Google Cast**, **DLNA** with local stream remuxing, **AirPlay** on iOS, external players, multi-audio tracks, and subtitle customization.
- **Library & History Sync:** Organize titles into custom Library collections, pick up from Continue Watching, follow shows for updates, and export/import portable JSON backups.
- **Extensible Providers:** Install and reorder third-party content provider extensions and configure TMDB / metadata preferences.

---

## Releases (APK & IPA)

Prebuilt release binaries are produced by the [CineWave Release Workflow](./.github/workflows/cinewave-release.yml), published on the repository's [Releases page](https://github.com/DarkLord8750/CineWave-android-app/releases/latest), and mirrored in [`releases/`](./releases/):

| Platform | Asset | Notes |
| --- | --- | --- |
| **Android Phone & Tablet** | `CineWave-v<version>-mobile.apk` | Universal / ARM64 / ARMv7 signed APK (`com.cinewave`) |
| **Android TV** | `CineWave-v<version>-tv.apk` | TV launcher banner & 10-foot D-pad build (`com.cinewave`) |
| **iOS 26+ (iPhone / iPad)** | `CineWave-v<version>-ios-unsigned.ipa` | Unsigned IPA (`com.cinewave`) — sign with AltStore, SideStore, Sideloadly, or Xcode before installing |

---

## Tech Stack

- **Framework:** React Native (`react-native-tvos` + Expo SDK 57 / New Architecture)
- **Language & Styling:** TypeScript, NativeWind (Tailwind CSS), React Native Reanimated
- **Navigation:** React Navigation (Floating Liquid Glass pill bar on mobile, adaptive rail on tablet & TV)
- **Video & Networking:** `react-native-video`, `AVPlayer` + `AetherEngine` bridge (iOS), FFmpegKit, WebRTC/Google Cast
- **Storage & State:** MMKV (`react-native-mmkv-storage`), Zustand, TanStack Query

---

## Development & Building

### Prerequisites
- Node.js 22+ & npm
- Android SDK + JDK 17 (for local Android / TV builds)
- macOS + Xcode 26+ & CocoaPods (for local iOS `.ipa` builds)

### Setup
```bash
git clone https://github.com/DarkLord8750/CineWave-android-app.git
cd CineWave-android-app
npm ci
```

### Run & Test
```bash
# Build sandbox runtime bundle
npm run build:sandbox

# Run Android Mobile
npm run android

# Run Android TV
npm run android:tv

# Run unit tests
npm test

# Run iOS audit & adapter checks
npm run ios:check
```

### Build Unsigned iOS IPA (macOS only)
```bash
npm run ios:unsigned
```

### Trigger CI Release Build
Push a version tag (`v*`) or manually trigger **Actions → CineWave Mobile, TV & iOS Release → Run workflow** (`all`, `android`, or `ios`).

---

> [!IMPORTANT]
> **CineWave** does not host, store, index, or distribute any media content. It is not affiliated with or endorsed by any external providers or extensions. All media accessed through the app is sourced and managed directly by the user.
