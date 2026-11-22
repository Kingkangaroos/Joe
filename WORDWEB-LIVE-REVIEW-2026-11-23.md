# Wordweb · approved Home rollout · 23 November 2026

Joey approved the style alternatives and explicitly requested direct implementation. His requirements: every word remains on the web, plan for 300 concepts, only words entered/tapped on that day are coloured, every earlier word from the same day keeps its colour, and shape/type/palette all rotate.

## What changed

- Home now uses `wordweb-core.js` + `wordweb-view.js` + `gratitude-wordweb.js` rather than the former top-nine/archive rendering. The Lab shares the full-web renderer.
- `layoutAll` renders every word, including full multiline long labels, at readable sizes. It creates additional shaped rows/sections on the same expanding web; there are no pages, collapsed archives, filters or a 160-word ceiling. Mobile therefore requires normal vertical scrolling. It does not claim 300 readable words can all occupy one phone viewport at once.
- Search moves to the matching word and preserves all other nodes. Input remains reachable while scrolling the card. The last-added receipt gives the full label, new count, +1, show-in-web and original count/date details.
- Day colour is driven by `rpg_gratitude_words_v1[date]` and the same-date legacy array. Aggregate `lastDate` never independently colours a concept. A word from the dated ledger stays visible if the aggregate arrives later during sync.
- Every today word gets the same current accent and a dot; the last word is emphasized only if actually included in today's set. New entries never clear earlier today words. Rerenders, reload and cloud-refresh read the stored date again. A day change clears the highlight without deleting historical words/counts.
- The real Home adapter calls the existing `gratAdd()` writer when a word is tapped. Existing dated storage, first-daily word XP and mission completion remain in that writer. The adapter itself never writes storage. No SQL, auth, sync implementation or backend changes.
- Weekly rotation includes `type` along with palette/shape. Defaults use automatic rotation. Home derives it directly from the Amsterdam week; the Lab retains manual comparison controls.
- Lab starts with zero coloured sample words. Its old v1 seed colours migrate away, preserving additional real demo taps where count information permits. Version 2 restores all stored words and removes stale last-word highlights after day rollover. A 300-word stress button affects demo data only.

## Critical review 1: avoid repeating the visibility mistake

The previous overflow list was still a second place to look. It is removed from the main interactive web. Every concept is an actual named button in the same SVG, not just included in an internal array or counter. The layout grows instead of shrinking all labels to fit a fixed card. Wrapping keeps full long phrases available; no ellipsis or hidden clipping is used. Existing word order is retained across taps rather than pinning every selected word to the front and moving the entire 300-word web around.

Small comparison thumbnails still use at most 22 sample words. Their copy says so; the main interactive web always renders the complete set. The old shape-mask packer remains only for compact thumbnails. The larger live web uses measured shaped rows/sections so the full set can be shown reliably. With hundreds of words, this is a continuous sequence of shaped clusters rather than one rigid circle containing microscopically small text.

## Critical review 2: colour must represent actual behavior

Do not color words merely because a palette preview, large word or selected word should look attractive. The v1 seed's pre-coloured Vrijheid/Muziek/Rust and last-selected-after-midnight behavior were real causes of Joey's confusion. Only the current dated entry set now grants colour. A receipt or focus outline is separate from whether a word is counted as named today. Palette/type rotation changes appearance, never day membership, totals or XP.

## Verification evidence

- Full local suite: **136/136 passed** (135 existing tests updated for extracted rendering ownership, plus the new live-wordweb regression).
- New regression tests 300 words in 48 shape/type/width combinations, unique complete membership, minimum readable size, full long-label wrapping, bounds and non-overlap, no 160-word restore truncation, earlier today word preserved, neutral initial data, v1 migration, next-day clearing and inclusion of words whose dated ledger arrives ahead of its aggregate.
- The actual Home `gratAdd` source is executed in an isolated VM fixture: Familie, Rust, Familie gives exactly three notifications, two stored day concepts, count 2 for Familie and only one first-daily word XP call. No real habits or production data used for validation.
- Browser preview uses the actual new Home adapter/view plus the extracted actual Home writer in an isolated local 300-word fixture (no account/cloud). Verified 300 actual word buttons, 0 initial day colours; tapping Familie then Rust gives exactly 2 colours; both survive reload with identical fill; a test date switch clears all colours/last emphasis while all 300 words remain.
- Mobile iframe: content width 375px, scroll width 375px. Searching the final concept Herinnering 298 reports it found, scrolls to it and retains all 300 word buttons. Final bottom of web and both coloured words were visually inspected.
- Updated Lab browser: 22 initial words, 0 coloured; stress button produces 300 real word buttons, 0 coloured; a new sample plus an existing word produces 301 buttons and exactly 2 today colours.
- This is browser-responsive QA and deterministic date testing, not a real iPhone/PWA confirmation. No production gratitude entry, dummy habit completion, SQL modification or paid service used.

Rollback: prior main checkpoint `47c5c6054cd4562b11b16a7152d85ce5baaa33fd`. No data migration modifies real gratitude history; the only migration is the separate Lab demo state.
