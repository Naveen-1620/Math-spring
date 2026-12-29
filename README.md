# G0376: Math Sprite

A small, framework-free 2D math platform game that runs directly in a modern web browser.

## Run the game

Open `index.html` in a browser. No build step or external dependencies are required.

## Controls

- **Left / Right arrow keys** or **A / D**: Move
- **Space / Up arrow**: Jump

Solve the equation by guiding Math Sprite to the matching number.

## Game loop

The game sets the canvas to its logical 960 × 540 resolution during initialization. A `requestAnimationFrame` loop calculates a clamped delta time, calls `update(deltaTime)` for game state and movement, then calls `render()` to draw the scene. The camera smoothly follows Math Sprite through a wider level, stays inside the world bounds, and draws only nearby platforms. Clouds, mountains, and trees move at different parallax speeds. The player mascot is drawn on the canvas with a separate collision hitbox and a reusable spawn reset. Horizontal movement accelerates toward a capped speed, uses friction to stop after input is released, and clears input on focus loss; the player is clamped to world boundaries. Vertical movement uses gravity, a tuned jump velocity, terminal fall speed, platform-top landing detection, and a short input buffer/coyote window for responsive single jumps without air jumping. Keeping updates separate from rendering makes new gameplay systems easier to add.

## Project files

- `index.html` — Game page and interface
- `style.css` — Responsive layout and visual styling
- `game.js` — Canvas drawing and game logic
- `assats/` — Placeholders for future game art and sound assets
