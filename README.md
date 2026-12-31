![Waqti — Screen time for Android](docs/waqti.png)

# Waqti · وقتي

**How much time did you spend reading compared with scrolling?** Pick one app you want to make time for, then choose the apps you want to compare it with. Waqti shows their share of your time, with the numbers kept on your Android device.

**0.2.0** · Android · Russian interface · Expo 54 + Kotlin · [MIT](LICENSE)  
[По-русски](docs/ru.md) · [Changes](CHANGELOG.md) · [Checks](https://github.com/Aslambek87/waqti-android/actions/workflows/checks-only.yml) · [Report a problem](https://github.com/Aslambek87/waqti-android/issues/new)

## A day, a week, your choices

| Today | Seven days | Settings |
|:---:|:---:|:---:|
| ![Daily split between reading and other apps](docs/today.png) | ![Weekly totals and a comparison of completed days](docs/week.png) | ![Focus app and comparison list](docs/settings.png) |

*UI previews rendered from Waqti components with React Native Web and sample data. Layout and system controls can differ on Android.*

## How to read the numbers

- **Selected apps only.** If you read for 48 minutes and use two other selected apps for 31 and 17 minutes, the total is 96 minutes. Reading accounts for 50%. Unselected apps stay out of the denominator.
- **Rolling totals.** Today starts at local midnight. The 7 and 30 day views include today. Pull down to refresh.
- **Trends.** The 7 day view compares the last three complete days with the three before them. The 30 day view compares two sets of 14 complete days. The current day is still in progress, so it only contributes to totals.

## Getting started

1. Build the Android app below. Expo Go lacks the native usage module.
2. Allow **Usage access** for Waqti in Android settings. Return to the app.
3. Open settings in the top right. Choose a focus app and add apps for comparison. An app can belong to only one group.

### Privacy and limits

Android grants access to device usage events across apps. Waqti reads foreground activity through [UsageStatsManager](modules/waqti-usage/android/src/main/java/expo/modules/waqtiusage/WaqtiUsageModule.kt) and uses launcher labels and icons for the picker. It stores selections and onboarding state locally in AsyncStorage. The [Expo configuration](app.json) blocks the Internet permission. No Waqti account is required.

Device vendors and Android versions can retain different amounts of history. Missing events can affect estimates. Revoke Usage access in Android settings at any time. Clearing app storage resets saved choices.

## Build and verify

Use Node.js 22.18+ with npm, JDK 17 and the Android SDK for Expo 54. On Linux or macOS run from the project root

```sh
npm ci
npm test
npm run typecheck
npx expo export --platform android
npx expo prebuild --platform android --non-interactive
cd android
./gradlew assembleRelease
```

The test build goes to `android/app/build/outputs/apk/release/`. The [manual APK workflow](.github/workflows/android-debug.yml) provides another build route. Use your own signing configuration for distribution.

| Area | Source |
|---|---|
| Dashboard, refresh and permission flow | [App.tsx](App.tsx) |
| App selection and time windows | [selection.ts](src/selection.ts) · [time.ts](src/time.ts) |
| Android event processing | [waqti-usage](modules/waqti-usage) |
| Reproducible checks and device checklist | [Testing](docs/testing.md) |

## Contributing

For a bug report, include the device model, Android version, selected period, reproduction steps and expected result. Remove personal usage data from attachments. For changes to calculations, add a small regression test and run the checks above.

[MIT license](LICENSE) · Maintained by [Aslambek87](https://github.com/Aslambek87)
