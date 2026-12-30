# Gameplay Design Strategy for Short First-Person Lo-Fi Horror

**Evidence quality (applies to every section).** External page fetches were blocked by the session's network rules, so no source page was read in full. Findings come from search-tool extracts of the linked pages. Treat quoted phrases as "as returned by search" and check them against the page before publishing them verbatim. Searches ran on 2026-12-30.

Tags: **[DEV]** developer statement (experience/opinion), **[STUDY]** academic or lab work, **[DATA]** market or review counts, **[FACT]** how a game works, **[CRIT]** critic, player or commentator opinion.

## 1. Which core loops work in short horror, and why?

### Takeaway
The best-documented short-horror hits use one easily explained loop with a judgement call in it: is this normal, do I turn back, do I pull the trigger. For a patrol/checklist game, the closest fit is a routine task that becomes an anomaly judgement, with a small cost for being wrong.

### Cited Findings

**Anomaly spotting**
- [FACT] The Exit 8: turn back if you see an anomaly, carry on if you do not. A correct call raises the exit number by one, a mistake resets it to 0, and eight correct calls in a row are needed — [Wikipedia](https://en.wikipedia.org/wiki/The_Exit_8), [Steam guide](https://steamcommunity.com/sharedfiles/filedetails/?id=3100197330)
- [DEV] Kotake Create took the idea from I'm on Observation Duty and rearranged it into first-person spotting. P.T. is also named as an influence — [Automaton](https://automaton-media.com/en/news/20240214-27192/)
- [DEV] Kotake Create set out to make a short game with a short development period. It took just over nine months: about six of planning/prototyping and three of final development — [Automaton](https://automaton-media.com/en/news/20240214-27192/)
- [DEV] Readability limits the loop. In the sequel's train carriages there was much more to look at than in the corridor, so spotting was "really tricky", and some anomalies were cut for being too difficult — [Automaton interview](https://automaton-media.com/en/interviews/interview-the-exit-8-developer-kotake-create-on-the-perks-of-being-a-solo-dev-and-how-platform-8-came-to-be/)
- [FACT] Observation Duty 1: more than three active anomalies triggers a single warning, and a fourth unreported one ends the game — [Observation Duty wiki](https://observation-duty.fandom.com/wiki/I'm_on_Observation_Duty_1)

**Routine work that goes wrong**
- [CRIT] Chilla's Art games are almost always built on ordinary work or everyday tasks. Routine actions feel ordinary, then something starts to "go wrong" — [Mezha](https://mezha.ua/en/articles/vhs-gorori-310868/amp/)
- [FACT] Home Safety Hotline is a job game: players diagnose callers' odd household problems from reference material and face the consequences of bad advice — [Wikipedia](https://en.wikipedia.org/wiki/Home_Safety_Hotline)
- [DEV] Its creator deliberately built a fail state to stop players botching calls on purpose just to hear the morbid results — [Game Developer interview](https://www.gamedeveloper.com/design/home-safety-hotline-interview)

**Limited perception**
- [FACT] Iron Lung puts the player in a windowless submarine, and its store page describes minimalist gameplay with limited senses — [PC Gamer](https://www.pcgamer.com/uk/markiplier-is-making-a-feature-film-adaptation-of-a-dollar6-horror-indie-game-where-you-pilot-a-windowless-submarine-under-an-ocean-of-blood/), [Steam](https://store.steampowered.com/app/1846170/Iron_Lung/)
- [DEV] David Szymanski called the premise "the most potent submarine-focused nightmare" they could imagine — [Yahoo/Insider](https://uk.news.yahoo.com/titanic-subs-disappearance-renewed-interest-210400115.html)
- [DEV] For Amnesia, Thomas Grip's aim was that "the darkness itself should be an enemy" — [Game Developer deep dive](https://www.gamedeveloper.com/design/game-design-deep-dive-i-amnesia-i-s-sanity-meter-)

**Risk-reward**
- [DEV] Mike Klubnika made the first Buckshot Roulette in about two and a half months — [Automaton Japan](https://automaton-media.com/articles/newsjp/buckshotroulette-20241108-317296/)
- [DEV] Klubnika's explanations for its success: "it's just luck. Right game, right time", "gambling is very fun", and that it is easy to pick up and to watch — [GamesRadar](https://www.gamesradar.com/games/horror/he-made-a-viral-horror-game-in-2-months-it-sold-6-million-copies-and-now-he-can-make-whatever-he-wants-for-the-rest-of-his-life-my-final-theory-is-that-gambling-is-very-fun/)

**Hide/evade**
- [CRIT] It can hurt a short narrative game. A Mouthwashing review said the stealth segment goes on "way too long" and some sections hurt the pacing — source review not identified in the search extract; candidates include [PC Gamer](https://pcgamer.com/games/horror/mouthwashing-review), so confirm before citing

**Counterweight**
- [DEV] Grip: adding systems such as weapon upgrades might make a game more "fun" but "will destroy the horror element". Start from the kind of horror you want, then prototype and playtest — [Game Developer](https://www.gamedeveloper.com/design/four-ways-to-design-for-horror-from-i-amnesia-i-dev-frictional-games)

### Inferences

| Loop | Why it works | Solo cost | Fit |
|---|---|---|---|
| Routine that degrades | Sets a baseline the game can break | Low; reuses the same rooms | Core |
| Anomaly judgement | Makes players scan ordinary props; doubt does the work | Low-medium; mostly prop and light swaps | Core |
| Limited perception | The player fills in what is not shown | Low; light and sound | Core |
| Risk-reward | Creates a decision with visible stakes | Medium | One or two moments |
| Resource pressure (battery) | Forces choices about light | Low, but can annoy | Light use |
| Hide/evade | Real danger | High; AI, animation, balancing | Skip or one scripted beat |

Suggested loop: radio assigns a round → patrol → compare each room with the checklist or a document → log "normal" or "irregular" and set the light → report back → the next round changes something. This gives the existing patrols, documents, radio and light switches a shared purpose.

### Gaps
- No detailed Szymanski statement on why Iron Lung's limited view works, and no Notovia (Observation Duty) interview.
- No controlled comparison of these loops. The case for each rests on successful examples, which is survivorship bias.

## 2. How do routine, repetition and subverted expectations build dread, and how are scares paced?

### Takeaway
Repetition teaches players what normal is, so a small change registers as a threat. Developer practice and small studies both point to anticipation doing more than the scare itself, but no source gives a validated "scares per minute" figure.

### Cited Findings
- [CRIT] P.T.'s loop teaches the player what counts as normal, which makes small changes easier to notice — [Laptop251](https://laptop251.com/why-p-t-s-hallway-still-shapes-short-horror-games/) (low-authority blog)
- [CRIT] P.T.'s L-shape stops the player ever seeing both ends at once, so the corner hides what comes next — Gareth Damian Martin's Kill Screen analysis, as summarised in [Wikipedia](https://en.wikipedia.org/wiki/P.T._(video_game))
- [FACT] P.T. varies its loops: lamps turn red, vision blurs, movement speeds up, and the exit leads to more repetitions — [Wikipedia](https://en.wikipedia.org/wiki/P.T._(video_game))
- [DEV] Game Developer's horror-lessons feature leads with betraying the player's trust, drawn from Mason Smith's GDC 2021 talk, and also advises against letting players feel too powerful — [Game Developer](https://www.gamedeveloper.com/design/10-horror-game-design-tips)
- [DEV] Grip: repeated encounters make a creature predictable, turning it from a lurking threat into a routine object — [Game Developer](https://www.gamedeveloper.com/audio/revival-horror-new-ideas-in-fear-making)
- [DEV] Frictional: horror works when there is "a gap in our knowledge, a certain amount of uncertainty", and scares alone are not enough — [Frictional, 9 Lessons](https://frictionalgames.com/2019-10-9-years-9-lessons-on-horror/)
- [DEV] Frictional: let players find the monster through play, not a cutscene; and a surprise fails if the game hitches on loading just before it — [Frictional tips](https://frictionalgames.com/2013-10-useful-tips-for-horror-game-designers/)
- [STUDY, small sample] A player study with skin-response data found "anticipation" fear was a key factor in building tension, and scares were stronger after periods of tension — [Game Developer](https://www.gamedeveloper.com/design/scary-game-findings-a-study-of-horror-games-and-their-players)
- [FACT] Alien: Isolation deliberately holds dread at a middle level and backs off at the peak, because constant high dread becomes tiresome — [Game Developer](https://www.gamedeveloper.com/design/the-perfect-organism-the-ai-of-alien-isolation)
- [DATA] "Jump scares overused and predictable" was raised by 174 reviewers across 23 of 47 recent indie psychological horror games. One cited game fired a scare every minute or two — [Steam Page Analyzer](https://www.steampageanalyzer.com/blog/indie-horror-game-mistakes-steam-reviews) (vendor blog)
- [CRIT] The same analysis flags the opposite risk: no scare in the first 30-60 minutes invites refunds — [Steam Page Analyzer](https://www.steampageanalyzer.com/blog/indie-horror-game-mistakes-steam-reviews)

### Inferences
Proposed pacing for a ~40-minute build. The numbers are a design starting point to playtest, not sourced benchmarks.

| Time | Round | Purpose | Example |
|---|---|---|---|
| 0-5 min | 1 | Teach the route and tools; one deniable oddity | Checklist item is slightly wrong |
| 5-13 | 2 | Same route, first real anomaly | A light you turned off is on |
| 13-22 | 3 | Break a rule the player trusts | Radio describes a room you have not reported |
| 22-26 | Lull | Real quiet; no trick | Paperwork, calm radio |
| 26-35 | 4 | Consequences and first clear figure | Route altered, supervisor contradicts documents |
| 35-40 | 5 | Final choice and ending | Obey the radio or the documents |

- Budget one or two loud scares in total. Spend the rest on deniable events.
- Follow each peak with a real lull, as the Alien director does.
- Show a shadow figure rarely, in different places, and never let players inspect it for long.
- Break the most trusted element late. Here that is probably the radio or the checklist.

### Gaps
- No primary Kojima statement on P.T.'s loop surfaced.
- No tested scare frequency or ideal spacing was found.

## 3. Is a threat or fail state needed?

### Takeaway
No: a death state is not required, and The Exit 8, Amnesia's sanity system and SOMA's Safe Mode all show fear surviving without one. But players do punish minimal interaction, so the game needs perceived threat and consequences for mistakes even if nobody dies.

### Cited Findings

**For leaving death out**
- [DEV] The Exit 8 has no player deaths because Kotake Create kept anomalies "borderline horror" and more "unsettling" — [Automaton interview](https://automaton-media.com/en/interviews/interview-the-exit-8-developer-kotake-create-on-the-perks-of-being-a-solo-dev-and-how-platform-8-came-to-be/). It still has a failure cost: the counter resets — [Wikipedia](https://en.wikipedia.org/wiki/The_Exit_8)
- [DEV] Grip on Amnesia: "We had a sanity meter, we had some sanity effects, and then there was no real fail state, and it worked better" — [Game Developer](https://www.gamedeveloper.com/design/-i-amnesia-i-dev-makes-the-case-for-why-lying-to-players-is-sometimes-good-game-design)
- [DEV] SOMA's launch feedback included many players who found the monsters too stressful or frustrating. Grip called the monsters "quite divisive"; a fan "Wuss Mode" mod inspired the official Safe Mode — [PC Gamer](https://www.pcgamer.com/frictional-on-designing-somas-new-monster-free-safe-mode/), [The Ringer](https://www.theringer.com/2017/12/08/video-games/soma-safe-mode-frictional-games)
- [DEV] Safe Mode changed how monsters behave rather than only removing damage: they still seem threatening if they spot you but cannot kill you. It took about one to two months — [PC Gamer](https://www.pcgamer.com/frictional-on-designing-somas-new-monster-free-safe-mode/)
- [CRIT] A Ringer writer was still scared in Safe Mode — [The Ringer](https://www.theringer.com/2017/12/08/video-games/soma-safe-mode-frictional-games). Game Informer argued it "proves horror games can work without danger" — [Game Informer](https://gameinformer.com/b/features/archive/2017/12/06/soma-s-safe-mode-proves-horror-games-can-work-without-danger)

**Against removing threat entirely**
- [CRIT] A player on a SOMA forum said harmless monsters just stood and looked at them, "more stupid than scary" — [GOG forum](https://www.gog.com/forum/soma/monster_encounters_removed/post13)
- [DATA] "Minimal interaction / walking simulator" complaints came from 68 reviewers across 15 of the 47 games; 72% of them had played under two hours — [Steam Page Analyzer](https://www.steampageanalyzer.com/blog/indie-horror-game-mistakes-steam-reviews)
- [DATA] It was among the three complaints most tied to negative reviews (price 14%, walking simulator 31%, incoherent story 34%). The figures appear to be the share of complainers who still left a positive review, but the table was garbled, so verify — [Steam Page Analyzer](https://www.steampageanalyzer.com/blog/indie-horror-game-mistakes-steam-reviews)
- [STUDY] Survey of 269 college students: "Interactivity emerged as the most spontaneously reported cause of fear"; 53% had tried horror games and been frightened by them — Lynch & Martins 2015, via [The Conversation](https://theconversation.com/how-horror-games-give-us-the-fright-were-looking-for-44199), [ScienceDaily](https://www.sciencedaily.com/releases/2015/06/150629124506.htm)
- [STUDY] Startle responses were valid in 60% of cases while playing Slender, against 15% while watching. The authors read this as greater engagement in play — [ACM](https://dl.acm.org/doi/10.1145/2843043.2843482)

**Handling death if you use it**
- [DEV] In Amnesia, a player who dies in a chase meets an altered section on the second try, "keeping the machinery opaque" so fear of the unknown survives — [write-up of Grip's 2011 GDC talk](https://intermittentmechanism.blog/2018/12/18/lets-study-horror-games-ep-5/)
- [DEV] When a player retries the same monster over and over, fear drops sharply — [Epic Games Store feature](https://store.epicgames.com/news/why-horror-games-are-so-scary)

### Inferences
Light-touch options, cheapest first:

1. **Failure as story.** A wrong or missed report brings a colder radio call, an amended checklist, or a written warning. No reload.
2. **Observation-style strike count.** Several missed irregularities worsen the building and steer the ending. Give one clear warning, as Observation Duty does.
3. **Soft reset.** Getting caught returns the player to the desk with time lost and something changed, as in Exit 8's reset and Amnesia's altered retry.
4. **Placebo system.** Hint that darkness or looking matters, with effects but little real penalty.
5. **One scripted danger beat** near the end, forgiving, with a changed second attempt.

Recommendation: ship 1 and 2, add 3 if playtesters say nothing is at stake, and skip a roaming enemy. Risk with 4: once players learn it is fake, it stops working, so pair it with at least one real consequence.

### Gaps
- No controlled study comparing the same horror game with and without a fail state was found.
- No usage data for SOMA Safe Mode was found.

## 4. How do games handle AI directors, random events, sanity and uncertainty, at small and large scale?

### Takeaway
A solo developer does not need enemy AI to borrow the director idea. A single tension number plus a shuffled pool of authored events gives pressure, relief and variation.

### Cited Findings
- [FACT] Alien: Isolation has two layers: a director that always knows where the player is, and an alien that must find them with its own senses — [Game Developer](https://www.gamedeveloper.com/design/the-perfect-organism-the-ai-of-alien-isolation)
- [FACT] Its "menace gauge" rises when the alien is near, in line of sight or close on the tracker. When full, the alien backs off to other areas or the vents — [Game Developer](https://www.gamedeveloper.com/design/revisiting-the-ai-of-alien-isolation)
- [FACT] The Exit 8 launched with 31 anomalies and reached 36 with an August 2025 update. One that you handle correctly leaves the pool; one that you fail stays in — [Wikipedia](https://en.wikipedia.org/wiki/The_Exit_8), [Steam guide](https://steamcommunity.com/sharedfiles/filedetails/?id=3100197330)
- [FACT] Observation Duty mixes harmless anomalies, dangerous only when they pile up, with "intruders" that can end the run directly — [Observation Duty wiki](https://im-on-observation-duty.fandom.com/wiki/Anomalies)
- [FACT] Observation Duty 6 tells players which anomalies they missed after a game over — [NamuWiki](https://en.namu.wiki/w/I'm%20on%20Observation%20Duty)
- [CRIT] Amnesia's sanity meter acts more as a placebo than a mechanic: at zero, the character briefly collapses and gets back up — [Screen Rant](https://screenrant.com/amnesia-dark-descent-sanity-meter-fake-monster/). **Conflict:** [Wikipedia](https://en.wikipedia.org/wiki/Amnesia:_The_Dark_Descent) says zero sanity kills. Grip's "no real fail state" quote supports Screen Rant
- [DEV] The meter came late, in the last year or so of development — [Game Developer deep dive](https://www.gamedeveloper.com/design/game-design-deep-dive-i-amnesia-i-s-sanity-meter-)
- [FACT] Frictional dropped sanity from A Machine for Pigs and The Bunker — [Wikipedia](https://en.wikipedia.org/wiki/Amnesia:_A_Machine_for_Pigs), [Wikipedia](https://en.wikipedia.org/wiki/Amnesia:_The_Bunker)
- [FACT] Players reported an Exit 8 "bug" that the developer considered a non-issue, showing how the format makes people doubt ordinary details — [Automaton](https://automaton-media.com/en/news/20231208-23845/)

### Inferences
Minimum viable director, small enough for one script:

- `tension` runs 0-100. Raise it for darkness, being far from the desk, a missed anomaly or a figure sighting. Lower it for lit rooms, desk time and calm radio.
- Below a low threshold and past a cooldown: play a **small** event (distant sound, moved prop).
- In the middle band: allow **medium** events (light change, wrong radio line).
- Above the high threshold: block new events for 60-120 seconds, then let tension fall.
- Each event has a room, a tier, a once-per-run flag and a "not while the player is looking" check.
- Keep story beats fixed. Randomise only the small and medium tiers.

A pool of about 15-20 anomalies with 8-10 shown per run would make a second run visibly different. Include rounds where nothing is wrong, or players will assume every room is faked. Tuning values here are proposals.

### Gaps
- The Exit 8's odds of an anomaly-free corridor were not confirmed by any source found.
- P.T.'s rules for the ghost's behaviour were not found in a reliable source.

## 5. How do endings, choices and replay loops affect replayability and streaming?

### Takeaway
Two endings alone are a weak reason to replay; players return when the second run plays differently. Streaming appeal seems to come from a premise viewers grasp at once and can play along with, though the evidence is developer opinion and examples.

### Cited Findings
- [DEV] Developers of Lamentum and The Devil in Me both say different endings add replay value — [Lamentum interview](https://surrealandcreepy.wordpress.com/2020/01/03/interview-with-obscure-tales-the-creators-of-lamentum-an-upcoming-pixel-art-survival-horror-game/), [T3](https://www.t3.com/features/supermassive-games-the-devil-in-me-interview)
- [CRIT] A player of a small itch.io horror game liked having several endings but "wouldn't feel compelled to find them all as the gameplay remains mostly the same each time" — [itch.io](https://grainwood-games.itch.io/master-of-the-manor/comments) (one comment)
- [CRIT] A critic praised T.W.I.R.L. for making it painless to restart from the final chapter and choose differently — [Bloody Disgusting](https://bloody-disgusting.com/video-games/3978750/best-short-games-of-2026/)
- [CRIT] Even The Exit 8 was criticised for short length and lack of replayability — [Wikipedia](https://en.wikipedia.org/wiki/The_Exit_8)
- [DEV] Klubnika saw large numbers of streamers and viewers within about a week of release and credits luck, timing and ease of watching — [GamesRadar](https://www.gamesradar.com/games/horror/he-made-a-viral-horror-game-in-2-months-it-sold-6-million-copies-and-now-he-can-make-whatever-he-wants-for-the-rest-of-his-life-my-final-theory-is-that-gambling-is-very-fun/)
- [FACT] Buckshot Roulette later added a "Double or Nothing" mode — [Giant Bomb](https://giantbomb.com/users/3929/articles/interview-mike-klubnika-indie-horror-developer); its developer reports passing 4 million sales — [Steam](https://store.steampowered.com/news/app/2835570/view/535461877640070116)
- [DEV] Chilla's Art credit Let's Players with helping them keep making games — [Tokyo Weekender](https://www.tokyoweekender.com/entertainment/tech-trends/chillas-art-horror-games/)
- [DATA] Horror is one of the stronger Steam genres by hit rate, but hits are still rare: 39 of 1,208 releases in 2025 (3.2%), up from 1.81% in 2024, per Chris Zukowski's counts — [DEV Community summary](https://dev.to/yosmanalens/horror-games-on-steam-market-data-for-developers-2022-to-2025-25g1) (secondary)

### Inferences
- Tie the endings to behaviour across the shift (reports made, orders obeyed), then confirm with one clear final choice. Players should be able to tell why they got that ending.
- After the credits, show "irregularities logged: 9 of 16". It costs little, tells players there is more to find, and gives streamers a score.
- Offer a restart at the last round so the other ending costs about five minutes.
- Swap the anomaly pool on run two, and add a few lines from a supervisor who seems to remember.
- Build two or three moments a viewer can spot before the player does.

### Gaps
- No quantitative link between endings, replay rate and streaming was found.
- No primary interview on endings from Chilla's Art, Fears to Fathom or Puppet Combo was found.

## 6. What are the common design mistakes?

### Takeaway
The best-supported mistakes are padding (including forced slow walking), overused and predictable jump scares, thin interaction and incoherent stories. Unclear objectives is widely assumed to be a problem, but I found no direct data for it.

### Cited Findings
The main source is one vendor's blog: 9,566 Steam reviews of 47 indie psychological horror games released March-September 2026, plus post-mortems of 10 "flawed hits". It is useful and recent, but not peer-reviewed.

- [DATA] **Padding** was judged present in 8 of the 10 flawed hits: forced slow walking, fetch loops, running disabled during narration — [Steam Page Analyzer](https://www.steampageanalyzer.com/blog/indie-horror-game-mistakes-steam-reviews)
- [DATA] **Early busywork** is read as deliberate padding past the refund window — [checklist](https://www.steampageanalyzer.com/tools/genre-readiness-check/psych-horror-indie)
- [DATA] **Repetition and backtracking:** distant checkpoints, unreadable chases and unbounded backtracking were linked to frustration in Layers of Fear 2, Kholat and Scratch Creek — [Steam Page Analyzer](https://www.steampageanalyzer.com/blog/indie-horror-game-mistakes-steam-reviews)
- [DATA] **Jump-scare overuse:** 174 reviewers across 23 games. Suggested fix: a small scare budget tied to events, plus checking for repeats and loudness — [Steam Page Analyzer](https://www.steampageanalyzer.com/blog/indie-horror-game-mistakes-steam-reviews)
- [DATA] **Mis-selling:** do not call a scripted story a "simulator" or tag exploration if the game is on rails — [Steam Page Analyzer](https://www.steampageanalyzer.com/blog/indie-horror-game-mistakes-steam-reviews)
- [CRIT] Fake players out more often than you scare them, and test with people who did not build the game — [DEV Community](https://dev.to/aplusgamesstudio/how-to-make-a-horror-game-design-techniques-that-work-25jd)
- [DEV] Do not turn a frightening monster into a puzzle, and avoid hidden collectables in large levels or where players cannot go back — [Frictional tips](https://frictionalgames.com/2013-10-useful-tips-for-horror-game-designers/)

### Inferences
Checks for this game:

| Risk | Check |
|---|---|
| Checklist feels like chores | Every round has a new question, not just a new location |
| Slow walking | Brisk default speed; never disable run during radio lines |
| Backtracking | Revisit rooms only if something may have changed; open shortcuts later |
| Unclear objective | Current task always readable on the clipboard; radio can repeat it on request |
| Unfair anomalies | Cut any that most playtesters miss after being told the room |
| Walking-sim complaint | At least one meaningful decision per round |
| Flat start | One deniable oddity within five minutes |
| Dead flashlight | Never leave the player unable to continue |

Routine is both the hook and the main risk. Repetition that changes meaning builds dread; repetition that only fills time reads as padding.

**Build order for one developer:** (1) one full round with report/ignore, (2) five anomalies and two consequences, (3) playtest with 3-5 strangers, (4) tension number and event pool, (5) endings tied to behaviour, (6) post-credits tally and run-two variation. Hold off on enemy AI unless step 3 shows players feel no threat.

### Gaps
- No quantitative source on unclear objectives in horror was found.
- Game Maker's Toolkit and full GDC talks were not reviewed; video content was not accessible through search.
- Key pages to read in full if network access opens: Grip's sanity-meter deep dive, Frictional's 9 Lessons, the Home Safety Hotline interview, the Kotake Create interview and the Steam Page Analyzer article.
