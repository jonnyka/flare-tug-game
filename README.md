# Flare Tug

[![Flare Tug](marketing/cover.jpg)](https://jonnyka.github.io/flare-tug-game/)

[Play in the browser](https://jonnyka.github.io/flare-tug-game/) · [Watch the video](https://youtu.be/v7mmLUSCh1g)

Build a fleet from four reels and escort a tug through nine waves. Three matching ships earn a bonus ship, which is a carrier for the first captain. Turn one of those ships back and the convoy gets an escort instead. The escort stops the first breach. If you break a triple, the bonus ship also escorts the tug and stops a second breach. Neither escort joins your permanent fleet.

## Quick start for judges

Open the game in a desktop browser. Start with the short tutorial, or skip it and press E on wave 1 for the escort drill. In the drill, take the triple, replay, then press G before taking the same roll. Press T or Escape to return and V to mute.

To play the opening of the video, open [seed 540](https://jonnyka.github.io/flare-tug-game/?seed=540), spin, hold reels 2 and 3 and respin.

To try every captain, danger level and challenge without winning first, open [the unlock link](https://jonnyka.github.io/flare-tug-game/?unlock=all), skip the tutorial and press C. The link does not change saved progress.

## One wave

The red button always holds the next step, and the bar above the reels shows where you are.

1. GET SHIPS. You have two spins each wave. After each one, TAKE the matching ships, or hold one to three reels and respin the rest once per spin. Three of the same ship merge into one stronger ship, and the first merge of each type asks for an upgrade that every merged ship of that type gets.
2. FIGHT once your spins are gone, or earlier with FIGHT NOW, which pays 2 credits for each of up to two unused spins.
3. Pick a REWARD. The result of the fight stands above the choice. The first equipment offer always has one item that changes the reels, and the reels name the equipment that changed them.

The radar lists what the next battle brings. A red mark beside a ship has the same icon as the threat on the radar. Escorts start in wave 2.

## Play locally

Use Node.js 24 and a current desktop browser. No packages, server, accounts or API keys are needed.

```sh
node build.js
node --test
```

Open **Flare Tug.html** in the generated **dist** folder. The build embeds its scripts and artwork in one offline HTML file.

For a reproducible example, append `?seed=2` to the file URL. This skips training. Spin once to roll three engineers. Try G, undo with G, then choose which offer to take. A wild counts toward a match. Four matching symbols let you turn one back and still earn the carrier.

## Spare ships

Only the first six ships fight. Under FLEET a ship can swap places with another, turn into XP with Absorb, or give its part to an active ship. Absorb and parts use the ship up, so a spare is the usual choice.

| Spare | Part | Effect in every battle |
| --- | --- | --- |
| Bomber, Prospector | Warhead | The first shot hits every enemy near its target |
| Frigate, Warden, Snare | Shield plate | Blocks the first shot, and the ship fires back at once |

The fleet carries one part at a time. A new part replaces the old one, and a merge keeps it.

### Tow prototype

Add `?tow=1` to the address to try it. After a spin, TOW puts one ship that you leave behind on the first reel of the next spin, and it costs the respin. It is off by default until it has been tested on its own.

## Routes

After waves 3 and 6 you choose a route for the next three waves. You can use each route once per run.

| Route | Threat | Reward |
| --- | --- | --- |
| Relay Belt | One boarding pod every wave | +1 spin per wave |
| Glass Shoals | Glass plates absorb the first 3 hits on every enemy, or 5 from wave 7 | A salvaged ship joins after each wave |
| Silent Reach | One stalker every wave, and 2 on wave 9 | +2 credits per wave |

A stalker cannot be hit by guns and deals 3 hull damage. Each escort stops one. Wave 4 brings one stalker on any route, and wave 9 brings two. The readout under the tug has one slot per stalker. A check means an escort will stop it, and −3 means it will hit the hull. SEND ESCORT sits right below it. It needs two of a kind on the reels and pulses while it can still stop a stalker.

## Specialists

Waves 5, 7 and 8 each bring a different specialist. The forecast names it, shows what it will do to your fleet and says what stops it. A check means your fleet is ready.

| Specialist | Effect | What stops it |
| --- | --- | --- |
| Flak | Halves drone damage until it is destroyed | The Battery bonus |
| Shielder | Cuts the damage all enemies take by 25% until it is destroyed | The Swarm bonus |
| Sniper | Hits your strongest rear ship once for 6 armor, or 8 from wave 7 | A rear ship with more armor, or your best ship in front |
| Thief | Takes up to 5 credits, or 8 from wave 7 | Spending credits before launch |

`node fleet-sim.js specialists` compares runs that prepare for a Sniper or a Thief with runs that ignore them.

## Factions

Each active ship adds its level to its faction. A faction has a bonus at 3 points and a second one at 10.

| Faction | Ships | 3 points | 10 points |
| --- | --- | --- | --- |
| Swarm | Fighters, carriers, Prospectors | +1 drone per salvo | Fire up to 15% faster |
| Battery | Bombers, frigates, Snares | +40% damage | Leftover damage hits the next enemy |
| Guild | Engineers, Wardens | Restore 2 armor per active ship every 3s | Disabled ships return once with half armor |

## Equipment

You pick one piece of equipment after waves 2, 4, 6 and 8. The dock sells more.

| Equipment | Effect |
| --- | --- |
| Mine racks | Drone hits drop mines that deal 25% damage to nearby enemies |
| Salvage coil | Mine hits and missile impacts speed up carrier launches by up to 70% |
| Beacon | The last reel is wild on each wave's first spin |
| Afterburner | +1 respin per spin |
| Hangar | Frigates launch 1 drone per shot |
| Distress call | More carriers on the reels |
| Repair crew | +1 hull after each wave |
| Overdrive | All ships fire up to 25% faster |
| Breacher shells | Bomber and frigate hits ignore armor and break 2 plates |
| Chain lasers | Fighter hits jump to a second enemy for 50% damage |
| Bounty board | Destroyed bosses and specialists pay 3 CR |
| Comms array | Faction bonuses need 1 less point |

## Events

Waves 5 and 7 end with an event. A run meets two of the three. Each event offers two deals, and you can always move on for free.

| Event | Deal | Cost | Gain |
| --- | --- | --- | --- |
| Drifting wreck | Board the wreck | 4 hull | The named equipment |
| Drifting wreck | Hire the crew | 4 credits | 2 ships of the named type |
| Distress signal | Answer the signal | 3 more enemies next wave | 7 credits |
| Distress signal | Lend a ship | Your second-strongest active ship | 3 more spins next wave |
| Shipyard | Overhaul | 6 credits | About 40% more damage for your strongest active ship |
| Shipyard | Swap parts | The named equipment | Different equipment |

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

`effects.js` draws the explosions, the introductions of Ram, Blackout and Aegis, and the travel between waves. It only reads the battle, so it cannot change a result. A spin, a launch or a menu works during an introduction. With reduced motion on, ships and stars hold still and the screen does not shake.

## Captains and danger

Pick a captain before the first spin of a run. Winning a run opens the next captain, and danger 2 for the captain who won. A win at the highest open danger opens the next one.

| Captain | Starting fleet | Rule |
| --- | --- | --- |
| Tug captain | 2 fighters, 1 frigate | Jackpots add a carrier |
| Squadron leader | 2 fighters, 1 engineer | Fighters replace carriers |
| Bombardier | 2 bombers, 1 frigate | Bombers replace carriers. Bomber damage 2× |
| Commodore | 2 frigates, 1 bomber | Frigates replace carriers. Frigate damage +15% |

A ship that replaces carriers takes their place on the reels, in the shop, in salvage and as the jackpot bonus.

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
| Pairs only | Tug captain | 1 | Single ships from the reels do not join |
| Arsenal | Squadron leader | 1 | 4 pieces of equipment. Enemy hull +75% |
| Swarm season | Bombardier | 3 | Every wave without a boss is a swarm |
| Ghost fleet | Squadron leader | 2 | Stalkers in every wave from wave 2 |
| Short supply | Commodore | 1 | Each wave adds 1 spin. Start with 30 CR |
| Most wanted | Tug captain | 3 | A specialist in every wave without a boss |

Run `node fleet-sim.js challenges` to see how many different plans win each one.

## Saving a run

The game saves decisions in local browser storage. Reopen the same file or URL in the same browser profile. A roll resumes on the same symbols, with your holds and escort choice intact. An interrupted battle replays from launch. Cleared waves restore their results without paying twice. A finished run clears the checkpoint. Practice and seeded links leave the main save alone.

Press P or select the wave number to check save status, resume, start a new run, or open the tutorial and the escort drill. Starting over requires confirmation. Moving the file, clearing site data or using private browsing can make the save unavailable.

## Controls

| Input | Action |
| --- | --- |
| P or Escape | Pause or resume |
| Space | Next step, the same as the red button |
| Left or right arrow, or click a ship on the reels | Select its group |
| 1 to 4 | Hold or release a reel |
| R | Respin unlocked reels or retry the seed after a run |
| G | Send one matching ship back as an escort, or undo before taking. Changing group or respinning clears the preview. One escort order per wave, from wave 2. |
| M | Swap ships, absorb a ship or set engineer rescue |
| S | Shop before launch |
| L | Fight early. Each unused spin earns 2 credits on victory, up to 4 credits. Keep up to two unused spins for the next wave if nothing breaches the hull. Repairs cannot undo a breach. |
| F | Toggle battle speed |
| T | Start or skip training |
| V | Mute or unmute. Select the speaker beside the speed control to adjust music, effects and voice. |
| C | Pick a captain and a danger level before the first spin or purchase. |
| E | Try the escort drill before spinning on wave 1. Replay both choices, then return to your run. |

Use Tab and Enter to focus and activate cockpit controls. The arrow keys cycle between ship groups on a settled roll. Space always takes the main action outside dialogs.

For a standard gamepad, use the D-pad or left stick to move focus, A to select, B to go back and Start to pause. X respins, fights early or retries. Y toggles escort. The shoulder buttons cycle controls, including sliders. Use left and right to change a focused slider. A browser may require a click or keypress to start audio.

A frigate directly ahead of a boarding target can stop a pod. An engineer can restore a boarded ship by giving up its hull repair. The escort protects the tug from breaches. It cannot stop a boarding pod.

## How it works

The fleet module owns seeded rolls, recruitment, formation, offers and combat. The bridge handles input and draws the cockpit. The ship renderer builds pixel sprites in code. Training runs the same simulation with a fixed seed. The build script embeds these modules, the palette and cockpit image. Run `node fleet-sim.js routes` to compare the six route orders. Run `node escort-sim.js` to compare last-roll decisions, `node orders.js` for matched encounter comparisons and `node fleet-sim.js` for automated nine-wave strategies. These are scripted policies, not human playtests.

## Development and AI use

Development began December 17, 2026, before the developer learned of the Starfield event. The event version builds on that prototype, including its cockpit, reel controls and fleet combat. The prototype explored turning ships around. The event version puts that decision on a matching reel and resolves the cost during recruitment. This repository is a snapshot of a private one, so its history starts with the entry.

- Jonny directed the game, chose the visual direction and reviewed playable builds. Slotbound inspired the idea of recruiting a fleet through reels.
- OpenAI Codex wrote the base game: gameplay, rendering, training, simulations, tests and build tooling. The cockpit background was generated through Codex. Ship sprites are drawn procedurally.
- Claude Code added routes, stalkers, captains, danger levels, events, ship designs, battle effects, specialists, faction bonuses, four pieces of equipment, challenges and the late-wave balance, with their tests and simulations. It also reviewed the project and drafted and checked player-facing text. Claude Sonnet reviewed the tutorial and equipment wording and independently flagged unclear instructions.

## ElevenLabs audio

ElevenLabs generated the 32-second instrumental loop, five sound effects and ten cockpit lines. Eleven Music supplied the original instrumental. ElevenLabs Sound Effects supplied reel stops, engine ignition, laser fire, explosions and escort interceptions. Eleven Flash v2.5 with the stock Sarah voice reads the warnings and outcomes. We checked the recorded words locally with Whisper and processed the clips with FFmpeg.

The voice gives tactical information during preparation. For example, on wave 6 the pilot calls for an engineer in slot four while you can still swap ships. The same instruction appears on the radar. On wave 9 the pilot reminds you to save a spin. Launch interrupts a pending warning. The music opens up in combat and ducks under speech. Web Audio also synthesizes the control tones and jackpot arpeggio.

To hear the cues, start with a click or keypress. The game remembers your mix on this device when browser storage is available. The speaker panel pauses combat. The builder embeds all 16 clips in the HTML. No ElevenLabs key or connection is needed to play.

The game runs locally without a hosted model. AI tools were used during development.

## Boss orders

Blue plates block up to 3 damage per hit. A destroyed boss cannot issue its order.

- Wave 3, Ram. Put at least 5 armor in slot 1 to survive the opening volley. If that ship falls, the boss accelerates by 80% at 4 seconds.
- Wave 6, Blackout. A 5-second jam hits the rear row at 4 seconds. Put an engineer or foundry in slot 4 to ground it, or move your main weapons to the front.
- Wave 9, Aegis. At 2 seconds all enemies take half damage for 3 seconds. Launch with at least one unused spin to cancel the shield.

Run `node boss-sim.js` to compare ending hull on matched seeds. It samples final draws with a match from the passive strategy. On waves 3 and 6 it compares positions when both arrangements are available. On wave 9 it compares taking the last group with saving that spin. A change in hull can come from the formation or lost recruits as well as the boss order.

## Optional release checks

With Playwright and its Chromium, Firefox and WebKit browsers installed, run `node browser-check.js` after building. Add `chromium`, `firefox` or `webkit` to check one browser, and a word such as `challenges` after it to run one part. It uses isolated profiles and checks offline recovery, seeded practice, menu navigation, captain unlocks, challenges and a nine-wave campaign with simulated gamepad, keyboard and pointer input. The campaign starts with a stronger fleet, picks both routes and turns ships back against stalkers. Physical controller and operating system testing are separate.

## Rights

Copyright 2026 jonnyka. All rights reserved. The source is public so that the hackathon judges can review it.
