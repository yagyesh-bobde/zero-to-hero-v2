# Nightly map log

What each nightly run added, fixed and skipped, newest first. The run reads this so it doesn't repeat itself. See `NIGHTLY.md`.

## 2026-12-26
- Added: `video-feed` (Full-screen videos, one swipe each), `voice-message` (Hold the mic to send a voice message), `chart-scrub` (Slide a
  finger over a chart), `new-phone-signed-in` (Still signed in on a new phone), `block-other-apps` (Put a wall in front of other apps)
- Fixed: `icon-badge` (0 “can” clear old notifications, and only a library’s docs say so, not Apple’s page), `haptics` (iPhones also skip
  them while the camera is on and while you dictate; Expo’s docs confirm Low Power Mode), and `seenIn` and `refs` for `haptics`,
  `live-activity`, `passkeys` and `stories`
- Checked, nothing to change: `offer-codes` “from iOS 16.3” is right, Apple’s page says it. `mix-sounds` still needs version 1.1 of its
  library for React Native 0.89, and 1.1 is not out yet.
- Skipped for tonight, five was the limit (good ideas, not checked yet): a small player above the tabs, numbers that roll, a “your year” card
  to share, a double tap to like. For `stories`, only Instagram is in `seenIn`: we found no good source for the others.
- Still open: some iOS facts in the `notifications` variants that were written from memory.

## 2026-12-25
- Set up: things can now have `seenIn` (real apps by name) and `refs` (links to ideas and examples). The nightly run starts tonight.
- Open questions from earlier work, worth checking: the `icon-badge` trap (does a badge of 0 on iOS also clear old notifications?),
  `offer-codes` “from iOS 16.3” for codes on things that are not subscriptions, the `haptics` trap about Low Power Mode, and some iOS
  facts in the `notifications` variants that were written from memory.
