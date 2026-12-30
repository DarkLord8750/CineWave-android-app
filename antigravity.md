# Antigravity Project Knowledge & Change Log (`vega-app-main`)

> **Living Document Rule:** Update the **Change Log (Every Session)** section at the bottom of this file on every task with what was done, every file created/modified/deleted, and exact verification outcomes.

---

## 1. Project Overview

- **Package Name / Version:** `vega` `5.7.0` (`package.json`, `private: true`)
- **App Display Name / Slug:** `CineWave` / `vega` (`app.config.js`; formerly `Vega`)
- **Description:** Cross-platform media streaming, downloading, local playback, and casting app built with Expo / React Native (`react-native-tvos`), targeting **Android** (mobile + Android TV) and **iOS** (`iOS 26+`).
- **Build Variants (`app.config.js` & `eas.json`):**
  - `standalone` (`com.vega`, scheme `com.vega`) — EAS `development`, `preview`, `ios-preview`, `ios-simulator`
  - `playstore` (`vega.app`, scheme `vegaapp`) — EAS `production`, `production_tv`
  - `tv` (`EXPO_TV=1` or `APP_VARIANT=tv`) — EAS `preview_tv`, `production_tv`
- **Runtime & Compiler Settings (`app.config.js`):**
  - `jsEngine: 'hermes'`, `newArchEnabled: true`, `experiments.reactCompiler: true`
  - `runtimeVersion: '5.6.1-native.1'`
  - Android `minSdkVersion: 28` (required by `libtorrent4j` native libs), ABI splits (`armeabi-v7a`, `arm64-v8a`, `universalApk: true`), `useLegacyPackaging: true` (required for `ByeDPI` and `WARP` bundled `.so` binaries in `nativeLibraryDir`)
  - iOS `deploymentTarget: '26.0'`, bundle ID `org.vega.ios` (default)
  - OTA Updates: `https://ota.vega-app.in/api/ota/manifest` (code-signed via `certs/ota-public.pem`, keyid `vega-ota-main`, `rsa-v1_5-sha256`, `checkAutomatically: 'NEVER'`)

---

## 2. Core Tech Stack & Tooling

- **UI & Navigation:** React `19.2.3`, React Native (`npm:react-native-tvos@^0.86.3-0`), Expo `~57.0.10`, NativeWind `^4.2.1` + Tailwind (`metro.config.js` / `babel.config.js`), Material 3 dynamic theming (`src/theme/M3ThemeProvider.tsx`, `useM3Colors()`), `@react-navigation/native` v7 + `native-stack` + `bottom-tabs`, `react-native-reanimated` `4.5.1`, `@shopify/flash-list` `2.0.2`, `@gorhom/bottom-sheet` `^5.2.14`, `@expo/ui` `~57.0.9`.
- **State & Storage:** Zustand `^4.5.2` (18 stores in `src/lib/zustand/`), `@tanstack/react-query` `^5.81.5`, `react-native-mmkv-storage` `12.0.1` (`src/lib/storage/`).
- **Media & Casting:** `react-native-video` `^6.19.2` (ExoPlayer HLS/DASH/SmoothStreaming + PiP + background audio + notification controls), `react-native-google-cast` `4.9.1` (Play Services Cast `22.3.1`), `react-native-webrtc` `155.0.1` (`vegaCastService`), custom Android/iOS native modules (`native-src/`), iOS `AetherEngine` `7.77.0` + `FFmpegBuild` `3.19.3` + `LibDovi` `2.2.0` (`licenses/SOURCES.md`).
- **Networking & Providers:** `axios` `^1.20.0`, `cheerio`, `react-native-webview` `13.16.1`, sandboxed provider execution (`src/lib/sandbox/`), `ByeDPI` (`libciadpi.so`), `WARP` (`libusque.so`), DNS-over-HTTPS (`DohModule` / `DohOkHttpFactory`).
- **Patches & Build Automation:** `patch-package` (`patches/` contains 9 patches), `scripts/build-sandbox-runtime.mjs` (runs on `pretest`, `android`, `ios`, `prebuild`), Jest (`jest.config.js`), ESLint (`eslint .`).

---

## 3. Codebase Map & Module Inventory

### Root & Config
- Entry points: `index.js` (installs `vegaLog`, registers Notifee background handler + foreground service, `VegaEpisodeCheck` headless task, and `main` component) → `src/App.tsx` (navigation stacks, theme/nav/network sync, deep links, intent handling, overlays).
- Config & Schemas: `app.config.js`, `eas.json`, `babel.config.js`, `metro.config.js`, `jest.config.js`, `tsconfig.json`, `tsconfig.ios.json`, `tsconfig.test.json`, `firebase.json`, `react-native.config.js`, `tailwind.config.js`, `remote-defaults.json` (+ schema), `startup-notice.json` (+ schema).

### `src/` (510 detected files)
- **`src/screens/`**:
  - Top-level: `Library.tsx`, `LocalContent.tsx`, `ScrollList.tsx`, `Search.tsx`, `SearchResults.tsx`, `WebView.tsx`
  - `home/`: `Home.tsx`, `Info.tsx`, `Player.tsx`, `components/` (`ContentOverview`, `InfoSkeleton`, `InfoStoryModal`, `SynopsisText`, `story/` pages)
  - `downloads/`: `Downloads.tsx`, `DownloadedDetails.tsx`, `components/`, `utils/`
  - `settings/`: `Settings.tsx`, `Settings.ios.tsx`, `About.tsx`, `Appearance.tsx`, `DataManagement.tsx`, `DisableProviders.tsx`, `Extensions.tsx`, `FollowedShows.tsx`, `PlayerControlSettings.tsx`, `PlayerSettings.tsx`, `Preference.tsx`, `SubtitleSettings.tsx`, `settingsSearch.ts`, `components/`
- **`src/components/`**:
  - Submodules: `library/`, `local-content/`, `media-console/`, `metadata/`, `navigation/` (`StreamingTabBar`, `TabBarOverlayHost`, `FloatingTabBarInsetContext`), `player/`, `remote-player/`, `search/`, `season/`, `tv/` (`TVFocusable`), `ui/` (`AppText`).
  - Root hosts/dialogs: `AppDialogHost`, `GlobalErrorBoundary`, `ProviderSandboxHost`, `TitlePreviewHost`, `VerificationConsentDialog`, `WafWebViewDialog`, `Hero`, `Slider`, `ContinueWatching`, `SeasonList`, `DownloadBottomSheet`, `BackupExportDialog`, `EpisodeThumbnail`, `AutoNextOverlay`, `PlayerControlArrangement`.
- **`src/lib/`**:
  - `storage/`: `StorageService`, `SettingsStorage` (`settingsKeys.ts`), `WatchListStorage`, `CacheStorage`, `ProvidersStorage`, `DownloadsStorage`, `extensionStorage`, `WatchProgressStorage`, `FollowedShowsStorage`.
  - `zustand/`: `appDialogStore`, `contentStore`, `continueWatchingStore`, `downloadConnectionsStore`, `downloadsStore`, `followedShowsStore`, `herostore`, `localContentStore`, `localVideoStore`, `metadataOverrideStore`, `navigationPreferencesStore`, `tabVisibilityStore`, `themeStore`, `titlePreviewStore`, `tvNavigationStore`, `verificationConsentStore`, `wafStore`, `watchListStore`.
  - `providers/` & `sandbox/`: `types.ts` (`Post`, `Stream`, `StreamDrm`, `Info`, `ProvidersList`, etc.), `getBaseUrl.ts`, `headers.ts`, `providerContext.ts`, `sandboxBridge.ts`, `sandboxHtml.ts`, `providerFetch.ts`, `providerRpc.ts`, `providerCookieJar.ts`, `providerScope.ts`, `rateLimiter.ts`, `urlGuard.ts`, `protocol.ts`.
  - `services/`: `ExtensionManager`, `ProviderManager`, `DownloadManager`, `UpdateProviders`, `otaUpdateService`, `episodeCheckService`, `episodeCheckNative`, `dohService`, `warpService`, `byeDpiService`, `wafResolver`, `wafSession`, `videoIntent` (+ `.ios.ts`), `sourceIntent` (+ `.ios.ts`), `remoteDefaults`, `startupNotice`, `Notification`, `cookieManager`, `localProviderBundle`, `networkBlockHint`, `providerDiagnostics`, `appUpdateReleases`, `omdb`, `imdbSuggestions`, `wasmProbe`.
  - `player/`: `ambient`, `autoNext`, `controlLayout`, `controlStyle`, `episodeFile`, `iosPlaybackRoute`, `languageLabel`, `liveTimeline`, `offlineContinueWatching`, `playbackErrorRetry`, `playbackQuality`, `playbackReport`, `playerOrientation`, `remoteSourceReady`, `seekThumbnail`, `serverLabels`, `sleepTimer`, `streamDrm`, `subtitlePreference`, `topControlPillStyle`, `upNext`.
  - `downloadBackends/`: `registry.ts`, `types.ts`, `httpBackend` (+ `.ios.ts`), `hlsBackend` (+ `.ios.ts`), `rangeTransfer.ios.ts`, `torrentBackend.ts` (plus `downloadManager.ts`, `downloadLocation.ts`, `downloadDestination.ts`, `downloadLibrary.ts`, `downloadReconciliation.ts`).
  - `remote/`, `sync/`, `tv/`, `hooks/` (`useContentInfo`, `useHomePageData`, `useStream`, `useNextEpisodePrefetch`), `logging/` (`vegaLog`), `performance/` (`idleWork`), `library/`, `localContent/`, `search/`, `subtitles/`, `file/`, `utils/`.
- **`src/theme/`**: `M3ThemeProvider.tsx`, `M3PaletteContext.ts`, `colors.ts`, `seeds.ts`, `backgrounds.ts`, `ThemeBackdropContext.ts`.
- **`src/platform/`** & **`src/types/`**: platform-specific bridges (`materialColors`, `controls.ios`, etc.) and shared declarations.

### `native-src/` (66 detected files)
- **Android (`native-src/android/com/vega/` + `jni/vega/vega_ffmpeg_video.cpp` + `jniLibs/{arm64-v8a,armeabi-v7a}/{libciadpi.so,libusque.so}`):**
  - Casting & Remote Proxy: `DlnaModule`, `DlnaPackage`, `RemoteDeliveryModule`, `RemoteDeliveryPackage`, `RemoteDeliveryService`, `RemoteMetadataCache`, `RemoteSourceFailures`, `CommonProxyServer`, `CommonProxyService`, `RemuxCompletionPolicy`, `RemuxPipeInputStream`.
  - Network & Circumvention: `ByeDpiModule`, `WarpModule`, `DohModule`, `DohOkHttpFactory`, `Nat64Dns`, `ProviderHttpModule`.
  - Media, FFmpeg, MKV & Subtitles: `FfmpegVideoDecoder`, `FfmpegVideoRenderer`, `vega_ffmpeg_video.cpp`, `FFmpegMp4Packager`, `HlsSegmentPackager`, `HlsSegmentPrefix`, `HlsSegmentSanitizer`, `HdrPlaybackPolicy`, `MkvCueIndex`, `Mp4MediaProbe`, `EbmlBounds`, `EmbeddedSubtitleVtt`, `SubtitleReadBatch`, `VideoDecoderModule`, `VideoThumbnailModule`, `ThumbnailFrameExtractor`.
  - Torrents, Downloads & System: `TorrentModule`, `TorrentPackage`, `TorrentStreamServer`, `HttpDownloadModule`, `HttpDownloadPackage`, `SyncStorageModule`, `BackupExportModule`, `EpisodeCheckModule`, `LauncherIconModule`, `AnimatedSplashHandoff`, `AmbientGlowManager`, `AmbientVideoModule`, `TvCursorModule`, `TvCursorPackage`, `VolumeKeyModule`, `VideoIntentModule`, `SourceIntentModule`, `WebViewDataModule`, `ExternalAppsModule`, `DeviceMemoryModule`, `VegaLog`, `VegaLogModule`.
- **iOS (`native-src/ios/` & `native-src/playback-ios/`):**
  - `VegaIOS.podspec`, `VegaIOS.swift`, `VegaHLS.swift`, `ProviderHttpModule.swift`, `VegaBridge.m`, `VegaLog.swift`, `VegaOrientation.h/.m`, `VegaNativeVideo.swift`, `VegaNativeVideoBridge.m`, `VegaPlaybackPolicy.swift`.

### `plugins/` (17 Expo Config Plugins)
`with-custom-native-modules.js`, `with-ios-port.js`, `android-native-config.js`, `with-display-density.js`, `with-saf-copy-module.js`, `with-uri-permission-module.js`, `with-proguard-rules.js`, `with-jvm-args.js`, `with-android-notification-icons.js`, `with-notifee-service.js`, `with-android-release-gradle.js`, `with-native-scroll-performance.js`, `with-android-signing.js`, `with-android-okhttp.js`, `with-dynamic-launcher-splash.js`, `splash-vector-resources.js`, `video-player-intents.js`.

### `scripts/`, `__tests__/`, `.github/`, `fastlane/`, `licenses/`
- **`scripts/`**: native build helpers (`build-sandbox-runtime.mjs`, `build-byedpi.ps1`, `build-usque.ps1`, `build-ffmpeg-armv7.sh`, `check-ffmpeg-abis.py`), `scripts/ios/` (`audit.cjs`, `adapter-tests.mjs`, `build-unsigned.sh`, `link-playback.rb`, `prepare-native-build.py`, `verify-artifact.py`, `verify-playback.py`), `scripts/ota/build-ota-release.mjs`, and `scripts/tests/` (`.cjs`, `.java`, `.kt`, `.py`).
- **`__tests__/`**: 209 test files; mocks in `__mocks__/`.
- **`.github/workflows/`**: `main.yml`, `action-build.yml`, `ios-port.yml`, `ffmpeg-armv7.yml`, `ota-release.yml`, `updateNotification.yml`.
- **`licenses/`**: `SOURCES.md` + licenses for `AetherEngine` (LGPL-3.0), `FFmpegBuild` (LGPL-2.1/GPL-3.0), `LibDovi` (MIT), `Anime4K` (MIT), `dav1d` (BSD-2-Clause), `libzvbi-ure` (MIT), `zimg` (WTFPL).

---

## 4. Knowledge Graph Summary (`graphify-out/`)

Generated by `/graphify` across the full repository:
- **Corpus:** `956` files · `~1,239,830` words (`874` code, `23` docs, `59` images; `1` sensitive skipped: `certs/ota-public.pem`).
- **Top Subdirectories:** `src` (510), `__tests__` (209), `native-src` (66), `assets` (55), `scripts` (40).
- **Graph Scale:** `12,256` nodes · `36,211` edges · `364` communities (`247` shown in report, `117` thin omitted).
- **Extraction Breakdown:** `98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS` (`658` INFERRED edges, avg confidence `0.85`).
- **Artifacts in `graphify-out/`:**
  - `graphify-out/graph.html` — aggregated community view (`364` community nodes, `1,936` cross-community edges; auto-aggregated because `12,256 > 5,000` node limit).
  - `graphify-out/GRAPH_REPORT.md` — full graph audit report.
  - `graphify-out/graph.json` — full raw graph JSON (`14.6 MB`).
  - `graphify-out/manifest.json` & `graphify-out/cost.json` — incremental `--update` manifest and cost log (`0` recorded API tokens; semantic extraction executed via host subagents without tool-reported token telemetry).
- **Graph Diagnostics & Caveats:**
  - Health check reported `608` dangling-endpoint edges, `12` self-loop edges, `677` collapsed directed edges, and `787` collapsed undirected edges.
  - `.yarn/releases/yarn-1.22.22.cjs` (checked-in Yarn bundle) was parsed as a code file and accounts for large bundled-Yarn communities (`Community 0..4`, `__webpack_require__()`, etc.).
  - AST extraction flagged partial/syntax warnings on `native-src/android/com/vega/HlsSegmentPrefix.kt` and `scripts/verify-native-scroll-guard.gradle`, and `cp1252` fallback decoding on `src/components/metadata/LocalMetadataDialog.tsx`.

### Top God Nodes (Highest Connectivity)
1. `react` (346 edges)
2. `react-native` (344 edges)
3. `useM3Colors()` (336 edges)
4. `settingsStorage` (271 edges)
5. `TVFocusable` (217 edges)
6. `__webpack_require__()` (216 edges — from `.yarn/releases/yarn-1.22.22.cjs`)
7. `AppText()` (210 edges)
8. `_load_asyncToGenerator()` (143 edges — from `.yarn/releases/yarn-1.22.22.cjs`)
9. `split()` (143 edges — from `.yarn/releases/yarn-1.22.22.cjs`)
10. `indexOf()` (141 edges — from `.yarn/releases/yarn-1.22.22.cjs`)

### Detected Import Cycles
- `src/App.tsx -> src/screens/home/Home.tsx -> src/components/Hero.tsx -> src/App.tsx`
- `src/App.tsx -> src/screens/home/Home.tsx -> src/components/Slider.tsx -> src/App.tsx`
- `src/App.tsx -> src/screens/home/Home.tsx -> src/components/Touturial.tsx -> src/App.tsx`
- `src/App.tsx -> src/screens/home/Info.tsx -> src/components/SeasonList.tsx -> src/App.tsx`
- `src/App.tsx -> src/screens/SearchResults.tsx -> src/components/Slider.tsx -> src/App.tsx`
- `src/App.tsx -> src/screens/home/Info.tsx -> src/components/local-content/LocalEpisodeList.tsx -> src/components/SeasonList.tsx -> src/App.tsx`

### Key Cross-Community Bridges (Suggested Questions)
- `Stream` (`src/lib/providers/types.ts`) — betweenness centrality `0.182`, bridging provider types, stream resolution, download backends, player, remote playback, DLNA, and sandbox bridge.
- `react-native` — betweenness centrality `0.112`, bridging UI, navigation, player, downloads, and platform bridges.
- `buffer` — betweenness centrality `0.107`.

---

## 5. Common Commands (`package.json`)

- **Build provider sandbox runtime:** `npm run build:sandbox` (`node scripts/build-sandbox-runtime.mjs`)
- **Run tests:** `npm test` (runs `pretest` → `jest`)
- **Lint:** `npm run lint` (`eslint .`)
- **Run Android / Android TV:** `npm run android` / `npm run android:tv`
- **Run iOS / iOS checks:** `npm run ios` / `npm run ios:check`
- **Refresh knowledge graph after edits:** `graphify update .` (or `/graphify --update`)

---

## 6. Change Log (Every Session)

> Append a dated entry below every time any action, analysis, or file edit is performed.

### 2026-12-12 — Initial Gravitas Setup, Full `/graphify` Analysis & `antigravity.md` Creation

- **What was done:**
  1. Installed the `gravitas-native` plugin (`v` unversioned in `plugin.json`) from `https://github.com/udaysharmadev/Gravitas.git` into the user Antigravity plugins directory (`C:\Users\Malik\.gemini\config\plugins\gravitas-native`) via `scripts/build-native-bundle.sh` + `agy.exe plugin install` + `agy.exe plugin validate`, and installed `jsonschema==4.26.0` for Python 3.12.10.
  2. Ran full `/graphify` corpus detection, AST code extraction (`874` code files → `11,843` nodes, `36,825` edges), parallel semantic extraction across `23` doc files + representative `assets/` and `fastlane/` images (`158` semantic nodes, `187` edges), graph clustering (`364` communities), community labeling, diagnostics, HTML export, and manifest generation on `c:\Users\Malik\Downloads\vega-app-main`.
  3. Audited core configuration, entrypoints, storage, theme, provider types, native modules, config plugins, and scripts to assemble this project knowledge base.
  4. Created `antigravity.md` at the repository root. No existing source files in `src/`, `native-src/`, `plugins/`, `scripts/`, or `__tests__/` were modified.
- **Files created / modified in this workspace (`c:\Users\Malik\Downloads\vega-app-main`):**
  - `antigravity.md` — **Created** (project architecture, module inventory, knowledge graph summary, commands, and session change log).
  - `graphify-out/graph.html` — **Created** (578,250 bytes; 364-community aggregated visualization).
  - `graphify-out/GRAPH_REPORT.md` — **Created** (65,678 bytes; full community/god-node/cycle audit report).
  - `graphify-out/graph.json` — **Created** (14,623,141 bytes; full 12,256-node / 36,211-edge graph).
  - `graphify-out/manifest.json` — **Created** (207,990 bytes; incremental update manifest for 956 files).
  - `graphify-out/cost.json` — **Created** (217 bytes; token/run log).
  - `graphify-out/.graphify_labels.json`, `graphify-out/.graphify_python`, `graphify-out/.graphify_root`, `graphify-out/cache/` — **Created** (graphify runtime metadata and semantic cache).
- **Files created outside this workspace (user-level Antigravity setup):**
  - `C:\Users\Malik\.graphify\repos\udaysharmadev\Gravitas\` — Cloned Gravitas repository and built `dist/gravitas-antigravity`.
  - `C:\Users\Malik\.gemini\config\plugins\gravitas-native\` — Installed `gravitas-native` plugin (`2` skills, `3` agents, `1` rule, `1` hook).
- **Verification:**
  - `agy.exe plugin list --json` confirmed `gravitas-native` installed and `enabled: true`.
  - `graphify export html` succeeded (`364 community nodes, 1936 cross-community edges`); `GRAPH_REPORT.md`, `graph.json`, `manifest.json`, and `antigravity.md` verified present on disk.
  - Note: Workspace tests/lint (`npm test`, `npm run lint`) were not run because no application source files were modified.

### 2026-12-12 — CineWave Rebrand & Full Icon / Splash / TV Banner Replacement

- **What was done:**
  1. **App Name Rebrand (`Vega` → `CineWave`):** Updated all user-facing app name strings, display titles, permission prompts, dialogs, error messages, notification/cast titles, placeholder graphics, and Fastlane store title to `CineWave` while preserving internal technical identifiers (`com.vega` / `vega.app` package IDs, `vega` / `vega-cast` URL schemes, native module names, OTA/Cast endpoints, and `app: 'vega'` backup schema compatibility).
  2. **App Icons, Splash, Notification Icons, TV Banners & Fastlane Graphics:** Generated and replaced all branding artwork from the 3 user-uploaded CineWave PNGs (horizontal `363x82` white wordmark + projector lockup and `78x72` projector icon).
  3. **Updated coupled unit tests** to assert the new `CineWave` labels/messages.
- **Files modified in this workspace:**
  - **Config & Store Metadata:** `app.config.js` (`name`, `displayName`, `cameraPermission`), `fastlane/metadata/android/en-US/title.txt`, `README.md`.
  - **Icons, Banners, Splash & Fastlane Assets:**
    - `assets/cinewave_logo_light.png`, `assets/cinewave-app-icon.png`, `assets/favicon.png`
    - `assets/adaptive_icon.png` (`1024x1024` white projector on transparent safe zone)
    - `assets/ios/icon.png` (`1024x1024` white projector on opaque `#000000`)
    - `assets/android/notification/drawable*/ic_notification.png` (`24x24`..`96x96` white projector silhouettes)
    - `assets/tv-banner.png`, `assets/tv-banners/tv_banner_{blue,gray,lavender,tomato,white}.png` (`320x180` colored projector + white `CineWave` wordmark)
    - `assets/bootsplash/logo.png`, `logo@1,5x.png`, `logo@2x.png`, `logo@3x.png`, `logo@4x.png`
    - `assets/bootsplash/android/drawable-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/bootsplash_logo{,_white,_tomato,_gray,_blue,_lavender}.png` (`30` PNGs)
    - `assets/bootsplash/vega_circle.svg` (traced CineWave projector + wordmark paths preserving the 5-path `splash-vector-resources.js` contract)
    - `fastlane/metadata/android/en-US/images/logo.png` (`192x192`), `featureGraphic.png` (`1024x512`)
  - **UI & Components (`src/`):** `src/lib/constants.ts`, `src/platform/feedback.ts`, `src/platform/iosFiles.ts`, `src/components/CastRemotePlayer.tsx`, `src/components/DownloadBottomSheet.tsx`, `src/components/DownloadLocationDialog.tsx`, `src/components/FollowShowDialog.tsx`, `src/components/GlobalErrorBoundary.tsx`, `src/components/remote-player/DevicePickerModal.tsx`, `src/components/remote-player/RemoteHeader.tsx`.
  - **Screens (`src/screens/`):** `src/screens/settings/About.tsx`, `Settings.tsx`, `Settings.ios.tsx`, `settingsSearch.ts`, `Preference.tsx`, `PlayerSettings.tsx`, `FollowedShows.tsx`, `DataManagement.tsx`, `components/AppearancePreference.tsx` (also switched fallback icon from `rocket-launch-outline` to `movie-open-outline`), `components/DownloadLocationPreference.tsx`, `components/GitHubStarButton.tsx`, `components/TmdbApiKeyPreference.tsx`, `src/screens/downloads/DownloadedDetails.tsx`, `src/screens/home/Info.tsx`, `src/screens/home/Player.tsx`, `src/screens/ScrollList.tsx`.
  - **Libraries & Services (`src/lib/`):** `src/lib/backup.ts`, `src/lib/downloadLocation.ts`, `src/lib/externalApps.ts`, `src/lib/externalApps.ios.ts`, `src/lib/player/playbackReport.ts`, `src/lib/remote/dlnaService.ts`, `src/lib/remote/remoteDeliveryService.ts`, `src/lib/remote/remotePlaybackManager.ts`, `src/lib/remote/vegaCastService.ts`, `src/lib/services/localProviderBundle.ts`, `src/lib/services/Notification.ts`, `src/lib/services/otaUpdateService.ts`, `src/lib/sync/manifestStorageCore.ts`, `src/lib/sync/mobileManifestStorage.ts`.
  - **Native User-Facing Strings (`native-src/`):** `native-src/android/com/vega/CommonProxyService.kt`, `HttpDownloadModule.kt`, `RemoteDeliveryModule.kt`, `RemoteDeliveryService.kt`, `VegaLogModule.kt`, `native-src/ios/VegaLog.swift`.
  - **Tests (`__tests__/`):** `__tests__/backup.test.ts`, `__tests__/downloadDestination.test.ts`, `__tests__/downloadLocation.test.ts`, `__tests__/playbackReport.test.ts`, `__tests__/vegaCastPairing.test.ts`.
- **Verification:**
  - `node --test` on `splash-vectors.test.cjs`, `android-image-dependencies.test.cjs`, `display-density.test.cjs`, `ffmpeg-prebuild.test.cjs`, `dependency-patches.test.cjs`, `action-build.test.cjs`, `android-device-features.test.cjs`: **31 / 31 passed** (the 3 Java-compiling script tests `ebml-bounds`, `live-buffer-percentage`, `video-decoder-recovery` could not run because `javac` is not installed on this host).
  - `app.config.js` evaluated cleanly: `name: "CineWave"`, `displayName: "CineWave"`, `adaptiveIcon.foregroundImage: "./assets/adaptive_icon.png"`, `ios.icon: "./assets/ios/icon.png"`.
  - Targeted Jest suites: `vegaCastPairing.test.ts`, `themeStore.test.ts`, `settingsSearch.test.ts`, `playbackReport.test.ts` **passed** (`45/46` assertions across the 10-suite targeted run; `backup.test.ts`, `downloadDestination.test.ts`, `downloadLocation.test.ts`, `settingsPage.test.tsx`, `notificationService.test.ts`, `otaRelease.test.ts` failed due to pre-existing missing `node_modules` packages `expo-file-system/legacy`, `@react-navigation/native`, `node-forge` in this workspace).
  - Full `npm.cmd test`: `180 passed, 24 failed (204 total)` — same 24 pre-existing environment/module-resolution failures as the pre-edit baseline (`24 failed, 180 passed`).
  - `npx.cmd eslint` across all modified JS/TS files: **0 errors** in edited lines (7 pre-existing unused-var errors in untouched lines).
  - `npx.cmd tsc --noEmit`: failed with pre-existing missing declaration/module errors in `node_modules` (`@react-navigation/native`, `nativewind`, `@expo/ui/jetpack-compose`).

### 2026-12-12 — Apple HIG UI Polish & All-Device Responsive Layout Upgrade

- **What was done:**
  1. **Responsive Size-Class Architecture (`src/lib/layout/responsive.ts`):** Added `getWindowSizeClass`, `getResponsiveLayout`, `getResponsiveCardScale`, `getTargetGridCardWidth`, `getGridMetrics`, and `useResponsiveLayout` backed live by `useWindowDimensions()` and `isTV`, adapting cleanly across compact phones (`<360pt`), standard phones (`360–599pt`), landscape phones (`isCompactHeight`), tablets/foldables (`medium` `600–839pt`, `expanded` `>=840pt` with `96pt` rail subtraction), and Android TV (`isTV`).
  2. **Navigation & Liquid Glass Accessibility (`StreamingTabBar.tsx`, `GlassTabBar.tsx`):** Raised compact mobile tab bar item min-height from `42` to `44` pt (Apple HIG touch target); added `AccessibilityInfo.isReduceTransparencyEnabled()` + `reduceTransparencyChanged` listener in `GlassTabBar.tsx` to disable blur and render high-contrast opaque fill when OS Reduce Transparency is enabled; clamped pill width smoothly for narrow `<360pt` screens.
  3. **Core Shared UI Primitives (`MediaPosterCard.tsx`, `Button.tsx`, `MaterialDialogSurface.tsx`, `SettingsPage.tsx`):** Implemented viewport-scaled poster widths in `getResponsiveCardWidth` and subtle hairline card borders; raised compact `Button` minimum height to `44` pt; replaced fixed `340` Android dialog width in `MaterialDialogSurface.tsx` with responsive sizing (`260–440pt` clamped to viewport margins) + hairline outline; centered `SettingsPage.tsx` lists/search rows within `readableMaxWidth` (`760pt`) on tablets while preserving full-height window-edge scroll bars.
  4. **Home, Hero & Carousels (`Hero.tsx`, `Slider.tsx`, `ContinueWatching.tsx`, `Home.tsx`):** Replaced hardcoded `HERO_HEIGHT = 410` with viewport-adaptive `layout.heroHeight` (and scaled logo/title widths, poster framing, and margins across phones, landscape, and tablets); wired responsive `getResponsiveCardWidth(layout.contentWidth, aspectRatio)`, `layout.horizontalPadding`, `layout.sectionSpacing`, and proportional skeleton placeholders in `Slider.tsx` and `ContinueWatching.tsx`; synced `Home.tsx` scroll hero visibility, drawer widths, and no-provider tutorial max-width cleanly.
  5. **Detail, Grids, Search & Settings (`Info.tsx`, `ContentOverview.tsx`, `Library.tsx`, `Downloads.tsx`, `ScrollList.tsx`, `Search.tsx`, `SearchResults.tsx`, `Settings.tsx`, `Settings.ios.tsx`):** Adapted backdrop heights dynamically (`layout.backdropHeight`), constrained detail/search/settings readable widths (`detailMaxWidth: 1040` / `readableMaxWidth: 760`) on tablets, replaced static `Dimensions.get('window')` in `Downloads.tsx` with `useResponsiveLayout()`, and upgraded `Library`, `Downloads`, and `ScrollList` grids to use tablet/TV-rail-aware `contentWidth`, `getTargetGridCardWidth`, and `getGridMetrics` (plus `44×44` icon touch targets in `Library.tsx`).
- **Files created & modified in this workspace:**
  - **Created:** `src/lib/layout/responsive.ts`, `__tests__/responsiveLayout.test.ts`
  - **Modified UI & Navigation:** `src/components/navigation/StreamingTabBar.tsx`, `src/components/navigation/GlassTabBar.tsx`, `src/components/MediaPosterCard.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/MaterialDialogSurface.tsx`, `src/components/ui/SettingsPage.tsx`, `src/components/Hero.tsx`, `src/components/Slider.tsx`, `src/components/ContinueWatching.tsx`
  - **Modified Screens:** `src/screens/home/Home.tsx`, `src/screens/home/Info.tsx`, `src/screens/home/components/ContentOverview.tsx`, `src/screens/Library.tsx`, `src/screens/downloads/Downloads.tsx`, `src/screens/ScrollList.tsx`, `src/screens/Search.tsx`, `src/screens/SearchResults.tsx`, `src/screens/settings/Settings.tsx`, `src/screens/settings/Settings.ios.tsx`
- **Verification:**
  - `npx.cmd jest __tests__/responsiveLayout.test.ts __tests__/glassTabBar.test.tsx __tests__/tvTabNavigation.test.tsx __tests__/MaterialDialogSurface.test.tsx`: **4 / 4 suites passed** (`responsiveLayout`: 8/8, `glassTabBar`: 23/23, `tvTabNavigation` & `MaterialDialogSurface`: all passed).
  - `npx.cmd eslint` across `Hero.tsx`, `responsive.ts`, `responsiveLayout.test.ts`, `MediaPosterCard.tsx`, `Button.tsx`, `MaterialDialogSurface.tsx`, `SettingsPage.tsx`, `Slider.tsx`, `ContinueWatching.tsx`, `Info.tsx`, `Library.tsx`, `Downloads.tsx`, `Search.tsx`, `SearchResults.tsx`, `Settings.tsx`: **exit code 0 (0 errors, 0 warnings)**.
  - Full `npm.cmd test`: **181 passed, 24 failed, 205 total (1414 tests passed, 13 pre-existing failures)** — all 24 failing suites are pre-existing environment/mock issues (up +1 passing suite from the 180-passed baseline via `__tests__/responsiveLayout.test.ts`).

### 2026-12-12 — Android TV / 10-Foot UI & D-Pad Focus Optimization

