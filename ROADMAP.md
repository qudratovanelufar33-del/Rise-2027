# RISE 2027 — Native Android and advanced phone control: technical roadmap

This is a separate plan from the PWA. It covers the native Android app that adds real per-app usage data and
focus controls. The guiding rules from the brief still apply: no secret monitoring, no reading of messages,
passwords, private content or keystrokes, transparent permission requests, and no claim that a PWA can monitor
other apps.

## Phase 0 — Decisions (1 week)

- Choose the app shape: a standalone Kotlin app, or a Kotlin module embedded in a WebView that loads the PWA.
  Recommended: standalone Kotlin with Jetpack Compose. Share the JSON backup format with the PWA so data moves
  both ways.
- Target minSdk 26 (Android 8.0) and targetSdk at the current Play requirement.
- Storage: Room for local records, same logical schema as the PWA collections.

## Phase 1 — Usage statistics (2–3 weeks)

- Use `UsageStatsManager` to read per-app foreground time for the day, the week and the last hour.
  Display per-app totals, including Instagram, Telegram, YouTube, TikTok, Chrome and other installed apps.
- Usage access is a special permission. Show an explainer screen first, explain what is read (app package name
  and time in foreground only), then send the user to `Settings.ACTION_USAGE_ACCESS_SETTINGS`. Check the grant
  state on every launch and show a clear "not granted" state.
- Show data in the Home and Digital screens. Mark days with no data as unknown, not zero.
- Test on API 26, 29, 33 and 34+ (OEM variations in usage reporting are common; document them).

## Phase 2 — Limits and warnings (2 weeks)

- Per-app and total daily limits stored locally. Evaluate them with a `WorkManager` job every 15 minutes, and on
  each foreground check.
- Warnings at 80% and 100% through notifications. This needs the `POST_NOTIFICATIONS` permission on Android 13+,
  requested with rationale.
- Do not block anything in this phase. Limits only inform.

## Phase 3 — Focus mode and scheduled sessions (2 weeks)

- Focus sessions and phone-free periods run as scheduled sessions with an exact-alarm or `WorkManager` trigger.
  Use `AlarmManager.setExactAndAllowWhileIdle` only where it is clearly justified, and explain why in the Play
  declaration.
- Focus mode shows a full-screen session card and logs the session on completion. It is opt-in per session.

## Phase 4 — Blocking options (research, then decide)

Document each option with its privacy and policy implications before building it:

| Option | Notes |
| --- | --- |
| Reminder only (default) | Notification asks the user to put the phone away. No policy risk. |
| `DevicePolicyManager` / Digital Wellbeing settings deep link | Open the system Digital Wellbeing page. Little control, no policy risk. |
| `AccessibilityService` | Only if strictly necessary, with explicit consent, a visible in-app notice, and a limited scope. Google Play restricts this API to accessibility use cases. A declaration and review are required. It must not read message or password content. Not recommended for the MVP. |

Decision rule: start with reminders and the system settings link. Consider anything stronger only after the
policy review, with the user in control to pause or turn it off.

## Phase 5 — Integration with the PWA

- Export and import the same JSON backup format (`version: 1`).
- Optional: the PWA imports an Android export (usage totals per day), so Digital Wellness shows automatic data
  when the user has the native app.

## Phase 6 — Release

- Privacy policy that matches what the app reads. The app should be fully usable without the usage permission
  (manual logging stays).
- Play Console: data safety form, permission declarations (`PACKAGE_USAGE_STATS`, notifications, exact alarms if
  used), and accessibility declaration only if that phase ships.
- Accessibility and small-screen testing, plus a fallback for devices with no usage stats support.

## Risks

- OEM battery optimisation can stop background checks. Document the steps per vendor and test on at least two
  vendor skins.
- Usage stats are approximate and can lag. Display them as estimates.
- Policy review for usage access and accessibility can take time. Start that conversation early.
