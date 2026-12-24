# The nightly map run

Every night an agent grows the map (`#/map`) like a library: it adds **3 to 5 new things** that real, popular apps ship today, and it
fixes old things whose facts changed. Then it checks everything and pushes to `main`. Vercel puts `main` live, so **what you push is
public by morning**. Nobody reviews it first. Be careful, and when in doubt, leave it out.

Write like the rest of the map: very simple words, like for a middle school kid. Follow the map part of `src/r2n/AUTHORING.md` exactly.

## 0. Start clean

```sh
cd ~/Developer/personal/oss/zero-to-hero-v2
git checkout main && git pull --ff-only
npm ci   # only when package-lock.json changed since the last run
```

If `git status` is not clean or the pull fails, stop and report. Don't throw away someone's work.

**Node 24.** The tests fail on older Node. `scripts/r2n-map-all-checks.sh` switches to Node 24 by itself. For other `node`, `npm` or
`npx` commands, check `node -v` first; if it is not v24, start the command with
`export PATH="/opt/homebrew/bin:$PATH"; eval "$(fnm env --shell bash)"; fnm use 24 >/dev/null;` (on the Mac Mini, Node 24 comes from `fnm`).

## 1. Read first

- The map part of `src/r2n/AUTHORING.md`, then `src/r2n/map/types.ts`, `map/areas.ts`, `map/pic.tsx`.
- Two or three entries in the area you will add to, so yours match.
- `src/r2n/map/nightly-log.md`: what earlier nights added, fixed, or skipped. Don't repeat them.

## 2. Find new things

Look for things that **shipped** in popular apps or in Android and iOS lately. Good places:

- Apple: Apple Design Awards, the App Store's “App of the Day” and “Apps we love” stories, WWDC sessions, developer news.
- Google: Android Developers Blog, Material Design (Material 3 Expressive), Google Play “Best of” and Editors' Choice.
- Design writing: design case studies by app teams, talks, and public galleries of real app screens.
- New system features: the newest Android and iOS versions, and what big apps built with them.

A new thing must:

- be something a person can **see or feel** in a real app, that a developer could ask an agent for;
- be live in at least one popular app today, not only a concept on a design site;
- **not be on the map already.** Search names, `words` and ids: `grep -rni "<word>" src/r2n/map/ideas`. A new version of something
  already there goes into that thing's `variants`, not into a new entry;
- follow “What goes in” in AUTHORING.md.

Spread them out: not all in one area, and mix famous and less-known (`hidden`) things. If a night has fewer than 3 good ones, add fewer.
Never add filler.

## 3. Write them

Each new thing gets every field AUTHORING.md asks for, plus:

- `seenIn`: one to five real apps that ship it, by name. Only apps you saw doing it.
- `refs`: one to four links where the idea comes from or is shown well (open every link; no tracking bits).
- `docs`: the official pages. `apps`: the app kinds. `variants` when there are real versions.
- Your own words. Never copy text from a source. Never copy pictures or logos: draw it with `pic.tsx`.
- If you name a library, check it today: `npm view <name> time`.

## 4. Fix old things

Pick **up to 5** old things and make them better:

- a fact that changed: a new system version, a library that stopped being kept up, a new store rule;
- something in `unsure` you can now confirm (then move it into the real text, or keep it in `unsure`);
- add `seenIn` and `refs` to old things that don't have them yet.

Never change an `id`. Don't rewrite things that are fine.

## 5. Check everything

```sh
scripts/r2n-map-all-checks.sh <new-and-changed-ids,comma,separated> /tmp/r2n-nightly/$(date +%F)
```

It runs the typecheck, every test, and the browser check at phone and laptop size, and saves picture sheets for your ids. Then **look**
at `pics-1.png` and the `open-<id>.png` files in both folders, as AUTHORING.md says. Fix what looks wrong.

If a thing still fails after real tries, take it out. **Never** loosen a test, a limit or a rule to make it pass.

## 6. Log, commit, push

Add today's part at the top of `src/r2n/map/nightly-log.md` (newest first):

```md
## 2026-12-26
- Added: `id-one` (Name), `id-two` (Name)
- Fixed: `id-three` (what changed)
- Skipped: idea (why it did not go in)
```

Then:

```sh
git add src/r2n scripts tests
git commit -m "Map nightly $(date +%F): add <names>; fix <names>"
git push "https://x-access-token:$(gh auth token --user yagyesh-bobde)@github.com/yagyesh-bobde/zero-to-hero-v2.git" HEAD:main
```

If the push is turned down because `main` moved: `git pull --rebase`, run step 5 again, push again. Never force push.

## 7. Check it is live

Wait for the Vercel build (a minute or two), then check the live map has your new ids:

```sh
chunk=$(curl -s https://zero-to-hero-v2.vercel.app/react-to-native | grep -o 'assets/reactToNative-[^"]*\.js' | head -1)
map=$(curl -s "https://zero-to-hero-v2.vercel.app/$chunk" | grep -o 'assets/MapPage-[^"]*\.js' | head -1)
curl -s "https://zero-to-hero-v2.vercel.app/$map" | grep -o '<a-new-id>'
```

## 8. Report

End with a short report in simple words: what you added (with the live link
`https://zero-to-hero-v2.vercel.app/react-to-native#/map/<id>`), what you fixed, what you skipped and why, and whether it is live. If
anything failed, say so plainly.

## Rules that never bend

- Only change `src/r2n/map/**`, `src/r2n/AUTHORING.md` (only to explain a new rule) and `tests/r2n/map.test.tsx` (only to add checks).
- No `any` in TypeScript. No em dashes. No real logos or screenshots.
- Never change an `id`. Never force push. Never skip the checks.