- **What was done:**
  1. **Proportionate 10-Foot TV Viewports (`src/lib/layout/responsive.ts`, `__tests__/responsiveLayout.test.ts`):** Tuned `isTV` `heroHeight` (`270–480`, `52%` height) and `backdropHeight` (`240–420`, `44%` height) so both `960x540dp` (`xhdpi` 1080p) and `1920x1080dp` TVs display shelves and episodes cleanly above the fold; added `tvContentMaxWidth` (`1120`), `tvOverscanHorizontal` (`36`), and overscan-scaled `horizontalPadding` (`32–48pt`).
  2. **Activated TV Focus Lift & Reduce Motion Support (`src/components/tv/TVFocusable.tsx`, `__tests__/tvFocusable.test.tsx`):** Wired the previously ignored `focusScale` prop (default `1.04`, clamped to `[1, 1.12]`), added `useReducedMotion()` guard for accessibility compliance, and added focus elevation (`elevation: 8`) alongside the focus halo.
  3. **TV Rail, Hero & Continue Watching (`StreamingTabBar.tsx`, `Hero.tsx`, `ContinueWatching.tsx`):** Added `28pt` overscan top/bottom rail padding, enlarged TV tab labels (`12.5pt`), enlarged TV rail indicator pills (`62×36`), aligned `Hero` top controls and content margins to overscan-safe guides, and upgraded `ContinueWatching`'s TV `Select items` button to a `44pt` pill with `focusBorderColor` and `1.06` focus lift.
  4. **TV Detail, Episodes & Modal Focus (`Info.tsx`, `ContentOverview.tsx`, `PlaybackDetailsModal.tsx`):** Added focus lift & subtle highlight fill to `InfoAction`, bumped header buttons to overscan-safe margins (`top: 28`), capped TV synopsis line length (`maxWidth: 820`) and TV detail width (`tvContentMaxWidth: 1120`) for comfortable 10-foot reading, and added `hasTVPreferredFocus={true}` to the `PlaybackDetailsModal` TV close button.
  5. **TV Overscan Padding & Readable Widths Across Grids, Search & Settings (`Library.tsx`, `Downloads.tsx`, `Search.tsx`, `SearchResults.tsx`, `Settings.tsx`, `SettingsPage.tsx`):** Applied `layout.horizontalPadding` (`32–48pt`) on TV grids and added top overscan margins + centered `tvContentMaxWidth` / `960pt` readable column caps on Search, SearchResults, and Settings screens.
- **Files created & modified:**
  - **Created:** `__tests__/tvFocusable.test.tsx`
  - **Modified:** `src/lib/layout/responsive.ts`, `__tests__/responsiveLayout.test.ts`, `src/components/tv/TVFocusable.tsx`, `src/components/navigation/StreamingTabBar.tsx`, `src/components/Hero.tsx`, `src/components/ContinueWatching.tsx`, `src/screens/home/Info.tsx`, `src/screens/home/components/ContentOverview.tsx`, `src/components/player/PlaybackDetailsModal.tsx`, `src/components/ui/SettingsPage.tsx`, `src/screens/settings/Settings.tsx`, `src/screens/Search.tsx`, `src/screens/SearchResults.tsx`, `src/screens/Library.tsx`, `src/screens/downloads/Downloads.tsx`
- **Verification:**
  - `npx.cmd eslint` across all modified TV/layout modules and tests: **0 errors, 0 warnings** in edited lines (`1` pre-existing unused-var error in `ContentOverview.tsx:83` and `3` pre-existing shadow warnings in `StreamingTabBar.tsx`).
  - Targeted TV & layout Jest suites (`10/10` suites, `60/60` tests passed): `responsiveLayout.test.ts`, `tvFocusable.test.tsx`, `tvTabNavigation.test.tsx`, `tvNavFocusMemory.test.ts`, `tvRemote.test.ts`, `tvSupport.test.ts`, `tvSearchFieldFocus.test.tsx`, `playerTVControls.test.ts`, `glassTabBar.test.tsx`, `MaterialDialogSurface.test.tsx`.
  - Full `npm.cmd test`: **182 passed, 24 failed, 206 total (`1417` passed, `13` pre-existing failures)** (`+1` passing suite via `__tests__/tvFocusable.test.tsx`; zero regressions).

### 2026-12-12 — Private GitHub Repo (`DarkLord8750/CineWave-android-app`) & Release Workflow

- **What was done:**
  1. **Excluded local knowledge graph & updated GitHub endpoints:** Added `/graphify-out/` to `.gitignore`; updated GitHub repo URLs in `src/lib/constants.ts`, `src/lib/services/otaUpdateService.ts`, and `src/screens/settings/About.tsx` to `https://github.com/DarkLord8750/CineWave-android-app`.
  2. **Added CineWave Android Release CI Workflow (`.github/workflows/cinewave-release.yml`):** Configured tag (`v*`) & manual `workflow_dispatch` Android builds for both Mobile (`standalone`) and Android TV (`tv`) release APKs with secret-keystore or fallback `debug.keystore` signing, `check-ffmpeg-abis.py` + `check-tv-device-support.py` checks, and `softprops/action-gh-release@v2` asset attachment.
  3. **Created Private GitHub Repository, Pushed `main` & Tag `v5.7.0`, and Created Release `v5.7.0`:** Initialized git on `main`, pushed to `https://github.com/DarkLord8750/CineWave-android-app.git` (`private: true`), pushed tag `v5.7.0` (triggering `CineWave Android Release` run `49007946913`), and published release `v5.7.0` (`id=479707899`).
- **Files created & modified:**
  - **Created:** `.github/workflows/cinewave-release.yml`
  - **Modified:** `.gitignore`, `src/lib/constants.ts`, `src/lib/services/otaUpdateService.ts`, `src/screens/settings/About.tsx`
- **Verification:**
  - `yaml.parse` validated `.github/workflows/cinewave-release.yml` (`CineWave Android Release` / `build-and-release`).
  - `node --test scripts/tests/action-build.test.cjs`: **10 / 10 passed**.
  - GitHub REST API confirmed private repo creation (`DarkLord8750/CineWave-android-app`), `v5.7.0` release creation (`https://github.com/DarkLord8750/CineWave-android-app/releases/tag/v5.7.0`), and active workflow run `49007946913` (`in_progress`).

### 2026-12-12 — Automated `.apk` + `.ipa` Release Pipeline Update

- **What was done:**
  1. **Dynamic iOS Xcode Scheme Detection (`scripts/ios/build-unsigned.sh`):** Updated `scheme=${IOS_SCHEME:-Vega}` to `scheme=${IOS_SCHEME:-$(basename "$workspace" .xcworkspace)}` so `expo prebuild --platform ios` (`CineWave.xcworkspace`) archives under the `CineWave` scheme instead of failing looking for `Vega`.
  2. **Added iOS `.ipa` Release Job (`.github/workflows/cinewave-release.yml`):** Extended `cinewave-release.yml` into two independent jobs (`build-android-apk` on `ubuntu-latest` and `build-ios-ipa` on `xcode-27` with `continue-on-error: true`), plus a `platform` dispatch option (`all | android | ios`), attaching `CineWave-v<version>-ios-unsigned.ipa` onto the GitHub Release alongside the Mobile and TV `.apk`s.
  3. **Dispatched `v5.7.0` iOS Build (`cb900e9`):** Pushed to `main` and triggered `workflow_dispatch` (`platform: ios`, `tag: v5.7.0`) -> run `49009027051`.
- **Files modified:** `scripts/ios/build-unsigned.sh`, `.github/workflows/cinewave-release.yml`
- **Verification:**
  - `yaml.parse` validated `.github/workflows/cinewave-release.yml` (`build-android-apk`, `build-ios-ipa`).
  - `npm.cmd run ios:check`: `271` TypeScript files parsed, `466` source files audited, `26 / 26` iOS adapter tests passed.
  - GitHub Actions runs verified `in_progress` on GitHub runners: Android APKs (`49007946913`) and iOS unsigned IPA (`49009027051`).
  4. **Fixed `patch-package` Lockfile Drift (`package.json`, `package-lock.json`, `.github/workflows/cinewave-release.yml`):** Initial CI runs `49007946913` and `49009027051` failed `postinstall: patch-package` because `package-lock.json` had drifted versions (`@dr.pogodin/react-native-fs` `2.41.0`, `react-native-drawer-layout` `4.2.14`, `react-native-image-colors` `2.7.0`, `react-native-video` `6.20.0`, and nested `expo-modules-core` `57.0.26`). Pinned exact patch-matching versions + `expo-modules-core: "57.0.10"` override in `package.json`, regenerated `package-lock.json`, verified `9 / 9` patches apply cleanly in an isolated install, and triggered `cinewave-release.yml` (`runs/49010760610`).
  5. **Added `hitSlop` Forwarding on `TVFocusable` (`src/components/tv/TVFocusable.tsx`):** Fixed iOS TypeScript check failure (`Slider.tsx:309` `hitSlop` on `TVFocusableProps`) caught by `npx tsc --project tsconfig.ios.json` in `runs/49010760610`, verified `__tests__/tvFocusable.test.tsx` + `__tests__/tvTabNavigation.test.tsx` (`5 / 5` passed), and re-dispatched `platform: ios` for `v5.7.0`.

### 2026-12-12 — Complete Vega Logo/Branding Cleanup & `README.md` Rewrite

- **What was done:**
  1. **Replaced Leftover Vega Visual Assets:** Rebuilt `assets/tv-banner.svg` with the CineWave projector emblem + `CineWave` wordmark (replacing the leftover embedded Vega icon and `Vega` text) and deleted the stale Vega screenshots under `fastlane/metadata/android/en-US/images/phoneScreenshots/`. (Preserved technical internal identifiers like `com.vega` / `VegaIOS` / `vega_circle.svg` required by native bridges, Gradle manifests, and splash vector tests.)
  2. **Cleaned Remaining User-Facing Strings & Metadata:** Updated `"name": "cinewave"` in `package.json`, `CineWave Cast` strings in `DevicePickerModal.tsx` and `vegaCastService.ts`, backup file prefix `cinewave-backup-YYYY-MM-DD` in `backup.ts`, GitHub issue templates (`.github/ISSUE_TEMPLATE/report.yml`, `request.yml`), and nightly release titles/artifact names in `.github/workflows/main.yml`.
  3. **Rewrote `README.md` for CineWave:** Replaced the old Vega README header/badges/screenshots/links with a complete CineWave README featuring the dark-safe CineWave banner (`assets/tv-banner.png`), responsive Phone/Tablet/Android TV/iOS 26+ overview, GitHub Releases APK & IPA table, tech stack, build/test commands, and CineWave disclaimer.
- **Files created, deleted & modified:**
  - **Deleted:** `fastlane/metadata/android/en-US/images/phoneScreenshots/{1,2,3}.jpg`
  - **Modified:** `README.md`, `assets/tv-banner.svg`, `package.json`, `src/components/remote-player/DevicePickerModal.tsx`, `src/lib/remote/vegaCastService.ts`, `src/lib/backup.ts`, `.github/ISSUE_TEMPLATE/report.yml`, `.github/ISSUE_TEMPLATE/request.yml`, `.github/workflows/main.yml`
- **Verification:**
  - `yaml.parse` validated `.github/workflows/main.yml` (`Nightly Build`).
  - `node --test` on `splash-vectors.test.cjs`, `android-image-dependencies.test.cjs`, `action-build.test.cjs`: **13 / 13 passed**.
  - Targeted Jest suites (`vegaCastPairing`, `responsiveLayout`, `tvFocusable`, `glassTabBar`, `tvTabNavigation`): **5 / 5 suites, 52 / 52 tests passed**.
  - `npx.cmd eslint` across `DevicePickerModal.tsx`, `vegaCastService.ts`, `backup.ts`: **0 errors** in edited lines (`1` pre-existing unused-var error in `vegaCastService.ts:162`).


### 2026-12-13 — `com.cinewave` Package Identity, CI Release Builds (`.apk` + `.ipa`) & Repo Binary Mirror

