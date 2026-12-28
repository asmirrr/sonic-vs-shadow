# Sonic vs Shadow — Emerald Clash

A fast, fan-made 1v1 arena fighter that runs right in your browser. Pick Sonic or Shadow, steal rings, land Chaos hits, and take the Emerald Altar.

**[Play now](https://asmirrr.github.io/sonic-vs-shadow/)**

## How to play

- You start each round with **5 rings**. The limit is **7**.
- A hit makes you lose rings, and they scatter on the floor. Run over them to pick them up.
- A normal strike costs **1 ring**. Sonic's Spin Dash costs **2 rings**.
- If a hit takes your last ring, you are **KO'd**.
- Win **2 KOs** to win the match.

Hitting or getting hit fills your **Chaos meter**. At **40 or more**, press your Chaos button to use your special move. The meter goes up when you land hits, take hits, and collect rings.

## Fighters

| Fighter | Special (40 Chaos) | What it does |
| --- | --- | --- |
| **Sonic** | Spin Dash | A quick dash through the rival. Costs 2 rings and has a short cooldown. |
| **Shadow** | Chaos Spear | A long-range spear. Costs 1 ring and knocks the rival far back. |

## Modes

- **1P vs CPU** with Easy, Normal, or Hard rival.
- **2 players** on one keyboard. Player 1 picks first; Player 2 gets the other fighter.
- **Touch controls** appear on phones and tablets during battle. In portrait the arena is small, so turn the phone sideways for a bigger arena.
- Sound and music can be turned off from the menu or the battle screen.

## Controls

| Action | Player 1 | Player 2 | Touch |
| --- | --- | --- | --- |
| Move | `A` / `D` | `Left` / `Right` | ◀ ▶ |
| Jump (press twice to double jump) | `W` | `Up` | ▲ |
| Drop through a platform | `S` | `Down` | ▼ |
| Strike | `F` | `K` | STRIKE |
| Chaos special | `G` | `L` | CHAOS |
| Pause | `Esc` or `P` | `Esc` or `P` | Pause button |

`Enter` starts a battle or a rematch when no button is focused. Both players share one keyboard in 2-player mode.

## Run locally

There is no build step and no package install. Either open `index.html` directly, or serve the folder:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## How it is built

- Plain HTML, three CSS files, and JavaScript split into a few small files under `js/`.
- One `<canvas>` for the arena, drawn at 1280×720 and scaled to fit the screen.
- Fighters use two small sprite sheets (`assets/sonic.png` and `assets/shadow.png`). The arena, effects, and sound are generated in code. There is no audio asset file.
- Sound effects and the music loops use the Web Audio API. Audio starts after your first click or key press.
- Fonts: [Bangers](https://fonts.google.com/specimen/Bangers) and [Rajdhani](https://fonts.google.com/specimen/Rajdhani) are loaded from Google Fonts. Both are under the SIL Open Font License 1.1.

## Credits

- Fighter sprites: [Mod.Gen Project Team](https://archive.org/details/sonic-the-hedgehog_20221205) (fan sprite sheets, used here with credit).
- Arena art, effects, game code, and sound: made for this project.

## Fan project note

This is a free, non-commercial fan project. It is not affiliated with or endorsed by SEGA. Sonic the Hedgehog and Shadow the Hedgehog belong to SEGA. Fighter sprite art belongs to its creators. The other code, drawings, and sounds in this repository were made for this project.
