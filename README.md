# Math Sprint // G0376

A zero-dependency, four-course arithmetic platformer. Open `index.html` in a modern browser to play; the game runs entirely in the browser and saves progress in `localStorage`.

## Controls

- Move: Left/Right arrows or A/D
- Jump: Up arrow, W, or Space
- Pause: P or Escape
- While paused: M toggles audio, R restarts the current course
- Title screen: Left/Right selects an unlocked course; 1–4 selects directly; P toggles practice-any-level mode
- Start or continue: Enter or Space

## Courses

1. **Training:** approachable addition and subtraction, with no timer.
2. **Sprint:** multiplication and exact division, a 45-second clock, and patrol drones.
3. **Parity Run:** two-step arithmetic, platforms that phase by answer parity, bounce pads, and patrol drones.
4. **Overdrive:** missing-operand algebra, a 35-second clock, sequential laser gates, crumble platforms, patrol drones, and a rising plasma tide.

Collect the correct answer orb for each equation, then reach the exit portal. Wrong answers break a streak and cost three seconds on timed courses. Drones and the plasma tide consume one of three shields. A streak of three grants a temporary speed boost. Clearing all four courses produces a rank based on score, accuracy, and remaining time.

The game uses a fixed-size 960×540 canvas that scales responsively to the browser window. No build step, external assets, or network access is required.
