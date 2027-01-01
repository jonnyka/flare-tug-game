# Flare Tug

[![Flare Tug](marketing/cover.jpg)](https://jonnyka.github.io/flare-tug-game/)

[Play in the browser](https://jonnyka.github.io/flare-tug-game/) · [Watch the video](https://youtu.be/v7mmLUSCh1g)

Build a fleet from four reels and bring a tug through nine waves. Every spin shows four ships and you take all ships of one kind. Three of a kind also earn a bonus ship, which is a carrier for the first captain. Three equal ships merge into a stronger one. Some enemies cannot be shot, and a ship from your fleet has to leave the line and escort the tug to stop them.

## Quick start for judges

Open the game in a desktop browser and select Play. The first time, this starts a tutorial of three waves that takes a few minutes. Press T or select SKIP to go straight to a full run. Press V to mute.

To see a merge at once, open [seed 540](https://jonnyka.github.io/flare-tug-game/?seed=540), spin, pick the two fighters, respin and take them.

To try every captain, danger level and challenge without winning first, open [the unlock link](https://jonnyka.github.io/flare-tug-game/?unlock=all), select Play, skip the tutorial and press C. The link does not change saved progress.

## One wave

The red button always holds the next step, and the bar above the reels shows where you are.

1. GET SHIPS. You have two spins each wave. After a spin, pick one kind of ship. TAKE brings all ships of that kind into the fleet. RESPIN keeps your pick and spins the other reels again, or all four if nothing is picked, once per spin. Three equal ships merge into one stronger ship. The first merge of each type asks for an upgrade that every merged ship of that type gets.
2. FIGHT once your spins are gone, or earlier with FIGHT NOW, which pays 2 credits for each of up to two unused spins.
3. Pick a REWARD. The result of the fight stands above the choice. Equipment comes after every second wave. The first offer always has one item that changes the reels, and the reels name the equipment that changed them.
4. SHOP. It opens by itself when you can afford something. You can open it again before the fight.

The radar lists what the next battle brings and what helps against it. Select the radar for the details. A new kind of enemy introduces itself before the first spin of its wave. A red mark beside a ship has the same icon as the threat on the radar.

## Play locally

Use Node.js 24 and a current desktop browser. No packages, server, accounts or API keys are needed.

```sh
node build.js
node --test
```

Open **Flare Tug.html** in the generated **dist** folder. The build embeds its scripts and artwork in one offline HTML file.

For a reproducible example, append `?seed=2` to the file URL. This skips the tutorial. Spin once to roll three engineers. A wild counts toward every kind.

## Spare ships

Only the first six ships fight, and the rest wait in reserve. Under FLEET you pick two ships. SWAP trades their places. COMBINE uses up the weaker ship and makes the other one stronger. Some ships also hand over a part.

| Spare | Part | Effect in every battle |
| --- | --- | --- |
| Bomber, Prospector | Warhead | The first shot hits every enemy near its target |
| Frigate, Warden, Snare | Shield plate | Blocks the first shot, and the ship fires back at once |

A ship holds one part, and a merge keeps it.

### Tow prototype

Add `?tow=1` to the address to try it. After a spin, TOW puts one ship that you leave behind on the first reel of the next spin, and it costs the respin. It is off by default until it has been tested on its own.

## Routes

After waves 3 and 6 you choose what the next three waves bring. You can take each choice once per run.

| Choice | Threat | Reward |
| --- | --- | --- |
| Boarding pods | A pod switches off one of your ships in every fight | +1 spin every wave |
| Shielded raiders | Shields absorb the first 3 hits on every enemy, or 5 from wave 7 | A free ship after every wave |
| Stalkers | One stalker every wave, and 2 on wave 9 | +2 credits every wave |

## Stalkers and escorts

Guns cannot hit a stalker, and it deals 3 hull damage to the tug. SEND ESCORT takes the weakest ship out of the fleet, a reserve ship first, and that ship stops one stalker. The button names the ship. The escort is used up in the fight, and until then UNDO brings it back. Wave 4 brings one stalker on any route, and wave 9 brings two. The readout under the tug has one slot per stalker. A check means an escort will stop it, and −3 means it will hit the hull.

## Special enemies

Waves 5, 7 and 8 each bring a different special enemy. The radar names it and shows what it will do to your fleet. A check means your fleet is ready.

| Enemy | Effect | What helps |
| --- | --- | --- |
| Flak | Halves drone damage until it is destroyed | It flies in front, so your ships hit it first |
| Shielder | Cuts the damage all enemies take by 25% until it is destroyed | It flies in front, so your ships hit it first |
| Sniper | Hits your strongest rear ship once for 6 armor, or 8 from wave 7 | A rear ship with more armor, or no ships in places 4–6 |
| Thief | Takes up to 5 credits, or 8 from wave 7 | Spending credits before the fight |

`node fleet-sim.js specialists` compares runs that prepare for a Sniper or a Thief with runs that ignore them.

## Factions

Each active ship adds its level to its faction. A faction has a bonus at 3 points and a second one at 10.

| Faction | Ships | 3 points | 10 points |
| --- | --- | --- | --- |
| Swarm | Fighters, carriers, Prospectors | +1 drone per shot | Fire up to 15% faster |
| Battery | Bombers, frigates, Snares | +40% damage | Leftover damage hits the next enemy |
| Guild | Engineers, Wardens | All ships regain 2 armor every 3s | Lost ships return once with half armor |

## Equipment

You pick one piece of equipment after waves 2, 4, 6 and 8. The shop sells more.

| Equipment | Effect |
| --- | --- |
| Drone mines | Drone hits drop mines that deal 25% damage to nearby enemies |
| Quick launch | Mine hits and missile impacts speed up carrier launches by up to 70% |
| Wild ship | The last reel is wild on each wave's first spin |
| Extra respin | 2 respins per spin |
| Frigate drones | Frigates launch 1 drone per shot |
| More carriers | More carriers on the reels |
| Repair crew | +1 hull after each wave |
| Overdrive | All ships fire about 20% faster |
| Armor breakers | Bomber and frigate hits ignore armor and break 2 shields |
| Chain lasers | Fighter hits jump to a second enemy for 50% damage |
| Bounties | Destroyed bosses and special enemies pay 3 credits |
| Better pay | +2 credits after each win |

## Events

Waves 5 and 7 end with an event. A run meets two of the three. Each event offers two deals, and you can always move on for free.

| Event | Deal | Cost | Gain |
| --- | --- | --- | --- |
| Drifting wreck | Board the wreck | 4 hull | The named equipment |
| Drifting wreck | Hire the crew | 4 credits | 2 ships of the named type |
| Distress signal | Answer the signal | 3 more enemies next wave | 7 credits |
| Distress signal | Lend a ship | Your second-strongest active ship | 3 more spins next wave |
| Shipyard | Overhaul | 6 credits | About 40% more damage for your strongest active ship |
| Shipyard | Swap equipment | The named equipment | Different equipment |

`node fleet-sim.js events` shows how much each deal changes the win rate.

## Designs

After wave 1 you can add one new ship family. It replaces a standard family on the reels, in the shop and in events, so matches stay as likely as before. You keep the ships you already have. A design never replaces your captain's own ship.

| Design | Faction | Replaces | Job | Promotions |
| --- | --- | --- | --- | --- |
| Warden | Guild | Bombers, or frigates for the Bombardier | Enemy shots deal 2 less damage | Rampart blocks every boarding pod. Reflector fires back at 4× damage. |
| Snare | Battery | Frigates, or bombers for the Commodore | Slows the nearest enemy by 40% | Net holds 1 more enemy. Crusher adds 25% damage to held enemies. |
| Prospector | Swarm | Fighters, or bombers for the Squadron leader | Earns 1 CR after each win | Broker earns 2 CR more. Privateer gains 5% damage per CR held at launch, up to 100%. |

`node fleet-sim.js designs` compares each design with the standard reels.

## Effects

`effects.js` draws the explosions, the introductions of the three bosses, and the travel between waves. It only reads the battle, so it cannot change a result. A spin, a launch or a menu works during an introduction. Reduced motion follows the system until you change it in the settings. With it on, ships and stars hold still and the screen does not shake.

## Captains and danger

Pick a captain before the first spin of a run. Winning a run opens the next captain, and danger 2 for the captain who won. A win at the highest open danger opens the next one.

| Captain | Starting fleet | Rule |
| --- | --- | --- |
| Tug captain | 2 fighters, 1 frigate | Three of a kind adds a carrier |
| Squadron leader | 2 fighters, 1 engineer | Fighters replace carriers |
| Bombardier | 2 bombers, 1 frigate | Bombers replace carriers. Bomber damage 2× |
| Commodore | 2 frigates, 1 bomber | Frigates replace carriers. Frigate damage +15% |

A ship that replaces carriers takes their place on the reels, in the shop, as a free ship and as the bonus for three of a kind.

Each danger level keeps the rules of the levels below it.

| Danger | Added rule |
| --- | --- |
| 1 | Standard rules |
| 2 | Enemy hull +10% |
| 3 | Shop prices +1 CR |
| 4 | Enemy speed +10% |
| 5 | Start hull 8 |

Run `node fleet-sim.js captains` to compare fleets built around one ship type under each captain, and `node fleet-sim.js danger` for each danger level. `node fleet-sim.js promotions` compares both promotions of every ship, and `node fleet-sim.js equipment` shows what each piece of equipment adds.

## Challenges

The first win opens six challenges. Press C before the first spin, then select Challenges. A challenge fixes the captain, the danger and the seed, and changes one rule. Every try meets the same waves, and the same choices bring the same reels. The list keeps the best wave reached and marks wins. A challenge win does not unlock captains or danger levels.

| Challenge | Captain | Danger | Rule |
| --- | --- | --- | --- |
| Pairs only | Tug captain | 1 | Only 2 or more of a kind join |
| Arsenal | Squadron leader | 1 | 4 pieces of equipment. Enemy hull +75% |
| Swarm season | Bombardier | 3 | Every wave without a boss is a swarm |
| Ghost fleet | Squadron leader | 2 | Stalkers in every wave from wave 2 |
| Short supply | Commodore | 1 | Each wave adds 1 spin. Start with 20 CR |
| Most wanted | Tug captain | 3 | A special enemy in every wave without a boss |

Run `node fleet-sim.js challenges` to see how many different plans win each one.

## Saving a run

The game saves decisions in local browser storage. Reopen the same file or URL in the same browser profile. A roll resumes on the same symbols with your pick intact. Escorts that you sent stay with the tug. Play in the main menu continues the run. An interrupted battle replays from launch. Cleared waves restore their results without paying twice. A finished run clears the checkpoint. Practice and seeded links leave the main save alone.

Press P or select the wave number to check save status, resume, start a new run, return to the main menu or skip the tutorial. Tutorial in the main menu starts the three practice waves again and takes the place of a run in progress, so it asks first. Starting over requires confirmation too. Moving the file, clearing site data or using private browsing can make the save unavailable.

## Controls

| Input | Action |
| --- | --- |
| P or Escape | Pause or resume |
| Space | Next step, the same as the red button |
| 1 to 4, left or right arrow, or a click on a reel | Pick that kind of ship |
| R | Respin the ships you did not pick, or try the same run again after it ends |
| G | Send an escort against a stalker, or call it back before the fight |
| M | Fleet: swap or combine ships. The last combine can be undone |
| S | Shop before the fight |
| L | Fight early. Each unused spin earns 2 credits on victory, up to 4 credits. Keep up to two unused spins for the next wave if nothing breaches the hull. Repairs cannot undo a breach. |
| F | Toggle battle speed |
| T | Skip the tutorial while it runs |
| V | Mute or unmute. Select the speaker beside the speed control for the settings, which hold music, effects, voice, fullscreen and reduced motion. |
| C | Pick a captain and a danger level before the first spin or purchase. |

In the main menu, use the up and down arrows and Enter. Use Tab and Enter to focus and activate cockpit controls. Space always takes the main action outside dialogs.

For a standard gamepad, use the D-pad or left stick to move focus, A to select, B to go back and Start to pause. X respins, fights early or starts the same run again. Y sends or recalls an escort. The shoulder buttons cycle controls, including sliders. Use left and right to change a focused slider. A browser may require a click or keypress to start audio.

A frigate directly ahead of a boarding target can stop a pod, and an engineer can restore the boarded ship. An escort only stops stalkers.

## How it works

The fleet module owns seeded rolls, recruitment, formation, offers and combat. The bridge handles input and draws the cockpit. The ship renderer builds pixel sprites in code. The tutorial in `guide.js` is a run of three waves with fixed rolls. Each step names one move, and every other move is refused with a shake. After that every run gets a random seed. `title.js` runs the main menu and `titlescene.js` draws its moving background. The build script embeds these modules, the palette, the menu font and both images. Run `node fleet-sim.js routes` to compare the six route orders. Run `node escort-sim.js` to compare fights with and without an escort, `node orders.js` for matched encounter comparisons and `node fleet-sim.js` for automated nine-wave strategies. These are scripted policies, not human playtests.

## Development and AI use

Development began December 17, 2026, before the developer learned of the Starfield event. The event version builds on that prototype, including its cockpit, reel controls and fleet combat. The prototype explored turning ships around. In the event version a ship leaves the fleet to escort the tug. This repository is a snapshot of a private one, so its history starts with the entry.

- Jonny directed the game, chose the visual direction and reviewed playable builds. Slotbound inspired the idea of recruiting a fleet through reels.
- OpenAI Codex wrote the base game: gameplay, rendering, training, simulations, tests and build tooling. The cockpit and main menu backgrounds were generated through Codex, and Codex wrote the menu's animation. The three bosses, the thief, the boarding pod and the stalker come from pictures made through Codex and turned into the game's pixels. The game draws all ships from pixel maps in its code.
- Claude Code added routes, stalkers, captains, danger levels, events, ship designs, battle effects, specialists, faction bonuses, four pieces of equipment, challenges, the main menu and the late-wave balance, with their tests and simulations. It also reviewed the project and drafted and checked player-facing text. Claude Sonnet reviewed the tutorial and equipment wording and independently flagged unclear instructions.

## ElevenLabs audio

ElevenLabs generated the 32-second instrumental loop, five sound effects and ten cockpit lines. Eleven Music supplied the original instrumental. ElevenLabs Sound Effects supplied reel stops, engine ignition, laser fire, explosions and escort interceptions. Eleven Flash v2.5 with the stock Sarah voice reads the warnings and outcomes. We checked the recorded words locally with Whisper and processed the clips with FFmpeg.

The voice gives tactical information during preparation. For example, before wave 6 the pilot calls for an engineer in the back row while you can still swap ships. The same advice appears on the radar. Before wave 9 the pilot warns that the shield of the boss halves your damage. Launch interrupts a pending warning. The music opens up in combat and ducks under speech. Web Audio also synthesizes the control tones and jackpot arpeggio.

To hear the cues, start with a click or keypress. The game remembers your mix on this device when browser storage is available. The settings pause combat. The game is silent while another window or tab is active. The builder embeds all 16 clips in the HTML. No ElevenLabs key or connection is needed to play.

The game runs locally without a hosted model. AI tools were used during development.

## Bosses

Armored enemies take up to 3 damage less per hit. A destroyed boss cannot use its power.

- Wave 3, Rammer. If ship 1 is down after 4 seconds, the boss accelerates by 80%. A ship with at least 5 armor in place 1 survives the first volley.
- Wave 6, Jammer. At 4 seconds it stops the guns of your back row for 5 seconds. An engineer or Warden anywhere in the back row prevents it, and so does an empty back row.
- Wave 9, Fortress. At 2 seconds all enemies take half damage for 3 seconds. Nothing prevents it.

Run `node boss-sim.js` to compare ending hull on matched seeds for waves 3 and 6. It samples final draws with a match from the passive strategy and compares both positions when they are available.

## Optional release checks

With Playwright and its Chromium, Firefox and WebKit browsers installed, run `node browser-check.js` after building. Add `chromium`, `firefox` or `webkit` to check one browser, and a word such as `challenges` after it to run one part. `WORKERS=1` runs one browser at a time instead of 3. It uses isolated profiles and checks offline recovery, seeded practice, menu navigation, captain unlocks, challenges and a nine-wave campaign with simulated gamepad, keyboard and pointer input. The campaign starts with a stronger fleet, picks both routes, closes the shop after each wave and sends escorts against stalkers. The tutorial part tries every wrong move at every step with mouse, keyboard and gamepad. Physical controller and operating system testing are separate.

## Font

The main menu uses Public Pixel by GGBotNet, which is released under CC0. `menu.woff2` holds its basic Latin letters.

## Rights

Copyright 2026 jonnyka. All rights reserved. The source is public so that the hackathon judges can review it.
