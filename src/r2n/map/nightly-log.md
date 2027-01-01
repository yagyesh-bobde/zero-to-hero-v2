# Nightly map log

What each nightly run added, fixed and skipped, newest first. The run reads this so it doesn't repeat itself. See `NIGHTLY.md`.

## 2027-01-02
- Added: `double-tap-skip` (Tap a video twice to skip 10 seconds), `install-esim` (Internet for a trip, set up in the app), `share-live-place`
  (Show a friend where you are, for an hour), `hide-amounts` (Turn the phone over to hide the money), `store-events` (A card in the store for
  your event)
- Fixed: `seenIn` and `refs` for `ar-objects`, `geofence`, `health-data`, `live-update-android` and `chat-bubbles`
- Checked, nothing to change: `pay-outside-store` (we still found no app that uses it in South Africa, South Korea or Turkey), `location-button`
  (Google still says January 27, 2027), `ar-objects` (version 3.6 still asks for React Native 0.88) and `real-alarm` (the readme still stops at
  Expo SDK 58). `mix-sounds`, `own-model` and `faces-and-poses` still wait for version 1.1 of their libraries. `cast-to-tv` still has only a beta
  of version 5.
- Not sure enough, so left out: Revolut and Coinbase for `hide-amounts`, and Revolut for `install-esim` (their help pages did not open for us),
  Uber Eats for `live-update-android` (the page that names it did not open), IKEA for `ar-objects` (pages disagree about which IKEA app does it
  today), and `seenIn` for `real-alarm` (we found only small alarm apps).
- Skipped, a good idea for another night: small pictures of the video while you slide along its time line (we had one video idea already).
- Worth a look on another night: after January 27, check that Google really started to require the `location-button`.

## 2027-01-01
- Added: `fill-passwords` (Your passwords, inside other apps), `sort-texts` (Junk text messages, sorted away), `sleep-timer` (Sound that stops
  when you fall asleep), `glowing-photo` (Photos that glow brighter than the page), `drag-to-select` (Slide a finger to pick many photos)
- Fixed: `pay-outside-store` (Google’s list still has December 31, 2026 for South Africa, South Korea and Turkey, but we found no app yet that
  uses it there), and `seenIn` and `refs` for `home-widget`, `phone-language-model`, `cast-to-tv` and `watch-app`
- Checked, nothing to change: `chart-scrub` (`react-native-graph` 1.6.3 is only a small fix for the old version, and 2.0.2 still needs Skia 2.14
  or older). `mix-sounds`, `own-model` and `faces-and-poses` still wait for version 1.1 of their libraries: only test versions are out.
  `cast-to-tv` still has only a beta of version 5.
- Not sure enough, so left out: Robokiller for `sort-texts` (its help page did not open), and Google Photos for `glowing-photo` (we did not check
  it on a page from Google). For Audible in `sleep-timer` its own help page did not open, so we used another page that says it. The library
  `@osamaq/drag-select` is not named in `drag-to-select`: its last version is from February 2025.
- Skipped: scanning a bank card with the camera (we found no good page that names a big app that does it today).
- Worth a look on another night: does a first app use the new ways to pay in South Africa, South Korea or Turkey? Another idea: tap the side of
  a video twice to skip 10 seconds.

## 2026-12-31
- Added: `message-reactions` (Answer a message with one emoji), `hold-to-speed-up` (Hold a video to play it faster), `talk-over-music` (A voice
  that makes the music quieter), `raise-to-listen` (Hold it to your ear to listen in private), `slide-to-confirm` (Slide to say yes, so no tap
  by accident)
- Fixed: `pay-outside-store` (Google’s list now gives December 31, 2026 as the start for South Africa, South Korea and Turkey), and `seenIn` and
  `refs` for `caller-id`, `custom-keyboard`, `car-app` and `pull-to-refresh`
- Checked, nothing to change: `chart-scrub` (`react-native-graph` 2.0.2 came out on December 30, but nothing we say about it changed). `mix-sounds`,
  `own-model` and `faces-and-poses` still wait for version 1.1 of their libraries. `cast-to-tv` still has only a beta of version 5.
- Not sure enough, so left out: Strava and Nike Run Club for `talk-over-music` (their own pages don’t say it), Signal for `message-reactions` (its
  help page did not open), Hiya for `caller-id` (we found no good page).
- Skipped: a button that puts a date in the phone’s calendar (we found only forum posts and old pages for the big apps), and Group Purchases and
  App Replacement from Apple (new since December 14: we found no popular app that uses them yet).
- Worth a look on another night: the pages we found about South Africa, South Korea and Turkey were written before the start. Check that it
  really works there now.

