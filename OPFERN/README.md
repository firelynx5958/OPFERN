# OPFERN-Sacrifices must be made

A minimalist browser platformer where you sacrifice hearts to spawn temporary platforms and climb to the exit.

## How to Play
- Move: A/D or ←/→
- Jump: W or ↑
- Sacrifice/Spawn platform: Space (costs 1 heart; short cooldown)
- Restart current level: R
- Win a level by reaching the green door with at least 1 heart remaining.
- Lose if hearts reach 0 or you fall off the map.

## Levels
- Total levels: 5 (increasing height and gap difficulty).
- Later levels raise the exit door so you must use spawned platforms.
- After each level you see “Sacrifice Paid Off” with a 1–3 star rating based on hearts used:
  - 3 stars: ≤ 1 heart used
  - 2 stars: ≤ 3 hearts used
  - 1 star: > 3 hearts used
- Continue advances to the next level; Exit returns to the main menu.

## Game Loop & Mechanics
- Hearts are your resource. Press Space to trade one heart for a temporary platform that lasts ~2.6 seconds.
- Platforms spawn slightly ahead and below the player (based on facing) and are clamped inside the world.
- Physics: gravity, drag, and AABB collisions against static and temporary platforms.
- Door collision (+ at least 1 heart) completes the level and shows the star summary.
- Death triggers a red Game Over screen with a “Play Again” button.

## Files
- `index.html` — markup and overlay screens (menu, how‑to, level complete, death)
- `style.css` — layout and visual styles
- `game.js` — gameplay, physics, levels, UI wiring
- `assets/` — simple SVG sprites (player, door, heart, star, skull, background)

## Credits
README made with help of AI.