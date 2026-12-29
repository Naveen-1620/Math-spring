# G0376: Math Sprite

A small, framework-free 2D math platform game that runs directly in a modern web browser.

## Run the game

Open `index.html` in a browser. No build step or external dependencies are required.

## Controls

- **Left / Right arrow keys** or **A / D**: Move
- **Space / Up arrow**: Jump
- **1 / 2 / 3** or **Tab + Enter / Space**: Select an answer
- **Difficulty selector**: Change question difficulty
- **New question**: Start another challenge at the selected difficulty

Each numbered question appears with three randomized answer choices. Answers lock after one submission; a correct answer awards a point and an incorrect one applies a one-point penalty (score never drops below zero). Feedback stays visible briefly before the next question begins, while platform movement continues. Collecting the matching orb also answers correctly. Questions use addition, subtraction, multiplication, or whole-number division. The reusable question generator supports easy, medium, and hard difficulty, and division always has a nonzero divisor and whole-number answer.

## Game loop

The game sets the canvas to its logical 960 × 540 resolution during initialization. A `requestAnimationFrame` loop calculates a clamped delta time, calls `update(deltaTime)` for game state and movement, then calls `render()` to draw the scene. The camera smoothly follows Math Sprite through a wider level, stays inside the world bounds, and draws only nearby platforms. Clouds, mountains, and trees move at different parallax speeds. The player mascot is drawn on the canvas with a separate collision hitbox and a reusable spawn reset. Its canvas animation switches among idle, running, jumping, falling, and landing based on movement and platform state. Horizontal movement accelerates toward a capped speed, uses friction to stop after input is released, and clears input on focus loss; the player is clamped to world boundaries. Vertical movement uses gravity, a tuned jump velocity, and terminal fall speed. Swept hitbox checks resolve platform tops, sides, and undersides to prevent tunneling at faster movement speeds. A short input buffer/coyote window keeps single jumps responsive without allowing mid-air jumps. Keeping updates separate from rendering makes new gameplay systems easier to add.

## Project files

- `index.html` — Game page and interface
- `style.css` — Responsive layout and visual styling
- `game.js` — Canvas drawing and game logic
- `assats/` — Placeholders for future game art and sound assets
