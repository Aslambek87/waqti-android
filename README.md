# Waqti · وقتي

Waqti is an Android app for comparing time spent in a focus app with time spent in other apps you choose. It shows today, the last seven calendar days and the last thirty calendar days. The interface is in Russian.

## How it works

The local Kotlin module in modules/waqti-usage reads Android usage statistics after you grant Usage Access. The app stores your selections locally with AsyncStorage. The Expo configuration blocks the Internet permission. Time estimates depend on the usage events available on the device.

## Build a standalone test APK

Use Node.js 22.18 or newer, JDK 17 and Android SDK configured for Expo SDK 54. On Linux or macOS run from the project root

```sh
npm install
npx tsc --noEmit
npx expo prebuild --platform android --non-interactive
cd android
./gradlew assembleRelease
```

The test APK is in android/app/build/outputs/apk/release. Expo Go does not include Waqti's native module.

## Tests

Run `node tests/time.cjs` for the date and duration checks. On Android, check the first launch, declining and granting Usage Access, returning from settings, switching periods, reopening the app and revoking access. Report the Android version, device model and steps to reproduce. Please omit personal usage data.

## По-русски

Выберите главное приложение и приложения для сравнения. Разрешите Waqti доступ к статистике использования в настройках Android. Показатели за 7 и 30 дней включают сегодняшний день. Если экран разрешений не открывается, найдите «Доступ к статистике использования» в системных настройках вручную.

## License

MIT. See LICENSE.
