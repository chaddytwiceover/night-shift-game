# Make the shift report the horror

**Recommendation:** finish a short paid game built around one decision: does the player log what they saw, or what Kellerman wants to hear? Reuse Floor 14 as it stands. Add small wrongnesses to its rooms and make each report cost something. Leave out death and roaming enemies. Make Kellerman's story lines pre-written and recorded, with live Gemini replies as an optional extra in the browser version only. Keep the retro look mild. Release a free first act on itch.io, then the full game on Steam at about $4.99. Before any of that, fix the problems that would spoil a stranger's first ten minutes, starting with strobing lights and scares that fire too often. Test the reporting loop on five strangers before building more. If it fails twice, stop there.

**How far to trust this.** Network settings blocked the source pages, so the research comes from search-result extracts, not full articles. Check key figures before relying on them; the last section lists which. Three kinds of statement appear here:

- **Sourced** statements carry a link.
- **Code check** statements come from reading your project on 30 December 2026. I did not run the game.
- **Proposals** are my judgement. That includes every playtest threshold and tuning number in the plan.

## The four decisions

| Question | Recommendation | What you give up | Change course if |
|---|---|---|---|
| Fail state? | No death. Wrong or false reports bring warnings, change the floor and steer the ending. | Some players want real danger. | Testers say nothing was at stake. Then add a soft reset: back to the desk, time lost, something changed. |
| Kellerman? | Offer both, unequally: pre-written by default, live as an optional browser extra, no live mode in the first Steam release. | The novelty of asking anything, and a possible selling point. | Testers name the live radio unprompted as the best part. Then consider making it the whole pitch. |
| Retro rendering? | Mild: lower resolution, light colour reduction, tape effects only on in-game screens. No wobbling geometry or warped textures. | Instant "PS1 horror" recognition in screenshots. | Testers miss clues (use less) or the screenshots look generic (use more). |
| Price and path? | Free Act I on itch.io, then Steam at about $4.99. | Reach from a fully free game, and income from a higher price. | Typical playtime is under 45 minutes ($2.99–3.99) or over two hours ($5.99–7.99). |

## The phased plan

The phases have checks instead of durations, because I don't know your weekly hours. The one outside date that matters is Steam Next Fest, reported as 14–21 June 2027.

### Phase 0: Make it safe to hand to a stranger

**Do first:**

1. **Merge pull request #2.** Without it, Act I cannot be completed on main.
2. **Tame the flashing.** Code check: the East Corridor event switches the lights from near-dark to bright four times in about 1.3 seconds, right after a faster stutter. The accessibility limit is three flashes in any one second, unless the flashes are small or dim enough ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold)). Measure it on recorded footage. Slow the default, and add a "reduce flashing" setting that replaces flicker with slow dimming.
3. **Make scares rarer.** Code check: that same event can fire about three seconds after the player enters the first corridor, then again after 60–85 seconds. A corridor figure can return 10–20 seconds after vanishing. Power dips recur every 18–33 seconds. Move the big event to Act II and show it once.
4. **Add autosave.** Code check: progress saves only when the player presses "Save Now". Save at every checkpoint, document and act change.
5. **Hide radio errors.** Code check: if Gemini is unavailable, the player sees a technical message about a missing key. Show static and a stock line instead.
6. **Test what is untested.** Play both endings from a new game on a real graphics card. Listen on headphones and laptop speakers. Try one phone. If touch is poor, label the game desktop-only.

**Skip:** new rooms, new art, retro effects.

**Go if:** both endings finish from a fresh start without a crash, the frame rate holds your spec's 60 FPS on an ordinary gaming PC, and the flashing setting works. **No-go:** keep fixing. Do not recruit testers yet.

### Phase 1: Prove the reporting loop

Build one extra patrol round in the existing rooms, after the current three scans.

- The player checks each room against a clipboard and marks it *normal* or *irregular*.
- Make five oddities. Your spec already lists cheap ones: turned conference chairs, a stopped clock, open archive drawers. Leave at least one room truly normal.
- Kellerman pushes for "normal". Honest reports annoy him and build evidence. False ones please him and make the floor worse.
- Build two visible consequences: a written warning, and one room that changes.
- Write Kellerman's lines for this round as plain text.

