[← Waqti](../README.md)

# Verification

Run the following checks after installing dependencies with `npm ci`.

```sh
npm run typecheck
for zone in Europe/Berlin UTC Asia/Kolkata; do
  TZ="$zone" npm test
done
npx expo export --platform android
npm audit
```

The tests cover time formatting, local calendar boundaries, trend windows and saved app selections. Export checks the JavaScript bundle. Native Android compilation and device behaviour require separate testing.

## Device checklist

The following cases are pending physical verification for 0.2.0. Record model, Android version and build when reporting results.

| Scenario | Expected behaviour |
|---|---|
| First launch with permission denied | Guidance is visible and the app stays open |
| Open Usage access on Xiaomi, Samsung and OnePlus | Settings opens or manual instructions appear |
| Grant access and return | The dashboard refreshes |
| Pick a comparison app as the focus | Its time is counted once |
| Open a 7 day view during the day | Trend uses two groups of three completed days |
| Revoke access and return | Usage totals disappear |
| Restart Waqti | Saved selections are restored |

## Dependency maintenance

Review audit findings before distribution. The initial local 0.2.0 audit reported high severity advisories for image-size and tar. A compatible npm audit fix did not clear them. Check the Expo dependency chain before upgrading tooling. CI reports the audit and fails on critical findings.