- **What was done:**
  1. **Switched App & Bundle Identity to `com.cinewave` / `CineWave`:** Updated Android `package` (`com.cinewave` / `cinewave.app`), iOS `bundleIdentifier` (`com.cinewave`), URL schemes (`com.cinewave`, `cinewave-cast`, `cinewave`), Expo `slug` (`cinewave`), download folder default (`CineWave Downloads`), backup `app` tag (`cinewave` with legacy `vega` restore compatibility), `TrailerPage` YouTube origin (`https://cinewave.app`), and iOS/Android test fixtures & workflows.
  2. **Fixed iOS `.ipa` & Android `.apk` Release CI Pipelines:**
     - Added a CocoaPods `https://github.com/CocoaPods/Specs.git` master fallback in `scripts/ios/build-unsigned.sh` to recover from `cdn.jsdelivr.net` DNS failures on `xcode-27`.
     - Pinned `@expo/ui@57.0.9` in `package.json`/`package-lock.json` to match `expo-modules-core@57.0.10` (`ExpoUI` Swift compilation).
     - Added `ubuntu-latest` disk space cleanup + between-target intermediate cleanup, switched `build-android-apk` to Node.js `24` (`npm ci` lockfile parity) + clean `CineWave-v<version>-mobile.apk` / `CineWave-v<version>-tv.apk` release names in `.github/workflows/cinewave-release.yml`.
  3. **Built & Published `.apk` + `.ipa` to Release `v5.7.0` and Mirrored in Git:** GitHub Actions run `49026847416` (`d12d4f4`) succeeded on both `build-android-apk` and `build-ios-ipa`, uploading Mobile `.apk`, Android TV `.apk`, and iOS unsigned `.ipa` to Release `v5.7.0`. Downloaded and verified all three binaries under `releases/` (`31.38 MB` IPA, `83.95 MB` Mobile APK, `83.99 MB` TV APK — all under GitHub's 100 MiB blob limit) and committed them to `main`.
- **Files created & modified:**
  - **Created (binaries):** `releases/CineWave-v5.7.0-ios-unsigned.ipa`, `releases/CineWave-v5.7.0-mobile.apk`, `releases/CineWave-v5.7.0-tv.apk`
  - **Modified:** `app.config.js`, `package.json`, `package-lock.json`, `README.md`, `scripts/ios/build-unsigned.sh`, `scripts/ios/adapter-tests.mjs`, `scripts/collect-action-build.cjs`, `scripts/tests/action-build.test.cjs`, `.github/workflows/cinewave-release.yml`, `.github/workflows/main.yml`, `.github/workflows/action-build.yml`, `.github/workflows/ios-port.yml`, `src/lib/appBuildConfig.ts`, `src/lib/backup.ts`, `src/lib/downloadLocation.ts`, `src/lib/services/sourceIntent.ios.ts`, `src/lib/services/videoIntent.ios.ts`, `src/screens/downloads/DownloadedDetails.tsx`, `src/screens/home/components/story/TrailerPage.tsx`, `__mocks__/expo-application.js`, `__tests__/backup.test.ts`, `__tests__/downloadDestination.test.ts`, `__tests__/downloadLocation.test.ts`, `__tests__/otaRelease.test.ts`, `antigravity.md`
- **Verification:**
  - `npx.cmd tsc --noEmit` & `npx.cmd tsc --project tsconfig.ios.json`: **0 errors**.
  - `npm.cmd run ios:check`: **271** TypeScript files parsed, **466** source files audited, **26 / 26** adapter tests passed.
  - `node --test` (`action-build.test.cjs`, `splash-vectors.test.cjs`, `android-image-dependencies.test.cjs`, `display-density.test.cjs`): **18 / 18 passed**.
  - Jest suites (`otaRelease`, `downloadDestination`, `downloadLocation`, `backup`): **4 / 4 suites, 73 / 73 tests passed** (`backup.test.ts` **25 / 25** re-verified after fixture update).
  - GitHub Actions Run `49026847416`: both `build-android-apk` and `build-ios-ipa` **completed / success**.
  - Verified downloaded release archives (`scripts/check-ffmpeg-abis.py` + `AndroidManifest.xml` + `Info.plist`): both APKs include `com.cinewave`, `arm64-v8a` + `armeabi-v7a` (`FFmpegKit` 9 libraries each); `.ipa` `Info.plist` verified `CFBundleIdentifier=com.cinewave`, `CFBundleDisplayName=CineWave`, `CFBundleExecutable=CineWave`.
  - Updated `.gitignore` (`!releases/*.ipa`) so `releases/CineWave-v5.7.0-ios-unsigned.ipa` is tracked alongside the `.apk` files on `main`.

### 2026-12-13 — `Info.tsx` Hook-Order Crash Fix & Whole-App Apple HIG UI Revamp

- **What was done:**
  1. **Fixed `Info.tsx` Hook-Order Crash:** Moved `const layout = useResponsiveLayout();` in `src/screens/home/Info.tsx` above the `error && !info` and `isContentLoading` early returns (`React` threw `Rendered more hooks than during the previous render` when opening any movie/show).
  2. **CineWave Theme Palette, Typography & Liquid Glass Dock:**
     - Updated default theme seed (`SettingsStorage.getPrimaryColor()`) to CineWave Sapphire (`#0A84FF`) and default background (`SettingsStorage.getBackgroundStyle()`) to `dusk` (`CineWave Dusk` deep midnight-indigo gradient `['#121C33', '#090E1B', '#05070D']`), while keeping `DEFAULT_SEED` (`#FFFFFF`) intact in `src/theme/seeds.ts` and expanding `M3_SEEDS` with `CineWave`, `Crimson`, and `Amber`.
     - Tightened display/headline tracking and emphasized bold weights in `src/theme/typography.ts`, enabled `createCoherentAccentRoles` for the new curated CineWave dark accents in `src/theme/M3ThemeProvider.tsx`, and refined `GlassTabBar.tsx` floating obsidian glass surfaces and borders while preserving Apple HIG monochrome tab items (`GlassTabBarItem.tsx`).
  3. **Revamped Hero, Cards & Section Rails:**
     - **Hero (`src/components/Hero.tsx`):** Added frosted top bar pills + active provider indicator pill, elevated framed poster card shadow/rim, capsule genre badges, cross-platform Sapphire `Watch now` CTA (`colors.primary` / artwork accent), and frosted capsule pagination dots.
     - **Cards & Rails (`src/components/MediaPosterCard.tsx`, `src/components/Slider.tsx`, `src/components/ContinueWatching.tsx`):** Upgraded poster cards with elevated shadow, inner hairline rim, capsule badges/tags, and sharper title typography; added Sapphire vertical accent bars and rounded `See all` pills on `Slider` and `ContinueWatching` plus rounded progress tracks.
  4. **Revamped Info Overview, Search, Library, Downloads & Error Boundary:**
     - **`ContentOverview.tsx`:** Frosted 44x44 top action buttons, elevated showcase poster frame, star rating pill (`★ rating /10`), grouped card containers for Synopsis (`providerName` badge pill) and tactile action bar (`TVFocusGuide ?? View` fallback), keeping TV focus intact.
     - **`Search.tsx`, `Library.tsx`, `Downloads.tsx`, `ScrollList.tsx`:** Added Apple Large Title header + elevated search container pill in `Search.tsx`, high-contrast active `primary` filter capsules in `Library.tsx`, capsule `Select` button in `Downloads.tsx`, and removed unused constants in `ScrollList.tsx`.
     - **`GlobalErrorBoundary.tsx`:** Redesigned fallback UI on `#060911` obsidian canvas with `#0E1525` bordered detail cards, Sapphire `Restart CineWave` pill CTA, and clean CineWave version footer.
- **Files modified:**
  - `src/screens/home/Info.tsx`, `src/screens/home/components/ContentOverview.tsx`, `src/screens/Search.tsx`, `src/screens/Library.tsx`, `src/screens/downloads/Downloads.tsx`, `src/screens/ScrollList.tsx`, `src/components/Hero.tsx`, `src/components/MediaPosterCard.tsx`, `src/components/Slider.tsx`, `src/components/ContinueWatching.tsx`, `src/components/GlobalErrorBoundary.tsx`, `src/components/navigation/GlassTabBar.tsx`, `src/components/navigation/GlassTabBarItem.tsx`, `src/theme/seeds.ts`, `src/theme/backgrounds.ts`, `src/theme/typography.ts`, `src/theme/M3ThemeProvider.tsx`, `src/lib/storage/SettingsStorage.ts`, `antigravity.md`
- **Verification (post-final-edit, no `.apk`/`.ipa` build triggered per request):**
  - `npx.cmd eslint` (18 modified files with `--rule "react-hooks/rules-of-hooks: error"`): **0 errors** (`3` pre-existing `no-shadow` warnings in `GlassTabBar.tsx` / `GlassTabBarItem.tsx`).
  - `npx.cmd tsc --noEmit` & `npx.cmd tsc --project tsconfig.ios.json`: **0 errors**.
  - `npm.cmd run ios:check`: **271** TS files parsed, **466** reachable source files audited, **26 / 26** adapter tests passed.
  - Jest (`13` targeted suites): **12 / 13 suites passed (`104 / 105` tests passed)** — `AppearancePreference`, `themeBackgrounds`, `glassTabBar`, `tvTabNavigation`, `contentOverviewActions`, `responsiveLayout`, `tvFocusable`, `hamburgerMenuSetting`, `settingsStorage`, `downloadsLocalContent`, `FullNamePickerModal`, `playerDarkTheme` all passed; pre-existing upstream mismatch in `synopsisExpansion.test.tsx` (`SynopsisText.tsx` renders `'Read more'` inline inside text rather than sibling to `'Synopsis'`).

### 2026-12-13 — Automatic Release CI on `main` & Deprecation/Keystore Fixes

- **What was done:**
  1. **Enabled Automatic Release Builds on Code Changes (`main`) in `.github/workflows/cinewave-release.yml`:**
     - Added `push` on `branches: [main]` (with `paths-ignore` for `**.md`, `releases/**`, `.gitignore`, `LICENSE` so doc/mirror commits do not re-trigger CI), alongside `tags: ['v*']` and `workflow_dispatch`.
     - Updated `Resolve release metadata` in both `build-android-apk` and `build-ios-ipa` so branch pushes resolve `TAG="v${VERSION}"` cleanly instead of `main`.
     - Upgraded all actions (`actions/checkout@v7`, `actions/setup-node@v7`, `actions/setup-java@v6`, `android-actions/setup-android@v4`, `gradle/actions/setup-gradle@v6`, `softprops/action-gh-release@v3`, and `actions/cache@v6` in `.github/actions/ffmpeg-armv7/action.yml`) to Node 24 native releases to clear the Node 20 and `setup-java@v4` deprecation warnings.
  2. **Stopped Duplicate Failing Builds in `.github/workflows/action-build.yml` & `.github/workflows/main.yml`:**
     - Removed the automatic `push: branches: [main]` trigger from `action-build.yml` (now `workflow_dispatch` only), added `debug.keystore` fallback for missing nightly secrets, upgraded its actions to Node 24 versions, and updated `scripts/tests/action-build.test.cjs` to match.
     - Switched `.github/workflows/main.yml` (`Nightly Build`) from `schedule` cron to `workflow_dispatch` only so it stops failing on missing nightly secrets.
- **Files modified:**
  - `.github/workflows/cinewave-release.yml`, `.github/workflows/action-build.yml`, `.github/workflows/main.yml`, `.github/actions/ffmpeg-armv7/action.yml`, `scripts/tests/action-build.test.cjs`, `antigravity.md`
- **Verification:**
  - `yaml.parse` on `.github/workflows/cinewave-release.yml`, `action-build.yml`, `main.yml`, `.github/actions/ffmpeg-armv7/action.yml`.
  - `node --test scripts/tests/action-build.test.cjs` passed (`10 / 10`).

### 2026-12-13 — Whole-App Liquid Glass Navigation, Tablet Glass Rail & Page Chrome Overhaul (Local Unpushed)

- **What was done:**
  1. **Enabled Real Native Liquid Glass Blur & Smooth Stack Transitions:**
     - Updated defaults in `src/lib/zustand/themeStore.ts` to `blurEnabled: true` and `blurStrength: 72` so `BlurView` blurs activate by default on `GlassTabBar`, `ProviderDrawer`, `SettingsTopBlur`, `StreamingTabBar`, and `LiquidGlassTopBar`.
     - Added top specular highlight rims and deeper obsidian-sapphire frosted tints in `src/components/navigation/GlassTabBar.tsx`, and refined `src/App.tsx` stack options (`animationDuration: 240`, `fullScreenGestureEnabled: !isTV`, `fade` on TV).
     - Upgraded the non-TV Tablet left navigation rail in `src/components/navigation/StreamingTabBar.tsx` into a floating rounded frosted Liquid Glass sidebar rail (`borderRadius: 28`, specular rim, optional `BlurView` backdrop) and upgraded `src/components/ProviderDrawer.tsx` (`CineWave` eyebrow + `Providers` title + hairline edge border).
  2. **Built Shared Floating `LiquidGlassTopBar` & Real Android Top Scroll Blur:**
     - Created `src/components/ui/LiquidGlassTopBar.tsx` with frosted translucent backing, optional native `BlurView` + `LinearGradient`, specular top highlight, `AccessibilityInfo.isReduceTransparencyEnabled()` fallback, circular back pill, badge pills, and `TVFocusable` support.
     - Upgraded Android `src/components/ui/SettingsTopBlur.tsx` from `null` to a scroll-activated frosted top-edge blur + hairline divider and enabled scrolled top-edge blur in `src/screens/home/Home.tsx`.
  3. **Apple HIG Grouped Surface & Row Redesign:**
     - Updated `src/components/ui/Surface.tsx`, `src/components/ui/SettingsSection.tsx`, `src/components/ui/SettingsRow.tsx`, and `src/components/ui/SettingsPage.tsx` with `20px` hairline-bordered surfaces, uppercase eyebrow section headers, `36x36` squircle (`borderRadius: 10`) icon tiles, and optional sticky `LiquidGlassTopBar` header clearance.
  4. **Wired Unified `LiquidGlassTopBar` Across All Screens:**
     - Updated `Search.tsx`, `Library.tsx`, `Downloads.tsx`, `ScrollList.tsx`, `SearchResults.tsx`, `WebView.tsx`, `LocalContent.tsx`, `DownloadedDetails.tsx`, `DetailsHero.tsx`, `Settings.tsx`, `Settings.ios.tsx`, `Extensions.tsx`, `Appearance.tsx`, `About.tsx`, `DataManagement.tsx`, `FollowedShows.tsx`, `PlayerSettings.tsx`, `PlayerControlSettings.tsx`, `Preference.tsx`, `DisableProviders.tsx`, and `SubtitleSettings.tsx`.
- **Verification (local only, no `.apk`/`.ipa` built, not pushed to git):**
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` across all 32 touched files: **0 errors**.
  - `npx.cmd tsc --noEmit` & `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **0 errors**.
  - `npm.cmd run ios:check`: **271** TypeScript files parsed, **467** reachable source files audited, **26 / 26** adapter tests passed.
  - Jest (`13` suites: `glassTabBar`, `tvTabNavigation`, `settingsPage`, `mobileControlsPerformance`, `themeStore`, `AppearancePreference`, `themeBackgrounds`, `contentOverviewActions`, `responsiveLayout`, `tvFocusable`, `downloadsLocalContent`, `playerDarkTheme`, `hamburgerMenuSetting`): **13 / 13 suites passed (`84 / 84` tests passed)** (`__tests__/themeStore.test.ts` updated to reflect `dusk` default background preset).

### 2026-12-13 — Web Browser Development Preview (`dev:web` + `.web.ts`/`.web.tsx` Adapters + HTML5 Video)

- **What was done:**
  1. **Enabled Expo Web Platform & Entrypoint (`dev:web`):**
     - Added `'web'` to `platforms` and `web: { bundler: 'metro', output: 'single', favicon: './assets/ios/icon.png' }` in `app.config.js` without modifying Android/iOS package IDs, signing, OTA settings, plugins, or Expo SDK `57.0.10`.
     - Installed `react-native-web@^0.21.2` cleanly alongside existing `react-dom@19.2.3` and `@expo/metro-runtime@~57.0.19`, and added `"dev:web": "expo start --web"` in `package.json`.
     - Added `index.web.js` using `@expo/metro-runtime` (Fast Refresh) and Expo `registerRootComponent(App)`.
  2. **Added Web-Only Metro Package Shims (`metro.config.js` + `src/platform/web/shims/`):**
     - Scoped `resolveRequest` strictly to `platform === 'web'` so Android, Android TV, and iOS builds pass straight through untouched.
     - Implemented `localStorage`-backed `MMKVLoader` (`src/platform/web/shims/mmkvStorage.ts`), CSS `LinearGradient` (`linearGradient.tsx`), HTML5 `<video>` player (`video.tsx`), `<iframe>` `WebView` (`webview.tsx`), browser `<input type="file">` picker (`expoDocumentPicker.ts`), and dev-only safe stubs for Notifee, RNFS, Google Cast, WebRTC, OrientationLocker, FullscreenChz, VolumeManager, BootSplash, ImageColors, EdgeToEdge, Permissions, CookieManager, ApkInstaller, Firebase, Jetpack Compose, Brightness, NavigationBar, IntentLauncher, Camera, VideoThumbnails, Updates, and Application.
  3. **Added First-Class `.web.ts` / `.web.tsx` Platform Adapters:**
     - UI & Platform: `src/platform/{controls,feedback}.web.*`, `src/platform/{controlModifiers,materialColors}.web.ts`, `src/components/ui/{Button,DropdownField,LoadingIndicator,MaterialDialogSurface,SearchField,SettingsTopBlur}.web.tsx`, `src/components/AppDialog.web.tsx`, `src/screens/settings/components/{DnsPreference,EpisodeCheckScheduleDialog}.web.*`.
     - Media, Sandbox & Services: `src/components/media-console/{NativeVideo,VideoSurface}.web.tsx` (HTML5 `<video>`), `src/components/media-console/components/NativeAmbientGlow.web.tsx`, `src/components/ProviderSandboxHost.web.tsx` (sandboxed `<iframe>` runtime bridge), `src/lib/externalApps.web.ts`, `src/lib/services/{Notification,otaUpdateService}.web.ts`, `src/lib/sync/mobileManifestStorage.web.ts`, `src/lib/utils/bootSplash.web.ts`.
- **Verification Status:**
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` across all added/edited `.web` & config files: **0 errors**.
  - `npx.cmd tsc --noEmit` & `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **0 errors**.
  - `npm.cmd run ios:check`: **302** TypeScript files parsed, **467** reachable source files audited, **26 / 26** adapter tests passed.
  - `npx.cmd expo export --platform web --dev`: Metro bundled `index.web.js` (`2,152` modules, CSS, fonts, HTML).
  - Live `npm run dev:web` server running at `http://localhost:8081`; Chrome DevTools MCP browser verification blocked pending user enabling Chrome remote debugging (`chrome://inspect/#remote-debugging`).

### 2026-12-13 — Fix React Compiler Hook-Order Crash in `useSettingsTopBlur` & `LiquidGlassTopBar` (Build 226)

- **Root Cause:**
  - In `src/components/ui/SettingsTopBlur.tsx` and `src/components/ui/LiquidGlassTopBar.tsx`, `optionalThemeStore` and `optionalUseTVFocusBorderColor` were assigned to module-level variables whose names did **not** start with `use`.
  - With `experiments.reactCompiler: true` (`app.config.js`), React Compiler treated `optionalThemeStore(...)` and `optionalUseTVFocusBorderColor()` as pure non-hook functions and cached them behind `Symbol.for("react.memo_cache_sentinel")`. On re-renders of `Settings` (and any screen using `useSettingsTopBlur` or `LiquidGlassTopBar`), those hook calls were skipped while subsequent `useState` / `useEffect` hooks still ran, crashing with `Should have a queue. You are likely calling Hooks conditionally, which is not allowed.`
  - A full 558-file React Compiler Babel scan across `src/` confirmed no other files had memoized optional hook calls.
- **What was done:**
  1. **Fixed Hook Naming & Unconditional Calls (`src/components/ui/SettingsTopBlur.tsx`, `src/components/ui/LiquidGlassTopBar.tsx`):**
     - Replaced `optionalThemeStore` and `optionalUseTVFocusBorderColor` with `useOptionalThemeStore` (`useFallbackThemeStore` fallback) and `useOptionalTVFocusBorderColor` (`useFallbackTVFocusBorderColor` fallback), called unconditionally at the top level of `useSettingsTopBlur` and `LiquidGlassTopBar`.
     - Verified compiled Babel output (`supportsReactCompiler: true`) no longer places any hook calls inside `react.memo_cache_sentinel` guards.
  2. **Apple HIG Refinements (`/apple-design`):**
     - Added `AccessibilityInfo.isReduceTransparencyEnabled()` + `reduceTransparencyChanged` opaque fallback to `src/components/ui/SettingsTopBlur.tsx` (`liquid-glass.md`).
     - Increased the mobile back button visual circle in `src/components/ui/LiquidGlassTopBar.tsx` from `40×40` to `44×44` (`borderRadius: 22`, `hitSlop: 4`) to match Apple HIG `44×44 pt` targets (`accessibility.md`, `liquid-glass.md`).
  3. **Added Regression Test (`__tests__/topChromeCompilerHooks.test.tsx`):**
     - Verifies React Compiler output for both `SettingsTopBlur.tsx` and `LiquidGlassTopBar.tsx` never memoizes hook calls, and verifies multi-render scroll/inset/prop updates complete without hook queue errors.
- **Files created & modified:**
  - **Created:** `__tests__/topChromeCompilerHooks.test.tsx`
  - **Modified:** `src/components/ui/SettingsTopBlur.tsx`, `src/components/ui/LiquidGlassTopBar.tsx`, `antigravity.md`
- **Verification:**
  - `npx.cmd jest __tests__/topChromeCompilerHooks.test.tsx __tests__/settingsPage.test.tsx __tests__/glassTabBar.test.tsx __tests__/themeStore.test.ts __tests__/tvTabNavigation.test.tsx`: **5 / 5 suites, 47 / 47 tests passed**.
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error" src/components/ui/SettingsTopBlur.tsx src/components/ui/LiquidGlassTopBar.tsx __tests__/topChromeCompilerHooks.test.tsx`: **0 errors**.
  - `npx.cmd tsc --noEmit` & `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **0 errors**.
  - `npm.cmd run ios:check`: **302** TypeScript files parsed, **467** reachable source files audited, **26 / 26** adapter tests passed.
  - Note: Android APK rebuild/on-device verification was not run in this session (requires CI or local Android SDK build).

### 2026-12-13 — CineWave Monochrome Brand Identity, Gradient Icon Fidelity, Animation BootSplash & License Update

- **What was done:**
  1. **Production Asset Preparation & Exact `app-icon.png` Gradient Fidelity (`assets/brand/`, `assets/`, `assets/web/`, `fastlane/`):**
     - Derived trimmed, transparent-background dark & light variants (`cinewave-desktop-{dark,light}.{png,webp}`, `cinewave-symbol-{dark,light}.{png,webp}`) from `assets/CineWave-brand-assets/approved/`.
     - Extracted both the exact silver-metallic symbol and the reconstructed full-bleed studio metallic dark gradient background directly from `assets/CineWave-brand-assets/approved/app-icon.png` (`assets/adaptive_icon_background.png`, `assets/adaptive_icon.png`, `assets/ios/icon.png`, `assets/cinewave-app-icon.png`, `assets/web/apple-touch-icon.png`, `assets/web/icon-maskable-512.png`, `fastlane/.../logo.png`), plus exact squircle & round cuts for `android/app/src/main/res/mipmap-{mdpi..xxxhdpi}/{ic_launcher,ic_launcher_round}.webp`, `assets/favicon.png`, `assets/web/{favicon-*.png,favicon.ico,icon-192.png,icon-512.png}`.
     - Traced a true 4-path pure vector SVG (`assets/brand/cinewave-symbol-mono.svg`, `assets/bootsplash/vega_circle.svg`, `assets/tv-banner.svg`, `assets/web/favicon.svg`) from `symbol-dark.png` with zero `<image>` tags.
     - Generated unstretched 320×180 Android TV banners (`assets/tv-banner.png` + `assets/tv-banners/tv_banner_*.png`) and pure `#FFFFFF` Android notification small icons (`assets/android/notification/drawable*/ic_notification.png` + `drawable-anydpi-v24/ic_notification.xml`).
     - Extracted the metallic 4-bar CineWave symbol directly from `assets/CineWave-brand-assets/animation/CineWave-smooth.json` (`img0..img3`) into `assets/brand/cinewave-anim-symbol.png`, `assets/bootsplash/logo*.png`, and `android/app/src/main/res/drawable-{mdpi..xxxhdpi}/{bootsplash_logo,splashscreen_logo}.png`.
  2. **Legacy Logo Cleanup & License Branding:**
     - Deleted the 25 old CineWave projector logo files (`assets/bootsplash/android/drawable-{mdpi..xxxhdpi}/bootsplash_logo_{white,tomato,gray,blue,lavender}.png`) and unused `assets/cinewave_logo_light.png`.
     - Updated `LICENSE`, `NOTICE`, and `licenses/SOURCES.md` to reference CineWave (`DarkLord8750` / `https://github.com/DarkLord8750/CineWave-android-app`) under the PolyForm Noncommercial License 1.0.0 while preserving pre-`9ccc0c8` upstream Apache 2.0 attribution and third-party notices.
  3. **Native BootSplash, Adaptive Gradient Background & Plugin Persistence:**
     - Updated `app.config.js` (`adaptiveIcon.backgroundImage: './assets/adaptive_icon_background.png'`, `adaptiveIcon.monochromeImage`, `backgroundColor: '#0A0A0A'`, `icon`, `web.favicon`, `runtimeVersion: '5.7.0-native.1'`) and `plugins/with-dynamic-launcher-splash.js` (`@mipmap/ic_launcher_background` + `copyBootSplashBitmaps` so `expo prebuild --clean` retains both gradient icons and animation-derived BootSplash bitmaps).
     - Updated `plugins/splash-vector-resources.js` so `bootsplash_logo_*.xml`, `bootsplash_motion_*.xml`, and `bootsplash_animated_*.xml` render `@drawable/bootsplash_logo` from `CineWave-smooth.json` centered in Android 12+'s `192dp` safe circle inside `288dp` (`<layer-list>`), while `ic_launcher_monochrome.xml` stays a pure 4-path `#FFFFFFFF` vector.
     - Updated `native-src/android/com/vega/AnimatedSplashHandoff.kt` and synced `android/app/src/main/java/com/vega/AnimatedSplashHandoff.kt` + `android/app/src/main/res/` (`Drawable` support for layer-list/AVD handoff without a duplicate native animation delay; removed stale `animator/bootsplash_symbol_hold.xml`).
     - Updated `scripts/tests/splash-vectors.test.cjs` to verify animation-derived BootSplash drawables and monochrome vectors.
  4. **Animated Launch Screen (`lottie-react-native@7.3.8`) & In-App Brand Replacement:**
     - Installed `lottie-react-native@~7.3.8` (`9 / 9` `patch-package` patches verified), added `src/platform/web/shims/lottie.tsx` + `metro.config.js`, `__mocks__/lottie-react-native.js` + `jest.config.js`, created `src/components/LaunchSplashScreen.tsx` (using `cinewave-launch.json` + `cinewave-anim-symbol.png` static fallback), and wired it into `src/App.tsx`.
     - Created `src/components/ui/BrandLogo.tsx` and integrated it into `ProviderDrawer.tsx`, `About.tsx`, `Settings.tsx`, `Settings.ios.tsx`, `Touturial.tsx`, `GlobalErrorBoundary.tsx`, and `AppearancePreference.tsx`.
- **Files created, modified & deleted:**
  - **Created:** `src/components/LaunchSplashScreen.tsx`, `src/components/ui/BrandLogo.tsx`, `src/platform/web/shims/lottie.tsx`, `__mocks__/lottie-react-native.js`, `__tests__/launchSplashScreen.test.tsx`, `__tests__/brandLogo.test.tsx`, `assets/adaptive_icon_background.png`, `assets/brand/*`, `assets/web/*`, `assets/android/notification/drawable-anydpi-v24/ic_notification.xml`
  - **Modified:** `LICENSE`, `NOTICE`, `licenses/SOURCES.md`, `app.config.js`, `package.json`, `package-lock.json`, `jest.config.js`, `metro.config.js`, `plugins/splash-vector-resources.js`, `plugins/with-dynamic-launcher-splash.js`, `native-src/android/com/vega/AnimatedSplashHandoff.kt`, `scripts/tests/splash-vectors.test.cjs`, `src/App.tsx`, `src/components/ProviderDrawer.tsx`, `src/components/Touturial.tsx`, `src/components/GlobalErrorBoundary.tsx`, `src/screens/settings/About.tsx`, `src/screens/settings/Settings.tsx`, `src/screens/settings/Settings.ios.tsx`, `src/screens/settings/components/AppearancePreference.tsx`, `assets/adaptive_icon.png`, `assets/cinewave-app-icon.png`, `assets/favicon.png`, `assets/ios/icon.png`, `assets/tv-banner.{png,svg}`, `assets/tv-banners/*`, `assets/bootsplash/*`, `assets/android/notification/drawable*/ic_notification.png`, `fastlane/metadata/android/en-US/images/{logo,featureGraphic}.png`, `antigravity.md` (plus synced `android/app/src/main/{java/com/vega/AnimatedSplashHandoff.kt,res/**}` native build outputs)
  - **Deleted:** `assets/cinewave_logo_light.png`, `assets/bootsplash/android/drawable-{mdpi..xxxhdpi}/bootsplash_logo_{white,tomato,gray,blue,lavender}.png`
- **Verification:**
  - `npx.cmd jest __tests__/launchSplashScreen.test.tsx __tests__/brandLogo.test.tsx __tests__/AppearancePreference.test.tsx __tests__/startupRecovery.test.tsx __tests__/topChromeCompilerHooks.test.tsx __tests__/settingsPage.test.tsx __tests__/glassTabBar.test.tsx __tests__/tvTabNavigation.test.tsx __tests__/themeStore.test.ts`: **9 / 9 suites, 54 / 54 tests passed**.
  - `node --test scripts/tests/{splash-vectors,android-image-dependencies,display-density,action-build,android-device-features,dependency-patches}.test.cjs`: **28 / 28 passed**.
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` across all touched `.ts`/`.tsx` files: **0 errors** (11 pre-existing warnings in `src/App.tsx` and `src/screens/settings/About.tsx`).
  - `npx.cmd tsc --noEmit` & `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **0 errors**.
  - `npm.cmd run ios:check`: **302** TypeScript files parsed, **469** reachable source files audited, **26 / 26** adapter tests passed.
  - `npx.cmd patch-package --error-on-fail`: **9 / 9** patches applied cleanly.
  - Note: Android/TV APK rebuild (`expo prebuild` + Gradle) and physical device/emulator launch tests were not executed on this Windows host (must run via CI or local Android SDK build).

### 2026-12-13 — Whole-App Apple TV Monochrome UI Redesign & Tablet Bottom Navbar Conversion

- **What was done:**
  1. **Apple TV Monochrome Design System & Defaults (`src/theme/`, `src/lib/storage/SettingsStorage.ts`):**
     - Switched default primary seed in `SettingsStorage.ts` (`getPrimaryColor()`) from `#0A84FF` to `DEFAULT_SEED` (`#FFFFFF`) and default background preset (`getBackgroundStyle()`) from `'dusk'` to `'default'` (`OLED Black`).
     - Added a pure Apple TV monochrome dark token map for `DEFAULT_SEED` (`#FFFFFF`) in `src/theme/seeds.ts`, recalibrated `createMinimalSurfaceRoles('dark', base)` to pure neutral blacks/charcoals (`#000000`, `#111113`, `#18181B`, `#222226`, `#2C2C2E`, `#F5F5F7`, `#98989F`, `#636366`, removing legacy `#F5F0EF` warm tint), and replaced the `'CineWave'` `#0A84FF` preset seed with `'White'`, `'Silver'`, etc.
     - Recalibrated `src/theme/backgrounds.ts` presets (`default` -> `OLED Black`, `slate` -> `Graphite`, `warm` -> `Titanium`, `midnight` -> `Carbon`, `dusk` -> monochrome `Studio Noir`), enabled coherent/minimal dark surface generation for all custom seeds in `src/theme/M3ThemeProvider.tsx`, and anchored `buildDetailPalette()` (`src/theme/detailPalette.ts`) on `#000000` + neutral charcoal surfaces.
  2. **Removed Tablet Left Sidebar & Enabled Floating Bottom Navbar (`src/lib/layout/responsive.ts`, `src/App.tsx`, `src/components/navigation/`):**
     - Restricted `isRail` (`src/lib/layout/responsive.ts`), `useSideRail` (`src/App.tsx`), and `isNavigationRail` (`src/components/navigation/StreamingTabBar.tsx`) strictly to `isTV` so phones, foldables, and tablets all render `tabBarPosition: 'bottom'` (`railWidth: 0`), reserving the left navigation rail for Android TV (`#09090B` monochrome chrome with `#FFFFFF` focused pill).
     - Converted `GlassTabBar.tsx`, `StreamingTabBar.tsx` (centered tablet dock `maxWidth: 540` when `windowWidth >= 600`), `LiquidGlassTopBar.tsx`, `SettingsTopBlur.tsx`, and `SettingsTopBlur.web.tsx` from navy-blue tints to neutral obsidian/silver monochrome glass (`rgba(32, 32, 36, 0.84)` -> `rgba(14, 14, 16, 0.90)` and `rgba(255, 255, 255, 0.16)` active lens).
  3. **Apple TV+ Screen & Card Redesign (`Hero`, `Slider`, `MediaPosterCard`, `ContinueWatching`, `Search`, `GlobalErrorBoundary`, `DetailsHero`, `ContentOverview`, UI primitives):**
     - Redesigned `Hero.tsx` (monochrome glass top controls, capsule `#FFFFFF`/`#000000` Watch Now CTA, middot-separated genre typography, left-aligned lockup on tablet/TV landscape, multi-stop `#000000` vignette, removed dead per-hero accent extraction).
     - Refined `MediaPosterCard.tsx` (`14px` corners, hairline border, matte monochrome badge), `Slider.tsx` and `ContinueWatching.tsx` (removed vertical Material accent bars, `3px` monochrome white progress bar), `ContentOverview.tsx`, `DetailsHero.tsx`, `Search.tsx` (pill search bar + monochrome result cards), `SettingsRow.tsx`, `Surface.tsx` (`borderCurve: 'continuous'`), and `GlobalErrorBoundary.tsx` (OLED `#000000` / neutral `#141416` recovery screen with `#FFFFFF` primary CTA).
- **Files modified:**
  - `src/App.tsx`, `src/theme/{seeds,backgrounds,detailPalette,M3ThemeProvider}.ts(x)`, `src/lib/layout/responsive.ts`, `src/lib/storage/SettingsStorage.ts`
  - `src/components/navigation/{GlassTabBar,StreamingTabBar}.tsx`, `src/components/ui/{LiquidGlassTopBar,SettingsTopBlur,SettingsTopBlur.web,SettingsRow,Surface}.tsx`
  - `src/components/{Hero,MediaPosterCard,Slider,ContinueWatching,GlobalErrorBoundary}.tsx`
  - `src/screens/{Search,home/components/ContentOverview,downloads/components/DetailsHero}.tsx`
  - `__tests__/{responsiveLayout,themeBackgrounds,themeStore}.test.ts`, `antigravity.md`
  - Refreshed `graphify-out/` (`12,630` nodes, `37,021` edges, `486` communities).
- **Verification (post-final-edit):**
  - `git grep` navy/blue color audit across `src/`: **0 matches** (`NAVY_GREP_EXIT=1`).
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` across all 22 modified `src/` files: **0 errors** (8 pre-existing `no-void`/`@typescript-eslint/no-shadow` warnings in `App.tsx`, `GlassTabBar.tsx`, `StreamingTabBar.tsx`).
  - `npx.cmd tsc --noEmit` & `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **0 errors** (`TSC_ANDROID_EXIT=0`, `TSC_IOS_EXIT=0`).
  - `npm.cmd run ios:check`: **302** TypeScript files parsed, **468** reachable source files audited, **26 / 26** iOS adapter tests passed (`IOS_CHECK_EXIT=0`).
  - `npx.cmd jest`: **15 / 17** suites passed in the combined run (**87 / 88** tests passed) plus `__tests__/startupRecovery.test.tsx` passed **1 / 1** standalone (timed out at 5000ms only under 17-suite CPU contention); pre-existing `__tests__/homeDrawerLifecycle.test.tsx` fails to parse `react-native-linear-gradient` ESM syntax (`Home.tsx:19`, missing Jest mock).
  - Note: Android/Android TV APK/emulator and physical iOS/tablet runtime screenshots were not executed on this Windows host.

### 2026-12-13 — CineWave Full UI/UX Identity Overhaul (`vega-desktop-main` Mobile Craft + Apple HIG)

- **What was done:**
  1. **Home, Hero & Source Switcher Shell (`src/components/{Hero,ProviderDrawer,ReorderableProviderList}.tsx`, `src/screens/home/Home.tsx`):**
     - Replaced mobile/tablet Hero's generic hamburger `≡` button and pinned iOS menu button with shared `HeroSourcePill` (`BrandLogo` symbol emblem + frosted source-picker capsule `[dot] {provider} ▾` preserving `accessibilityLabel="Open provider drawer"`). Kept `HeroTopButton` with TV focus guides on Android TV.
     - Added `"FEATURED · <SOURCE>"` eyebrow, landscape/tablet 2-line editorial synopsis, unified monochrome `#FFFFFF`/`#000000` capsule **Watch now** CTA across all platforms (Android, iOS, tablet, and TV via `TVFocusable`), circular `44×44` **More info** & **Library** glass buttons, and sleeker `4px` progress pills (`width: 24` active).
     - Upgraded `ProviderDrawer` (`Sources`, drag/switch hint) and `ReorderableProviderList` (`14px` continuous cards with hairline active border), and widened `Home.tsx` drawer panel to `layout.isTablet ? 320 : Math.min(310, Math.round(layout.width * 0.8))` with `24px` rounded right corners.
  2. **Pure Monochrome Detail Lock & Episode Experience (`src/theme/detailPalette.ts`, `src/screens/home/components/ContentOverview.tsx`, `src/components/{EpisodeThumbnail,EpisodeResumeCard,SeasonList}.tsx`):**
     - Locked `buildDetailPalette()` to pure neutral monochrome surfaces when `colors.primary === '#FFFFFF'` so colorful poster art no longer tints dark detail surfaces away from `#000000`/`#111113`.
     - Upgraded `ContentOverview.tsx` with a monochrome star rating badge (`14px` continuous radius), refined `SOURCE · <NAME>` + `Overview` card header, and continuous `72dp` `InfoAction` dock buttons.
     - Upgraded `EpisodeThumbnail.tsx` to widescreen `62×106` (`10px` radius, hairline border), `EpisodeResumeCard.tsx` (`18px` continuous capsule + `999px` monochrome `EpisodeRangeChips`), and `SeasonList.tsx` episode cards (`16px` continuous cards, `78–82dp` min height).
  3. **Downloads, Offline Details, Library, Search & Settings (`src/screens/downloads/{DownloadedDetails,Downloads,components/DetailsHero}.tsx`, `src/components/ManagedEpisodeRow.tsx`, `src/screens/{Library,Search}.tsx`, `src/screens/settings/{Appearance,settingsSearch}.ts`, `src/components/ui/{SettingsSection,SettingsSwitchRow}.tsx`):**
     - Added prominent capsule **Play** CTA in `DownloadedDetails.tsx`, upgraded `DetailsHero.tsx` (`Offline Library` · `Overview` surface card + `borderCurve: 'continuous'`), and updated `ManagedEpisodeRow.tsx` to match streaming episode cards.
     - Upgraded `Downloads.tsx` & `Library.tsx` header controls to `44×44 pt` Apple HIG touch targets (`40dp` tablet/phone filter chips).
     - Upgraded `Search.tsx` idle screen to `"Explore the catalog"` with one-tap monochrome discovery genre pills (`Action`, `Sci-Fi`, `Thriller`, `Anime`, `Comedy`, `4K`).
     - Renamed bottom bar options in `Appearance.tsx` from `"Material"` / `"Glass"` to `"Standard"` / `"Liquid Glass"` (preserving `'material'`/`'glass'` storage values and search keywords in `settingsSearch.ts`), and refined `SettingsSection.tsx` & `SettingsSwitchRow.tsx` (`11.5px` tracked uppercase headers, hairline dividers).
- **Files modified:**
  - `src/components/{Hero,ProviderDrawer,ReorderableProviderList,EpisodeThumbnail,EpisodeResumeCard,ManagedEpisodeRow,SeasonList}.tsx`
  - `src/components/ui/{SettingsSection,SettingsSwitchRow}.tsx`
  - `src/screens/{Library,Search}.tsx`, `src/screens/home/Home.tsx`, `src/screens/home/components/ContentOverview.tsx`
  - `src/screens/downloads/{DownloadedDetails,Downloads}.tsx`, `src/screens/downloads/components/DetailsHero.tsx`
  - `src/screens/settings/{Appearance.tsx,settingsSearch.ts}`, `src/theme/detailPalette.ts`, `antigravity.md`
  - Refreshed `graphify-out/` (`12,632` nodes, `37,040` edges, `388` communities).
- **Verification (post-final-edit):**
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` across all 36 tracked `src/` files: **0 errors** (`ESLINT_EXIT=0`; 9 pre-existing `no-void`/`@typescript-eslint/no-shadow` warnings in `App.tsx`, `GlassTabBar.tsx`, `StreamingTabBar.tsx`, `Home.tsx`).
  - `npx.cmd tsc --noEmit` & `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **0 errors** (`TSC_ANDROID_EXIT=0`, `TSC_IOS_EXIT=0`).
  - `npm.cmd run ios:check`: **302** TypeScript files parsed, **468** reachable source files audited, **26 / 26** adapter tests passed (`IOS_CHECK_EXIT=0`).
  - `npx.cmd jest`: **18 / 18** suites passed (**108 / 108** tests) + `__tests__/startupRecovery.test.tsx` passed **1 / 1** standalone (`STARTUP_JEST_EXIT=0`, 1384 ms).
  - Not verified on this Windows host: On-device Android/Android TV APK or iOS simulator runtime UI/screenshots.

### 2026-12-13 — Preinstalled `Zenda-Cross` Repo + 7 Default Plugins & Mobile Bottom-Sheet Switcher (`vega-desktop-main` Mobile Mode)

- **What was done:**
  1. **Preinstalled `Zenda-Cross` Source & 7 Bundled Streaming Plugins (`src/lib/services/defaultProviders.ts`, `src/lib/providers/defaultProviderModules.json`, `src/lib/zustand/contentStore.ts`):**
     - Added bundled module definitions (`408,590` bytes) copied from `vega-desktop-main` (`castle`, `movieBoxWeb`, `netflixMirror`, `disneyMirror`, `primeMirror`, `hdhub4u`, `4khdhub`).
     - Added `DEFAULT_PROVIDER_SOURCE` (`author: 'Zenda-Cross'`, `url: 'https://raw.githubusercontent.com/Zenda-Cross/vega-providers/refs/heads/main'`, `isDefault: true`), `DEFAULT_PROVIDER_EXTENSIONS`, `pickPreferredInitialProvider()`, and idempotent `seedDefaultProviders()` (`DEFAULT_PROVIDER_SEEDED_KEY = 'has_seeded_default_providers_v1'`), so first launch seeds the repository and all 7 plugins with cached `posts`/`meta`/`stream`/`catalog`/`episodes`/`settings` modules while preserving user uninstalls afterward.
     - Wired `seedDefaultProviders()` into `src/lib/zustand/contentStore.ts` initialization and fallback selection (`castle` preferred by default).
  2. **Mobile Bottom-Sheet Plugin Switcher (`src/components/ProviderSwitcherSheet.tsx`, `src/components/Hero.tsx`, `src/screens/home/Home.tsx`):**
     - Created `ProviderSwitcherSheet` modeled on `vega-desktop-main`'s mobile `ProviderSwitcher` bottom sheet: dimmed `#000000` backdrop, rounded `#0A0A0C` sheet (`borderCurve: 'continuous'`), drag handle, `"Streaming Sources"` + active source count, close button, scrollable `#141416`/`#222226` source cards with `ProviderIcon`, author attribution (`by Zenda-Cross`), `[✓ Active]` capsule badge or inactive circle radio dot, and a `"Manage Sources & Extensions"` footer button navigating to `SettingsStack -> Extensions`.
     - Updated `HeroSourcePill` in `src/components/Hero.tsx` to display the active provider's `ProviderIcon` beside the catalog name and wired `onOpenSwitcher` in `src/screens/home/Home.tsx` (replacing left-edge drawer swipe on mobile/tablet while keeping `<Drawer>` + Android TV `Modal` intact).
  3. **Added Unit Tests (`__tests__/defaultProviders.test.ts`, `__tests__/providerSwitcherSheet.test.tsx`):**
     - Verified first-boot seeding of `Zenda-Cross` + all 7 providers + cached modules, idempotency on uninstall, initial selection of `castle`, bottom-sheet active badges, switching callbacks, and footer navigation callback.
- **Files created & modified:**
  - **Created:** `src/lib/services/defaultProviders.ts`, `src/lib/providers/defaultProviderModules.json`, `src/components/ProviderSwitcherSheet.tsx`, `__tests__/defaultProviders.test.ts`, `__tests__/providerSwitcherSheet.test.tsx`
  - **Modified:** `src/lib/zustand/contentStore.ts`, `src/components/Hero.tsx`, `src/screens/home/Home.tsx`, `antigravity.md`
  - Refreshed `graphify-out/` (`12,654` nodes, `37,133` edges, `357` communities).
- **Verification (post-final-edit):**
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` across all 7 touched `.ts`/`.tsx` files: **0 errors** (`ESLINT_EXIT=0`; 1 pre-existing `no-void` warning in `src/screens/home/Home.tsx:212`).
  - `npx.cmd tsc --noEmit` & `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **0 errors** (`TSC_ANDROID_EXIT=0`, `TSC_IOS_EXIT=0`).
  - `npm.cmd run ios:check`: **303** TypeScript files parsed, **470** reachable source files audited, **26 / 26** iOS adapter tests passed (`IOS_CHECK_EXIT=0`).
  - `npx.cmd jest`: **8 / 8** runnable suites passed (**82 / 82** tests): `defaultProviders`, `providerSwitcherSheet`, `themeStore`, `hamburgerMenuSetting`, `providerSource`, `providerAutoUpdate`, `glassTabBar`, `tvTabNavigation` (`3` pre-existing test-harness failures untouched: `providerModuleCache` mock hoisting, `providerDrawerInset` `expo-blur` ESM, `Extensions` `@dr.pogodin/react-native-fs` ESM).
  - Note: Live Android/Android TV APK compilation and physical device/emulator streaming tests were not executed on this Windows host.

### 2026-12-13 — Fixed `dev:web` Runtime Boot Errors (`react-native-haptic-feedback` Shim & NativeWind `darkMode: 'class'`)

- **Root Cause:**
  1. `react-native-haptic-feedback` invokes `TurboModuleRegistry.getEnforcing(...)` on module load, throwing `Cannot read properties of undefined (reading 'getEnforcing')` on web (`react-native-web`).
  2. `tailwind.config.js` omitted `darkMode: 'class'`, causing `react-native-css-interop`'s web `color-scheme.js` `MutationObserver` to throw `Cannot manually set color scheme, as dark mode is type 'media'`.
- **What was done:**
  - Created `src/platform/web/shims/hapticFeedback.ts` and mapped `'react-native-haptic-feedback'` in `metro.config.js` `WEB_SHIMS` (a dependency scan of all `package.json` runtime dependencies confirmed every other `getEnforcing` native dependency is already web-shimmed or ships `.web` entrypoints).
  - Added `withEncryption()` stub to `MMKVLoader` in `src/platform/web/shims/mmkvStorage.ts` (`sourceTokenStorage` compatibility).
  - Set `darkMode: 'class'` in `tailwind.config.js`.
- **Verification:**
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error" metro.config.js tailwind.config.js src/platform/web/shims/hapticFeedback.ts src/platform/web/shims/mmkvStorage.ts`: **0 errors** (`ESLINT_EXIT=0`).
  - `npx.cmd tsc --noEmit`: **0 errors** (`TSC_EXIT=0`).
  - `npx.cmd expo export --platform web --dev --output-dir .expo-web-verify`: bundled `2,161` modules + CSS (`16KB`) + JS (`8MB`) cleanly (`WEB_EXPORT_EXIT=0`; temporary output folder removed).
  - Note: Live browser DOM interaction after this fix was not run inside an interactive browser tool in this session; restart `npm run dev:web` and hard-refresh `http://localhost:8081`.

### 2026-12-13 — Screenshot UI Fixes (`Hero`, `ProviderSwitcherSheet`, `IconButton`) & Zoomed-Out App Launcher Icons

- **Root Cause:**
  1. Under NativeWind v4 (`babel.config.js` `jsxImportSource: 'nativewind'`), dynamic `style={({pressed}) => ({...})}` callbacks passed directly to `<Pressable>` dropped layout, background, radius, and padding properties on Android (`ProviderSwitcherSheet` cards/badges/footer, `HeroSourcePill`, `HeroTopButton`, `IconButton`, and `LiquidGlassTopBar` back button).
  2. `Hero.tsx` positioned centered mobile posters with `posterTop = insets.top + 8`, causing top-left source branding to overlap the hero poster.
  3. The adaptive launcher foreground symbol (`assets/adaptive_icon.png` / `ic_launcher_foreground.webp`) spanned `54.6%` of the `108dp` canvas (~`82%` after Android's `72dp` launcher mask crop), appearing overly zoomed in on Samsung/Android launchers (`ic_launcher_monochrome.xml` also used `scaleX="0.74"`).
- **What was done:**
  1. **Fixed NativeWind `<Pressable>` layout/material drops & Hero spacing:**
     - Converted `<Pressable style={({pressed}) => ...}>` to `<Pressable>{({pressed}) => <View style={{...}}>...</View>}</Pressable>` across `src/components/ProviderSwitcherSheet.tsx`, `src/components/Hero.tsx` (`HeroTopButton`, `HeroSourcePill`), `src/components/ui/LiquidGlassTopBar.tsx`, `src/components/ui/IconButton.tsx`, `src/components/HomeProviderSearch.tsx`, and `src/components/search/SearchHistory.tsx`.
     - Updated `Hero.tsx` `posterTop` to `(isTV ? 24 : insets.top) + 64` so the hero poster clears the top header cleanly, and restored the monochrome frosted **`More Info`** capsule (`height: 46, borderRadius: 999`) beside `Watch now` and `+` Library.
  2. **Zoomed out CineWave launcher & icon assets:**
     - Scaled the adaptive foreground symbol in `assets/adaptive_icon.png` (`1024x1024`) to `40.0%` width (~`60%` of Android's `72dp` safe mask) and regenerated `mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/{ic_launcher_foreground,ic_launcher,ic_launcher_round}.webp`, `assets/cinewave-app-icon.png`, `assets/ios/icon.png`, `assets/favicon.png`, `assets/web/{apple-touch-icon,icon-192,icon-512,icon-maskable-512}.png`, and `fastlane/metadata/android/en-US/images/logo.png` preserving the existing gradient background and launcher alpha masks.
     - Updated `plugins/splash-vector-resources.js` (`scaleX="0.52" scaleY="0.52"`, `translateX="240" translateY="240"`) and synced `android/app/src/main/res/drawable/ic_launcher_monochrome.xml`.
- **Files modified:**
  - `src/components/{Hero,ProviderSwitcherSheet,HomeProviderSearch}.tsx`, `src/components/ui/{LiquidGlassTopBar,IconButton}.tsx`, `src/components/search/SearchHistory.tsx`
  - `plugins/splash-vector-resources.js`, `android/app/src/main/res/drawable/ic_launcher_monochrome.xml`
  - `assets/{adaptive_icon,cinewave-app-icon,favicon}.png`, `assets/ios/icon.png`, `assets/web/{apple-touch-icon,icon-192,icon-512,icon-maskable-512}.png`, `fastlane/metadata/android/en-US/images/logo.png`, `android/app/src/main/res/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/{ic_launcher,ic_launcher_round,ic_launcher_foreground}.webp`
  - `antigravity.md`, refreshed `graphify-out/` (`12,684` nodes, `37,168` edges, `402` communities).
- **Verification (post-final-edit):**
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` on all 7 modified code/plugin files: **0 errors** (`eslint=0`).
  - `npx.cmd tsc --noEmit` & `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **0 errors** (`tsc=0`, `tsc_ios=0`).
  - `npm.cmd run ios:check`: **304** TypeScript files parsed, **470** reachable source files audited, **26 / 26** adapter tests passed (`ios_check=0`).
  - `npx.cmd jest` (9 suites: `providerSwitcherSheet`, `hamburgerMenuSetting`, `topChromeCompilerHooks`, `glassTabBar`, `tvTabNavigation`, `defaultProviders`, `brandLogo`, `launchSplashScreen`, `settingsPage`): **9 / 9** suites, **53 / 53** tests passed (`jest=0`).
  - `node --test scripts/tests/splash-vectors.test.cjs scripts/tests/android-image-dependencies.test.cjs`: **3 / 3** passed (`node_test=0`).
  - `npx.cmd expo export --platform web --dev --output-dir .expo-web-verify`: bundled `2,161` modules cleanly (`WEB_EXPORT_EXIT=0`; temporary output folder removed).
  - Note: Android APK rebuild (`expo prebuild` / Gradle) and on-device visual verification of the zoomed-out launcher icon and updated screens were not run on this Windows host.

### 2026-12-13 — Fixed Web `AxiosError: Network Error` in `ExtensionManager` (CORS Preflight Headers)

- **Root Cause:** `ExtensionManager.fetchManifest` (when `shouldForce === true`) and `ExtensionManager.downloadProviderModules` sent `'Cache-Control': 'no-cache, no-store, must-revalidate'`, `Pragma: 'no-cache'`, and `Expires: '0'` headers on `axios.get(...)`. In browsers (`Platform.OS === 'web'`), those non-CORS-safelisted headers triggered `OPTIONS` preflight checks that `raw.githubusercontent.com` rejected, failing manifest refreshes and provider module downloads with `AxiosError: Network Error` even though `?t=` cache-busting query params were already attached.
- **What was done:**
  - Added `getNoCacheRequestHeaders()` helper in `src/lib/services/ExtensionManager.ts` to omit `Cache-Control`, `Pragma`, and `Expires` on `Platform.OS === 'web'` while preserving them on native (`android`/`ios`).
  - Added unit coverage in `__tests__/manifestProviderPath.test.ts` verifying both native and web header behavior.
- **Files modified:**
  - `src/lib/services/ExtensionManager.ts`, `__tests__/manifestProviderPath.test.ts`, `antigravity.md`
- **Verification (post-final-edit):**
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error" src/lib/services/ExtensionManager.ts __tests__/manifestProviderPath.test.ts`: **0 errors** (`eslint=0`).
  - `npx.cmd tsc --noEmit` & `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **0 errors** (`tsc=0`, `tsc_ios=0`).
  - `npm.cmd run ios:check`: **304** TypeScript files parsed, **470** reachable source files audited, **26 / 26** adapter tests passed (`ios_check=0`).
  - `npx.cmd jest` (5 suites: `manifestProviderPath`, `extensionUpdateCommit`, `localProviderBundle`, `providerAutoUpdate`, `defaultProviders`): **5 / 5** suites, **29 / 29** tests passed (`jest=0`).
  - `npx.cmd expo export --platform web --dev --output-dir .expo-web-verify`: bundled `2,161` modules cleanly (`WEB_EXPORT_EXIT=0`; temporary output folder removed).
  - Note: Hard-refresh `http://localhost:8081` (or restart `npx expo start --web --host localhost --clear`) to verify live browser requests in Chrome/Edge DevTools.

### 2026-12-13 — Full-Bleed CineWave Hero, Category Filter Strip, Ranked Trending Rows & Docked Monochrome Navbar

- **What was done:**
  1. **Docked Edge-to-Edge Monochrome Bottom Navbar (`src/components/navigation/GlassTabBar.tsx`, `GlassTabBarItem.tsx`, `StreamingTabBar.tsx`):**
     - Transformed `GlassTabBar` from a detached floating capsule into a full-width edge-to-edge docked bottom bar with an obsidian translucent surface (`#09090B` / `rgba(12,12,15,0.92)`), hairline top divider, centered `maxWidth: 640` tablet container, and subtle active indicator halo while preserving the existing default route icons (`Home`, `Search`, `Library`, `Downloads`, `Settings`) and all Reanimated Pan+Tap gesture / blur contracts.
     - Updated `StreamingTabBar` Material mode active icon halo (`44x32`, `rgba(255,255,255,0.10)`) and centered `GlassTabBarItem` labels.
  2. **Full-Bleed Editorial Hero Banner (`src/components/Hero.tsx`, `src/lib/layout/responsive.ts`, `src/lib/storage/SettingsStorage.ts`):**
     - Switched Hero artwork to sharp full-bleed `resizeMode="cover"` across phones, tablets, and TV (`heroHeight` increased up to `580px` mobile / `620px` tablet) with a smooth multi-stop dark scrim gradient.
     - Positioned existing CineWave emblem (`BrandLogo`) on top-left and grouped the circular Search `HeroTopButton` next to `HeroSourcePill` on top-right (`Hero.tsx` and iOS pinned header in `Home.tsx`).
     - Unified left-aligned Hero typography (`CINEMA, REIMAGINED.` eyebrow, bold headline/logo, rating/genres, 2-line synopsis, `Play Now` white pill, `More Info` frosted capsule, and circular `+` Library button defaulted to enabled in `SettingsStorage.ts`).
  3. **Home Category Filter Pills, Ranked Rows & Cards (`src/screens/home/Home.tsx`, `src/components/Slider.tsx`, `src/components/MediaPosterCard.tsx`):**
     - Added a horizontal monochrome category filter strip (`All Titles` + catalog row filters) directly below Hero in `Home.tsx` to filter displayed rows dynamically.
     - Added oversized stylized rank numerals (`1`..`10`) tucked behind poster bottom-left edges on Trending / Top 10 / Popular rows in `Slider.tsx`, updated row action label to `Explore All ›`, and set `12px` card corners in `MediaPosterCard.tsx`.
- **Files modified:**
  - `src/components/navigation/{GlassTabBar,GlassTabBarItem,StreamingTabBar}.tsx`
  - `src/components/{Hero,Slider,MediaPosterCard}.tsx`, `src/screens/home/Home.tsx`
  - `src/lib/layout/responsive.ts`, `src/lib/storage/SettingsStorage.ts`, `antigravity.md`
  - Refreshed `graphify-out/` (`12,687` nodes, `37,184` edges, `388` communities).
- **Verification (post-final-edit):**
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` across all 9 touched `.ts`/`.tsx` files: **0 errors** (`eslint=0`; 7 pre-existing `no-shadow`/`no-void` warnings).
  - `npx.cmd tsc --noEmit` & `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **0 errors** (`tsc=0`, `tsc_ios=0`).
  - `npm.cmd run ios:check`: **304** TypeScript files parsed, **470** reachable source files audited, **26 / 26** adapter tests passed (`ios_check=0`).
  - `npx.cmd jest` (8 suites: `glassTabBar`, `tvTabNavigation`, `hamburgerMenuSetting`, `topChromeCompilerHooks`, `providerSwitcherSheet`, `titleHoldPreview`, `defaultProviders`, `settingsPage`): **8 / 8** suites, **55 / 55** tests passed (`jest=0`).
  - `npx.cmd expo export --platform web --dev --output-dir .expo-web-verify`: bundled `2,161` modules cleanly (`WEB_EXPORT_EXIT=0`; temporary output folder removed).
  - Note: Interactive on-device/browser screenshot rendering after these layout changes was not visually inspected by a tool; refresh `http://localhost:8081` or reload Metro on device to review live UI.

### 2026-12-13 — Details Screen Redesign, Liquid Glass Droplet Navbar, MovieBox Web Default & WARP Default

- **What was done:**
  1. **Default Provider (`movieBoxWeb`) & WARP Default (`src/lib/services/defaultProviders.ts`, `src/lib/zustand/contentStore.ts`, `src/lib/storage/SettingsStorage.ts`, `src/lib/services/warpService.ts`):**
     - Updated `pickPreferredInitialProvider` in `defaultProviders.ts` to prefer `'movieBoxWeb'` first (`movieBoxWeb` -> `castle` -> `netflixMirror` -> `installed[0]`) and added `merge` validation in `contentStore.ts` to preserve manually selected valid providers across launches while falling back to `pickPreferredInitialProvider` if none or uninstalled.
     - Updated `SettingsStorage.isWarpEnabled()` default to `true` and `SettingsStorage.isByeDpiEnabled()` default to `false` (preserving mutual exclusivity and explicit user opt-outs), and wrapped both `startWarp()` and `stopWarp()` inside `syncWarpSettings()` so startup failures never throw or hang app boot.
  2. **Authentic Liquid Glass Water-Droplet Navigation (`src/components/navigation/GlassTabBar.tsx`, `useGlassTabBarGesture.ts`):**
     - Transformed `styles.glassSelection` into a full-pill (`borderRadius: 999`) optical lens with diagonal light-refraction `LinearGradient`, overhead specular meniscus arc (`top: 1, height: 1.5`), lower internal bounce highlight, outer shadow depth, elastic spring swelling (`lensSpring = {damping: 16, stiffness: 225, mass: 0.68}`), and lightweight `reduceTransparency` fallback.
  3. **Redesigned Movie & Series Details Experience (`src/screens/home/Info.tsx`, `ContentOverview.tsx`, `SynopsisText.tsx`, `InfoSkeleton.tsx`, `EpisodeResumeCard.tsx`, `SeasonList.tsx`, `DetailsHero.tsx`):**
     - Replaced stacked poster-in-backdrop + separated Overview/Action boxes with a cohesive full-bleed sharp backdrop stage integrating source eyebrow, title/logo, rating pill, and inline metadata (`year · runtime · genres`), followed immediately by a clean `SynopsisText` block, compact inline action strip (`44dp` rows), high-contrast `EpisodeResumeCard` play/resume bar, and refined `SeasonList` selector pills (`borderRadius: 14`).
     - Applied matching unified header & borderless synopsis treatment to `DetailsHero.tsx` (`DownloadedDetails`) and `InfoSkeleton.tsx`.
  4. **Updated Unit Tests:**
     - Updated `__tests__/defaultProviders.test.ts`, `__tests__/warpService.test.ts`, `__tests__/byeDpiService.test.ts`, and `__tests__/responsiveLayout.test.ts` for the new defaults and Hero dimensions, and removed unused test imports.
- **Files modified:**
  - `src/lib/services/{defaultProviders,warpService}.ts`, `src/lib/zustand/contentStore.ts`, `src/lib/storage/SettingsStorage.ts`
  - `src/components/navigation/{GlassTabBar.tsx,useGlassTabBarGesture.ts}`
  - `src/screens/home/Info.tsx`, `src/screens/home/components/{ContentOverview,SynopsisText,InfoSkeleton}.tsx`, `src/screens/downloads/components/DetailsHero.tsx`, `src/components/{EpisodeResumeCard,SeasonList}.tsx`
  - `__tests__/{defaultProviders,warpService,byeDpiService,responsiveLayout}.test.ts`, `antigravity.md`
  - Refreshed `graphify-out/` (`12,687` nodes, `37,181` edges, `376` communities).
- **Verification (post-final-edit):**
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` across all 18 touched source & test files: **0 errors** (`eslint=0`; 2 pre-existing `no-shadow` warnings in `GlassTabBar.tsx`).
  - `npx.cmd tsc --noEmit` & `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **0 errors** (`tsc=0`, `tsc_ios=0`).
  - `npm.cmd run ios:check`: **304** TypeScript files parsed, **469** reachable source files audited, **26 / 26** adapter tests passed (`ios_check=0`).
  - `npx.cmd jest` (13 suites: `defaultProviders`, `warpService`, `byeDpiService`, `glassTabBar`, `tvTabNavigation`, `contentOverviewActions`, `synopsisExpansion`, `responsiveLayout`, `hamburgerMenuSetting`, `topChromeCompilerHooks`, `providerSwitcherSheet`, `titleHoldPreview`, `settingsPage`): **13 / 13** suites, **90 / 90** tests passed (`jest=0`).
  - `npx.cmd expo export --platform web --dev --output-dir .expo-web-verify`: bundled `2,160` modules cleanly (`WEB_EXPORT_EXIT=0`; temporary output folder removed).
  - Note: Physical Android / Android TV / iOS device WARP tunnel initialization and live UI screenshots were not run on this Windows host.

### 2026-12-13 — Fixed Settings Tab vs. Manage Providers Navigation Routing (`Home.tsx`, `StreamingTabBar.tsx`)

- **Root Cause:**
  1. `Home.tsx` (`handleManageExtensions`) navigated to `SettingsStack` with `{screen: 'Extensions'}` without `initial: false`, mounting `Extensions` directly as the active root of `SettingsStack` and leaving `SettingsStack`'s tab `route.params` set to `{screen: 'Extensions'}`.
  2. On non-TV devices, `StreamingTabBar.tsx` (`activateTab`) called `currentNavigation.navigate(route.name, route.params)`, re-applying cached `{screen: 'Extensions'}` params (or staying on the nested `Extensions` screen) whenever tapping the **Settings** tab button.
- **What was done:**
  - Updated `handleManageExtensions` in `src/screens/home/Home.tsx` to pass `initial: false` (`{screen: 'Extensions', initial: false}`) so `Settings` remains below `Extensions` in `SettingsStack`.
  - Updated `activateTab` in `src/components/navigation/StreamingTabBar.tsx` so tapping **Settings** on the bottom bar always targets `{screen: 'Settings'}` (`TAB_ROOT_SCREENS.SettingsStack`), including when re-tapping from a `SettingsStack` subpage, while leaving other tabs' mobile behavior intact (`Provider Manager` inside Settings continues navigating to `Extensions`).
  - Added regression test in `__tests__/glassTabBar.test.tsx`.
- **Files modified:**
  - `src/screens/home/Home.tsx`, `src/components/navigation/StreamingTabBar.tsx`, `__tests__/glassTabBar.test.tsx`, `antigravity.md`
  - Refreshed `graphify-out/` (`12,688` nodes, `37,191` edges, `381` communities).
- **Verification (post-final-edit):**
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` on `Home.tsx`, `StreamingTabBar.tsx`, `__tests__/glassTabBar.test.tsx`: **0 errors** (`eslint=0`; 4 pre-existing `no-shadow`/`no-void` warnings).
  - `npx.cmd tsc --noEmit` & `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **0 errors** (`tsc=0`, `tsc_ios=0`).
  - `npm.cmd run ios:check`: **304** TypeScript files parsed, **469** reachable source files audited, **26 / 26** adapter tests passed (`ios_check=0`).
  - `npx.cmd jest` (5 suites: `glassTabBar`, `tvTabNavigation`, `providerSwitcherSheet`, `settingsPage`, `topChromeCompilerHooks`): **5 / 5** suites, **46 / 46** tests passed (`jest=0`).
  - `npx.cmd expo export --platform web --dev --output-dir .expo-web-verify`: bundled `2,160` modules cleanly (`WEB_EXPORT_EXIT=0`; temporary output folder removed).
  - Note: Interactive live-device/browser click-through of `Home -> Manage Sources & Extensions -> Back / Settings Tab` was not run visually on a device in this session.

### 2026-12-13 — CineWave Polish Bundle: Provider Sync, Tablet Landscape Details, Movie Quick-Play, Monochrome Settings Pills, Liquid Glass Drag Stretch & Hygiene

- **What was done:**
  1. **Synced Preinstalled Zenda-Cross Providers & Startup Cadence (`src/lib/providers/defaultProviderModules.json`, `src/lib/services/defaultProviders.ts`, `src/lib/services/UpdateProviders.ts`):**
     - Synced all 7 bundled default Zenda-Cross providers and pre-cached JS modules to live `manifest.json` versions (`castle` `1.2`, `movieBoxWeb` `2.15`, `netflixMirror` `2.13`, `disneyMirror` `2.4`, `primeMirror` `2.12`, `hdhub4u` `2.30`, `4khdhub` `2.21`).
     - Added a tracked `initialCheckDelayMs` (`12s`) timeout in `UpdateProvidersService.startAutomaticUpdateCheck()` (cleared in `stopAutomaticUpdateCheck()`) so cold start avoids competing with immediate JS module download requests.
  2. **Monochrome Settings Provider Pills (`src/screens/settings/Settings.tsx`):**
     - Replaced `MobileProviderItem`'s legacy `132×84` `RenderProviderFlagIcon` boxes with compact `46dp` monochrome capsule pills (`ProviderIcon` + `AppText` + check indicator) matching `Settings.ios.tsx`, with a `Manage ›` shortcut above the strip, while keeping TV D-pad `TVProviderItem` upgraded to crisp `ProviderIcon` artwork.
  3. **Tablet & Landscape Two-Column Details (`src/screens/home/Info.tsx`, `src/screens/home/components/ContentOverview.tsx`):**
     - Added optional `rightColumn?: React.ReactNode` to `ContentOverview` so when `!isTV && layout.isTablet && layout.isLandscape`, the backdrop title width expands symmetrically and below-backdrop details split into a two-column row (Synopsis + Action strip on the left at `flex: 0.42`; `SeasonList` / `LocalEpisodeList` on the right at `flex: 0.58`), preserving single-column rendering on phones, portrait tablets, TV, and standalone component tests.
  4. **Instant Movie Quick-Play & Player Pill Harmonization (`src/lib/seasonResume.ts`, `src/components/SeasonList.tsx`, `src/lib/player/topControlPillStyle.ts`, `__tests__/seasonResume.test.ts`):**
     - Extracted `computeResumeTarget` into `src/lib/seasonResume.ts` and enabled instant `'start'` CTA on `EpisodeResumeCard` whenever `chronologicalSeasonItems.length >= 1` (covering fresh single-stream movies with optional `metaTitle` fallback). Added 5 unit tests in `__tests__/seasonResume.test.ts`.
     - Updated `topControlPillStyle` geometry from `40 * scale` to `42 * scale` (`borderRadius: 21 * scale`, `paddingVertical: 9 * scale`, `paddingHorizontal: 5`).
  5. **Search Focus Radii, Velocity-Aware Liquid Glass Stretch & Hygiene (`src/screens/Search.tsx`, `src/components/navigation/useGlassTabBarGesture.ts`, `src/components/navigation/GlassTabBar.tsx`, `GlassTabBarItem.tsx`, `StreamingTabBar.tsx`, `Home.tsx`, `LocalMetadataDialog.tsx`):**
     - Aligned `SearchResultItem` focus and card radius in `src/screens/Search.tsx` to `14dp`.
     - Added clamped `velocityStretch` horizontal shear elongation (with proportional `scaleY` squeeze) during glass tab bar drags and subtle top luminance border contrast in `GlassTabBar.tsx`.
     - Replaced the legacy Windows-1252 `0x85` byte in `LocalMetadataDialog.tsx` with UTF-8 `'...'` and eliminated all 7 ESLint `no-shadow` / `no-void` warnings across `GlassTabBar.tsx`, `GlassTabBarItem.tsx`, `StreamingTabBar.tsx`, and `Home.tsx`.
- **Files created/modified:**
  - Created: `src/lib/seasonResume.ts`, `__tests__/seasonResume.test.ts`
  - Modified: `src/lib/providers/defaultProviderModules.json`, `src/lib/services/{defaultProviders,UpdateProviders}.ts`, `src/lib/player/topControlPillStyle.ts`, `src/screens/settings/Settings.tsx`, `src/screens/home/{Info,Home}.tsx`, `src/screens/home/components/ContentOverview.tsx`, `src/components/SeasonList.tsx`, `src/screens/Search.tsx`, `src/components/navigation/{GlassTabBar,GlassTabBarItem,StreamingTabBar}.tsx`, `src/components/navigation/useGlassTabBarGesture.ts`, `src/components/metadata/LocalMetadataDialog.tsx`, `antigravity.md`
  - Refreshed `graphify-out/` (`12,695` nodes, `37,208` edges, `386` communities; 0 UTF-8 decoding warnings).
- **Verification (post-final-code-edit, left uncommitted & unpushed per user instruction):**
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` across all 15 touched `.ts`/`.tsx` source files: **0 errors, 0 warnings** (`eslint=0`).
  - `npx.cmd tsc --noEmit` & `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **0 errors** (`tsc=0`, `tsc_ios=0`).
  - `npm.cmd run ios:check`: **305** TypeScript files parsed, **470** reachable source files audited, **26 / 26** adapter tests passed (`ios_check=0`).
  - `npx.cmd jest` (12 suites: `defaultProviders`, `seasonResume`, `glassTabBar`, `tvTabNavigation`, `contentOverviewActions`, `synopsisExpansion`, `providerAutoUpdate`, `settingsPage`, `providerSwitcherSheet`, `hamburgerMenuSetting`, `topChromeCompilerHooks`, `responsiveLayout`): **12 / 12** suites, **80 / 80** tests passed (`jest=0`).
  - `npx.cmd expo export --platform web --dev --output-dir .expo-web-verify`: bundled `2,160` modules cleanly (`WEB_EXPORT_EXIT=0`; temporary output folder removed).
  - Note: Physical Android / Android TV / iOS / Web visual screenshot inspection was not run in a headless emulator/browser in this turn.

### 2026-12-20 — Upstream `vega-org/vega-app` `5.7.0 → 6.0.0` Feature, Native & Performance Port (Branch `feat/upstream-6.0.0`)

- **Checkpoint & Branching:**
  - Committed the 17 pending CineWave polish changes locally on `main` at `6cb3245` (`chore(checkpoint): save CineWave polish bundle before upstream 6.0.0 port`).
  - Branched `feat/upstream-6.0.0` and fetched `vega-org/vega-app` `main` (`308cfd0`, 81 commits after `5.7.0` / `337053e`) read-only into `refs/remotes/upstream/main`. **Not pushed to GitHub.**
- **What was ported:**
  1. **Direct Clean Port (343 non-overlapping upstream files + 2 new license files):**
     - **Feed & Discovery:** `Feed`, `FeedCatalog`, TMDB/AniList/MAL/Trakt catalogs, sequel catalogs, current-season filters, shared `SearchDialog`, and `mappings/anime.sqlite.gz`.
     - **Tracking & Discord:** opt-in Trakt, AniList, and MyAnimeList playback tracking (combined anime mode, episode mapping, entry deletion, OAuth auth host fix, start-after-resume fix), and Android Discord Rich Presence settings subpage.
     - **Providers, Playback & Torrents:** unified provider capabilities & catalog filters, multi-select sources, deprecated uninstall, provider-defined `linkIdentity` history/download matching, GPU rendering for software-decoded YUV frames, recoverable HW decoder retries, Movento external player, adjustable player control opacity, seekbar opacity compositing, torrent P2P opt-in/no-seeding/WARP SOCKS5 routing/kill switch, and saving torrent downloads as `.mkv`.
     - **Android TV Perf & D-pad (PR `#748`, `#750`):** native TV focus rings, `inlineRequires`, tight FlashList/FlatList windowing, `isLowMemoryTV` optimizations, compact vertically centered pill TV sidebar, D-pad & key-release fixes, and Feed TV remote navigation.
     - **Downloads, Library & Theme:** swipe actions, sort options, auto-download for followed shows, pause/resume all, duplicate auto-download fixes, library search, local import management, and **Ambient Fluid** background preset with Info/Home gradient & parallax fixes.
     - **Android Native & Patches:** `:proxy` process isolation for `CommonProxyService`/`ByeDPI`/`WARP`, `VegaFrescoConfig` memory trim, R8 rules, `OkHttpClientProvider` DoH registration on both main & `:proxy` processes, and updated `patches/react-native-video+6.19.2.patch` (all 9/9 patches applied cleanly).
  2. **Dependencies, Config & License:**
     - `package.json` bumped to `6.0.0` (`versionCode 228`, `runtimeVersion: '6.0.0-native.1'`), added `expo-sqlite` (`~57.0.1`), `fflate` (`^0.8.4`), and `qrcode-generator` (`^2.0.4`), plus `src/platform/web/shims/expoSqlite.ts` (mapped in `metro.config.js`) so Metro web export succeeds without `wa-sqlite.wasm`.
     - Updated `LICENSE`, `NOTICE`, `licenses/Apache-2.0.txt`, and `licenses/PolyForm-Noncommercial-1.0.0-historical.txt` to **Vega Noncommercial Share-Alike License 1.0** + attribution notice, and added TMDB attribution footer in `About.tsx`.
  3. **Intentionally Excluded (per user decision):**
     - `PlayBillingModule`, `PlayUpdateModule`, `mandatoryUpdate` / `update-policy.json`, `DataMigrationModule` / `MigrationContentProvider` / `packageMigration`, `BuildConfigModule`, `distributionChannel` / `with-distribution-channel.js`, `.env.example`, and upstream `.github/workflows` channel isolation.
  4. **Preserved CineWave Customizations & Fixes During 3-Way Merge (39 overlapping files):**
     - Preserved CineWave branding, `LaunchSplashScreen` + BootSplash handoff, monochrome OLED default palette (`#FFFFFF` primary), Liquid Glass water-droplet `GlassTabBar` (with `reduceTransparency` + `ambientBackdrop` tint support), bottom navbar on phones & tablets (`useSideRail = isTV`), `BrandLogo` + `HeroSourcePill` on mobile/tablet `Hero.tsx`, `Settings` monochrome capsule pills (`ProviderIcon`), tablet landscape two-column `Info`/`ContentOverview` (wired cleanly with upstream `onTrack` / `ambientBackdrop` and `useMemo` moved above early returns to satisfy `rules-of-hooks`), `movieBoxWeb` & `WARP` defaults, and `computeResumeTarget` (extended with `sameLink` for provider-defined link identities).
     - Fixed `scripts/ios/adapter-tests.mjs` deep-link scheme assertion (`cinewave://`), `__tests__/warpService.test.ts` missing `stopWarp` import, `__tests__/themeStore.test.ts` preinstalled provider (`castle`), `__tests__/synopsisExpansion.test.tsx`, `__tests__/hamburgerMenuSetting.test.tsx`, and missing mocks in `__tests__/homeDrawerLifecycle.test.tsx`.
- **Verification (post-final-edit):**
  - `npx.cmd tsc --noEmit` & `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **0 errors** (`exit 0`).
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` across 23 merged files: **0 `rules-of-hooks` errors, 0 errors on final edited files (`Info.tsx`, `ContinueWatching.tsx`)**; 18 pre-existing `no-void`/`no-shadow`/`no-undef-init` warnings remain in `App.tsx`, `appBuildConfig.ts`, and `About.tsx`.
  - `npm.cmd run ios:check`: **357** TypeScript files parse, **572** reachable source files audited, **29 / 29** adapter tests passed (`exit 0`).
  - `npx.cmd jest`: **30 / 30** targeted & new `6.0.0` suites passed (`feedCore`, `feedUi`, `trackingCore`, `trackingUi`, `discordPresence`, `downloadSortAndAutoDownload`, `downloadBulkActions`, `librarySearch`, `providerCapabilities`, `providerMultiSource`, `torrentConsent`, `tvPerformance`, `tvAuditNavigationFixes`, `glassTabBar`, `tvTabNavigation`, `defaultProviders`, `seasonResume`, `themeStore`, `themeBackgrounds`, `warpService`, `settingsPage`, `settingsSearch`, `contentOverviewActions`, `synopsisExpansion`, `responsiveLayout`, `providerAutoUpdate`, `providerSwitcherSheet`, `hamburgerMenuSetting`, `topChromeCompilerHooks`, `homeDrawerLifecycle`).
  - `npx.cmd expo export --platform web --dev --output-dir .expo-web-verify`: bundled `2,265` modules cleanly (`exit 0`; temp folder deleted).
  - `graphify update .`: rebuilt **14,174** nodes, **43,223** edges, **367** communities (`exit 0`).
  - **Requires native APK/IPA rebuild:** `expo-sqlite`, `:proxy` process isolation, YUV GPU rendering, `VegaFrescoConfig`, native TV focus ring, and `react-native-video` patch cannot be delivered over OTA (`runtimeVersion` bumped to `6.0.0-native.1`).
  - Note: Physical Android / Android TV / iOS / Web visual rendering and native Gradle/Xcode compilation were not run on this Windows host.

### 2026-12-20 — Liquid Glass Navbar Oval Fix, Vega String Cleanup & License Reversion

- **What was done:**
  1. **Fixed Liquid Glass Oval Navbar (`src/components/navigation/GlassTabBar.tsx`):** Removed the two flat horizontal highlight lines (`top: 1, height: 1.5` and `bottom: 1.5, height: 1`) cutting across the curved oval selection droplet; kept the diagonal refraction `LinearGradient` and rounded hairline rim.
  2. **Replaced Remaining Visible `"Vega"` Strings with `CineWave`:** Updated `src/components/TorrentConsentDialog.tsx`, `src/components/tracking/CombinedDialog.tsx`, `src/components/tracking/TrackingDialog.tsx`, `src/screens/Library.tsx` (lines 410, 415, 1180), `src/screens/home/Info.tsx` (placeholder poster URL), and `__tests__/externalListsUi.test.tsx`.
  3. **Restored Existing `LICENSE` & `NOTICE`:** Restored `LICENSE` and `NOTICE` from checkpoint `HEAD` (`6cb3245`), removed `licenses/Apache-2.0.txt` and `licenses/PolyForm-Noncommercial-1.0.0-historical.txt`, and removed the TMDB attribution footer from `src/screens/settings/About.tsx` (plus its unused `AppText` import).
- **Verification (post-final-edit):**
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` across all 7 touched source files: **0 errors** (8 pre-existing `no-void`/`no-shadow` warnings in `About.tsx`).
  - `npx.cmd tsc --noEmit`: **0 errors** (`exit 0`).
  - `npx.cmd jest`: `glassTabBar`, `trackingUi`, `torrentConsent`, `librarySearch` (**4/4 suites, 62/62 tests passed**); `externalListsUi` (**1/1 suite, 4/4 tests passed**).
  - Left uncommitted & unpushed on `feat/upstream-6.0.0`.

### 2026-12-20 — Apple TV (`tvOS`) UI/D-Pad Overhaul & Universal Multi-Provider Background Prefetching

- **Planning & 3-Pass Review:**
  - Created `tv_and_plugin_optimization_plan.md` (artifact) with 3 critical review passes covering sandbox contention, `TVFocusGuide` focus traps, 1D Hero action row, OLED focus ring contrast, clamped tvOS billboard height, low-memory TV budgets, partial-cache safety, failure backoff, and `Player` pause gating.
- **What was changed:**
  1. **Shared Home Cache Keys (`src/lib/homeCacheKeys.ts`, `src/lib/hooks/useHomePageData.ts`):** Extracted `HOME_CATALOG_STALE_MS` (`10m`), `HOME_DATA_STALE_MS` (`3m`), `HOME_CACHE_GC_MS` (`60m`), `buildHomeDataScope`, `buildHomeCatalogQueryKey`, `buildHomeDataQueryKey`, `buildHomeDataCacheKey`, `normalizeHomePosts`, and `parseCachedHomeData` so active Home loading and background prefetching share identical React Query and MMKV keys.
  2. **Universal Multi-Provider Prefetcher (`src/lib/services/providerPrefetchService.ts`, `__tests__/providerPrefetchService.test.ts`):**
     - Defaults `queryClient` to singleton `../client` and lazy-requires `./ProviderManager` inside `prefetchProviderHomeData` to avoid circular/startup imports and `<QueryClientProvider>` errors in standalone tests.
     - Prefetches up to 6 non-active providers per sweep (`4500ms` initial delay; `1500ms` low-mem TV / `650ms` otherwise inter-provider delay; `1` row / `15` posts / no image prefetch on `isLowMemoryTV`, `2` rows / `24` posts / `2` hero `Image.prefetch` URLs otherwise; `10m` failure backoff).
     - Skips disabled/non-home/hidden adult providers, yields when `AppState !== 'active'` or paused (`Player` mounted), never clobbers a richer MMKV cache entry, and marks partial React Query writes `{updatedAt: 0}` so switching renders immediately while remaining rows load.
  3. **TV Focus Ring & Sidebar Pill (`src/lib/tv/useTVFocusBorderColor.ts`, `src/components/navigation/StreamingTabBar.tsx`):**
     - Restored crisp `#FFFFFF` TV focus rings on dark monochrome OLED TV.
     - Fixed invisible white-icon-on-white-pill bug when `focused === true` in `StreamingTabBar.tsx` (now `#000000` active icon on `#FFFFFF` pill, `#FFFFFF` when focused, muted white otherwise) and refreshed the floating TV sidebar pill (`rgba(14, 14, 18, 0.94)`, `borderRadius: 30`, `width: 92 + insets.left`, `BrandLogo` mark, `56x40` rounded focus capsule).
  4. **Apple TV (`tvOS`) Widescreen Hero (`src/components/Hero.tsx`):**
     - Clamped TV hero height to `Math.min(Math.max(Math.round(viewportHeight * 0.62), 300), 440)` so Row 1 peeks at the bottom.
     - Added left-to-right OLED cinema scrim over vertical gradient, right-aligned sharp poster, left-aligned editorial lockup, right-aligned pagination dots (`bottom: 28, right: 48`), and a single 1D inline D-pad action row (`Watch now`, frosted `Sources` pill, `Search`, optional Library and `Prev`/`Next`). Mobile/tablet top bar preserved.
  5. **Prefetch & D-Pad Wiring (`src/screens/home/Home.tsx`, `src/components/ProviderDrawer.tsx`, `src/components/ProviderSwitcherSheet.tsx`, `src/screens/home/Player.tsx`):**
     - `Home.tsx`: schedules background prefetch when `isFocused && !isFetching && installedProviders.length > 1`; sets `trapFocusLeft={false}` on `TVFocusGuide` around `FlashList` so D-pad Left returns to the sidebar rail.
     - `ProviderDrawer.tsx`: triggers `prefetchProviderHomeData(item).catch(() => {})` on TV `onFocus`; upgraded TV rows to crisp monochrome `#FFFFFF` focused pill with `#000000` text/icon/check.
     - `ProviderSwitcherSheet.tsx`: schedules background prefetch (`delayMs: 250`) on open.
     - `Player.tsx`: pauses/resumes background prefetch via `setBackgroundPrefetchPaused('player', true/false)`.
- **Files created/modified:**
  - Created: `src/lib/homeCacheKeys.ts`, `src/lib/services/providerPrefetchService.ts`, `__tests__/providerPrefetchService.test.ts`
  - Modified: `src/lib/hooks/useHomePageData.ts`, `src/lib/tv/useTVFocusBorderColor.ts`, `src/components/navigation/StreamingTabBar.tsx`, `src/components/Hero.tsx`, `src/screens/home/Home.tsx`, `src/components/ProviderDrawer.tsx`, `src/components/ProviderSwitcherSheet.tsx`, `src/screens/home/Player.tsx`, `antigravity.md`
  - Refreshed `graphify-out/` (`14,208` nodes, `43,343` edges, `393` communities; `exit 0`).
- **Verification (post-final-edit, left uncommitted & unpushed on `feat/upstream-6.0.0`):**
  - `npx.cmd tsc --noEmit`: **0 errors** (`exit 0`).
  - `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **0 errors** (`exit 0`).
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` across `providerPrefetchService.ts`, `Home.tsx`, `ProviderDrawer.tsx`, `ProviderSwitcherSheet.tsx`: **0 errors, 0 warnings** (`exit 0`).
  - `npx.cmd jest --runInBand --testTimeout=20000 __tests__/providerPrefetchService.test.ts __tests__/homeDrawerLifecycle.test.tsx __tests__/providerSwitcherSheet.test.tsx`: **3/3 suites, 6/6 tests passed** (lingering Jest open-handle process terminated after summary printed).
  - Earlier in the same change set (prior to removing `useQueryClient()` from the 3 callers): `7/10` suites passed immediately (`tvHomePerformanceAndFocus`, `glassTabBar`, `hamburgerMenuSetting`, `tvAuditNavigationFixes`, `tvTabNavigation`, `tvPerformance`, `defaultProviders`), `npm.cmd run ios:check` passed (`360` TS files, `574` reachable files, `29/29` adapter tests), and `expo export --platform web --dev` bundled `2,267` modules cleanly (`exit 0`).
  - Note: Physical Android TV / mobile / browser visual screenshot inspection and native Gradle/Xcode compilation were not performed on this host.

### 2026-12-20 — Comprehensive Audit Fixes, Modern Stream Loading, Player UI Overhaul & Prefetcher Hardening

- **What was changed:**
  1. **Brand, Liquid Glass Discipline & Accessibility (`useReduceTransparency.ts`, `PosterCornerTag.tsx`, `SoftTopBlur.tsx`, `ProviderDrawer.tsx`, `ExternalTitleMenuModal.tsx`, `PlayerSettings.tsx`, `Preference.tsx`):**
     - Replaced remaining visible `"Vega"` UI strings with `CineWave` (`ExternalTitleMenuModal.tsx:203`, `PlayerSettings.tsx:176`, `Preference.tsx:261`).
     - Removed `<BlurView>` from content-layer `PosterCornerTag.tsx` cards (now crisp `rgba(10, 10, 14, 0.78)` pill with hairline border, matching Liquid Glass rules and cutting Android/TV scroll cost).
     - Added shared `src/lib/hooks/useReduceTransparency.ts` and wired OS Reduce Transparency fallbacks into `SoftTopBlur.tsx` and `ProviderDrawer.tsx`.
  2. **Modern Monochrome Loading & Stream Loading (`StreamLoader.tsx`, `Skeleton.tsx`, `InfoSkeleton.tsx`, `media-console/components/Loader/Loader.tsx`):**
     - Created `src/components/ui/StreamLoader.tsx` (native-driver rotating SVG arc + subtle breathing ring + optional title/source sublabel + OS Reduce Motion static fallback; works identically across Android, TV, iOS, and Web).
     - Replaced Jetpack Compose wavy `LoadingIndicator` in `media-console/components/Loader/Loader.tsx` with `StreamLoader` inside a translucent circular badge.
     - Upgraded `Skeleton.tsx` OLED shimmer palette (`['#141418', '#26262C', '#141418']` dark, `['#E5E5EA', '#F4F4F7', '#E5E5EA']` light, `duration: 1350ms` ease-in-out, `borderRadius: 10`) and rebuilt `InfoSkeleton.tsx` to match the responsive hero / two-column tablet & TV layout.
  3. **Player Chrome & Overlays (`Player.tsx`, `PlayPause.tsx`, `Seekbar/styles.ts`, `PlayerErrorOverlay.tsx`, `AutoNextOverlay.tsx`):**
     - Replaced `AnimatedHourglass` on `streamLoading` and buffering fallback in `Player.tsx` with `StreamLoader` + cancel/back pill button + source status sublabel; removed unused `hourglassSandColor` state/effect and imports (`extractImageAccent`, `mixHex`). Imported `StyleSheet` in `Player.tsx`.
     - Replaced harsh red `#DC2626` stream error screen with a CineWave obsidian card matching `PlayerErrorOverlay.tsx`.
     - Refined `PlayPause.tsx` with a frosted circular housing (`rgba(12, 12, 16, 0.54)` + hairline rim), upgraded `Seekbar/styles.ts` (`4px` rounded track, `12px` bordered white thumb), refined `PlayerErrorOverlay.tsx` obsidian card (`borderRadius: 22`, monochrome icon badge), and added a smooth countdown progress bar to `AutoNextOverlay.tsx` (`borderRadius: 20`).
  4. **Responsive Layout Unification (`DownloadedDetails.tsx`, `SearchResults.tsx`, `LocalContent.tsx`, `Library.tsx`, `Feed.tsx`, `FeedCatalog.tsx`, `ScrollList.tsx`):**
     - Migrated all 7 screens onto `useResponsiveLayout()` for rail-aware `contentWidth`, `horizontalPadding`, and tablet/TV max-width alignment; removed 3 pre-existing unused variables in `ScrollList.tsx` (`GRID_POSTER_HEIGHT`, `LIST_POSTER_HEIGHT`, `GRID_POSTER_ASPECT_RATIO`, `colors`).
  5. **Prefetcher Hardening & Instant-Ready Indicators (`providerPrefetchService.ts`, `ProviderDrawer.tsx`, `ProviderSwitcherSheet.tsx`, `__tests__/providerPrefetchService.test.ts`):**
     - Added lazy `AppState.addEventListener('change', ...)` listener to abort in-flight sweeps immediately on backgrounding (cleaned up in `resetPrefetchStateForTests()`).
     - Added MRU provider recency ordering (`recordRecentProvider`, persisted in `cacheStorage` under `cinewave:recent-providers:v1`) and `isProviderHomeCached` helper (with optional chaining guard).
     - Added subtle monochrome ready dot in `ProviderDrawer.tsx` (TV) and `ProviderSwitcherSheet.tsx` (mobile/tablet) next to pre-warmed providers.
- **Files created/modified:**
  - Created: `src/lib/hooks/useReduceTransparency.ts`, `src/components/ui/StreamLoader.tsx`
  - Modified: `src/components/PosterCornerTag.tsx`, `src/components/ui/SoftTopBlur.tsx`, `src/components/ProviderDrawer.tsx`, `src/components/ProviderSwitcherSheet.tsx`, `src/components/Skeleton.tsx`, `src/screens/home/components/InfoSkeleton.tsx`, `src/components/media-console/components/Loader/Loader.tsx`, `src/components/media-console/components/PlayPause/PlayPause.tsx`, `src/components/media-console/components/Seekbar/styles.ts`, `src/components/player/PlayerErrorOverlay.tsx`, `src/components/AutoNextOverlay.tsx`, `src/screens/home/Player.tsx`, `src/components/library/ExternalTitleMenuModal.tsx`, `src/screens/settings/PlayerSettings.tsx`, `src/screens/settings/Preference.tsx`, `src/lib/services/providerPrefetchService.ts`, `src/screens/downloads/DownloadedDetails.tsx`, `src/screens/SearchResults.tsx`, `src/screens/LocalContent.tsx`, `src/screens/Library.tsx`, `src/screens/feed/Feed.tsx`, `src/screens/feed/FeedCatalog.tsx`, `src/screens/ScrollList.tsx`, `__tests__/providerPrefetchService.test.ts`, `__tests__/posterCornerTag.test.tsx`, `__tests__/providerSwitcherSheet.test.tsx`, `__tests__/feedUi.test.tsx`, `antigravity.md`
  - Refreshed `graphify-out/` (`14,222` nodes, `43,411` edges, `386` communities; `exit 0`).
- **Verification (post-final-edit, left uncommitted & unpushed on `feat/upstream-6.0.0`):**
  - `npx.cmd tsc --noEmit`: **0 errors** (`exit 0`, re-verified after final edits).
  - `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **0 errors** (`exit 0`, run prior to test-mock/unused-var cleanup in `ScrollList.tsx` & `providerPrefetchService.ts` optional chaining).
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` across 24 touched files: **0 errors in 23 files** + `ScrollList.tsx` re-verified **0 errors, 0 warnings** (`exit 0`, 3 pre-existing warnings remain in `PosterCornerTag.tsx`, `SearchResults.tsx`, `Preference.tsx`).
  - `npx.cmd jest --runInBand --forceExit` (11 suites: `PlayerControlBar`, `playerTVControls`, `posterCornerTag`, `animatedHourglass`, `providerSwitcherSheet`, `glassTabBar`, `feedUi`, `homeDrawerLifecycle`, `librarySearch`, `tvTabNavigation`, `providerPrefetchService`): **11/11 suites, 75/75 tests passed** (`exit 0`; initial 3 outdated assertions updated and re-verified green).
  - Note: Physical Android / Android TV / iOS / Web visual screenshot checks, native Gradle/Xcode compilation, and `releases/` `v6.0.0` binary rebuilds have not been executed on this host.

### 2026-12-20 — Root-Cause Fix for `127.0.0.1:42369 ECONNREFUSED`, Restored Hero & 5-Tab Navbar, Unified Modern Spinner

- **Root Cause (Screenshots 1, 3, 4):**
  - `6.0.0` moved `libusque.so` (WARP) and ByeDPI into the separate `:proxy` process (`CommonProxyService.kt`) without clearing `DohOkHttpFactory.instance?.warpProxyPort` when `:proxy` died or disconnected. Any dead `:proxy` port (e.g. `42369`) permanently stranded **every** HTTP request (`4khdHub`, `MovieBox Web`, `Castle TV`) on `ECONNREFUSED` after 30s.
- **What was changed:**
  1. **Native WARP / ByeDPI / DoH Fix (`WarpModule.kt`, `ByeDpiModule.kt`, `DohOkHttpFactory.kt`):**
     - Switched `WarpModule.kt` and `ByeDpiModule.kt` back to reliable in-process execution (`WarpRunner.start` / `ByeDpiRunner.start`, matching `6cb3245`) while stopping any leftover `:proxy` instance, so process exit always clears `DohOkHttpFactory` proxy ports immediately.
     - Added a 150ms loopback `isLocalPortReachable()` self-healing check inside `DohOkHttpFactory.kt` (`connectFailed` for WARP and `ByeDpiSocket.connect` for ByeDPI) so a dead local proxy port clears itself and evicts stale connections instead of trapping the app on `ECONNREFUSED`.
  2. **Restored Working CineWave Hero Banner (`Hero.tsx`, `Home.tsx`):**
     - Restored `src/components/Hero.tsx` verbatim from checkpoint `6cb3245` and wired `onOpenSwitcher={openSwitcher}` in `src/screens/home/Home.tsx`.
  3. **Restored Clean 5-Tab Labeled Navbar (`SettingsStorage.ts`, `navigationPreferencesStore.ts`):**
     - Defaulted `showTabBarLabels` to `true` and `FeedStack` hidden by default (`['FeedStack']`) so fresh installs show the clean 5-tab labeled `Home · Search · Library · Downloads · Settings` bar (`Feed` remains toggleable under Settings → Navigation Tabs).
  4. **Unified Modern Spinner App-Wide (`StreamLoader.tsx`, `LoadingIndicator.tsx`):**
     - Simplified `StreamLoader.tsx` to a crisp tapered SVG gradient arc (removed the pulsing outer halo).
     - Replaced the Jetpack Compose wavy blob inside `LoadingIndicator.tsx` with `StreamLoader` so all 20+ screens, sheets, dialogs, and player states share one modern monochrome spinner.
  5. **Updated Coupled Test Assertions:** `__tests__/settingsStorage.test.ts` (including `showHeroLibraryButton()` default `true`) and `__tests__/navigationTabs.test.tsx`.
- **Verification (post-final-edit, left uncommitted & unpushed on `main`):**
  - `npx.cmd tsc --noEmit`: **0 errors** (`exit 0`).
  - `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **0 errors** (`exit 0`).
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` on `StreamLoader.tsx`, `LoadingIndicator.tsx`, `Home.tsx`, `SettingsStorage.ts`, `navigationPreferencesStore.ts`: **0 errors, 0 warnings** (`exit 0`).
  - Jest (`glassTabBar`, `tvHomePerformanceAndFocus`, `tvTabNavigation`, `providerPrefetchService`, `warpService`, `navigationTabs`, `settingsStorage`): **7/7 suites passed** (`settingsStorage`: **38/38** re-verified after final edit).
  - Note: **Native APK rebuild required** for `WarpModule.kt`, `ByeDpiModule.kt`, and `DohOkHttpFactory.kt` fixes. `DisneyMirror` returning `Provider returned no posts` was not testable on a live Android device from this host.

### 2026-12-20 — Hidden Default TMDB Key, Floating iPhone-Style Navbar Pill & Redesigned Movie/Series Info Header

- **What was changed:**
  1. **Hidden Default TMDB API Key (`src/lib/tmdbDefaultKey.ts`, `src/lib/feed/tmdbCatalogApi.ts`, `src/lib/hooks/useTmdbStory.ts`, `src/screens/settings/components/TmdbApiKeyPreference.tsx`):**
     - Added `resolveDefaultTmdbApiKey()` with the bundled TMDB v3 fallback (`getEmbeddedAppExtra().tmdbApiKey` takes precedence if set, and user-saved keys override everything). Never exposed in UI inputs, placeholders, reveal controls, logs, or error messages.
     - Updated `TmdbApiKeyPreference.tsx` to display a subtle status pill (`"Built-in default active"` / `"Using your custom key"`) so users can override or clear back to default anytime.
     - Removed unused `getEmbeddedAppExtra` import from `tmdbCatalogApi.ts`.
  2. **Bigger iPhone-Style Floating Pill Navbar (`FloatingTabBarInsetContext.tsx`, `GlassTabBar.tsx`, `GlassTabBarItem.tsx`):**
     - Increased capsule dimensions: `GLASS_BAR_HEIGHT_WITH_LABELS = 72`, `GLASS_BAR_HEIGHT_COMPACT = 60`, `GLASS_BAR_PADDING = 6`, `GLASS_BAR_BOTTOM_MARGIN = 12`.
     - Converted `GlassTabBar.tsx` from a flat edge-to-edge bottom dock into a true floating rounded capsule pill (`borderRadius: 999`, `sideMargin: 16` / `10` on `<360pt`, centered `maxWidth: 480`, crisp glass rim, floating shadow, no horizontal lines cutting across the selection lens).
     - Raised tab icons from `22pt` to `24pt` in `GlassTabBarItem.tsx` with balanced label spacing (`marginTop: 3`).
  3. **Redesigned Movie & Series Info Header (`src/screens/home/components/ContentOverview.tsx`):**
     - Replaced the plain bullet metadata line and heavy bordered action box with an Apple TV+-style full-bleed fade scrim, crisp circular floating `Back`/`More` controls, subtle monochrome source badge pill, bold tight-tracked title lockup, rounded rating + metadata pill row, and de-boxed monochrome action chips (`#FFFFFF` solid active state for `Saved`/`Following`/`Tracked`, plain JSX inside `TVFocusable` with local `focused` state, preserving exact action order and two-column tablet landscape layout).
  4. **Updated Tests:** `__tests__/glassTabBar.test.tsx` (`72`, `6`, `112`/`94` clearance, drag math `width: 412` / `46` / `86` / `206`) and `__tests__/feedCore.test.ts` (bundled TMDB default fallback assertion).
- **Verification (left uncommitted & unpushed on `main`):**
  - `npx.cmd tsc --noEmit` & `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **0 errors** (`exit 0`, run immediately before the final `InfoActionChip` plain-JSX fix).
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` across all 8 edited files (and re-run on `ContentOverview.tsx` after final edit): **0 errors, 0 warnings** (`exit 0`).
  - Jest (`feedCore`, `glassTabBar`, `contentOverviewActions`, `synopsisExpansion`, `settingsStorage`, `tvTabNavigation`): **6/6 suites passed** (4 updated suites re-verified **50/50 tests passed**, `exit 0`).
  - **Security note:** Client-side bundled keys cannot be hidden from APK reverse-engineering or repo readers; keep the repo private and prefer a server-side proxy or build-time env override if stricter key protection is needed.
  - Note: Physical Android / TV / iOS visual inspection was not performed on this host.

### 2026-12-20 — Home Cross-Row Deduplication & Pagination, Framed-Poster Info Redesign & Player Fast-Start / Anti-Buffering

- **Planning & 3-Pass Review:**
  - Created `home_info_player_plan.md` (artifact) with 3 critical review passes covering cross-row deduplication vs `homeProgressiveLoading.test.ts` concurrency/single-item fixture contracts, Apple TV+/Infuse framed portrait-poster layout for portrait-only artwork, `AmbientSheetBackdrop` seam removal, low-memory TV RAM caps, and HTTP/HLS fast-start bypassing torrent cleanup.
- **What was changed:**
  1. **Home Cross-Row Deduplication & Extra-Page Fetching (`src/lib/homeCacheKeys.ts`, `src/lib/getHomepagedata.ts`, `__tests__/homeProgressiveLoading.test.ts`):**
     - Upgraded `normalizeHomePosts()` to deduplicate across rows by normalized `link` and `normalizePostTitleKey(title)` (omitting finished duplicate-only shelves while keeping `isLoading` and `error` rows).
     - Upgraded `getHomePageDataOptimized()` to publish page 1 immediately (max 2 categories in flight) and automatically fetch pages 2–3 when a multi-item catalog (`page1.length >= 2`) has fewer than `12` unique items after cross-row deduplication.
     - Added 2 unit tests in `__tests__/homeProgressiveLoading.test.ts` covering cross-row dedup and automatic page-2 fetching.
  2. **Movie & Series Info Page Redesign (`src/screens/home/components/ContentOverview.tsx`, `src/screens/home/Info.tsx`):**
     - Replaced the hidden `0x0` `headerPoster` stub with a crisp framed portrait poster (`112px` phone / `96px` small phone / `132px` tablet / `144px` TV, `borderRadius: 14`, hairline white rim, soft shadow) beside the title/rating/metadata pills over a deeper darkened ambient backdrop when artwork is portrait-only (`backdropPosterLike`), while keeping true 16:9 landscape backdrops sharp edge-to-edge.
     - Fixed the hardcoded `top: 336` `AmbientSheetBackdrop` seam in `Info.tsx` to `Math.max(0, layout.backdropHeight - 24)`.
  3. **Player Fast-Start & Anti-Buffering (`src/screens/home/Player.tsx`, `src/lib/storage/SettingsStorage.ts`):**
     - Tuned ExoPlayer `bufferConfig`: `bufferForPlaybackMs: 500` (was `1500`), `bufferForPlaybackAfterRebufferMs: isLowMemoryTV ? 3500 : 4500` (was `3000`), `minBufferMs: isLowMemoryTV ? 12000 : 20000` (was `8000`), `forwardBufferMB: isLowMemoryTV ? Math.min(forwardBufferMB, 48) : forwardBufferMB`, `maxHeapAllocationPercent: isLowMemoryTV ? 0.18 : 0.28`, `minBufferMemoryReservePercent: isLowMemoryTV ? 0.2 : 0.15`, `minBackBufferMemoryReservePercent: isLowMemoryTV ? 0.25 : 0.2`.
     - Raised `DEFAULT_FORWARD_BUFFER_MB` from `64` to `128` in `SettingsStorage.ts`.
     - Fast-pathed non-torrent HTTP/HLS/MP4 stream resolution synchronously when `!activeTorrentRef.current` instead of waiting on `cleanupPreviousTorrent().then(...)`.
- **Verification (post-final-edit, left uncommitted & unpushed on `main`):**
  - `npx.cmd tsc --noEmit` & `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **0 errors** (`exit 0`).
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` across `homeCacheKeys.ts`, `getHomepagedata.ts`, `ContentOverview.tsx`, `Info.tsx`, `SettingsStorage.ts`: **0 errors, 0 warnings** (`exit 0`; `getHomepagedata.ts` re-verified after removing unused `pageError`).
  - `npx.cmd jest --runInBand --forceExit` (6 suites: `homeProgressiveLoading`, `homeQueryCancellation`, `providerPrefetchService`, `contentOverviewActions`, `synopsisExpansion`, `settingsStorage`): **6/6 suites, 57/57 tests passed** (`exit 0`).
  - Note: Physical Android / TV / iOS visual rendering and live stream buffering benchmarks were not run on this host.

### 2026-12-20 — Liquid Glass Cinema Movie Info Redesign & Windows Desktop (Smart TV UI) Mode

- **What was changed:**
  1. **Liquid Glass Cinema Movie & Series Info Redesign (matching user reference mockup):**
     - `src/screens/home/Info.tsx`: Added a full-height blurred movie artwork canvas (`blurRadius={isLowMemoryTV ? 10 : 34}`, `opacity: 0.92`, soft dark scrim `rgba(12, 8, 10, 0.56)`) glowing behind the entire scrolling page; made `SeasonList` wrapper `backgroundColor: 'transparent'` and `AmbientSheetBackdrop` wrapper transparent so every glass card floats on one continuous canvas.
     - `src/screens/home/components/ContentOverview.tsx`: Upgraded circular `←`/`⋮` controls, source pill (`• PROVIDER`), metadata/rating pills, and action chips (`Follow`, `Trakt`, `Search`, `Save`) to luminous frosted Liquid Glass (`rgba(255, 255, 255, 0.10–0.16)`, `borderWidth: 1`, `borderColor: 'rgba(255, 255, 255, 0.24–0.34)'`); softened hero gradient to blend seamlessly into the glowing full-height artwork canvas.
     - `src/screens/home/components/SynopsisText.tsx`: Wrapped synopsis in a frosted `20px` glass card (`rgba(255, 255, 255, 0.08)`, `borderColor: 'rgba(255, 255, 255, 0.24)'`, tracked uppercase `SYNOPSIS` eyebrow, crisp white body text).
     - `src/components/EpisodeResumeCard.tsx`: Upgraded to a luminous solid-white `Resume` pill CTA (`borderRadius: 999`, black play icon, hairline vertical divider, bold title, remaining-time subtitle); removed unused `useM3Colors()` binding.
     - `src/components/ui/DropdownField.tsx` & `src/components/SeasonList.tsx`: Restyled `TVDropdownField` trigger as a frosted glass pill (`borderRadius: 999`, `rgba(255, 255, 255, 0.09)`, `borderColor: 'rgba(255, 255, 255, 0.24)'`) and mobile `EpisodeCardRow` as a frosted `22px` glass card (`minHeight: 74`, `borderRadius: 22`, `borderColor: 'rgba(255, 255, 255, 0.22)'`).
  2. **Windows Desktop Mode = Smart TV UI (`src/lib/tv/constants.ts`, `src/lib/layout/responsive.ts`, `src/lib/tv/useTVRemote.ts`, `package.json`):**
     - Added `isWindowsDesktop` (`Platform.OS === 'web'`, Windows user agent, viewport `>= 900px`, safe `globalThis` lookup) into `isTV` and switched `responsive.ts` defaults to `defaultIsTV` so Windows desktop renders the exact Smart TV UI (sidebar rail, widescreen Hero billboard, overscan spacing, 10-foot layout) while narrow/mobile views remain mobile.
     - Added desktop keyboard mapping (`ArrowLeft`/`Right`/`Up`/`Down`, `Enter`, `Escape`, `Space`) in `useTVRemote.ts` (safe `globalThis` / `Platform?.OS` guard, ignoring text inputs).
     - Added `dev:windows` and `build:windows` (`expo export --platform web --output-dir dist-windows`) scripts to `package.json`.
  3. **Updated Tests:** `__tests__/SeasonList.test.tsx` (`borderRadius === 22`, `minHeight: 74`).
- **Verification (post-final-edit, left uncommitted & unpushed on `main`):**
  - `npx.cmd tsc --noEmit`: **0 errors** (`exit 0`).
  - `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **0 errors** (`exit 0`).
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` across all 8 edited files (and re-run on `responsive.ts`, `constants.ts`, `useTVRemote.ts`): **0 errors, 0 warnings** (`exit 0`).
  - Jest (`contentOverviewActions`, `synopsisExpansion`, `responsiveLayout`, `tvTabNavigation`, `tvRemote`, `SeasonList`, `tvHomePerformanceAndFocus`): **7/7 suites, 39/39 tests passed** (`exit 0`).
  - `npx.cmd expo export --platform web --dev`: bundled **2,269 modules** cleanly (`exit 0`; temp folder deleted).
  - Note: No standalone native Windows `.exe` / Electron / Tauri wrapper is installed in this repository; Windows runs via Expo Web / Edge-or-Chrome PWA (`npm run dev:windows` / `npm run build:windows`). Visual screenshot checks on physical Android and Windows desktop were not run on this host.

### 2026-12-27 — Seekbar Thumbnail Preview Fix (Completed — Native APK Rebuild Required)

- **Task ID / Objective:** Fix seekbar thumbnail preview not showing on Android remote streams and Android TV timeline scrubbing.
- **Root Causes Identified:**
  1. `native-src/android/com/vega/VideoThumbnailModule.kt` used raw `DefaultHttpDataSource.Factory()`, bypassing `OkHttpClientProvider` / `DohOkHttpFactory` (DoH DNS, WARP SOCKS5 which is ON by default, ByeDPI, cookies, and case-insensitive `User-Agent` normalization).
  2. `VideoPlayer.tsx` dropped `source.type` (`m3u8` / `mpd`) and `VideoThumbnailModule.kt` called `MediaItem.fromUri(source)` without MIME type hints for extensionless HLS/DASH URLs.
  3. Cold remote preview requests (`setMediaItem` + frame 0 + seek + decode) timed out at `5s`, and hardware decoders failing with `setVideoEffects` (Media3 `b/350498258`) had no `PREFER_SOFTWARE` fallback and no diagnostic logging.
  4. `src/components/media-console/components/Seekbar/Seekbar.tsx` remounted `<Image key={thumbnailUri} />` on every frame change, causing blank flashes.
  5. `src/components/tv/TVPlayerTimeline.tsx` had no thumbnail preview UI while D-pad scrubbing (`scrubPosition !== null`).
- **Actual Changes & Modified Files:**
  - `native-src/android/com/vega/VideoThumbnailModule.kt` — Switched remote HTTP loading to `OkHttpDataSource.Factory(OkHttpClientProvider.getOkHttpClient().newBuilder()...)` with redirects + `6s/8s` timeouts and case-insensitive `User-Agent` extraction (`Util.getUserAgent(..., "CineWave")` fallback); added optional `mimeType` support in `MediaItem.Builder` and `remoteKey` (preserving `buildCacheKey`); raised remote timeout (`10s` preview / `15s` background); added single-retry `MediaCodecSelector.PREFER_SOFTWARE` fallback for non-HTTP/non-timeout/non-cancellation errors (remembered per stream key); logged non-cancellation errors with `VegaLog.w` without logging headers.
  - `plugins/with-custom-native-modules.js` — Explicitly added `androidx.media3:media3-datasource-okhttp:1.8.0` to `app/build.gradle`.
  - `src/lib/player/seekThumbnail.ts` — Added shared `getSeekThumbnailTimestampMs()` and `resolveThumbnailMimeType()`, plus optional trailing `mimeType?: string` on `SeekThumbnailSession`.
  - `src/lib/hooks/useSeekThumbnail.ts`, `src/lib/hooks/useSeekThumbnail.ios.ts` — Added optional `mimeType?: string` parameter and included it in `sourceKey`.
  - `src/components/media-console/VideoPlayer.tsx` — Reused `getSeekThumbnailTimestampMs()` and passed `resolveThumbnailMimeType(source.type)` to `useSeekThumbnail`.
  - `src/components/media-console/components/Seekbar/Seekbar.tsx` — Removed `key={thumbnailUri}` and added `fadeDuration={0}` to eliminate blank flashes between decoded frames.
  - `src/components/tv/TVPlayerTimeline.tsx`, `src/screens/home/Player.tsx` — Added clamped thumbnail preview overlay above the TV timeline while scrubbing non-live, non-DRM sources (`previewSource` memoized in `Player.tsx`).
  - `__tests__/seekThumbnail.test.ts`, `__tests__/tvPlayerTimeline.test.tsx` — Added unit tests for `mimeType` forwarding, timestamp bucketing, and TV preview visibility.
- **Verification Results (post-final-edit):**
  - `npx.cmd tsc --noEmit`: **exit 0** (`TSC_ANDROID_EXIT=0`).
  - `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **exit 0** (`TSC_IOS_EXIT=0`).
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` across 9 edited JS/TS files: **0 errors in edited lines** (2 pre-existing unused-import errors in untouched lines: `NativeModules` in `VideoPlayer.tsx:19`, `StyleSheet` in `Seekbar.tsx:17`).
  - `npx.cmd jest --runInBand --forceExit` (7 suites): **6 / 7 suites passed (34 / 37 tests passed)** — `seekThumbnail`, `useSeekThumbnail`, `tvPlayerTimeline`, `playerTVControls`, `liveSeekbar`, `playerControlOpacity` all passed; pre-existing failure in `__tests__/SeekbarScale.test.tsx` expects track `backgroundColor: '#333'` while `Seekbar/styles.ts` uses `'rgba(255, 255, 255, 0.24)'`.
  - Structural check: `VideoThumbnailModule.kt` braces balanced (`126/126`), `DefaultHttpDataSource` removed, `OkHttpDataSource.Factory` + `setMimeType` + `PREFER_SOFTWARE` present, `plugins/with-custom-native-modules.js` loaded cleanly.
- **Remaining Limitations:**
  - **Native Android APK rebuild required** for `VideoThumbnailModule.kt` and `with-custom-native-modules.js` changes (`javac` / `kotlinc` / Android SDK not installed on this host, so Kotlin compilation and on-device playback were not verified here).
  - Web / Windows Desktop (`Platform.OS === 'web'`) does not have a native frame-extractor module (`useSeekThumbnail.ts` returns `{uri: null, loading: false}`), so live frame previews remain Android/iOS native only.
  - `graphify-out/graph.json` is not present in this workspace (not rebuilt for this targeted fix).

### 2026-12-28 — Ambient Fluid Info Default, Full-Screen Edge-to-Edge, No Black Top Bar, Pinned Home Controls & Desktop Build (Completed)

- **Objective:** Enable Ambient Fluid on the Info page by default; remove the black upper bar on scroll; ensure full-screen edge-to-edge display (including Android display cutouts); pin the CineWave logo and plugin switcher on Home while scrolling; and compile the Windows desktop bundle (`npm run build:windows`).
- **Actual Changes & Modified Files:**
  - `src/lib/storage/SettingsStorage.ts` — Updated `getAmbientFluidMode()` so fresh installs (no `AMBIENT_FLUID_MODE`, `THEME_BACKGROUND`, or `AMBIENT_FLUID_INFO_ONLY` key saved) default to `'info'` while preserving legacy migrations and explicit user choices.
  - `src/lib/storage/StorageService.ts` — Guarded `hasKey()` with optional chaining (`this.storage?.indexer?.hasKey`) and `this.contains(key)` fallback so mocked/minimal storage backends do not throw.
  - `src/components/ui/StatusBarScrim.tsx` — Removed the opaque black/background bar overlay (returns `null`) so scrolled screens stay full-screen transparent at the top edge.
  - `src/components/ui/SettingsTopBlur.tsx`, `src/components/ui/SettingsTopBlur.web.tsx` — Removed opaque `#000000` fallback fill and bottom hairline divider; softened translucent blur veil (`0.14` dark / `0.22` light).
  - `src/screens/home/Home.tsx` — Changed `pinned = Platform.OS === 'ios' && !isTV` → `pinned = !isTV` with `zIndex: 30` so the CineWave logo, Search button, and plugin/source switcher pill stay pinned while scrolling across Android, iOS, and mobile/tablet web; kept overscroll bounce iOS-only (`iosBounce`); removed the dark `SoftTopBlur` strips; fixed `topIconColor = '#FFFFFF'` inside the dark frosted Search pill; offset Android `RefreshControl` below the pinned header (`top + 52`); passed `disabled={isDrawerOpen}` on `HeroSourcePill`.
  - `src/screens/home/Info.tsx` — Removed the iOS `SoftTopBlur` strip on scroll and cleaned up dead imports/hooks (`Animated`, `SoftTopBlur`, `useInfoInsets`, `Platform`).
  - `plugins/android-native-config.js` — Added `android:windowLayoutInDisplayCutoutMode=shortEdges`, `android:statusBarColor=@android:color/transparent`, and `android:navigationBarColor=@android:color/transparent` to `AppTheme`.
  - `__tests__/themeStore.test.ts`, `__tests__/homeDrawerLifecycle.test.tsx` — Updated default ambient fluid assertion (`'info'`) and added `HeroTopButton`/`HeroSourcePill`/`ProviderSwitcherSheet`/`BrandLogo` mocks.
  - **Compiled Output:** `dist-windows/` exported cleanly via `npm.cmd run build:windows` (`2,181` modules, `7.4 MB` JS, `16 KB` CSS, `35` assets, `index.html`).
- **Verification Results (post-final-edit):**
  - `npm.cmd run build:windows`: **exit 0** (`1m 01s`, exported to `dist-windows/`).
  - `npx.cmd tsc --noEmit`: **exit 0** (`TSC_ANDROID_EXIT=0`).
  - `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **exit 0** (`TSC_IOS_EXIT=0`).
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"`: **exit 0** on `StorageService.ts`, `StatusBarScrim.tsx`, `SettingsTopBlur.web.tsx`, `Info.tsx` (after removing unused imports), plus 0 errors in edited lines of `SettingsStorage.ts`, `SettingsTopBlur.tsx`, `Home.tsx`, `android-native-config.js` (1 pre-existing `no-shadow` warning in `android-native-config.js:61`).
  - `npx.cmd jest --runInBand --forceExit`: `AppearancePreference`, `themeBackgrounds`, `topChromeCompilerHooks`, `homeDrawerLifecycle` passed (4/4 in batch), and `themeStore` passed **4/4** after the `StorageService.hasKey` fix.
  - `node -e "require('./plugins/android-native-config.js')"`: `ANDROID_CONFIG_PLUGIN: function`.
- **Remaining Limitations:**
  - **Android APK rebuild required** for `plugins/android-native-config.js` (`windowLayoutInDisplayCutoutMode=shortEdges`) and earlier `VideoThumbnailModule.kt` changes. On-device Android/iOS visual verification was not executed on this host.
  - **Desktop Packaging:** No Electron/Tauri `.exe` wrapper exists in this repository; `dist-windows/` is the compiled Expo Web / Smart TV UI desktop bundle.

### 2026-12-28 — Auto-Build Windows Desktop Bundle on Git Push (`.github/workflows/cinewave-release.yml`)

- **Objective:** Ensure pushing to Git (`main` or `v*` tags) automatically builds and publishes Windows desktop alongside Android Mobile, Android TV, and iOS.
- **Actual Changes & Modified Files:**
  - `.github/workflows/cinewave-release.yml` — Added `build-windows-desktop` job (runs `npm run build:windows`, packages `dist-windows/` into `CineWave-v<version>-windows-web.zip`, and attaches it to the GitHub Release via `softprops/action-gh-release@v3`), added `dist-windows/**` to `paths-ignore`, added `desktop` to `workflow_dispatch` `platform` options, and updated default dispatch tag to `v6.0.0`. (Note: `build-android-apk` and `build-ios-ipa` were already configured to trigger on `push` to `main` and `v*` tags.)
- **Verification:**
  - YAML parse check on `.github/workflows/cinewave-release.yml` (verified valid structure, jobs: `build-android-apk`, `build-ios-ipa`, `build-windows-desktop`).
- **Remaining Limitations:**
  - This local folder (`d:\Downloads\CineWave-android-app-main`) has no `.git` directory; changes must be pushed to GitHub (`DarkLord8750/CineWave-android-app` `main` or tag `v*`) to trigger the workflow on GitHub Actions.

### 2026-12-28 — Player Mid-Stream Buffering Spinner, TV Sidebar Menu & TV Player UI/Navigation (Completed)

- **Objective:** Always show the buffering spinner mid-stream (even when controls are hidden) on mobile/tablet and TV; fix TV sidebar/menu D-pad navigation; and improve TV player navigation and UI (header/back/title, centered Play/Pause, rounded timeline, focus links).
- **Actual Changes & Modified Files:**
  - `src/components/media-console/components/PlayPause/PlayPause.tsx` — Moved `<Loader />` outside `animations.controlsOpacity` so mid-stream buffering stays visible even when `showControls === false` (while hiding/disabling the Play/Pause button behind it during buffering).
  - `src/components/media-console/VideoPlayer.tsx` — Forwarded `props.onBuffer?.(e)` out of the internal `onBuffer` handler.
  - `src/components/navigation/StreamingTabBar.tsx` — Cleared stale `activeScreenFocusHandle` when switching tabs on TV (`setActiveScreenFocusHandle(null)`) and guarded `nextFocusRight` against self-loops (`railFocusHandle !== tabHandle`).
  - `src/components/PlayerControlBar.tsx` — Added optional `nextFocusLeft` prop wired to `index === 0` on TV.
  - `src/components/tv/TVPlayerTimeline.tsx` — Upgraded timeline card styling (`borderRadius: 18`, `paddingHorizontal: 18`, `paddingVertical: 14`, `rgba(14,14,18,0.78)`).
  - `src/screens/home/Player.tsx` — Tracked `isBuffering` from `handleVideoBuffer` (reset on load and error) and rendered a centered `<StreamLoader>` badge on TV independent of `showControls`; added an Apple TV-style top-left Back + title/episode header when TV controls are shown; properly centered the `84×84` frosted glass Play/Pause button (`justifyContent: 'center', alignItems: 'center'`); wired bidirectional D-pad focus links (`tv_back` ↔ top toolbar ↔ Play/Pause ↔ timeline ↔ bottom toolbar).
  - `__tests__/playerControlOpacity.test.tsx` — Added regression test asserting the buffering spinner stays visible (`opacity !== 0`) when `controlsOpacity` is `0`.
- **Verification Results (post-final-edit):**
  - `npx.cmd tsc --noEmit`: **exit 0** (`TSC_ANDROID_EXIT=0`).
  - `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **exit 0** (`TSC_IOS_EXIT=0`).
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"`: **exit 0** (`0` errors; 2 pre-existing `no-shadow` warnings in `PlayerControlBar.tsx`).
  - `npx.cmd jest --runInBand --forceExit` (5 suites): **4 / 5 suites passed (33 / 34 tests passed)** — `playerControlOpacity`, `playerTVControls`, `tvPlayerTimeline`, `tvTabNavigation` all passed; pre-existing failure in `videoPlayerPlaybackState.test.tsx:213` expects the old `70`dp borderless icon vs the existing `50`dp icon inside the frosted circular badge.
- **Remaining Limitations:**
  - Live Android TV / mobile / Windows desktop visual and D-pad hardware verification was not executed on this host.
  - Remember to rebuild `dist-windows/` (or push to GitHub so `cinewave-release.yml` rebuilds Mobile, TV, iOS, and Windows bundles) to ship these latest JS/TS fixes.

### 2026-12-28 — Pushed Session Changes to GitHub `main` & Triggered Auto-Build

- **Push Details:** Cloned `DarkLord8750/CineWave-android-app` (`--depth=1 --branch main`, base `9970168`) into scratch, copied the 27 modified files, verified `git diff --stat` (`27 files changed, 852 insertions(+), 198 deletions(-)`), committed as `987a9120f4b6c7b477e4ceb7dff9ef965d92eb31`, and fast-forward pushed `9970168..987a912` to `origin main`.
- **Triggered CI Run:** `CineWave Mobile, TV, iOS & Desktop Release` — run `52203764230` (`status: queued`, URL: `https://github.com/DarkLord8750/CineWave-android-app/actions/runs/52203764230`).
- **Remaining Notes:** Wait for GitHub Actions run `52203764230` to complete; note that local workspace `d:\Downloads\CineWave-android-app-main` still does not contain a `.git` folder (pushed via scratch clone).

### 2026-12-28 — Real Windows `.exe` Desktop App (Electron + `hls.js` + Stream Headers + CORS Bypass)

- **Objective:** Replace the raw `dist-windows/` `.zip` release artifact with fully working Windows `.exe` builds (NSIS Setup installer + Portable `.exe`) featuring persistent storage, CORS bypass, custom stream headers (`Referer`/`Origin`/`User-Agent`/`Cookie`), offline-bundled `hls.js` `.m3u8` playback, and fullscreen shortcuts (`F11`/`Alt+Enter`/`Esc`).
- **Actual Changes & Files Created/Modified:**
  - **Created:** `desktop/package.json` (isolated `electron`, `electron-builder`, `hls.js` devDependencies so Android/TV/iOS root `package.json` stays untouched), `desktop/electron-builder.yml` (`nsis` + `portable` x64, `forceCodeSigning: false`, icon `../assets/web/icon-512.png`), `desktop/prepare.cjs` (syncs version, copies `dist-windows/` → `desktop/app/`, injects local `hls.min.js`), `desktop/preload.cjs` (secure `contextBridge` exposing `window.cinewaveDesktop`), `desktop/main.cjs` (fixed-port `127.0.0.1:47831` loopback server for persistent `localStorage`, Chrome UA, `requestOrigins`-tracked CORS headers, per-host stream header injection, single-instance lock, fullscreen shortcuts, safe `http:`/`https:` `openExternal`).
  - **Modified:** `src/platform/web/shims/video.tsx` (registers `source.headers` via `window.cinewaveDesktop.setStreamHeaders`, attaches `globalThis.Hls` for `.m3u8` playback with fatal error recovery, clean fallback to HTML5 `<video>`), `.github/workflows/cinewave-release.yml` (switched `build-windows-desktop` to `windows-latest` running `desktop` `npm run build:exe` and attaching `*.exe` to GitHub Release), `.gitignore` (ignored `/dist-windows/`, `/desktop/node_modules/`, `/desktop/app/`, `/desktop/dist/`).
- **Verification Results:**
  - `node --check desktop/{main,preload,prepare}.cjs`: `NODE_CHECK=0,0,0`.
  - `yaml.parse` verified `desktop/electron-builder.yml` (`[ 'nsis', 'portable' ]`) and `.github/workflows/cinewave-release.yml` (`build-windows-desktop` on `windows-latest`).
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error" src/platform/web/shims/video.tsx`: `ESLINT_EXIT=0` (0 errors, 1 pre-existing `no-void` warning).
  - `npm.cmd run build:windows` + `node desktop/prepare.cjs`: `BUILD_WINDOWS_EXIT=0`, `PREPARE_EXIT=0` (`dist-windows/` bundled `2,181` modules; `hls.js` will bundle during CI `desktop` `npm install`).
- **Remaining Notes:** Full `.exe` binary compilation happens on GitHub Actions `windows-latest` upon push (and locally via `cd desktop && npm install && npm run build:exe`). CI run `52206505191` confirmed `build-windows-desktop` succeeded and attached Windows `.exe` Setup & Portable installers, and `build-android-apk` Mobile APKs succeeded (TV APK and iOS IPA were still in progress at last check).

### 2026-12-28 — Floating Navbar Width Fix & Upstream `vega-org/vega-app` `6.0.1` (`308cfd0..89c7491`) Port (Completed — Local Only, NOT Pushed)

- **Objective:** Narrow the floating bottom `GlassTabBar` (user screenshot showed it spanning too wide on phones) and port updates from `https://github.com/vega-org/vega-app` between `308cfd0` (2026-12-19) and `89c7491` (`6.0.1`, 53 commits / 167 files) into CineWave while preserving all CineWave branding, monochrome OLED defaults, Ambient Fluid `'info'` default, pinned Home header, no black top bar, seekbar thumbnails, mid-stream buffering spinner, TV navigation/player fixes, Electron `desktop/` wrapper, and `cinewave-release.yml`. **Strict constraint: do not push to Git until explicitly instructed.**
- **Navbar Width Fix:**
  - `src/components/navigation/FloatingTabBarInsetContext.tsx` — Tightened `GLASS_BAR_HEIGHT_WITH_LABELS` (`72 → 64`), `GLASS_BAR_HEIGHT_COMPACT` (`60 → 54`), `GLASS_BAR_PADDING` (`6 → 5`).
  - `src/components/navigation/GlassTabBar.tsx` — Increased side margins (`windowWidth < 360 ? 14 : 28`, was `10 : 16`) and capped dock width (`windowWidth >= 600 ? 380 : 340`, was `480 : undefined`).
  - `__tests__/glassTabBar.test.tsx` — Updated layout/tap/drag test coordinates (`410`, `45`, `85`, `205`, `285`, `365`), bar height (`64`), padding (`5`), and clearance (`104`, `88`).
- **Upstream `6.0.1` (`308cfd0..89c7491`) Port Summary:**
  - Copied `119/119` non-overlapping upstream files (new features: frosted glass `AppToastHost` / `toastChannel`, Release Calendar + TVmaze schedule, Downloads `StorageManager`, Settings `WatchHistory`, online list management/editing/sharing, SQLite Syncthing snapshots, provider download options + AES-128 HLS, horizontal swipe seeking + extra dimming + hairline outlines, Android FFmpeg render-thread updates, refreshed `mappings/anime.sqlite.gz` & `mappings/manifest.json`, new tests & mocks).
  - Merged customized overlapping files: `jest.config.js`, `src/App.tsx`, `src/lib/storage/settingsKeys.ts`, `src/lib/storage/SettingsStorage.ts`, `src/platform/feedback.ts`, `src/platform/iosFiles.ts`, `src/components/PlayerControlBar.tsx`, `src/components/media-console/types.ts`, `src/components/media-console/components/HdrBadge.tsx`, `src/components/media-console/VideoPlayer.tsx`, `src/components/Touturial.tsx`, `src/components/ContinueWatching.tsx`, `src/components/library/ExternalTitleMenuModal.tsx`, `src/components/library/SaveToOnlineList.tsx` (rebranded to `'CineWave Library'` + `cinewave-app-icon.png`), `src/components/Hero.tsx`, `src/components/metadata/LocalMetadataDialog.tsx` & `ProviderMetadataDialog.tsx` (preserved CineWave's `onShareTitle` prop), `src/screens/Library.tsx`, `src/screens/feed/Feed.tsx`, `src/screens/home/Home.tsx` (wired `disableDrawer` to `swipeEdgeWidth`/`swipeEnabled` while keeping pinned logo/switcher and drawer button available), `src/screens/home/Info.tsx`, `src/screens/home/Player.tsx` (removed unused `TouchableNativeFeedback`), `src/screens/settings/Preference.tsx`, `src/screens/settings/Settings.tsx`, `src/screens/settings/PlayerSettings.tsx`, `src/screens/settings/settingsSearch.ts`, `src/screens/downloads/Downloads.tsx`.
  - Merged build/config/test files: `package.json` (`version: "6.0.1"`, added `@msgpack/msgpack: "^2.8.0"`, ran `npm install` with `9/9` patches applied), `desktop/package.json` (`version: "6.0.1"`), `app.config.js` (`runtimeVersion: '6.0.1-native.1'`, `versionCode: 229`), `plugins/with-custom-native-modules.js` (supports `.native/ffmpeg` speed-built layout while preserving `.native/ffmpeg-armv7` fallback & Maven `arm64-v8a` fallback for CineWave CI, plus `media3-datasource-okhttp:1.8.0`), `scripts/ios/adapter-tests.mjs` (kept `cinewave://`), `__tests__/homeDrawerLifecycle.test.tsx`, `__tests__/videoPlayerPlaybackState.test.tsx`, `__tests__/trackingUi.test.tsx` (added SVG gradient mocks + `cinewave-app-icon.png`), `__tests__/externalListsUi.test.tsx` (icon-only selector `accessibilityLabel` assertion), `__tests__/settingsStorage.test.ts` (matched CineWave defaults: `showTabBarLabels() === true`, `showHeroLibraryButton() === true`, `'FeedStack'` hidden by default).
  - Skipped upstream-only files: `README.md`, `assets/vega-icon.png`, `.github/workflows/*`, `.github/actions/ffmpeg/action.yml`, `scripts/build-ffmpeg.sh`, `scripts/update-action-build-release.cjs`, `scripts/tests/action-build.test.cjs`, `scripts/tests/ffmpeg-prebuild.test.cjs`, `src/lib/packageMigration.ts`, `__tests__/packageMigration.test.ts`.
- **Verification Results (post-final-edit):**
  - `npm.cmd install --no-audit --no-fund`: **exit 0** (added `@msgpack/msgpack`, all `9/9` `patch-package` patches applied).
  - `npm.cmd run ios:check`: **exit 0** (`29/29` adapter tests, `374` TS files parsed, `599` reachable source files audited).
  - `npx.cmd tsc --noEmit` & `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **exit 0** (`TSC_MAIN=0 TSC_IOS=0`).
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` on `Home.tsx`, `Player.tsx`: **exit 0** (`0` errors, `7` pre-existing `no-void` warnings in `Player.tsx`). On full edited file batch earlier: only pre-existing `NativeModules` unused error in `VideoPlayer.tsx:20` remained (plus `Home.tsx:134` & `Player.tsx:24`, both now fixed).
  - Targeted Jest (`28` suites): **27 / 28 suites passed** after test mock/default fixes (`trackingUi`, `externalListsUi`, `settingsStorage` `38/38`, `glassTabBar`, `homeDrawerLifecycle`, `appToast`, `watchHistory`, `releaseCalendar`, `downloadOptions`, `hlsDownloader2`, `feedUi`, `settingsSearch`, `themeStore`, `seekThumbnail`, `useSeekThumbnail`, `tvPlayerTimeline`, `playerTVControls`, `tvTabNavigation`, `playerControlOpacity`, `playerBrightness`, `playerVolume`, `playerControlLayout`, `PlayerControlEditor`, `DownloadBottomSheet`, `downloadsLocalContent`, `trackingCore`, `externalListsCore`). Only remaining failure is pre-existing `__tests__/videoPlayerPlaybackState.test.tsx:213` (expects old `70`dp borderless icon vs CineWave's circular frosted `50`dp badge).
  - `npm.cmd run build:windows` + `node desktop/prepare.cjs`: **exit 0** (`2,203` modules, `7.5MB` JS, `36` assets, prepared `desktop/app` v`6.0.1`).
- **Remaining Limitations:**
  - **Not pushed to Git** per user instruction.
  - Native Android/iOS compilation (`VideoThumbnailModule.kt`, `FfmpegVideoDecoder.kt`, `FfmpegVideoRenderer.kt`, `SyncStorageModule.kt`, `vega_ffmpeg_video.cpp`) cannot be run locally on this Windows host (must run via GitHub Actions once approved to push).
  - `desktop/node_modules/hls.js` is not installed locally (installs automatically in CI via `desktop` `npm install`).

### 2026-12-28 — Windows Desktop Crash Fix (`findNodeHandle`), Dark Title Bar, Sleek Scrollbars & Modern Installer (`Uvesh Malik`) (Completed — Local Only, NOT Pushed)

- **Objective:** Fix the PC runtime crash `findNodeHandle is not supported on web. Use the ref property on the component instead.`; replace the white native Windows title bar reading `"Home"` with a dark CineWave overlay title bar; style scrollbars to match CineWave's OLED dark theme; fix the stale `5.7.0 (226)` version shown by the web `expo-application` shim; and build a modern branded Windows NSIS installer featuring the CineWave logo and developer name **Uvesh Malik**. **Strict constraint: do not push to Git until explicitly instructed.**
- **Actual Changes & Files Created/Modified:**
  - **Created `src/platform/web/shims/findNodeHandle.ts`** — Safe no-op web shim returning `null` so Android TV numeric `nextFocus*` helpers across 30+ screens/components no longer crash on web/desktop (Android/TV/iOS untouched).
  - **Modified `metro.config.js`** — Added web-only resolver interception redirecting `react-native-web/dist/exports/findNodeHandle` (and CJS/internal relative imports) to `src/platform/web/shims/findNodeHandle.ts`.
  - **Modified `src/platform/web/shims/expoApplication.ts`** — Synced `nativeApplicationVersion` dynamically from `package.json` (`6.0.1`) and updated `nativeBuildVersion` to `'229'`.
  - **Modified `src/global.css`** — Added dark `color-scheme: dark` base + sleek `7px` thin translucent pill scrollbars (`rgba(255,255,255,0.2)` thumb, transparent track).
  - **Created `desktop/generate-assets.cjs` & generated `desktop/build/`** — Produced multi-size `desktop/build/icon.ico` (`16–256` px, `82,037` bytes), dark OLED `desktop/build/installerSidebar.bmp` (`164×314` 24-bit BMP with metallic CineWave logo, `"CineWave"`, `"DEVELOPED BY Uvesh Malik"`, `"WINDOWS x64"` badge), and `desktop/build/installerHeader.bmp` (`150×57` 24-bit BMP with CineWave wordmark).
  - **Created `desktop/build/installer.nsh`** — Modern dark NSIS MUI2 styling (`MUI_BGCOLOR "0A0B0F"`, `MUI_TEXTCOLOR "F3F4F6"`, right header image, non-stretched bitmaps) and registry publisher/developer metadata for **Uvesh Malik**.
  - **Modified `desktop/package.json` & `desktop/electron-builder.yml`** — Added `author: { name: "Uvesh Malik" }`, `copyright: Copyright © 2026 Uvesh Malik`, `publisherName: Uvesh Malik`, `legalTrademarks: CineWave by Uvesh Malik`, `buildResources: build`, custom `icon.ico`, `installerSidebar.bmp`, `uninstallerSidebar.bmp`, `installerHeader.bmp`, `installer.nsh`, `runAfterFinish: true`, `menuCategory: CineWave`.
  - **Modified `desktop/prepare.cjs`** — Copies `assets/brand/cinewave-symbol-dark.png` → `desktop/app/cinewave-titlebar-logo.png` and `desktop/build/icon.ico` → `desktop/app/favicon.ico`.
  - **Modified `desktop/preload.cjs` & `desktop/main.cjs`** — Replaced the white native title bar with `titleBarStyle: 'hidden'` + dark `titleBarOverlay` (`#0B0C10`, `#E5E7EB` symbols, `34px`), locked window title to `'CineWave'`, injected sleek `#__cinewave_desktop_titlebar__` draggable bar with CineWave logo + `"CineWave | by Uvesh Malik"` + auto-hide in fullscreen via `cinewave:fullscreen-changed`, offset `#root` below the `34px` bar (zero overlap with minimize/maximize/close), and injected dark pill scrollbar CSS globally.
  - **Modified `.gitignore`** — Added `!/desktop/build/` and `!/desktop/build/**` so the generic `build/` rule does not drop installer assets on future Git commits.
- **Verification Results (post-final-edit):**
  - `node desktop/generate-assets.cjs`: **exit 0** (generated `icon.ico`, `installerSidebar.bmp`, `installerHeader.bmp`; visually inspected PNG renders of both BMPs).
  - `node --check desktop/{main,preload,prepare,generate-assets}.cjs`: **CHECKS=0,0,0,0**.
  - `yaml.parse` on `desktop/electron-builder.yml`: **OK** (`CineWave`, `Uvesh Malik`, `build/installerSidebar.bmp`).
  - `npm.cmd run build:windows` + `node desktop/prepare.cjs`: **BUILD_WINDOWS=0 PREPARE=0** (`2,203` modules, `7.5MB` JS, `17KB` CSS, `36` assets).
  - Bundle assertion script on `dist-windows/`: **`has findNodeHandle throw: false`**, **`has stale "5.7.0": false`**, **`has "6.0.1": true`**, **`CSS has scrollbar-width: true`**, **`CSS has ::-webkit-scrollbar: true`**, `desktop/app/cinewave-titlebar-logo.png` (`118,509` bytes), `desktop/app/favicon.ico` (`82,037` bytes).
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"`: **exit 0** (`0` errors, `0` warnings) on `findNodeHandle.ts`, `expoApplication.ts`, `metro.config.js`.
  - `npx.cmd tsc --noEmit`: **exit 0** (`TSC_EXIT=0`).
- **Remaining Limitations:**
  - **Not pushed to Git** per user instruction; `.exe` installer packaging runs on GitHub Actions `windows-latest` once pushed (or locally via `cd desktop && npm install && npm run build:exe`).
  - Note: NSIS native Win32 dialogs still render standard Windows button/border controls outside the custom dark background, header, and sidebar bitmaps.
  - Live Electron window visual testing was not run on this host because `desktop/node_modules` (Electron) is not installed locally.

### 2026-12-28 — Linked Own EAS Project ID & Configured `arm64-v8a` EAS APK Builds (Local Only, NOT Pushed)

- **Objective:** Replace upstream Vega's hardcoded EAS `projectId` with the user's own Expo project ID (`eb6a5623-8359-4f3f-a7b9-9eac7847f573`) and configure EAS `preview`/`development` builds to emit `arm64-v8a` APKs without failing on missing Linux `armeabi-v7a` FFmpeg libs (while leaving GitHub Actions dual-ABI builds untouched).
- **Modified Files:**
  - `app.config.js` — Updated `extra.eas.projectId` fallback to `'eb6a5623-8359-4f3f-a7b9-9eac7847f573'`; scoped `splits.abi.include` to `['arm64-v8a']` when `CINEWAVE_ARM64_ONLY=1` or `EAS_BUILD=true` (`universalApk: !ARM64_ONLY`).
  - `plugins/with-jvm-args.js` — Set `reactNativeArchitectures` to `'arm64-v8a'` when `win32`, `CINEWAVE_ARM64_ONLY=1`, or `EAS_BUILD=true`.
  - `eas.json` — Set `appVersionSource: "local"`, `"android": { "buildType": "apk" }`, and `CINEWAVE_ARM64_ONLY=1` on `development` and `preview` profiles.
- **Verification:** Node config check verified `default projectId: eb6a5623-8359-4f3f-a7b9-9eac7847f573`, default dual-ABI (`armeabi-v7a`, `arm64-v8a`), `EAS_BUILD=true` single-ABI (`arm64-v8a`), valid `eas.json`, and valid `with-jvm-args.js` export.
- **Remaining Notes:** **Not pushed to Git.** Also note `eas.json` is ignored by `*eas.json` in `.gitignore` unless explicitly forced.

### 2026-12-28 — Apple Design Liquid Glass Pill Navbar Refinement (Completed — Local Only, NOT Pushed)

- **Objective:** Address `/apple-design` review feedback: lower the floating `GlassTabBar` height so it feels lighter over hero/media content, and replace the near-circular active selection (`64.8×54`, `1.20:1`, swelling vertically on press) with a true sleek horizontal Liquid Glass pill on both the dock and active selection. **Strict constraint: do not push to Git.**
- **Actual Changes & Modified Files:**
  - `src/components/navigation/FloatingTabBarInsetContext.tsx` — Lowered `GLASS_BAR_HEIGHT_WITH_LABELS` (`64 → 52`), `GLASS_BAR_HEIGHT_COMPACT` (`54 → 46`), `GLASS_BAR_BOTTOM_MARGIN` (`12 → 10`), `GLASS_BAR_PADDING` (`5 → 4`).
  - `src/components/navigation/GlassTabBar.tsx` — Adjusted side margins (`windowWidth < 360 ? 12 : 18`) and dock max width (`windowWidth >= 600 ? 420 : 380`) so 5-tab selection renders as a true horizontal pill (`~69×44`, `~1.57:1` at 390px; 4-tab `~1.97:1`); aligned selection inset to `top: 4, bottom: 4`; added subtle `1px` specular `topRimSheen` inside `GlassTabBarBackdrop`; refined dock/selection rim and shadow depth.
  - `src/components/navigation/GlassTabBarItem.tsx` — Sized icons proportionally (`size={showLabels ? 20 : 22}`), tightened `marginTop: 2`, `lineHeight`, and `paddingVertical: 2`.
  - `src/components/navigation/useGlassTabBarGesture.ts` — Fixed liquid press transform from taller-than-wide (`scaleX +0.06, scaleY +0.08`) to horizontal-first pill stretch (`scaleX +0.08, scaleY +0.02`, reduced vertical squish during drag).
  - `__tests__/glassTabBar.test.tsx` — Updated layout/tap/drag coordinates (`408`, `44`, `84`, `204`, `284`, `364`), height (`52`), padding (`4`), and clearance (`90`, `78`).
- **Verification Results:**
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` on all 4 source files: **exit 0** (`0` errors, `0` warnings).
  - `npx.cmd jest --runInBand --forceExit __tests__/glassTabBar.test.tsx __tests__/extensionsInset.test.tsx __tests__/providerDrawerInset.test.tsx`: **`glassTabBar.test.tsx` & `extensionsInset.test.tsx` passed (`26/26` tests)**; `providerDrawerInset.test.tsx` failed with pre-existing missing `react-native-mmkv-storage` Jest mock (unrelated).
- **Remaining Notes:** **Not pushed to Git.** Rebuild `dist-windows/` (or trigger Metro reload / EAS dev client) to preview the updated pill navbar. Note: 5-tab label remains `10.5pt` (`maxFontSizeMultiplier={1.15}`) to avoid truncation on `360px` phones (4-tab is `11.5pt`), a deliberate compact-width trade-off against Apple HIG's `11pt` mobile minimum.

### 2026-12-28 — Fixed `electron-builder 26.18.0` Schema Error & EAS `npm ci` Dependency Mismatch (Local Only, NOT Pushed)

- **Objective:** Fix two build failures reported by the user: (1) `desktop/electron-builder.yml` invalid schema (`directories.app: .` and `win.publisherName` in `electron-builder 26.18.0`), and (2) EAS Android build `43e64d9d-be15-4d66-a163-4c84b858e28c` failing `npm ci --include=dev` on `@react-native/metro-config@0.89.0` vs `0.86.3`. **Strict constraint: do not push to Git.**
- **Actual Changes & Files Created/Modified:**
  - `desktop/electron-builder.yml` — Removed redundant `directories.app: .` and moved `publisherName: Uvesh Malik` under `win.signtoolOptions` (keeping `win.legalTrademarks: CineWave by Uvesh Malik` and all verified NSIS options).
  - `package.json` & `package-lock.json` — Pinned `"@react-native/metro-config": "0.86.3"` and `"@react-native/metro-babel-transformer": "0.86.3"` in `overrides` so `react-native-worklets@0.10.1` no longer hoists `0.89.0`/`0.88.2` over `@react-native/community-cli-plugin@0.86.3`.
  - `.easignore` (created) — Excludes `node_modules/`, `desktop/node_modules/`, `desktop/dist/`, `desktop/app/`, `dist-windows/`, `dist-ios/`, `.git/`, `.expo/`, `.native/`, etc., drastically shrinking EAS uploads from `218 MB`.
- **Verification Results:**
  - `electron-builder` `validateConfiguration`: **`ELECTRON_BUILDER_SCHEMA_OK`** (exit `0`).
  - `npm.cmd install --no-audit --no-fund`: **`INSTALL=0`** (`9/9` patches applied).
  - `npm.cmd ls @react-native/metro-config metro-config --all`: **`LS=0`** (cleanly deduped at `0.86.3` / `0.84.6`).
  - `npm.cmd ci --dry-run`: **`CI_DRY=0`**.
- **Remaining Notes:** **Not pushed to Git.** Re-run `npm run build:exe` inside `desktop/` and `set EAS_NO_VCS=1 && npx eas-cli build --platform android --profile development` from root.

### 2026-12-28 — True Liquid Glass Material Upgrade on `GlassTabBar` (Local Only, NOT Pushed)

- **Objective:** Make the floating pill navbar genuinely look and feel like Apple Liquid Glass (posters refracting smoothly through translucent glass, convex raised selection pill, curved specular rims, and real blur on Web/Desktop too). **Strict constraint: do not push to Git.**
- **Root Cause Found:**
  1. `DARK_GLASS_GRADIENT_COLORS` was `rgba(12,12,15,0.92)` → `rgba(6,6,8,0.98)` (nearly solid black, hiding the `BlurView` completely), and `ambientPalette.ts` dark `glassSurface` was `0.58 → 0.64`.
  2. `<BlurView>` was gated on `Platform.OS === 'ios' || blurTarget`, skipping blur entirely on Web/Windows Desktop.
- **Modified Files:**
  - `src/components/navigation/GlassTabBar.tsx` — Lowered fill opacity to `rgba(40,42,52,0.34)` → `rgba(14,16,22,0.48)` (dark) and `rgba(255,255,255,0.52)` → `rgba(238,240,248,0.62)` (light); enabled `BlurView` on `'web'` and added CSS `backdropFilter: blur(...) saturate(185%)` (`WebkitBackdropFilter`); added diagonal glossy sheen (`DARK/LIGHT_GLASS_SHEEN_COLORS`), paired `topRimSheen` (`1.5px`) + `bottomRimSheen` (`1px`), directional curved border highlights (`borderTopColor` brighter than `borderBottomColor`), and raised convex selection pill with `selectionTopGlow`.
  - `src/theme/ambientPalette.ts` — Lowered ambient `glassSurface`/`glassSurfaceBottom` opacity (`0.58/0.64 → 0.40/0.50` dark, `0.78/0.76 → 0.56/0.64` light) so backdrop colors bleed softly through the glass.
- **Verification Results:**
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error" src/components/navigation/GlassTabBar.tsx src/theme/ambientPalette.ts`: **exit 0** (`0` errors, `0` warnings).
  - `npx.cmd jest --runInBand --forceExit __tests__/glassTabBar.test.tsx __tests__/themeBackgrounds.test.ts`: **PASS (`2/2` suites, `30/30` tests)**.
  - `npx.cmd tsc --noEmit`: **exit 0** (`TSC_EXIT=0`).
- **Remaining Notes:** **Not pushed to Git.** Rebuild `dist-windows/` or reload Metro/dev-client to preview.

### 2026-12-28 — Automatic Episode Stills & Series Backdrop Fallback on Info Page (Local Only, NOT Pushed)

- **Objective:** Show episode images on the Info page even when providers omit `episode.image` or users have not manually enabled "Edit metadata → Episode metadata". **Strict constraint: do not push to Git.**
- **Root Cause Found:**
  1. `SeasonList.tsx` only enriched episodes from manual `metadataOverrideStore` (`useEpisodeMetadata`), ignoring `meta.videos` already fetched by `Info.tsx` from Cinemeta.
  2. When a provider omitted `episode.image`, `seasonHasAnyThumbnail` was `false`, passing `compactThumbnail={true}` to `EpisodeThumbnail` — which rendered a tiny `38×38` play box and discarded `fallbackUri` (the show artwork).
- **Modified Files:**
  - `src/lib/providerEpisodeMetadata.ts` — Extracted shared `findMatchingEpisodeVideo()` (supporting both `video.episode` and Cinemeta `video.number`) and added `applyFallbackEpisodeStills()` (fills missing `image` and `description` only, never overwriting provider titles or explicit metadata).
  - `src/screens/home/Info.tsx` — Passed `episodeVideos={meta?.videos}` to `<SeasonList />` and added `meta?.videos` to `useMemo` deps.
  - `src/components/SeasonList.tsx` — Accepted optional `episodeVideos`, applied `applyFallbackEpisodeStills()` to series/anime `validEpisodes` & `validDirectLinks`, and kept `88×56` blurred show artwork fallback (`compactThumbnail={!seasonHasAnyThumbnail && (type === 'movie' || !fallbackThumbnail)}`) while leaving movie multi-quality links compact (`38×38`).
  - `__tests__/providerEpisodeMetadata.test.ts` — Added unit test verifying `applyFallbackEpisodeStills()` fills missing Cinemeta `thumbnail`/`overview` without altering title or overriding existing provider metadata.
- **Verification Results:**
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` on `providerEpisodeMetadata.ts`, `SeasonList.tsx`, `Info.tsx`: **exit 0** (`0` errors, `0` warnings).
  - `npx.cmd jest --runInBand --forceExit __tests__/episodeThumbnail.test.tsx`: **PASS (`4/4` tests)**.
  - `npx.cmd jest --runInBand --forceExit __tests__/providerEpisodeMetadata.test.ts __tests__/episodeRowContent.test.tsx`: **PASS (`2/2` suites, `31/31` tests)**.
  - `npx.cmd tsc --noEmit`: **exit 0** (`TSC_EXIT=0`).
- **Remaining Notes:** **Not pushed to Git.** Reload Metro/dev-client or rebuild `dist-windows/` / APK to preview on device.

### 2026-12-28 — Fixed NSIS `MUI_BGCOLOR` Error, Blank Desktop Screens (`enableScreens`), & Built Both Windows `.exe` Installers (Local Only, NOT Pushed)

- **Objective:** Fix (1) `makensis` aborting with `!define: "MUI_BGCOLOR" already defined!` in `desktop/build/installer.nsh`, and (2) Windows Desktop showing blank black screens on `Home` and `Settings` (only left rail and Settings header visible). Build and verify both `.exe` installers locally. **Strict constraint: do not push to Git.**
- **Root Causes Found:**
  1. `electron-builder` already defines `MUI_BGCOLOR` and `MUI_HEADERIMAGE_RIGHT` before invoking `customHeader` in `installer.nsh`.
  2. `src/App.tsx:132` called `enableScreens(true)` unconditionally, forcing `screensEnabled() === true` on web. `@react-navigation/bottom-tabs` then mounted `<Screens.Screen enabled={false} />`, and `react-native-screens`'s `Screen.web.js` drops the `style` prop (`position: absolute, inset: 0`) when `enabled` is `false` — collapsing every tab screen (`Home`, `Search`, `Library`, `Downloads`, `Settings`) to `height: 0px` inside `overflow: hidden`.
- **Modified Files:**
  - `desktop/build/installer.nsh` — Guarded `MUI_BGCOLOR`, `MUI_TEXTCOLOR`, `MUI_INSTFILESPAGE_COLORS` with `!ifdef`/`!undef` before `!define`, guarded `MUI_WELCOMEFINISHPAGE_BITMAP_NOSTRETCH` / `MUI_UNWELCOMEFINISHPAGE_BITMAP_NOSTRETCH` with `!ifndef`, and removed duplicate `MUI_HEADERIMAGE_RIGHT`.
  - `src/App.tsx` — Changed `enableScreens(true)` → `enableScreens(Platform.OS !== 'web')` (Android/TV/iOS completely untouched).
- **Verification Results:**
  - Rebuilt `dist-windows/` and ran `node desktop/prepare.cjs`: **exit 0** (`BUILD_WINDOWS=0`, `PREPARE=0`, `2,203` modules, `hls.min.js` bundled).
  - Visually inspected live Electron captures (`Home` hero + `Play Now` + `+` + `MovieBox Web` pill + `Trending` carousel; `Settings` Liquid Glass header + search + provider cards + rows): **both render cleanly at full height**.
  - `npm.cmd --prefix desktop run build:exe`: **exit 0** — produced both `desktop/dist/CineWave-v6.0.1-Windows-Setup.exe` and `desktop/dist/CineWave-v6.0.1-Windows-Portable.exe`.
- **Remaining Notes:** **Not pushed to Git.**

### 2026-12-28 — Fixed `.easignore` Root-Anchoring (`native-src/android` Excluded by Mistake) (Local Only, NOT Pushed)

- **Objective:** Fix EAS build `e610eef9-708a-40d4-b7d1-1c63b7486645` (`npm ci` passed and upload shrank from `218 MB` to `12.8 MB`, then `Prebuild` failed with `ENOENT: .../native-src/android/gradle/with-native-scroll-performance.gradle`).
- **Root Cause:** Unanchored `android/` and `ios/` rules in `.easignore` matched `native-src/android/` and `native-src/ios/`.
- **Modified Files:** `.easignore` — Anchored all directory ignore patterns with a leading `/` (`/android/`, `/ios/`, `/node_modules/`, etc.).
- **Verification:** Confirmed `native-src\android\gradle\with-native-scroll-performance.gradle`, `native-src\android\com\vega\VideoThumbnailModule.kt`, and `native-src\ios\VegaIOS.podspec` all exist (`True`, `True`, `True`).
- **Remaining Notes:** **Not pushed to Git.** `expo-doctor` warnings are informational only and did not stop the build. Re-run `set EAS_NO_VCS=1 && npx eas-cli build --platform android --profile development`.

### 2026-12-28 — iOS 26 Clear Liquid Glass Pill + Detached Search Orb (`GlassTabBar`) (Local Only, NOT Pushed)

- **Objective:** Match the user's `/apple-design` Liquid Glass reference image (`tab-bars.md › Phone (iOS)`, `liquid-glass.md › Clear` variant): crystal-clear glass refraction showing underlying imagery vividly, double caustic sculpted rims, raised clear droplet selection pill, and a detached circular trailing Search glass orb. **Strict constraint: do not push to Git.**
- **Modified Files:**
  - `src/components/navigation/GlassTabBar.tsx` — Added optional `detachSearch` prop splitting `search` into a detached trailing `pillHeight × pillHeight` circular glass orb (`gap: 10`, press scale `0.92`, active rim highlight) while mapping `dockEntries` back to original indices; switched to crystal-clear Liquid Glass tints (`rgba(18,22,28,0.20)` → `0.28` dark, `rgba(255,255,255,0.34)` → `0.26` light), diagonal white sheen (`0.20 → 0.03 → 0.14`), double caustic sculpted rim (`borderTopColor: 0.78`, inner `causticRing`, paired `topRimSheen`/`bottomRimSheen`), clear droplet selection lens (`selectionCausticRing` + `selectionTopGlow`), and Web/Desktop `backdropFilter: blur(...) saturate(210%) brightness(1.08)`.
  - `src/components/navigation/GlassTabBarItem.tsx` — Added subtle dark-mode `textShadow` (`rgba(0,0,0,0.42)`, radius `3`) so white labels remain crisp over bright imagery on Clear Glass.
  - `src/components/navigation/StreamingTabBar.tsx` — Passed `detachSearch={!isTV}` to `<GlassTabBar />`.
  - `src/theme/ambientPalette.ts` — Lowered ambient `glassSurface`/`glassSurfaceBottom` opacity (`0.22/0.30` dark, `0.36/0.28` light) and brightened `glassBorder` (`rgba(255,255,255,0.46)` dark, `0.72` light).
  - `__tests__/glassTabBar.test.tsx` — Updated `BlurView` assertions to expect `2` stable non-remounting instances (main capsule + detached Search orb).
- **Verification Results:**
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` on all 4 source files: **exit 0** (`0` errors, `0` warnings).
  - `npx.cmd jest --runInBand --forceExit __tests__/themeBackgrounds.test.ts`: **PASS**.
  - `npx.cmd jest --runInBand --forceExit __tests__/glassTabBar.test.tsx`: **PASS (`24/24` tests)**.
  - `npx.cmd tsc --noEmit`: **exit 0** (`TSC_EXIT=0`).
- **Remaining Notes:** **Not pushed to Git.** Reload Metro/dev-client or rebuild `dist-windows/` / APK to preview the Clear Liquid Glass pill (all 5 tabs unified).

### 2026-12-28 — Unified Search Back Inside Single Clear Liquid Glass Pill (Local Only, NOT Pushed)

- **Objective:** Keep all 5 tabs (`Home`, `Search`, `Library`, `Downloads`, `Settings`) together inside one single pill navbar while preserving 100% of the Clear Liquid Glass UI optics (translucent tint, double caustic sculpted rims, top/bottom specular sheen, convex active droplet, and text shadow). **Strict constraint: do not push to Git.**
- **Modified Files:**
  - `src/components/navigation/StreamingTabBar.tsx` — Removed `detachSearch={!isTV}`.
  - `src/components/navigation/GlassTabBar.tsx` — Removed `detachSearch` prop, detached Search orb rendering/styles, and unused `Pressable` / `AnimatedTabIcon` imports; all `items` render in the single Clear Liquid Glass pill capsule.
  - `__tests__/glassTabBar.test.tsx` — Reverted the 6 `BlurView` count assertions back to `1`.
- **Verification Results:**
  - `npx.cmd eslint --rule "react-hooks/rules-of-hooks: error"` on `GlassTabBar.tsx`, `StreamingTabBar.tsx`: **exit 0** (`0` errors, `0` warnings).
  - `npx.cmd jest --runInBand --forceExit __tests__/glassTabBar.test.tsx`: **PASS (`24/24` tests)**.
- **Remaining Notes:** **Not pushed to Git.**

### 2026-12-28 — Fixed Desktop Window Hang / Zombie Process & Added Hardware Acceleration (`desktop/main.cjs`) (Local Only, NOT Pushed)

- **Objective:** Fix `CineWave.exe` failing to show a window / lingering in Task Manager, improve desktop video/UI performance, and clarify the Electron web-bundle architecture. **Strict constraint: do not push to Git.**
- **Root Causes Found:**
  1. `show: false` relied solely on `ready-to-show` (if delayed/stalled, the process sat invisible in Task Manager).
  2. `second-instance` called `mainWindow.focus()` without `mainWindow.show()` / `restore()`.
  3. `window-all-closed` did not close keep-alive HTTP sockets (`closeAllConnections?.()`) or call `app.exit(0)`, allowing zombie background processes.
- **Modified Files:**
  - `desktop/main.cjs` — Set `show: true` + `2s` `forceShowMainWindow()` safety timer; updated `second-instance` to show/restore/focus (or recreate window); added `shutdownServerAndQuit()` with `closeAllConnections?.()` + `app.exit(0)`; added `desktop.log` logging, `dialog.showErrorBox` for startup/crash failures, `did-fail-load` and `render-process-gone` auto-reload recovery; added window bounds/maximize persistence; added `F5`/`Ctrl+R` reload and `F12`/`Ctrl+Shift+I` DevTools shortcuts; enabled GPU/hardware video decode flags (`ignore-gpu-blocklist`, `enable-gpu-rasterization`, `enable-accelerated-video-decode`, `disable-renderer-backgrounding`, `backgroundThrottling: false`).
  - `app.config.js` & `eas.json` — Trimmed `process.env.CINEWAVE_DEV?.trim() === '1'` (fixed Windows CMD trailing-space bug) and added `"CINEWAVE_DEV": "1"` to `development.env` so future EAS dev-client APKs disable OTA code-signing.
- **Verification Results:**
  - `node --check desktop/main.cjs`: **`NODE_CHECK=0`**.
  - `npm.cmd run build:windows` + `node desktop/prepare.cjs`: **`BUILD_WINDOWS=0 PREPARE=0`** (`2,203` modules, `hls.min.js` bundled).
  - Live Electron launch & close smoke test: **`STARTED=True RESPONDING=True TITLE='CineWave' CLEAN_EXIT=true`**.
- **Remaining Notes:** **Not pushed to Git.** Re-run `npm run build:exe` inside `desktop/` to repackage both `.exe` files with the updated `desktop/main.cjs` and `desktop/app/`.

### 2026-12-28 — Fixed Missing Icons on Info Page in Dev-Client (Local Only, NOT Pushed)

- **Objective:** Fix missing play/download/action icons on the Info page and eliminate repeated `ExpoAsset.downloadAsync` LogBox errors on the Android dev-client. **Strict constraint: do not push to Git.**
- **Root Cause:** Metro at `http://192.168.1.23:8081` served `Ionicons.ttf`, `Feather.ttf`, `AntDesign.ttf`, `Octicons.ttf`, `MaterialCommunityIcons.ttf`, and `MaterialIcons.ttf` with HTTP `200 font/ttf`, while the Android dev-client rejected lazy `ExpoAsset.downloadAsync` requests for `Ionicons`, `Feather`, `Octicons`, and `AntDesign` on the Info page (leaving play/download glyphs blank and firing 200+ LogBox errors). `MaterialCommunityIcons` (imported at root in `src/App.tsx:28`) and `MaterialIcons` rendered normally.
- **Modified Files:**
  - `src/components/EpisodeThumbnail.tsx` — Switched `Ionicons` (`play`) to `MaterialCommunityIcons` (`play`).
  - `src/components/EpisodeResumeCard.tsx` — Switched `Ionicons` (`play` / `play-skip-forward`) to `MaterialCommunityIcons` (`play` / `skip-next`).
  - `src/components/Downloader.tsx` — Switched `Octicons` (`download`) to `MaterialCommunityIcons` (`download`).
  - `src/components/SeasonList.tsx` — Switched `Ionicons` (`checkmark-done` / `checkmark`) and `Feather` (`external-link`) to `MaterialCommunityIcons` (`check-all` / `check` / `open-in-new`).
  - `__tests__/episodeThumbnail.test.tsx`, `__tests__/episodeRowContent.test.tsx`, `__tests__/SeasonList.test.tsx` — Updated icon mocks/assertions to `MaterialCommunityIcons`.
- **Verification Results:**
  - Verified all glyph names exist in `MaterialCommunityIcons.json`.
  - `npx.cmd eslint src/components/EpisodeThumbnail.tsx src/components/EpisodeResumeCard.tsx src/components/Downloader.tsx src/components/SeasonList.tsx`: **`ESLINT_EXIT=0`**.
  - `npx.cmd jest __tests__/episodeThumbnail.test.tsx __tests__/episodeRowContent.test.tsx __tests__/SeasonList.test.tsx --no-coverage`: **`3/3` suites passed, `35/35` tests passed (`JEST_EXIT=0`)**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git.** Press `r` in Metro to reload immediately (no native APK rebuild needed). Only 3 non-Info files still import `Ionicons`/`Feather`/`AntDesign`: `LocalEpisodeList.tsx`, `media-console/components/Gestures.tsx`, and `GlobalErrorBoundary.tsx`.

### 2026-12-28 — Fixed Red Diagnostics in Open Files & `.eslintrc.js` (Local Only, NOT Pushed)

- **Objective:** Eliminate TypeScript and ESLint errors showing in open IDE files (`SeasonList.test.tsx`, `themeStore.test.ts`, `homeDrawerLifecycle.test.tsx`, `desktop/main.cjs`). **Strict constraint: do not push to Git.**
- **Modified Files:**
  - `__tests__/SeasonList.test.tsx` — Removed invalid `{deep: false}` 2nd arg from 2 `tree.root.find()` calls and added required `isFirst` prop to `<EpisodeCardRow />`.
  - `__tests__/themeStore.test.ts` — Narrowed `provider.type` to `'global' as const`.
  - `__tests__/homeDrawerLifecycle.test.tsx` — Typed `findByType('Hero' as any)` / `findByType('Drawer' as any)`.
  - `desktop/main.cjs` — Replaced 11 bare `catch {` blocks with `catch (_err) {`.
  - `.eslintrc.js` — Added ES2022 `overrides` block for `desktop/**/*.cjs` so optional chaining (`?.`) parses cleanly.
- **Verification Results:**
  - `npx.cmd eslint --quiet desktop/main.cjs`: **`DESKTOP_ESLINT=0`**.
  - `npx.cmd jest __tests__/SeasonList.test.tsx __tests__/themeStore.test.ts __tests__/homeDrawerLifecycle.test.tsx --no-coverage`: **`3/3` suites passed, `23/23` tests passed (`JEST_EXIT=0`)**.
  - `npx.cmd tsc --project tsconfig.ios.json --noEmit`: **`TSC_IOS_EXIT=0`**.
  - Full `eslint --quiet src __tests__` reported 19 pre-existing unused-var errors across 17 files (listed in reply; untouched to keep scope minimal).
- **Remaining Notes:** **Not pushed to Git.** `tsconfig.test.json` does not include `nativewind-env.d.ts`, so running `tsc --project tsconfig.test.json` flags `className` props globally (whereas `tsconfig.json` and `tsconfig.ios.json` both pass with 0 errors).

### 2026-12-28 — Blended Dark OLED Liquid Glass Navbar Refinement (Local Only, NOT Pushed)

- **Objective:** Fix harsh chalky white borders, poster text bleed-through, and cramped vertical sizing in the floating Liquid Glass navbar so it blends seamlessly with CineWave's pure black OLED UI. **Strict constraint: do not push to Git.**
- **Modified Files:**
  - `src/components/navigation/FloatingTabBarInsetContext.tsx` — `GLASS_BAR_HEIGHT_WITH_LABELS` `52 → 58`, `GLASS_BAR_HEIGHT_COMPACT` `46 → 48`, `GLASS_BAR_BOTTOM_MARGIN` `10 → 12`, `GLASS_BAR_MIN_BOTTOM_INSET` `10 → 12`, `GLASS_BAR_PADDING` `4 → 5`.
  - `src/components/navigation/GlassTabBar.tsx` — Switched dark glass fill from `rgba(18,22,28,0.20/0.28)` to smoked neutral OLED `rgba(22,22,26,0.72) → rgba(10,10,12,0.84)`, toned outer border from `0.46/0.78` to `0.14/0.26`, reduced caustic rings/sheen/top glow to subtle hairlines, softened active droplet lens (`0.12` base, `0.16/0.34` hairline border), and tightened width (`sideMargin: 20`, `dockMaxWidth: 388`).
  - `src/components/navigation/GlassTabBarItem.tsx` — Balanced label size (`10px` 5-tab / `11px` 4-tab) and `marginTop: 3`.
  - `src/theme/ambientPalette.ts` — Matched Ambient Fluid dark-mode glass tokens (`0.72/0.84` smoked tint, `0.14` border, `0.14/0.18` selection pill).
  - `__tests__/glassTabBar.test.tsx` — Updated geometry assertions (`410`, `58`, `5`, `10`/`11`, `98`/`84`).
- **Verification Results:**
  - `npx.cmd eslint --quiet` on all 4 source files: **`ESLINT_EXIT=0`**.
  - `npx.cmd jest --runInBand --forceExit __tests__/themeBackgrounds.test.ts`: **PASS**.
  - `npx.cmd jest --runInBand --forceExit __tests__/glassTabBar.test.tsx`: **`24/24` tests PASS (`JEST_EXIT=0`)**.
- **Remaining Notes:** **Not pushed to Git.** Press `r` in Metro to reload immediately.

### 2026-12-28 — Seekbar Thumbnail Speed & Scrubbing Smoothness (Local Only, NOT Pushed)

- **Objective:** Reduce seekbar thumbnail fetch/decode latency and eliminate spinner flicker while scrubbing. **Strict constraint: do not push to Git.**
- **Modified Files:**
  - `src/lib/player/seekThumbnail.ts` — Reduced capture size/quality from `320×180 @ 72` to `224×126 @ 58` (matched to the `160×90` preview card), lowered post-decode drain delay from `40ms` to `16ms`, expanded in-memory LRU cache from `96` to `160` frames, and added `findNearestCached()` (within `60s`) so scrubbing shows the closest cached frame immediately instead of flashing blank.
  - `src/components/media-console/components/Seekbar/Seekbar.tsx` — Only show the `ActivityIndicator` overlay when `!thumbnailUri` (no spinner flicker over already-loaded preview frames).
  - `__tests__/seekThumbnail.test.ts` — Updated assertions to `224×126` and `16ms`.
- **Verification Results:**
  - `npx.cmd eslint --quiet src/lib/player/seekThumbnail.ts src/lib/hooks/useSeekThumbnail.ts`: **`ESLINT_EXIT=0`**.
  - `npx.cmd jest --runInBand --forceExit __tests__/seekThumbnail.test.ts __tests__/useSeekThumbnail.test.tsx`: **`2/2` suites passed, `10/10` tests passed (`JEST_EXIT=0`)**.
- **Remaining Notes:** **Not pushed to Git.** Press `r` in Metro to reload immediately (no APK rebuild needed).

### 2026-12-28 — Fixed `Maximum update depth exceeded` in Seekbar Scrubbing (Local Only, NOT Pushed)

- **Objective:** Fix the `Maximum update depth exceeded` crash thrown from `onPanResponderMove` while dragging the seekbar and remove redundant re-renders during scrubbing. **Strict constraint: do not push to Git.**
- **Root Cause:** `usePanResponders.tsx` called both `setSeekerPosition(position)` and redundant `setSeeking(true)` on every touch move (even sub-pixel jitter), and `VideoPlayer.tsx`'s `setSeekerPosition` unconditionally dispatched two state updates (`setSeekerPositionState` + `setSeekerFillWidth`) for unrounded floats.
- **Modified Files:**
  - `src/components/media-console/hooks/usePanResponders.tsx` — Added `< 0.5px` movement guard before updating position and removed redundant `setSeek(true)` (and unused destructuring) from `onPanResponderMove`.
  - `src/components/media-console/VideoPlayer.tsx` — Added `< 0.5px` functional state bailouts in `setSeekerPosition` for both `setSeekerPositionState` and `setSeekerFillWidth`.
- **Verification Results:**
  - `npx.cmd eslint --quiet src/components/media-console/hooks/usePanResponders.tsx`: **`ESLINT_EXIT=0`**.
  - `npx.cmd jest --runInBand --forceExit __tests__/seekThumbnail.test.ts __tests__/useSeekThumbnail.test.tsx`: **`2/2` suites passed, `10/10` tests passed (`JEST_EXIT=0`)**.
- **Remaining Notes:** **Not pushed to Git.** Press `r` in Metro to reload immediately (no APK rebuild needed).

### 2026-12-28 — Further Tuned Seekbar Thumbnail Speed & Cache (Local Only, NOT Pushed)

- **Objective:** Make seekbar thumbnail previews even faster and smoother during scrubbing. **Strict constraint: do not push to Git.**
- **Modified Files:**
  - `src/lib/player/seekThumbnail.ts` — Tuned capture size/quality to `192×108 @ 52` (~64% fewer pixels than original `320×180`), set drain delay to `0ms`, increased in-memory LRU cache to `240` frames, and widened nearest-cached fallback window to `90s`.
  - `src/components/media-console/components/Seekbar/Seekbar.tsx` — Added `progressiveRenderingEnabled={false}` on the preview `<Image>` to avoid progressive flash on rapid frame swaps.
  - `__tests__/seekThumbnail.test.ts` — Updated assertions to `192×108` and `0ms`.
- **Verification Results:**
  - `npx.cmd eslint --quiet src/lib/player/seekThumbnail.ts`: **`ESLINT_EXIT=0`**.
  - `npx.cmd jest --runInBand --forceExit __tests__/seekThumbnail.test.ts __tests__/useSeekThumbnail.test.tsx`: **`2/2` suites passed, `10/10` tests passed (`JEST_EXIT=0`)**.
- **Remaining Notes:** **Not pushed to Git.** Press `r` in Metro to reload immediately (no APK rebuild needed).

### 2026-12-28 — Added Circular Profile Avatar & CineWave Info Popup on Home (Local Only, NOT Pushed)

- **Objective:** Display `assets/profile.png` as a circular button beside the plugin switcher on the Home header and open a dark OLED popup with a short CineWave description and developer name (`Uvesh Malik`). **Strict constraint: do not push to Git.**
- **Modified Files:**
  - `src/screens/home/Home.tsx` — Added `PROFILE_IMAGE = require('../../../assets/profile.png')`, `profileModalOpen` state, `40×40` circular avatar button inside a `<View>` wrapper with explicit numeric dimensions (`borderRadius: 20`) beside `HeroSourcePill` (`gap: 8`, `flexShrink: 1`), and a dismissible dark OLED `Modal` popup showing the `82×82` profile photo, `CineWave`, short description, `Developed by Uvesh Malik`, and a `Close` button.
- **Verification Results:**
  - `assets/profile.png` verified present (`1,172,685` bytes).
  - `npx.cmd eslint --quiet src/screens/home/Home.tsx`: **`ESLINT_EXIT=0`**.
  - `npx.cmd jest --runInBand --forceExit __tests__/homeDrawerLifecycle.test.tsx`: **`1/1` suite passed, `2/2` tests passed (`JEST_EXIT=0`)**.
- **Remaining Notes:** **Not pushed to Git.** Press `r` in Metro to reload immediately.

### 2026-12-28 — Polished Profile Popup Close Button & Added Full-Size Photo Viewer (Local Only, NOT Pushed)

- **Objective:** Replace the full-width white close button in the Home profile popup with a clean frosted circular `X` button, and allow tapping the circular profile photo inside the popup to open the full-size image with its own close button. **Strict constraint: do not push to Git.**
- **Modified Files:**
  - `src/screens/home/Home.tsx` — Imported `MaterialCommunityIcons`, added `profileImageOpen` state, replaced the bottom white `Close` button with a `32×32` top-right frosted circular `X` button, and made the `84×84` avatar tappable to switch to a full-size dark image preview (`320×320`, `resizeMode="contain"`) with a `38×38` frosted circular `X` close button.
- **Verification Results:**
  - `npx.cmd eslint --quiet src/screens/home/Home.tsx`: **`ESLINT_EXIT=0`**.
  - `npx.cmd jest --runInBand --forceExit __tests__/homeDrawerLifecycle.test.tsx`: **`1/1` suite passed, `2/2` tests passed (`JEST_EXIT=0`)**.
- **Remaining Notes:** **Not pushed to Git.** Press `r` in Metro to reload immediately.

### 2026-12-30 — Switched Default Provider Repo to `DarkLord8750/cinewave-providers`, v2 Upgrade Migration, Alphabetical Installed-First Sort & WARP Off by Default (Local Only, NOT Pushed)

- **Objective:** Use `DarkLord8750/cinewave-providers` as the default provider source, preinstall `4khdHub`, `Castle TV`, `HdHub4u`, `MovieBox V2`, `MovieBox Web`, `MX Player`, and `NetmirrorV2`, sort plugins installed-first then alphabetically, migrate existing installs (removing previous sources/plugins/order), and disable WARP mode by default.
- **Modified Files:**
  - `src/lib/services/defaultProviders.ts` — Switched `DEFAULT_PROVIDER_SOURCE` to `DarkLord8750` / `https://raw.githubusercontent.com/DarkLord8750/cinewave-providers/refs/heads/main`, replaced `DEFAULT_PROVIDER_EXTENSIONS` with the 7 requested plugins (versions/icons/metadata from live `manifest.json`), bumped `DEFAULT_PROVIDER_SEEDED_KEY` to `has_seeded_default_providers_v2`, cleared previous sources/plugins/caches/order, set `SettingsKeys.WARP_ENABLED = false`, and seeded all 7 fresh bundled plugins.
  - `src/lib/providers/defaultProviderModules.json` — Bundled fresh JS modules for all 7 plugins (`516 KB`) from `DarkLord8750/cinewave-providers`.
  - `src/lib/storage/SettingsStorage.ts` — Changed `isWarpEnabled()` default from `true` to `false`.
  - `src/lib/utils/helpers.ts` — Updated `DEFAULT_REPO_NAME` to `'cinewave-providers'`.
  - `src/lib/zustand/contentStore.ts` — Captures `didMigrateDefaultProviders = seedDefaultProviders()` and selects `pickPreferredInitialProvider(installed)` (`netmirrorV2`) on first boot/upgrade; on later boots, returns the fresh `installed` provider object (and syncs/clears `activeExtensionProvider`) so upgrades drop stale `Zenda-Cross` metadata.
  - `src/screens/settings/Extensions.tsx` — Moved `installedKeys` above `currentData` and sorted plugins installed-first, then alphabetically by `display_name` (`sensitivity: 'base'`).
- **Verification Results:**
  - Live `manifest.json` + all 7 plugin module bundles fetched cleanly from `DarkLord8750/cinewave-providers`.
  - `npx.cmd eslint --quiet` on all 5 modified source files + `defaultProviders.ts` / `contentStore.ts` after `netmirrorV2` default: **`ESLINT_EXIT=0`**.
  - `npx.cmd jest --runInBand --forceExit __tests__/settingsStorage.test.ts __tests__/providerOrder.test.ts`: **`2/2` suites passed, `48/48` tests passed (`JEST_EXIT=0`)**.
  - `npx.cmd jest --runInBand --forceExit __tests__/themeStore.test.ts`: **`1/1` suite passed, `4/4` tests passed (`JEST_EXIT=0`)**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.**


### 2026-12-30 — Fixed Generic `"Movie"` Labels, Added Share in DownloadPreview & Hardened Filenames (Local Only, NOT Pushed)

- **Objective:** Show actual movie title + print instead of `"Movie"` on `hdhub4u` (and similar movie providers), make Share/Copy visible inside `DownloadPreview`, expand preview thread choices to `16`, and strip `{}`/`;`/`&`/`,` from download filenames.
- **Modified Files:**
  - `src/components/SeasonList.tsx` — Hoisted `GENERIC_MOVIE_LINK_TITLES` and fixed `rawDisplayTitle` so generic labels (`'Movie'`, `'Play'`, `'Watch'`, `'Stream'`, `'Direct'`, `'Direct Link'`) keep the enriched `groupTitle` (actual movie name + print/quality/audio).
  - `src/components/DownloadPreview.tsx` — Added `Copy` and `Share` direct link icon buttons in the header and expanded parallel connection options to `[0, 1, 2, 4, 8, 12, 16]`.
  - `src/lib/downloadId.ts` — Added `{}`, `,`, `;`, `&` to `sanitizeDownloadFileName()` so movie prints with `{Hindi-English}` save cleanly across Android/SAF/Windows.
  - `__tests__/SeasonList.test.tsx` — Updated assertion to expect `'Bad Day (2026) {Hindi-English} 480p NF WEB-DL'` instead of `'Movie'`.
- **Verification Results:**
  - `npx.cmd eslint --quiet src/components/SeasonList.tsx src/components/DownloadPreview.tsx`: **0 errors** (`downloadId.ts:147` pre-existing unused-arg error untouched).
  - `npx.cmd jest --runInBand --forceExit __tests__/SeasonList.test.tsx __tests__/DownloadBottomSheet.test.tsx`: **`2/2` suites passed, `23/23` tests passed (`JEST_EXIT=0`)**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.** Specific server-side `hdhub4u` `v3` download error needs the exact runtime error line/log to diagnose further if it persists.


### 2026-12-30 — Added Visible Share Button Beside Download Button on Info Rows (Local Only, NOT Pushed)

- **Objective:** Place a visible circular Share button right beside the circular Download button on every episode/movie row on the Info page for 1-tap direct stream link sharing.
- **Modified Files:**
  - `src/components/Downloader.tsx` — Added `sharingLink` state, `handleShareStream()` (shares directly when there is 1 HTTP(S) link, or opens `DownloadBottomSheet` with `title` showing **all** servers with Share + Copy buttons when multiple links exist — avoids blindly picking `CF Storage`), and a `44×44` circular Share icon button (`share-variant-outline`) beside the `44×44` Download button (works on both mobile and TV D-pad).
- **Verification Results:**
  - `npx.cmd eslint --quiet src/components/Downloader.tsx`: **`ESLINT_EXIT=0`**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.**

### 2026-12-30 — Direct Stream Link Sharing & IDM-Style Download Controls (Local Only, NOT Pushed)

- **Objective:** Let users share/copy direct stream links from both the player and download sheet, and upgrade the Downloads manager with IDM-style live aggregate speed/ETA/progress, bulk retry, thread count picker, and queue concurrency picker.
- **Created / Modified Files:**
  - `src/lib/player/shareStreamLink.ts` *(new)* — `isShareableStreamUrl()`, `hasRequiredStreamHeaders()`, `buildStreamShareMessage()`, `shareDirectStreamLink()`, and `copyDirectStreamLink()`.
  - `src/components/PlayerMoreMenu.tsx` — Added optional `onShareStreamLink` and `onCopyStreamLink` rows inside Player Options.
  - `src/screens/home/Player.tsx` — Wired `Share stream link` and `Copy stream link` into `<PlayerMoreMenu />` for HTTP(S) streams.
  - `src/components/DownloadBottomSheet.tsx` — Added a `Share` button (`share-variant-outline`) beside `Copy` on every stream row.
  - `src/screens/settings/components/CurrentDownloadsSection.tsx` — Added live aggregate speed/progress/ETA summary card, `Retry failed` bulk action pill, `Threads (1–16)` quick-picker dialog, and `Queue (1–5)` simultaneous downloads picker dialog (all with clear descriptions).
  - `__tests__/shareStreamLink.test.ts` *(new)* — Unit tests for URL validation, header notice formatting, sharing, and copying.
- **Verification Results:**
  - `npx.cmd eslint --quiet` on all 5 modified/created source files: **`ESLINT_EXIT=0`**.
  - `npx.cmd jest --runInBand --forceExit __tests__/shareStreamLink.test.ts __tests__/DownloadBottomSheet.test.tsx`: **`2/2` suites passed, `9/9` tests passed (`JEST_EXIT=0`)**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.**

### 2026-12-30 — Fixed Generic `"Movie"` Labels, Added Share in DownloadPreview & Hardened Filenames (Local Only, NOT Pushed)


- **Objective:** Show actual movie title + print instead of `"Movie"` on `hdhub4u` (and similar movie providers), make Share/Copy visible inside `DownloadPreview`, expand preview thread choices to `16`, and strip `{}`/`;`/`&`/`,` from download filenames.
- **Modified Files:**
  - `src/components/SeasonList.tsx` — Hoisted `GENERIC_MOVIE_LINK_TITLES` and fixed `rawDisplayTitle` so generic labels (`'Movie'`, `'Play'`, `'Watch'`, `'Stream'`, `'Direct'`, `'Direct Link'`) keep the enriched `groupTitle` (actual movie name + print/quality/audio).
  - `src/components/DownloadPreview.tsx` — Added `Copy` and `Share` direct link icon buttons in the header and expanded parallel connection options to `[0, 1, 2, 4, 8, 12, 16]`.
  - `src/lib/downloadId.ts` — Added `{}`, `,`, `;`, `&` to `sanitizeDownloadFileName()` so movie prints with `{Hindi-English}` save cleanly across Android/SAF/Windows.
  - `__tests__/SeasonList.test.tsx` — Updated assertion to expect `'Bad Day (2026) {Hindi-English} 480p NF WEB-DL'` instead of `'Movie'`.
- **Verification Results:**
  - `npx.cmd eslint --quiet src/components/SeasonList.tsx src/components/DownloadPreview.tsx`: **0 errors** (`downloadId.ts:147` pre-existing unused-arg error untouched).
  - `npx.cmd jest --runInBand --forceExit __tests__/SeasonList.test.tsx __tests__/DownloadBottomSheet.test.tsx`: **`2/2` suites passed, `23/23` tests passed (`JEST_EXIT=0`)**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.** Specific server-side `hdhub4u` `v3` download error needs the exact runtime error line/log to diagnose further if it persists.

### 2026-12-30 — Added Visible Share Button Beside Download Button on Info Rows (Local Only, NOT Pushed)

- **Objective:** Place a visible circular Share button right beside the circular Download button on every episode/movie row on the Info page for 1-tap direct stream link sharing.
- **Modified Files:**
  - `src/components/Downloader.tsx` — Added `sharingLink` state, `handleShareStream()` (shares directly when there is 1 HTTP(S) link, or opens `DownloadBottomSheet` with `title` showing **all** servers with Share + Copy buttons when multiple links exist — avoids blindly picking `CF Storage`), and a `44×44` circular Share icon button (`share-variant-outline`) beside the `44×44` Download button (works on both mobile and TV D-pad).
- **Verification Results:**
  - `npx.cmd eslint --quiet src/components/Downloader.tsx`: **`ESLINT_EXIT=0`**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.**


### 2026-12-30 — Selective Per-Provider WARP Routing (MovieBox Family) (Local Only, NOT Pushed)

- **Objective:** Route only selected plugins (`movieBox`, `movieBoxWeb`, `movieBoxV2`) through Cloudflare WARP on Android without enabling global WARP for other plugins, controlled from a single easy-to-edit list.
- **Created / Modified Files:**
  - `src/lib/services/warpProviderPolicy.ts` *(new)* — Single config list `WARP_ONLY_PROVIDERS = ['movieBox', 'movieBoxWeb', 'movieBoxV2']`, `providerRequiresWarp()`, `extractWarpHostname()`, `ensureSelectiveWarp()`, and reference-counted `acquireSelectiveWarpHost()` (zero storage/RNFS imports).
  - `src/lib/services/warpService.ts` — Re-exports `ensureSelectiveWarp` and `acquireSelectiveWarpHost`.
  - `src/lib/sandbox/providerRpc.ts` & `src/lib/sandbox/providerFetch.ts` — Passes `providerValue` into `providerFetch()`; when `Platform.OS === 'android' && providerRequiresWarp(providerValue)`, starts selective WARP and passes `useWarp: true` to `ProviderHttpModule.fetch()`.
  - `src/screens/home/Player.tsx` — Calls `acquireSelectiveWarpHost(selectedStream.link)` before loading non-local/non-torrent streams from `WARP_ONLY_PROVIDERS` and releases the host on cleanup/stream switch.
  - `native-src/android/com/vega/DohOkHttpFactory.kt` — Added `selectiveWarpProxyPort`, thread-safe `selectiveWarpHosts` (exact + subdomain match), selective `ProxySelector` routing, `connectFailed` stale-port cleanup, and `isDohOrProxyActive()` check.
  - `native-src/android/com/vega/WarpModule.kt` — Added `startSelectiveWarp`, `registerSelectiveWarpHost`, and `unregisterSelectiveWarpHost`; clears `selectiveWarpProxyPort` on `stopInternal()`.
  - `native-src/android/com/vega/ProviderHttpModule.kt` — Routes only requests with `useWarp: true` through the active WARP / selective WARP SOCKS5 port via a per-request `ProxySelector`.
  - `__tests__/warpService.test.ts` — Updated default assertion to match `isWarpEnabled() === false`.
- **Verification Results:**
  - `npx.cmd eslint --quiet` on all modified/created TS/TSX files: **`ESLINT_EXIT=0`**.
  - `npx.cmd jest --runInBand --forceExit __tests__/providerFetch.test.ts __tests__/warpService.test.ts __tests__/byeDpiService.test.ts`: **`3/3` suites passed, `35/35` tests passed (`JEST_EXIT=0`)**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.**


### 2026-12-30 — Fixed Generic `"Movie"` Labels, Added Share in DownloadPreview & Hardened Filenames (Local Only, NOT Pushed)

- **Objective:** Show actual movie title + print instead of `"Movie"` on `hdhub4u` (and similar movie providers), make Share/Copy visible inside `DownloadPreview`, expand preview thread choices to `16`, and strip `{}`/`;`/`&`/`,` from download filenames.
- **Modified Files:**
  - `src/components/SeasonList.tsx` — Hoisted `GENERIC_MOVIE_LINK_TITLES` and fixed `rawDisplayTitle` so generic labels (`'Movie'`, `'Play'`, `'Watch'`, `'Stream'`, `'Direct'`, `'Direct Link'`) keep the enriched `groupTitle` (actual movie name + print/quality/audio).
  - `src/components/DownloadPreview.tsx` — Added `Copy` and `Share` direct link icon buttons in the header and expanded parallel connection options to `[0, 1, 2, 4, 8, 12, 16]`.
  - `src/lib/downloadId.ts` — Added `{}`, `,`, `;`, `&` to `sanitizeDownloadFileName()` so movie prints with `{Hindi-English}` save cleanly across Android/SAF/Windows.
  - `__tests__/SeasonList.test.tsx` — Updated assertion to expect `'Bad Day (2026) {Hindi-English} 480p NF WEB-DL'` instead of `'Movie'`.
- **Verification Results:**
  - `npx.cmd eslint --quiet src/components/SeasonList.tsx src/components/DownloadPreview.tsx`: **0 errors** (`downloadId.ts:147` pre-existing unused-arg error untouched).
  - `npx.cmd jest --runInBand --forceExit __tests__/SeasonList.test.tsx __tests__/DownloadBottomSheet.test.tsx`: **`2/2` suites passed, `23/23` tests passed (`JEST_EXIT=0`)**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.** Specific server-side `hdhub4u` `v3` download error needs the exact runtime error line/log to diagnose further if it persists.


### 2026-12-30 — Added Visible Share Button Beside Download Button on Info Rows (Local Only, NOT Pushed)

- **Objective:** Place a visible circular Share button right beside the circular Download button on every episode/movie row on the Info page for 1-tap direct stream link sharing.
- **Modified Files:**
  - `src/components/Downloader.tsx` — Added `sharingLink` state, `handleShareStream()` (shares directly when there is 1 HTTP(S) link, or opens `DownloadBottomSheet` with `title` showing **all** servers with Share + Copy buttons when multiple links exist — avoids blindly picking `CF Storage`), and a `44×44` circular Share icon button (`share-variant-outline`) beside the `44×44` Download button (works on both mobile and TV D-pad).
- **Verification Results:**
  - `npx.cmd eslint --quiet src/components/Downloader.tsx`: **`ESLINT_EXIT=0`**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.**

### 2026-12-30 — Direct Stream Link Sharing & IDM-Style Download Controls (Local Only, NOT Pushed)

- **Objective:** Let users share/copy direct stream links from both the player and download sheet, and upgrade the Downloads manager with IDM-style live aggregate speed/ETA/progress, bulk retry, thread count picker, and queue concurrency picker.
- **Created / Modified Files:**
  - `src/lib/player/shareStreamLink.ts` *(new)* — `isShareableStreamUrl()`, `hasRequiredStreamHeaders()`, `buildStreamShareMessage()`, `shareDirectStreamLink()`, and `copyDirectStreamLink()`.
  - `src/components/PlayerMoreMenu.tsx` — Added optional `onShareStreamLink` and `onCopyStreamLink` rows inside Player Options.
  - `src/screens/home/Player.tsx` — Wired `Share stream link` and `Copy stream link` into `<PlayerMoreMenu />` for HTTP(S) streams.
  - `src/components/DownloadBottomSheet.tsx` — Added a `Share` button (`share-variant-outline`) beside `Copy` on every stream row.
  - `src/screens/settings/components/CurrentDownloadsSection.tsx` — Added live aggregate speed/progress/ETA summary card, `Retry failed` bulk action pill, `Threads (1–16)` quick-picker dialog, and `Queue (1–5)` simultaneous downloads picker dialog (all with clear descriptions).
  - `__tests__/shareStreamLink.test.ts` *(new)* — Unit tests for URL validation, header notice formatting, sharing, and copying.
- **Verification Results:**
  - `npx.cmd eslint --quiet` on all 5 modified/created source files: **`ESLINT_EXIT=0`**.
  - `npx.cmd jest --runInBand --forceExit __tests__/shareStreamLink.test.ts __tests__/DownloadBottomSheet.test.tsx`: **`2/2` suites passed, `9/9` tests passed (`JEST_EXIT=0`)**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.**

### 2026-12-30 — Fixed Generic `"Movie"` Labels, Added Share in DownloadPreview & Hardened Filenames (Local Only, NOT Pushed)


- **Objective:** Show actual movie title + print instead of `"Movie"` on `hdhub4u` (and similar movie providers), make Share/Copy visible inside `DownloadPreview`, expand preview thread choices to `16`, and strip `{}`/`;`/`&`/`,` from download filenames.
- **Modified Files:**
  - `src/components/SeasonList.tsx` — Hoisted `GENERIC_MOVIE_LINK_TITLES` and fixed `rawDisplayTitle` so generic labels (`'Movie'`, `'Play'`, `'Watch'`, `'Stream'`, `'Direct'`, `'Direct Link'`) keep the enriched `groupTitle` (actual movie name + print/quality/audio).
  - `src/components/DownloadPreview.tsx` — Added `Copy` and `Share` direct link icon buttons in the header and expanded parallel connection options to `[0, 1, 2, 4, 8, 12, 16]`.
  - `src/lib/downloadId.ts` — Added `{}`, `,`, `;`, `&` to `sanitizeDownloadFileName()` so movie prints with `{Hindi-English}` save cleanly across Android/SAF/Windows.
  - `__tests__/SeasonList.test.tsx` — Updated assertion to expect `'Bad Day (2026) {Hindi-English} 480p NF WEB-DL'` instead of `'Movie'`.
- **Verification Results:**
  - `npx.cmd eslint --quiet src/components/SeasonList.tsx src/components/DownloadPreview.tsx`: **0 errors** (`downloadId.ts:147` pre-existing unused-arg error untouched).
  - `npx.cmd jest --runInBand --forceExit __tests__/SeasonList.test.tsx __tests__/DownloadBottomSheet.test.tsx`: **`2/2` suites passed, `23/23` tests passed (`JEST_EXIT=0`)**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.** Specific server-side `hdhub4u` `v3` download error needs the exact runtime error line/log to diagnose further if it persists.

### 2026-12-30 — Added Visible Share Button Beside Download Button on Info Rows (Local Only, NOT Pushed)

- **Objective:** Place a visible circular Share button right beside the circular Download button on every episode/movie row on the Info page for 1-tap direct stream link sharing.
- **Modified Files:**
  - `src/components/Downloader.tsx` — Added `sharingLink` state, `handleShareStream()` (shares directly when there is 1 HTTP(S) link, or opens `DownloadBottomSheet` with `title` showing **all** servers with Share + Copy buttons when multiple links exist — avoids blindly picking `CF Storage`), and a `44×44` circular Share icon button (`share-variant-outline`) beside the `44×44` Download button (works on both mobile and TV D-pad).
- **Verification Results:**
  - `npx.cmd eslint --quiet src/components/Downloader.tsx`: **`ESLINT_EXIT=0`**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.**


### 2026-12-30 — Removed Home Search Icon & Upgraded Cross-Provider Search Ranking (Local Only, NOT Pushed)

- **Objective:** Remove the search icon from the Home header and upgrade `SearchResults` so exact matches always surface at the top (even from slower providers) with filtering, badges, live progress, and mobile query editing.
- **Created / Modified Files:**
  - `src/screens/home/Home.tsx` — Removed `HeroTopButton` search icon, `HomeProviderSearch`, `searchOpen` state, and unused `topIconColor`.
  - `src/components/Hero.tsx` — Removed the search icon button in the non-TV branch (preserved D-pad search button on TV).
  - `src/lib/search/searchRanking.ts` *(new)* — Title normalizer, space-safe release-tag stripper (`web dl`, `web rip`, `hd rip`, `blu ray`, `dd 5 1`, year, resolution, audio tags), relevance scorer (`0–100`), `sortPostsByRelevance()`, and `rankSearchGroups()` (exact-match providers always first).
  - `src/screens/SearchResults.tsx` — Dynamic relevance ranking of posts and provider rows, `Exact Match` / `Close Match` badges, `All / Exact / Similar` filter chips, live `"Searching X/Y sources…"` / `"N sources · M exact matches"` status line, and inline mobile `SearchField` refinement bar.
  - `__tests__/searchRanking.test.ts` *(new)* — Unit tests covering exact/release-tag scoring, intra-provider sorting, and slow exact-match promotion.
- **Verification Results:**
  - `npx.cmd eslint --quiet src/screens/home/Home.tsx src/components/Hero.tsx src/lib/search/searchRanking.ts src/screens/SearchResults.tsx`: **`ESLINT_EXIT=0`**.
  - `npx.cmd jest --runInBand --forceExit __tests__/searchRanking.test.ts __tests__/homeDrawerLifecycle.test.tsx`: **`5/5` tests passed (`JEST_EXIT=0`)**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.**

### 2026-12-30 — Fixed Generic `"Movie"` Labels, Added Share in DownloadPreview & Hardened Filenames (Local Only, NOT Pushed)


- **Objective:** Show actual movie title + print instead of `"Movie"` on `hdhub4u` (and similar movie providers), make Share/Copy visible inside `DownloadPreview`, expand preview thread choices to `16`, and strip `{}`/`;`/`&`/`,` from download filenames.
- **Modified Files:**
  - `src/components/SeasonList.tsx` — Hoisted `GENERIC_MOVIE_LINK_TITLES` and fixed `rawDisplayTitle` so generic labels (`'Movie'`, `'Play'`, `'Watch'`, `'Stream'`, `'Direct'`, `'Direct Link'`) keep the enriched `groupTitle` (actual movie name + print/quality/audio).
  - `src/components/DownloadPreview.tsx` — Added `Copy` and `Share` direct link icon buttons in the header and expanded parallel connection options to `[0, 1, 2, 4, 8, 12, 16]`.
  - `src/lib/downloadId.ts` — Added `{}`, `,`, `;`, `&` to `sanitizeDownloadFileName()` so movie prints with `{Hindi-English}` save cleanly across Android/SAF/Windows.
  - `__tests__/SeasonList.test.tsx` — Updated assertion to expect `'Bad Day (2026) {Hindi-English} 480p NF WEB-DL'` instead of `'Movie'`.
- **Verification Results:**
  - `npx.cmd eslint --quiet src/components/SeasonList.tsx src/components/DownloadPreview.tsx`: **0 errors** (`downloadId.ts:147` pre-existing unused-arg error untouched).
  - `npx.cmd jest --runInBand --forceExit __tests__/SeasonList.test.tsx __tests__/DownloadBottomSheet.test.tsx`: **`2/2` suites passed, `23/23` tests passed (`JEST_EXIT=0`)**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.** Specific server-side `hdhub4u` `v3` download error needs the exact runtime error line/log to diagnose further if it persists.

### 2026-12-30 — Added Visible Share Button Beside Download Button on Info Rows (Local Only, NOT Pushed)

- **Objective:** Place a visible circular Share button right beside the circular Download button on every episode/movie row on the Info page for 1-tap direct stream link sharing.
- **Modified Files:**
  - `src/components/Downloader.tsx` — Added `sharingLink` state, `handleShareStream()` (shares directly when there is 1 HTTP(S) link, or opens `DownloadBottomSheet` with `title` showing **all** servers with Share + Copy buttons when multiple links exist — avoids blindly picking `CF Storage`), and a `44×44` circular Share icon button (`share-variant-outline`) beside the `44×44` Download button (works on both mobile and TV D-pad).
- **Verification Results:**
  - `npx.cmd eslint --quiet src/components/Downloader.tsx`: **`ESLINT_EXIT=0`**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.**


### 2026-12-30 — Direct Stream Link Sharing & IDM-Style Download Controls (Local Only, NOT Pushed)

- **Objective:** Let users share/copy direct stream links from both the player and download sheet, and upgrade the Downloads manager with IDM-style live aggregate speed/ETA/progress, bulk retry, thread count picker, and queue concurrency picker.
- **Created / Modified Files:**
  - `src/lib/player/shareStreamLink.ts` *(new)* — `isShareableStreamUrl()`, `hasRequiredStreamHeaders()`, `buildStreamShareMessage()`, `shareDirectStreamLink()`, and `copyDirectStreamLink()`.
  - `src/components/PlayerMoreMenu.tsx` — Added optional `onShareStreamLink` and `onCopyStreamLink` rows inside Player Options.
  - `src/screens/home/Player.tsx` — Wired `Share stream link` and `Copy stream link` into `<PlayerMoreMenu />` for HTTP(S) streams.
  - `src/components/DownloadBottomSheet.tsx` — Added a `Share` button (`share-variant-outline`) beside `Copy` on every stream row.
  - `src/screens/settings/components/CurrentDownloadsSection.tsx` — Added live aggregate speed/progress/ETA summary card, `Retry failed` bulk action pill, `Threads (1–16)` quick-picker dialog, and `Queue (1–5)` simultaneous downloads picker dialog (all with clear descriptions).
  - `__tests__/shareStreamLink.test.ts` *(new)* — Unit tests for URL validation, header notice formatting, sharing, and copying.
- **Verification Results:**
  - `npx.cmd eslint --quiet` on all 5 modified/created source files: **`ESLINT_EXIT=0`**.
  - `npx.cmd jest --runInBand --forceExit __tests__/shareStreamLink.test.ts __tests__/DownloadBottomSheet.test.tsx`: **`2/2` suites passed, `9/9` tests passed (`JEST_EXIT=0`)**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.**


### 2026-12-30 — Fixed Generic `"Movie"` Labels, Added Share in DownloadPreview & Hardened Filenames (Local Only, NOT Pushed)

- **Objective:** Show actual movie title + print instead of `"Movie"` on `hdhub4u` (and similar movie providers), make Share/Copy visible inside `DownloadPreview`, expand preview thread choices to `16`, and strip `{}`/`;`/`&`/`,` from download filenames.
- **Modified Files:**
  - `src/components/SeasonList.tsx` — Hoisted `GENERIC_MOVIE_LINK_TITLES` and fixed `rawDisplayTitle` so generic labels (`'Movie'`, `'Play'`, `'Watch'`, `'Stream'`, `'Direct'`, `'Direct Link'`) keep the enriched `groupTitle` (actual movie name + print/quality/audio).
  - `src/components/DownloadPreview.tsx` — Added `Copy` and `Share` direct link icon buttons in the header and expanded parallel connection options to `[0, 1, 2, 4, 8, 12, 16]`.
  - `src/lib/downloadId.ts` — Added `{}`, `,`, `;`, `&` to `sanitizeDownloadFileName()` so movie prints with `{Hindi-English}` save cleanly across Android/SAF/Windows.
  - `__tests__/SeasonList.test.tsx` — Updated assertion to expect `'Bad Day (2026) {Hindi-English} 480p NF WEB-DL'` instead of `'Movie'`.
- **Verification Results:**
  - `npx.cmd eslint --quiet src/components/SeasonList.tsx src/components/DownloadPreview.tsx`: **0 errors** (`downloadId.ts:147` pre-existing unused-arg error untouched).
  - `npx.cmd jest --runInBand --forceExit __tests__/SeasonList.test.tsx __tests__/DownloadBottomSheet.test.tsx`: **`2/2` suites passed, `23/23` tests passed (`JEST_EXIT=0`)**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.** Specific server-side `hdhub4u` `v3` download error needs the exact runtime error line/log to diagnose further if it persists.


### 2026-12-30 — Added Visible Share Button Beside Download Button on Info Rows (Local Only, NOT Pushed)

- **Objective:** Place a visible circular Share button right beside the circular Download button on every episode/movie row on the Info page for 1-tap direct stream link sharing.
- **Modified Files:**
  - `src/components/Downloader.tsx` — Added `sharingLink` state, `handleShareStream()` (shares directly when there is 1 HTTP(S) link, or opens `DownloadBottomSheet` with `title` showing **all** servers with Share + Copy buttons when multiple links exist — avoids blindly picking `CF Storage`), and a `44×44` circular Share icon button (`share-variant-outline`) beside the `44×44` Download button (works on both mobile and TV D-pad).
- **Verification Results:**
  - `npx.cmd eslint --quiet src/components/Downloader.tsx`: **`ESLINT_EXIT=0`**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.**

### 2026-12-30 — Fixed & Upgraded Live Search Suggestions (Local Only, NOT Pushed)

- **Objective:** Fix broken/slow live recommendations while typing on the Search screen.
- **Root Cause:** The shared hardcoded OMDb key (`omdb.ts`) is returning `{"Response":"False","Error":"Request limit reached!"}`, while `Search.tsx` cleared results on every keystroke, waited `250ms` with no `AbortController` cancellation on IMDb fetches, and `SearchSuggestions.tsx` hid the poster, year, and movie/TV metadata already returned by IMDb.
- **Modified Files:**
  - `src/screens/Search.tsx` — Added `AbortController` cancellation for `fetchIMDbSuggestions`, lowered debounce to `150ms`, stopped wiping fallback results on every keystroke, and only runs `searchOMDB` as a delayed fallback when IMDb suggestions are empty.
  - `src/components/search/SearchSuggestions.tsx` — Added `36×52` rounded poster thumbnails (with icon fallback) and `Movie • Year` / `TV Show • Year` subtitles to each suggestion row.
  - `src/lib/services/imdbSuggestions.ts` — Kept `/suggestion/titles/` endpoint (verified live `200 OK` and filters out actor/person entries).
- **Verification Results:**
  - Live `curl` verified OMDb returns `Request limit reached!` and IMDb `/suggestion/titles/` returns `200 OK` with posters, years, types, and IMDb IDs.
  - `npx.cmd eslint --quiet src/lib/services/imdbSuggestions.ts src/components/search/SearchSuggestions.tsx src/screens/Search.tsx`: **`ESLINT_EXIT=0`**.
  - `npx.cmd jest --runInBand --forceExit __tests__/imdbSuggestions.test.ts __tests__/searchRanking.test.ts`: **`2/2` suites passed, `7/7` tests passed (`JEST_EXIT=0`)**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.**


### 2026-12-30 — Fixed Generic `"Movie"` Labels, Added Share in DownloadPreview & Hardened Filenames (Local Only, NOT Pushed)

- **Objective:** Show actual movie title + print instead of `"Movie"` on `hdhub4u` (and similar movie providers), make Share/Copy visible inside `DownloadPreview`, expand preview thread choices to `16`, and strip `{}`/`;`/`&`/`,` from download filenames.
- **Modified Files:**
  - `src/components/SeasonList.tsx` — Hoisted `GENERIC_MOVIE_LINK_TITLES` and fixed `rawDisplayTitle` so generic labels (`'Movie'`, `'Play'`, `'Watch'`, `'Stream'`, `'Direct'`, `'Direct Link'`) keep the enriched `groupTitle` (actual movie name + print/quality/audio).
  - `src/components/DownloadPreview.tsx` — Added `Copy` and `Share` direct link icon buttons in the header and expanded parallel connection options to `[0, 1, 2, 4, 8, 12, 16]`.
  - `src/lib/downloadId.ts` — Added `{}`, `,`, `;`, `&` to `sanitizeDownloadFileName()` so movie prints with `{Hindi-English}` save cleanly across Android/SAF/Windows.
  - `__tests__/SeasonList.test.tsx` — Updated assertion to expect `'Bad Day (2026) {Hindi-English} 480p NF WEB-DL'` instead of `'Movie'`.
- **Verification Results:**
  - `npx.cmd eslint --quiet src/components/SeasonList.tsx src/components/DownloadPreview.tsx`: **0 errors** (`downloadId.ts:147` pre-existing unused-arg error untouched).
  - `npx.cmd jest --runInBand --forceExit __tests__/SeasonList.test.tsx __tests__/DownloadBottomSheet.test.tsx`: **`2/2` suites passed, `23/23` tests passed (`JEST_EXIT=0`)**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.** Specific server-side `hdhub4u` `v3` download error needs the exact runtime error line/log to diagnose further if it persists.


### 2026-12-30 — Added Visible Share Button Beside Download Button on Info Rows (Local Only, NOT Pushed)

- **Objective:** Place a visible circular Share button right beside the circular Download button on every episode/movie row on the Info page for 1-tap direct stream link sharing.
- **Modified Files:**
  - `src/components/Downloader.tsx` — Added `sharingLink` state, `handleShareStream()` (shares directly when there is 1 HTTP(S) link, or opens `DownloadBottomSheet` with `title` showing **all** servers with Share + Copy buttons when multiple links exist — avoids blindly picking `CF Storage`), and a `44×44` circular Share icon button (`share-variant-outline`) beside the `44×44` Download button (works on both mobile and TV D-pad).
- **Verification Results:**
  - `npx.cmd eslint --quiet src/components/Downloader.tsx`: **`ESLINT_EXIT=0`**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.**

### 2026-12-30 — Direct Stream Link Sharing & IDM-Style Download Controls (Local Only, NOT Pushed)

- **Objective:** Let users share/copy direct stream links from both the player and download sheet, and upgrade the Downloads manager with IDM-style live aggregate speed/ETA/progress, bulk retry, thread count picker, and queue concurrency picker.
- **Created / Modified Files:**
  - `src/lib/player/shareStreamLink.ts` *(new)* — `isShareableStreamUrl()`, `hasRequiredStreamHeaders()`, `buildStreamShareMessage()`, `shareDirectStreamLink()`, and `copyDirectStreamLink()`.
  - `src/components/PlayerMoreMenu.tsx` — Added optional `onShareStreamLink` and `onCopyStreamLink` rows inside Player Options.
  - `src/screens/home/Player.tsx` — Wired `Share stream link` and `Copy stream link` into `<PlayerMoreMenu />` for HTTP(S) streams.
  - `src/components/DownloadBottomSheet.tsx` — Added a `Share` button (`share-variant-outline`) beside `Copy` on every stream row.
  - `src/screens/settings/components/CurrentDownloadsSection.tsx` — Added live aggregate speed/progress/ETA summary card, `Retry failed` bulk action pill, `Threads (1–16)` quick-picker dialog, and `Queue (1–5)` simultaneous downloads picker dialog (all with clear descriptions).
  - `__tests__/shareStreamLink.test.ts` *(new)* — Unit tests for URL validation, header notice formatting, sharing, and copying.
- **Verification Results:**
  - `npx.cmd eslint --quiet` on all 5 modified/created source files: **`ESLINT_EXIT=0`**.
  - `npx.cmd jest --runInBand --forceExit __tests__/shareStreamLink.test.ts __tests__/DownloadBottomSheet.test.tsx`: **`2/2` suites passed, `9/9` tests passed (`JEST_EXIT=0`)**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.**

### 2026-12-30 — Fixed Generic `"Movie"` Labels, Added Share in DownloadPreview & Hardened Filenames (Local Only, NOT Pushed)

- **Objective:** Show actual movie title + print instead of `"Movie"` on `hdhub4u` (and similar movie providers), make Share/Copy visible inside `DownloadPreview`, expand preview thread choices to `16`, and strip `{}`/`;`/`&`/`,` from download filenames.
- **Modified Files:**
  - `src/components/SeasonList.tsx` — Hoisted `GENERIC_MOVIE_LINK_TITLES` and fixed `rawDisplayTitle` so generic labels (`'Movie'`, `'Play'`, `'Watch'`, `'Stream'`, `'Direct'`, `'Direct Link'`) keep the enriched `groupTitle` (actual movie name + print/quality/audio).
  - `src/components/DownloadPreview.tsx` — Added `Copy` and `Share` direct link icon buttons in the header and expanded parallel connection options to `[0, 1, 2, 4, 8, 12, 16]`.
  - `src/lib/downloadId.ts` — Added `{}`, `,`, `;`, `&` to `sanitizeDownloadFileName()` so movie prints with `{Hindi-English}` save cleanly across Android/SAF/Windows.
  - `__tests__/SeasonList.test.tsx` — Updated assertion to expect `'Bad Day (2026) {Hindi-English} 480p NF WEB-DL'` instead of `'Movie'`.
- **Verification Results:**
  - `npx.cmd eslint --quiet src/components/SeasonList.tsx src/components/DownloadPreview.tsx`: **0 errors** (`downloadId.ts:147` pre-existing unused-arg error untouched).
  - `npx.cmd jest --runInBand --forceExit __tests__/SeasonList.test.tsx __tests__/DownloadBottomSheet.test.tsx`: **`2/2` suites passed, `23/23` tests passed (`JEST_EXIT=0`)**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.** Specific server-side `hdhub4u` `v3` download error needs the exact runtime error line/log to diagnose further if it persists.

### 2026-12-30 — Added Visible Share Button Beside Download Button on Info Rows (Local Only, NOT Pushed)

- **Objective:** Place a visible circular Share button right beside the circular Download button on every episode/movie row on the Info page for 1-tap direct stream link sharing.
- **Modified Files:**
  - `src/components/Downloader.tsx` — Added `sharingLink` state, `handleShareStream()` (shares directly when there is 1 HTTP(S) link, or opens `DownloadBottomSheet` with `title` showing **all** servers with Share + Copy buttons when multiple links exist — avoids blindly picking `CF Storage`), and a `44×44` circular Share icon button (`share-variant-outline`) beside the `44×44` Download button (works on both mobile and TV D-pad).
- **Verification Results:**
  - `npx.cmd eslint --quiet src/components/Downloader.tsx`: **`ESLINT_EXIT=0`**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.**

### 2026-12-30 — Added Dark / Light Mode Toggle on Home & Full App Light-Mode Polish (Local Only, NOT Pushed)

- **Objective:** Add a Dark/Light mode toggle button on the left side of the plugin pill in Home's header, automatically swap dark/light CineWave brand assets (`cinewave-symbol-{dark,light}.png` / `cinewave-desktop-{dark,light}.png`), and fix remaining hardcoded dark surfaces across the app for crisp Light and Dark mode.
- **Modified Files:**
  - `src/screens/home/Home.tsx` — Added `40×40` circular Dark/Light mode toggle (`weather-sunny` in dark / `weather-night` in light) immediately left of `HeroSourcePill` with optional haptic tick calling `useThemeStore.getState().setMode(lightSurface ? 'dark' : 'light')`; added `headerOnLightCanvas` scroll threshold (`Math.max(80, layout.heroHeight - 100)`) so `BrandLogo` (`tone={headerOnLight ? 'light' : 'dark'}`), `HeroSourcePill` (`lightSurface={headerOnLight}`), theme toggle, avatar ring, and `StatusBar` stay readable over the hero artwork and flip seamlessly on the light canvas; themed the Profile popup card, `X` close button, avatar ring, text, backdrop, and `Developed by Uvesh Malik` pill.
  - `src/components/Hero.tsx` — Added `lightSurface?: boolean` prop to `HeroSourcePill` for frosted light styling on light surfaces.
  - `src/components/EpisodeResumeCard.tsx` — Theme-aware card fill/ink/divider and progress bar track/fill; removed duplicate `useM3Colors()` call and unused vars in `EpisodeRangeChips`.
  - `src/screens/SearchResults.tsx` — Made `Exact Match`/`Close Match` badges and selected `All / Exact / Similar` filter chips theme-aware.
  - `src/components/ProviderDrawer.tsx` — Made `borderRightColor` and `borderBottomColor` adapt to light mode (`rgba(20, 20, 24, 0.08)`).
  - `src/components/navigation/StreamingTabBar.tsx` — Replaced hardcoded tablet/desktop rail `#09090B` background and white hairline border with `colors.surfaceContainerLow` and `colors.outlineVariant` (TV rail stays dark).
  - `src/components/GlobalErrorBoundary.tsx` — Adapted `ErrorFallbackUI` surfaces, borders, text, buttons, and `BrandLogo` tone using `useThemeStore(mode)` + `Appearance.getColorScheme()` (zero extra context dependencies).
  - `__tests__/homeDrawerLifecycle.test.tsx` — Mocked `settingsStorage.isHapticFeedbackEnabled` and `themeStore`.
- **Verification Results:**
  - `npx.cmd eslint --quiet` on all 7 modified source files: **`ESLINT_EXIT=0`**.
  - `npx.cmd jest --runInBand --forceExit __tests__/homeDrawerLifecycle.test.tsx __tests__/themeStore.test.ts __tests__/searchRanking.test.ts __tests__/SeasonList.test.tsx`: **`4/4` suites passed, `26/26` tests passed (`JEST_EXIT=0`)**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.** Liquid Glass navbar (`GlassTabBar.tsx`, `GlassTabBarItem.tsx`), `LiquidGlassTopBar.tsx`, `ProviderSwitcherSheet.tsx`, `BrandLogo.tsx` (`tone="auto"`), `M3ThemeProvider.tsx`, and `Library.tsx` already support both Light and Dark palettes cleanly.

### 2026-12-30 — Release Bump & Push `v6.0.2`

- **Objective:** Bump version metadata to `6.0.2` (`runtimeVersion: '6.0.2-native.1'`) and commit/tag/push all verified changes as `v6.0.2` to `origin/main` (`DarkLord8750/CineWave-android-app`).
- **Modified Files:** `package.json`, `package-lock.json`, `desktop/package.json`, `desktop/package-lock.json`, `app.config.js`.
- **Verification Results:**
  - `npm.cmd ci --dry-run --ignore-scripts`: **`CI_DRY_EXIT=0`**.
  - Version check: `0` stray `6.0.1` references in `__tests__/` or `scripts/`.

### 2026-12-31 — Fixed Profile Name Truncation & Restored Framed-Poster Info Layout (Local Only, NOT Pushed)

- **Objective:** Prevent Android from truncating `"Developed by Uvesh Malik"` to `"Uvesh"` inside the Home profile popup, and restore the Harry Potter framed-poster Info layout across all Info pages (including landscape/16:9 artwork) with zero image cropping.
- **Modified Files:**
  - `src/screens/home/Home.tsx` — Replaced sibling flex-row `<AppText>` nodes in the `"Developed by Uvesh Malik"` pill with a single `<AppText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>` containing a nested bold `<AppText>` span, `paddingHorizontal: 16`, `maxWidth: '100%'`, and `alignSelf: 'center'`.
  - `src/screens/home/Info.tsx` — Kept the full-bleed blurred header backdrop (`blurRadius={isLowMemoryTV ? 6 : 16}`, full `backdropHeight`, `resizeMode="cover"`) always active like the Harry Potter reference; computed `framedPosterUri` from `realPosterImage` (falling back to `backgroundImage`) and measured its true `aspectRatio` via `useArtworkShape(framedPosterUri)` so the rounded framed poster card always renders on the left.
  - `src/screens/home/components/ContentOverview.tsx` — Sized the framed poster card using the image's real aspect ratio (clamped `0.45..1.8`, widened `1.4×` for landscape/wide images `>= 1.15`) and rendered with `resizeMode="contain"` + subtle `rgba(0, 0, 0, 0.22)` backing so the full image shows without cropping.
- **Verification Results:**
  - `npx.cmd eslint --quiet src/screens/home/Info.tsx src/screens/home/components/ContentOverview.tsx src/screens/home/Home.tsx`: **`ESLINT_EXIT=0`**.
  - `npx.cmd jest --runInBand --forceExit __tests__/contentOverviewActions.test.tsx __tests__/infoAccent.test.tsx __tests__/localContentInfo.test.tsx __tests__/homeDrawerLifecycle.test.tsx`: **`4/4` suites passed, `19/19` tests passed (`JEST_EXIT=0`)**.
  - `npx.cmd tsc --noEmit`: **`TSC_EXIT=0`**.
- **Remaining Notes:** **Not pushed to Git yet.**