## 2026-12-30
- Added: `camera-button` (Take the photo with a side button), `wallet-id` (Show the ID from the phone’s wallet), `streaming-answer` (An answer
  that appears word by word), `drag-to-reorder` (Hold and drag to change the order), `offline-map` (A map that works without internet)
- Fixed: `chart-scrub` (`react-native-graph` says it works with Skia up to 2.14 only, and it has a new address), `location-button` (Google
  now names 60 more days you can ask for), and `seenIn` and `refs` for `map-with-sheet` and `wallet-pass`
- Checked, nothing to change: `mix-sounds`, `own-model` and `faces-and-poses` still wait for version 1.1 of their libraries.
  `cast-to-tv` still has only a beta of version 5. `icon-shortcuts` has no new version.
- Not sure enough, so left out: AllTrails for `offline-map` (its help page did not open), Turo for `wallet-id` (Apple named it in
  2024, but a news site could not find it working in 2025), and `seenIn` for `apple-google-pay` (the page that
  names the apps did not open).
- Skipped: asking the store for the age group of a person (the tools from Apple, Google and Expo are there, but we found no page that names a
  popular app that uses it). Another idea for later: a row of emoji to answer a message.
- Worth a look on another night: after December 31, check that Google really opened the three new countries in `pay-outside-store`.

## 2026-12-29
- Added: `rolling-number` (Numbers that roll to the new value), `screen-stays-on` (A screen that stays on while you cook), `double-tap-like`
  (Tap a photo twice to like it), `take-card-payments` (Take card payments with your phone), `join-wifi` (Join a Wi-Fi from inside your app)
- Fixed: `pay-outside-store` (Google’s page now names the countries for December 31: South Africa, South Korea and Turkey; also `seenIn` and
  `refs`), `app-language` (an Apple talk says the choice came with iOS 13, so the open question is gone), and `seenIn` and `refs` for
  `picture-in-picture`, `scan-documents` and `undo-snackbar`
- Checked, nothing to change: `mix-sounds`, `own-model` and `faces-and-poses` still wait for version 1.1 of their libraries: only test
  versions are out. `cast-to-tv` still has only a beta of version 5. `icon-shortcuts` has no new version.
- Not sure enough, so left out: Strava for `screen-stays-on` and Airbnb for `join-wifi` (no page we could open says it), Netflix and WhatsApp
  for `picture-in-picture` (their help pages did not open). For TikTok in `double-tap-like` its own help page did not open, so we used two
  other pages that say it.
- Worth a look on another night: after December 31, check that Google really opened the three new countries in `pay-outside-store`. Apple’s
  news from December 14 also has two new things for subscriptions and apps: Group Purchases and App Replacement.

## 2026-12-28
- Added: `swipe-reply` (Swipe a message to answer it), `moving-lyrics` (Song words that move with the music), `focus-filter` (An app that
  changes with the Focus), `tv-phone-sign-in` (Sign in on the TV with your phone), `locked-camera` (Your camera, from a locked phone)
- Fixed: `chart-scrub` (version 2 of `react-native-graph` came out on December 27; it still asks for Skia under its old name), and `seenIn`
  and `refs` for `control-center-button`, `swipe-row` and `change-app-icon`
- Checked, nothing to change: `mix-sounds` still waits for version 1.1 of its library, and only test versions of it are out. `own-model` and
  `faces-and-poses` still wait for a newer `react-native-executorch`. `cast-to-tv` still has only a beta of version 5. `icon-shortcuts` has
  no new version.
- Skipped, good ideas for another night: numbers that roll, a double tap to like, a screen that stays on while you cook. For
  `change-app-icon`, only Telegram is in `seenIn`: the lists of other apps we found were old. For `tv-phone-sign-in`, we could not open a
  help page from Disney+, so it is not in `seenIn`.

## 2026-12-27
- Added: `mini-player` (A small player above the tabs), `year-recap` (Your year, as a card you can share), `bright-code` (A screen that
  lights up to show a code), `watch-together` (Watch or listen together on a call), `satellite-data` (Works by satellite when there is no
  signal)
- Fixed: `app-clip` (from iOS 17 it may have 100 MB, if it opens only from links and never from printed codes), and `seenIn` and `refs` for
  `swipe-cards` and `bottom-tabs`
- Checked, nothing to change: the iOS facts in the `notifications` variants fit Apple’s pages. One small thing: for the delete button Apple
  only says “special highlighting”, not “red”. `mix-sounds` still waits for version 1.1 of its library, and the libraries of `cast-to-tv`,
  `own-model` and `icon-shortcuts` have no newer full version that changes our text.
- Skipped, good ideas for another night: numbers that roll, a double tap to like, a swipe on a message to answer it, song words that move
  along with the music, a screen that stays on while you cook. For `bright-code` we found no official help page, so it says so in `unsure`.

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
