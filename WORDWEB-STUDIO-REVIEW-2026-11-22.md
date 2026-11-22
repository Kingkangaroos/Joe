# Wordweb Studio · ChatGPT · 22 November 2026

## Joey's request and delivered surface

Joey is unavailable and asked for substantial alternatives before choosing a final redesign. The current Home renderer sorts concepts by all-time frequency and places only the first nine in the main cluster; new low-frequency input can therefore end up in the collapsed archive. The current visual `recent` state exists but is insufficient when the word is not visible. This pass delivers a **Lab decision surface**, not an unapproved replacement of his real Gratitude board.

Open `wordweb-studio.html?v=20261122-1` from the first card in `lab.html`, or the existing Home release feed. No new subscription, Meshy/Higgsfield call, external generation or paid service is used.

| Test | Four alternatives |
| --- | --- |
| Colour | Observatory, Aurora, Rose dusk, Solar ink; each has Paper/night values |
| Shape | Oval, square, circle, heart; actual measured text is packed within each mask |
| Letters | Boekblad, Game journal, Atelier, Helder |
| Response | Verse inkt, Lichtkrans, Onderstreept, Sterrenmoment |

Every choice updates one shared demo dataset, count and input receipt. The side-by-side area shows four comparable variants of the active test. The optional 16-card matrix combines the four palettes and four shapes. A favorite persists on this device. Optional week rotation changes palette and shape only, with four dated previews; choosing a manual palette/shape turns rotation off. It resolves by current Amsterdam week while the page is open/visited, not by a background task or notification service.

## First critical review: does this address the actual complaint?

- Merely adding four background colours would not resolve hidden input. The latest concept is packed first and repeated verbatim in a persistent receipt. Its count, +1 and today count are shown independently of font size.
- New and already-large sample buttons are available immediately: `Zon op mijn gezicht` and `Familie` (seed count 38). Clicking an actual cloud word also adds it directly. Its highlight remains after the brief animation ends; a dot provides a non-colour cue.
- A decorative outline around ordinary rows would repeat Joey's earlier dissatisfaction. Packing uses actual canvas-measured text boxes, shape masks, collision tests and shape-specific composition. All four shapes use the same word totals. No duplicate words are inserted to fake a silhouette.
- A constrained mobile shape cannot fit arbitrary 60-character phrases or an unlimited vocabulary at readable sizes. Explicit visible overflow buttons keep every non-fitting concept accessible; the latest word also remains in the receipt. Bounds and collision coverage are tested. This is an honest tradeoff, not a claim that every phrase always fits inside every silhouette.
- Preserve data and trial independence: a single non-RPG local key, `gamenfy_lab_wordweb_v1`. No canonical gratitude, daily log, XP, Supabase or sync access. Undo and reset touch demo data only. Page copy explicitly says this is demo data and local settings.

## Second critical review: practical use and coherent app feel

- Paper Quest and Midnight Observatory are available automatically via the existing Amsterdam theme clock; manual Day/Night controls let Joey compare both. All palette text colours meet a 4.5:1 contrast ratio against their respective cards.
- Mobile inspection exposed the need for shortcuts between the large cloud and options; added direct links for input, colour/shape and comparison. The 390px iframe renders a 375px content viewport with a visible scrollbar and no horizontal overflow. This is responsive browser QA, **not a real iPhone/PWA confirmation**.
- Improved initial sparse-heart and square composition after screenshot review: a mask alone did not create enough visual difference with 22 words. Word targets now use the heart's upper lobes/lower point, a square mosaic and radial/oval arrangements. The mask/collision test still governs every placed text box. Sparse silhouettes can remain less pronounced than a filled word-art poster, especially on mobile.
- Keep motion brief and optional; `prefers-reduced-motion` disables transitions/arrival effects. Feedback and count remain readable without motion. SVG words expose names and counts with keyboard Enter/Space; tabs support arrows/Home/End.
- Choice and future rotation are reviewable without waiting four weeks: four next-week buttons update the main example without changing counts, with a clear exit. Favorite restore returns the exact saved colour/shape/type/response combination. Rotation remains off until chosen in this demo.
- Do not claim final visual approval or deploy to live Gratitude merely because tests pass. Joey still chooses the final design. Existing real gratitude writers and their dated XP/mission behavior must be preserved in a future rollout.

## Verification

- Local full regression suite: **135/135** passed (134 existing + new wordweb regression).
- After the final composition refinement, reran the relevant wordweb regression and JS syntax checks.
- New behavioral regression: new/existing large-word counts, same-concept normalization, undo, input validation, deterministic/contained/non-overlapping placement, latest-word priority with overflow, Amsterdam Monday and DST boundary, four-week cycle, safe restored settings, stale today reset and palette contrast.
- Cloud browser UI: initial desktop render; new sample; actual large-word click (38 → 39); day mode; all four typography options and all four feedback options; 16 matrix cells; favorite save/restore; optional rotation + future-week preview + exit.
- Mobile iframe UI: typed `Ontbijt in de zon` appears both in receipt and actual cloud, undo restores prior state; a repeat of the large word remains visible with +1 (39 → 40 and later 40 → 41); no horizontal overflow; day version and heart screenshot inspected.
- No actual device input, live gratitude entry, XP award or real mission completion was fabricated for testing.

## Inspiration (primary product documentation, read 22 November)

- Mentimeter, [How to use the Word Cloud slide](https://help.mentimeter.com/en/articles/410469-how-to-use-the-word-cloud-slide): recurring short responses become larger in a live cloud. Applied the frequency hierarchy, while adding a separate latest/today feedback channel.
- WordArt, [Shapes and colour management update](https://wordart.com/blog/2026/03/22/new-update-1000-new-shapes-and-improved-color-management): shape and palette are separate visual decisions. Applied independent selectors and a cross-comparison matrix.
- WordCloud.app, [FAQ](https://portal.wordcloud.app/faq): palette/background/shape customization, pinned words, and explicit handling of too-long words. Applied latest-word priority and honest visible overflow. Built an original layout and UI rather than copying their product or requiring an account there.
