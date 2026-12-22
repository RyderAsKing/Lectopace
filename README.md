# Lectopace

[![CI](https://github.com/RyderAsKing/lectopace/actions/workflows/ci.yml/badge.svg)](https://github.com/RyderAsKing/lectopace/actions/workflows/ci.yml)

One tech idea a day, read at a pace that grows with your understanding. Import a PDF or pick a classic when you want something longer.

React and Capacitor, for the web, Android and iPhone. There is no backend or account: everything is stored on your device.

## Get it

Each [release](https://github.com/RyderAsKing/lectopace/releases) has a web build to unzip onto any static host. When a release includes an `.apk`, that is the Android app.

## Work on it

You need Node 24. Run `npm ci` once, then:

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the app and prints an address for this computer and for a phone on the same Wi-Fi |
| `npm test` | Checks the reading engine, ideas and storage |
| `npm run build` | Builds the web app into `dist/`, ready for any static host |
| `npm run phone` | Builds, then copies the app into `android/` and `ios/` |

**Android:** run `npm run phone`, then open the `android` folder in Android Studio. It needs Android SDK 37 and JDK 21.

**iPhone:** run `npm run phone`, then open `ios/App/App.xcodeproj` on a Mac with Xcode.

### Where things are

- `src/core` reading and training rules, `src/store` saving (IndexedDB on the web, SQLite on phones), `src/ui` screens, `src/lib` PDF import and device features.
- `src/ideas` holds the daily ideas, seven to a series. Each needs a question as its title, a one-sentence answer, two questions with explanations, and a closing question that the next idea answers. `npm test` checks all of this. To add a series, list it in `src/ideas/index.ts`, add its id to `series` in `src/core/training.ts` and `src/store/store.ts`, and give it a cover in `src/ui/Library.tsx`.
- `src/lib/remind.ts` plans the daily reminder. It works only in the phone app.
- `src/books` holds four public domain texts prepared from Project Gutenberg by `scripts/build-books.mjs`.
- The app ID is `app.lectopace.reader`, set in `capacitor.config.ts` and both phone projects. Change it before the first store release, not after.

## Versions and releases

Versions follow [Semantic Versioning](https://semver.org): **major** when saved data or backups stop being compatible, **minor** for features, **patch** for fixes. `package.json` holds the version, and `npm version` carries it into the Android and iPhone projects.

1. Write what changed under `## Unreleased` in `CHANGELOG.md` and commit it.
2. Run `npm version minor` (or `major`, or `patch`). It tests and builds, updates every version number, dates the changelog, commits and tags.
3. Run `git push --follow-tags`.

The tag starts the release workflow. It checks that the tag matches the version, runs the tests and all three builds, then publishes a GitHub release with that changelog section as its notes.

### Android signing

Android only updates an app when the new one is signed with the same key, so the release includes an `.apk` only when the repository has these secrets:

| Secret | Value |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | The keystore file, base64 encoded |
| `ANDROID_KEYSTORE_PASSWORD` | Its password, also used for the key |
| `ANDROID_KEY_ALIAS` | The key's name in that file |

Keep a copy of the keystore somewhere safe. If it is lost, nobody can update without uninstalling first.