Also spend a short session wrapping the game as a desktop app with Electron, to expose technical problems early.

**Skip:** enemies, sanity meters, random event systems, final voice recording.

**Go if**, with five people who have never seen the game, at least four finish the round unaided, and at least three describe a moment when they were unsure what to report. **No-go:** redesign the round once and test on five new people. If it fails again, polish what exists, release it free on itch.io and move on. That still gives you a finished game.

### Phase 2: Build the full shift

- **Rounds:** three or four, with a real lull before the last. Each round needs a new question, not only a new room.
- **Oddities:** 15 in total, with 8–10 shown per run, so a second run differs.
- **Pacing:** one hidden "tension" number. When it is high, block new scares for a minute or two. Keep story beats fixed.
- **Endings:** keep the two you have. Let the player's reports shape how each plays out, then confirm with the existing final choice. Your spec's third ending can wait.
- **End screen:** it already counts checkpoints, memos and recordings. Add a line such as "irregularities reported: 6 of 9" and a restart from the last round.
- **Voices:** record Kellerman and the voicemails with a person. Code check: the voicemails currently play a beep and hiss with subtitles, and no speech.
- **Look:** do the retro pass last, inside a fixed time limit.
- **Comfort:** captions for important sounds, separate volume sliders, and a cap on sudden loudness.

**Skip:** co-op, more floors, extra endings, a native Linux build. Treat the old Phase 5–9 roadmap in `PROJECT_SPEC.md` as a list of ideas, not a commitment.

**Go if**, with five new people, at least four finish, most can explain why they got their ending, and nobody is stuck for more than about five minutes. Record the median playtime; it sets the price. **No-go:** cut the weakest round before adding anything.

### Phase 3: Put out a demo and a Steam page

- Release Act I free in the browser on itch.io, ending on a strong hook, with a link to the Steam page. Use the same act as the Steam demo.
- Before uploading, fix three things found in the code check. File paths assume the site root. Fonts load from Google. The radio needs your own server, which a static itch.io upload does not include.
- Test gamepad control and text size at 1280×800 for Steam Deck. Code check: there is no gamepad support yet.
- Offer the demo to small horror channels. Post short clips that each link to the Steam page.

**Skip:** paid ads, bundles, console plans, and AI-made store art.

