# G0376: Math Sprite

A small, framework-free 2D math platform game that runs directly in a modern web browser.

## Run the game

Open `index.html` in a browser. No build step or external dependencies are required.

## Controls

- **Left / Right arrow keys** or **A / D**: Move
- **Space / Up arrow**: Jump
- **1 / 2 / 3** or **Tab + Enter / Space**: Select an answer
- **Math level selector**: Choose Level 1 or Level 2
- **New question**: Start another challenge at the selected difficulty
- **How to play / Back to game**: Open or close the paused instructions screen; **Escape** also returns

Each numbered question appears with three randomized answer choices and has no solve timer. Level 1 generates basic addition and subtraction with operands from 1 to 10. Level 2 generates multiplication using factors up to 20, or exact whole-number division with divisors up to 20 and dividends up to 200. Answers lock after one submission; a correct answer awards a point and an incorrect one applies a one-point penalty (score never drops below zero). Feedback stays visible briefly before the next question begins, while platform movement continues. Collecting the matching orb also answers correctly.

## In-game instructions

Select **How to play** from the game footer for illustrated movement and jump controls, answer-selection tips, scoring rules, and platform guidance. The guide describes the current build: the glowing answer orb is the collectible (there are no separate coins), platforms are safe, and the two math levels are practice modes without a finish line. The instructions screen pauses the game and returns to the previous question when closed.

## Game loop

The game sets the canvas to its logical 960 × 540 resolution during initialization. A `requestAnimationFrame` loop calculates a clamped delta time, calls `update(deltaTime)` for game state and movement, then calls `render()` to draw the scene. The camera smoothly follows Math Sprite through a wider level, stays inside the world bounds, and draws only nearby platforms. Clouds, mountains, and trees move at different parallax speeds. The player mascot is drawn on the canvas with a separate collision hitbox and a reusable spawn reset. Its canvas animation switches among idle, running, jumping, falling, and landing based on movement and platform state. Horizontal movement accelerates toward a capped speed, uses friction to stop after input is released, and clears input on focus loss; the player is clamped to world boundaries. Vertical movement uses gravity, a tuned jump velocity, and terminal fall speed. Swept hitbox checks resolve platform tops, sides, and undersides to prevent tunneling at faster movement speeds. A short input buffer/coyote window keeps single jumps responsive without allowing mid-air jumps. Keeping updates separate from rendering makes new gameplay systems easier to add.

## Project files

- `index.html` — Game page and interface
- `style.css` — Responsive layout and visual styling
- `game.js` — Canvas drawing and game logic
- `assats/` — Placeholders for future game art and sound assets
