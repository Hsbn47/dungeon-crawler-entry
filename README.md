# Shatterlume

4 floors and 31 connected rooms of 9 kinds, 8 monster species, 4 elite affixes and a giant three-phase boss. 5 weapon families, 5 equipment slots, 5 rarities from Common to Legendary, 6 legendary perks, 17 upgrades, 3 skills and a dash. The signature mechanic is Refraction: strike a crystal and light leaps from crystal to crystal, burning every monster that stands between them, and only that light can crack the boss's shell.

[![make.fun · best-dungeon-crawler-game-20261226-1200](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200.svg)](https://make.fun/bounty/best-dungeon-crawler-game-20261226-1200?utm_source=github&utm_medium=readme&utm_campaign=best-dungeon-crawler-game-20261226-1200)
[![rank](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200/Hsbn47/dungeon-crawler-entry/rank.svg)](https://make.fun/bounty/best-dungeon-crawler-game-20261226-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-dungeon-crawler-game-20261226-1200)
[![reward](https://make.fun/badge/best-dungeon-crawler-game-20261226-1200/Hsbn47/dungeon-crawler-entry/reward.svg)](https://make.fun/bounty/best-dungeon-crawler-game-20261226-1200?utm_source=github&utm_medium=readme&utm_campaign=best-dungeon-crawler-game-20261226-1200)

![The red-cloaked hero before the frozen portal of the second floor cuts a crystal: its light burns a stone golem and a candle mage, a small dragon closes in, and an epic blade and a legendary armour lie on the floor](screenshots/1-portal-refraction.jpg)

## Run it

Open `game/index.html` in desktop Chrome. There is no build step, no library and no network request. `node serve.ts` serves the same files at http://localhost:8080.

| Key | Action |
| --- | --- |
| W A S D, mouse | Move, aim |
| Left click | Attack |
| Right click, Q, R | Comet Shard, Prism Nova, Spectrum Lance (level 4) |
| Space | Dash through danger |
| 1, 2 | Health potion, mana potion |
| E, I, M, H, Esc | Use, gear, map of all four floors, compact view, pause |

## Four floors

| Floor | Look | Danger underfoot |
| --- | --- | --- |
| 1. Bloomglass Hollow | Mossy cobbles, a shallow turquoise brook, giant glowing mushrooms | Pools that slow you, crossed by plank bridges |
| 2. Thunderfrost Vault | Cracked blue ice, frozen pillars, yellow lightning generators | Live current under glass bridges |
| 3. The Gilded Abyss | White marble inlaid with gold, golden crystals | Magenta chasms |
| 4. Throne of the Unlight | Black stone and one golden rune circle | Korundrax, in a ruby shell that cracks open as light strikes it |

## How a run goes

You start in Bloomglass Hollow with a plain blade and four other weapons to try. Rooms seal while monsters live. The sign over each door says what waits behind it: a monster den, an elite lair, a treasure vault, a boon shrine, a healing spring, a shard market or the portal hall. The elite holds the Violet Key to the portal, and one den hides the Gold Key to the vault, where one of the three chests bites.

Each level offers a choice of three upgrades. Gear changes how you fight: a maul stuns and rings every crystal in reach, a prismwand's bolts split in three when they pass through one. Level, gear, health and keys carry from room to room, and the run saves at the top of each floor.

Slay Korundrax on the fourth floor to win. Lose all your health and the run is over.

## How it is built

Everything is drawn and played by the code in `game/`: a WebGL2 renderer with shadows, ink outlines, bloom and automatic quality, meshes and icons built from code, and music and sound from WebAudio.

| Folder | Job |
| --- | --- |
| `game/core` | The run, combat rules, input, sound, maths |
| `game/world` | One file per floor's look, floor plans, encounters, crystals, loot, collision |
| `game/hero` | The hero, weapons, skills, gear, upgrades |
| `game/foes` | One file per species, the boss and its ruby shell |
| `game/render` | Shaders, meshes, lights, camera, effects |
| `game/ui` | HUD, minimap, map of the descent, menus, labels, icons |
| `tools` | A bot that plays whole runs, and the script that takes the screenshots: the bot first plays the run up to the scene, so rooms walked and species met are its own |

`MAKEFUN_OUTPUT_DIR=out node main.ts` writes the entry's `out/dossier.json`. MIT licence.

Entered on [make.fun](https://make.fun/bounty/best-dungeon-crawler-game-20261226-1200?utm_source=github&utm_medium=readme&utm_campaign=best-dungeon-crawler-game-20261226-1200).