**Go for June Next Fest if**, by early April, the demo is public and stable, wishlists grow every week, and you have roughly 1,000. **No-go:** wait for the October 2027 fest. A game can take part only once ([Steamworks](https://partner.steamgames.com/doc/marketing/upcoming_events/nextfest/june_2027)), so don't spend it early.

### Phase 4: Release and stop

- Submit the build to Steam weeks early. Emissary Zero's build was rejected close to launch ([GamesRadar](https://www.gamesradar.com/games/horror/steam-rejected-the-build-at-the-finish-line-the-last-3-months-were-intense-crunch-and-the-story-was-finished-3-days-before-launch-how-one-dev-scraped-together-a-horror-hit-that-accidentally-sold-150-000-copies)).
- Freeze features. Fix only crashes, blockers and confusion.

**Go if** the release build passes a full run of both endings, launched through Steam, by someone other than you. **After launch**, fund more content only if sales or reviews justify it. Otherwise reuse the tools and style in the next small game.

## Why these four decisions

### Stakes without death

**Sourced.** Fear can survive without death:

- The Exit 8 has no player deaths ([Automaton](https://automaton-media.com/en/interviews/interview-the-exit-8-developer-kotake-create-on-the-perks-of-being-a-solo-dev-and-how-platform-8-came-to-be/)), but a mistake resets progress to zero ([Wikipedia](https://en.wikipedia.org/wiki/The_Exit_8)).
- Amnesia's designer said it "worked better" with no real fail state ([Game Developer](https://www.gamedeveloper.com/design/-i-amnesia-i-dev-makes-the-case-for-why-lying-to-players-is-sometimes-good-game-design)).
- SOMA later added a Safe Mode in which monsters threaten but cannot kill ([PC Gamer](https://www.pcgamer.com/frictional-on-designing-somas-new-monster-free-safe-mode/)).

Removing all consequence has a cost. In one vendor's analysis of 47 recent indie psychological horror games, 68 reviewers across 15 games complained of minimal interaction or "walking simulator" play ([Steam Page Analyzer](https://www.steampageanalyzer.com/blog/indie-horror-game-mistakes-steam-reviews)). Home Safety Hotline's creator added a fail state to stop players giving wrong answers for fun ([Game Developer](https://www.gamedeveloper.com/design/home-safety-hotline-interview)).

**Inference.** Your game sits nearer the "too little interaction" risk than the "too harsh" one. Consequences fix that far more cheaply than an enemy, which needs AI, animation and balancing. No study was found comparing the same horror game with and without a fail state, so playtests must settle it.

### Kellerman: the live voice is a feature, not a foundation

**Sourced.**

- Steam separates AI content made during development from content generated while the game runs. Live content also requires you to describe your safeguards ([PC Gamer, 2024](https://www.pcgamer.com/valve-updates-its-steam-policy-on-ai-so-it-can-release-the-vast-majority-of-games-that-use-it)).
- A January 2026 update focused disclosure on content players consume, not behind-the-scenes tools ([Game Developer](https://www.gamedeveloper.com/business/valve-tweaks-and-clarifies-ai-disclosure-rules-for-steam)).
- One study of Steam reviews reportedly found a 68.4% recommendation rate for games disclosing generative AI, against 86.3% for games using procedural generation ([Yomimono](https://yomimono.id/steam-reviews-show-a-17-9-point-gap-for-games-disclosing-generative-ai)). That is a correlation, reported second-hand.
- Live AI can still land. Whispers from the Star, a live-AI game, shows 80% positive from 1,722 reviews ([Steam](https://store.steampowered.com/app/3730100/Whispers_from_the_Star/)).

| Option | For | Against |
|---|---|---|
| Live only | Surprising, personal, easy to demonstrate | Running cost per player, outages, unpredictable tone, disclosure |
| Pre-written only | Exact timing, works offline, can lie to the player precisely | No free conversation |
| **Both, pre-written first** | The story always works, and the experiment survives | Two systems to maintain |

**Code check.** The story never requires a radio reply, so the switch is low-risk. But Kellerman's Act III confrontation exists only as instructions to Gemini. Offline players miss the villain's best scene. The server also has no usage limit, and its output cleaning only removes formatting. Before any public live mode, add a spending cap, per-player limits, content filtering and a pre-written fallback.

**One caution.** Dropping live Gemini may not remove the disclosure duty. AI tools helped build this project. If AI wrote or made any text, art or sound that players see or hear, that probably needs declaring too. It may also bar you from "No AI" game jams.

### Retro: control what the player can see

**Sourced.** Developers often say low detail leaves room for imagination ([GamesRadar](https://www.gamesradar.com/games/horror/the-horror-is-almost-secondary-to-the-menial-task-from-crow-country-to-resident-evil-9-heres-how-horror-games-keep-us-scared/)). The evidence is weak and mixed: one small study found *more* fear with realistic pictures ([ResearchGate](https://www.researchgate.net/publication/319412244_Effect_of_the_reality_of_pictures_in_a_horror_game_on_feelings_of_fear)). Better supported is that familiar places feel uncanny when their expected layout is slightly wrong ([Cardiff University](https://orca.cardiff.ac.uk/151790)).

**Inference.** The look is a style and production choice, not proven fear. A game about spotting small changes also cannot afford mushy images. Your spec aims for early-2000s realism, which suits a mild treatment better than PS1 imitation.

**Proposal.** Render at about 360 lines with sharp pixel scaling and keep all reading text at full resolution. Add light colour reduction, and put scan lines on the security monitors only. Give players an off switch. Stay on the current renderer: Three.js's ready-made retro pass needs a different one ([source](https://github.com/mrdoob/three.js/blob/r188/examples/jsm/tsl/display/RetroPassNode.js)). Spend spare effort on "one thing wrong" instead, such as a door where none belongs.

### Price and release

**Sourced.** Comparable solo or tiny-team games cluster low:

| Game | Price | Length |
|---|---|---|
| Buckshot Roulette | [$2.99](https://steamstatistics.com/games/buckshot-roulette) | [15–20 minutes](https://game8.co/articles/reviews/buckshot-roulette-review) |
| The Exit 8 | [$3.99](https://store.steampowered.com/app/2653790/The_Exit_8/) | Sources disagree; one says [about 1.5 hours](https://beatitbybedtime.com/game/the-exit-8) |
| Chilla's Art: Night Security | [$5.99](https://steamstatistics.com/games/chillas-art-night-security) | [About 1.5 hours](https://www.esteemedsteamgames.com/posts/the-best-chillas-art-games-on-steam) |

Buckshot Roulette went from itch.io to Steam ([Wikipedia](https://en.wikipedia.org/wiki/Buckshot_Roulette)). A Three.js game, Savanna Sam, has shipped on Steam using Electron ([three.js forum](https://discourse.threejs.org/t/3d-action-browser-game-made-with-three-js-savanna-sam/81902)). Its rival wrapper, Tauri, has reported Steam overlay problems on Linux ([Steam for Linux](https://github.com/ValveSoftware/steam-for-linux/issues/13812)).

**Inference.** $4.99 fits a finished game of 60–90 minutes. Your length is unknown. The in-game clock takes an hour to run midnight to 6 AM, but the story can end sooner.

**Set expectations low.** One study put median first-week sales at 10.5% of launch wishlists, and the weaker quarter at 4.8% or below ([Steam Page Analyzer](https://www.steampageanalyzer.com/blog/steam-wishlist-conversion-rates)). On that basis 3,000 wishlists means roughly 145–315 copies, or $720–1,570 at $4.99 before Steam's share, refunds and tax. Treat this release as building skill and an audience.

## What the research found

### Market: the setting is a label, not a hook

**Sourced.** Demand is real but crowded. Steam's Psychological Horror tag had 2,099 releases in 2025. Its median game has 24 reviews, against 11 across Steam ([Steam Page Analyzer](https://www.steampageanalyzer.com/niches/psychological-horror)). Another tracker counts far fewer releases, so trust the growth more than the totals.

The closest match should worry you. Overtime Anomaly, a nearly empty office with work tasks, reviewed at 84% positive from 70 reviews ([Steam](https://store.steampowered.com/app/3227190/Overtime_Anomaly/)). It sold an estimated 1,491 copies ([Raijin](https://raijin.gg/app/3227190/Overtime_Anomaly/sales-revenue)). Meanwhile Home Safety Hotline, where the clerical job *is* the game, shows 91% from 2,623 reviews ([Steam](https://store.steampowered.com/app/2357910/Home_Safety_Hotline/)).

**Inference.** "Night shift plus spot the anomaly" is not enough. "Your boss wants the report to say normal" is a second idea, and your cover-up story already supports it. Nobody can tell from this evidence whether office horror is underserved or simply unwanted.

### Gameplay: teach normal, then break it

**Sourced.** The Exit 8 runs on one rule: turn back if something is off ([Wikipedia](https://en.wikipedia.org/wiki/The_Exit_8)). Its developer cut oddities that were too hard to spot in the busier sequel ([Automaton](https://automaton-media.com/en/interviews/interview-the-exit-8-developer-kotake-create-on-the-perks-of-being-a-solo-dev-and-how-platform-8-came-to-be/)). Amnesia's designer warns that repeated encounters turn a threat into routine ([Game Developer](https://www.gamedeveloper.com/audio/revival-horror-new-ideas-in-fear-making)). Alien: Isolation deliberately backs off at the peak ([Game Developer](https://www.gamedeveloper.com/design/the-perfect-organism-the-ai-of-alien-isolation)). In the 47-game analysis, 174 reviewers called jump scares overused or predictable ([Steam Page Analyzer](https://www.steampageanalyzer.com/blog/indie-horror-game-mistakes-steam-reviews)).

**Inference.** Your current timers spend the scares before the player has learned what normal looks like. Fewer events is the cheapest improvement available. No source gives a tested "right" scare rate.

### Immersion: attention, sound and quiet

**Sourced.**

- **Keep hands busy.** In a 60-person study, bodily reaction to a jump scare rose with the mental load of a second task, though players did not *report* more arousal ([ACM](https://dl.acm.org/doi/10.1145/3611021)).
- **Sound has two jobs.** A small study suggests sounds that are hard to place are scarier ([SBGames](https://www.sbgames.org/sbgames2013/proceedings/artedesign/03-dt-paper.pdf)). Another links loud sounds timed to a visual moment with fear ([IRMA](https://www.irma-international.org/chapter/causing-fear-suspense-anxiety-using/46792/)).
- **Skip infrasound.** A 36-person experiment found stress and irritability ([Neuroscience News](https://neurosciencenews.com/infrasound-stress-cortisol-mood-30611/)), but participants did not report feeling scared ([404 Media](https://www.404media.co/scientists-investigated-a-frequency-linked-to-paranormal-encounters-the-results-were-unsettling/)).
- **Don't strip the interface on principle.** Removing it raised immersion for experts and made no significant difference for novices, in a shooter with 24 players ([University of York](https://eprints.whiterose.ac.uk/id/eprint/130581/1/Diegesis_and_immersion_final.pdf)).

**Inference.** The clipboard round is both the gameplay and the immersion plan, because it gives players a reason to stare into dim rooms. For quiet, cut the ventilation hum and leave a faint bed; total silence in a browser sounds like a bug. Keep the current objective visible.

### Solo production: small, finished, tested

**Sourced.** The first Buckshot Roulette took about two and a half months ([Automaton Japan](https://automaton-media.com/articles/newsjp/buckshotroulette-20241108-317296/)). Its maker had already released 16 games by around that time ([80.lv](https://80.lv/articles/buckshot-roulette-developer-on-making-the-game-solo-feedback-success)). The Exit 8 took just over nine months ([Automaton](https://automaton-media.com/en/news/20240214-27192/)). FAITH took seven years of spare time ([GameMaker](https://gamemaker.io/en/blog/faith-interview)). In a self-selected survey of 182 Next Fest entrants, wishlists before the fest strongly predicted results, and demos launched months earlier did better ([How To Market A Game](https://howtomarketagame.com/2026/04/13/making-sense-of-the-february-2026-steam-next-fest/)).

**Inference.** Hits are survivors, so copy their scope and not their sales forecasts. Never reuse a tester for scares. Stay silent while they play, and note where they stop, get lost or laugh.

## Check these by hand first

1. **Next Fest dates.** February 2027 is reported cancelled ([VGC](https://www.videogameschronicle.com/news/valve-has-cancelled-its-february-2027-steam-next-fest-so-it-can-take-time-to-improve-how-it-works/)) and the next is listed as 14–21 June ([Steamworks](https://partner.steamgames.com/doc/marketing/upcoming_events/nextfest/june_2027)). One third-party guide gives a 25 April registration deadline. Confirm all of it in Steamworks.
2. **Steam's AI disclosure form.** Read the live wording on pre-made and live content, safeguards and store art. Then list every AI-made item players will see or hear.
3. **Steam's fee, waiting periods, review times and refund window.** The notes had only secondary sources, and processing is reported to be slower now.
4. **itch.io's AI tagging and browser upload rules.** Test sound, mouse capture and fullscreen on a private draft page.
5. **Gemini's price, usage limits and terms** for a public game. This was not researched.
6. **Flashing limits.** Test recorded footage against the W3C text and Microsoft's [guideline 118](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/118).
7. **Prices, review counts and sales estimates** quoted here. They are undated snapshots.
8. **Near neighbours on Steam.** The notes mention The Anomaly Inspector, Off the Clock: 13/F, Night Intake, and an unnamed co-op office game involving a memo with false rules. Look before you settle the pitch.

**Conflicts and gaps that remain.** Sources disagree on whether Amnesia's sanity meter can kill you, how long The Exit 8 lasts, and which players benefit from interfaces built into the game world. The research found no published cash budgets for these solo hits, no horror-specific wishlist figures, no measured link between streamers and sales, and no explanation for Overtime Anomaly's weak sales. Your own five-person tests will be better evidence than anything here on whether the reporting loop works.
