# Website design: "Chainulus", a math puzzle web game

## Your task
Design a **high-fidelity, interactive mockup** of the website for Chainulus, a small math puzzle game that runs in the browser. Everything you need about how the game works, its screens, states and texts is in this document.

**What's up to you:** the layout, visual language, colors, typography, iconography and motion. Make it feel like a polished, playful game, with rich but tasteful animation.

**What must be included:** every feature, state and piece of information listed below. You may reword texts if it helps the design, but don't drop any information.

## What to deliver
1. **One self-contained HTML file.** Inline CSS and JS, no build step. It's a clickable prototype built with fake data and covers every screen and state listed below.
   - Navigation works: Landing → Worlds → Level → solve modal.
   - The level screen is playable with the sample level, including picking options, Confirm, Undo, and using the tools.
2. **A floating "state switcher" panel**, collapsible, for jumping to states that are hard to reach by playing:
   - a locked world, and solved / perfect tiles;
   - an equation error;
   - placing a square root, dragging a root's grip, a placed power;
   - a completed route;
   - the solve modal in both the perfect and the non-perfect version;
   - the empty history.
3. **A light / dark theme toggle.** The game follows the system setting, and both themes must look designed, not just inverted.
4. **Responsive layout.** Mobile first, from **344px** wide up to desktop. Show it in a phone-sized frame and a desktop-width frame, side by side or toggleable.
5. **A short design spec**, as a section at the end of the file or a collapsible panel, so a developer can rebuild it in **React + plain CSS** (no Tailwind, no UI kits). It should cover:
   - color tokens for light and dark;
   - type scale and fonts (any web font is fine; give its name);
   - spacing, radii and shadows;
   - motion tokens (durations and easings) and a list of every animation, with its trigger and duration;
   - a component list matching the sections below.
6. **Animation rules:** use CSS and the Web Animations API only, with no heavy libraries. Respect `prefers-reduced-motion`, keeping only essential, subtle feedback when it's on.

**Notes for the developer who will build it:**
- **Icons:** Font Awesome (free, solid).
- **Math:** history steps are rendered with KaTeX, so show them in a math-formula style.

## The game in one paragraph
You start from a number and must reach a **target** number. Each move, you build a short equation that starts with your **current value**, using operators and numbers you pick from small sets of options. For example `current [+ | ×] [3 | 5]`. Then you press **CONFIRM!**. The result becomes your new current value, and the move is added to the **history**. You keep chaining equations until the current value equals the target exactly. Every level has a known **minimum number of steps**; solving it in that minimum is "perfect" and earns a bonus. Some levels also give you **tools** (square root and power) with limited uses.

## Game rules (they affect the UI)
- **Equation template.** Each level defines a template after the current value: operator, number, operator, number, … for example `current + [3|5]` or `current [×|+] [3|4] + [1|5]`.
  - **One option:** shown as fixed text.
  - **Several options:** shown as a compact picker (for example a dropdown). The first option is selected by default.
  - **Operators:** `+ − × ÷`.
  - **Precedence:** normal math order (× ÷ before + −). There are no parentheses except what square-root tools create.
- **Live preview.** The equation always shows `= result` live as the player changes picks.
  - If it can't be calculated, the result shows **"?"** and one error message appears:
    - "The result must be a whole number." (division must be exact)
    - "You can't divide by zero."
    - "The result can't be below 0." / "The result can't be above 999." (every result must stay in 0–999)
    - "The number under the square root must be a perfect square."
  - CONFIRM! is disabled while there is an error.
- **Values:** whole numbers from 0 to 999, so at most 3 digits.
- **Solving:** when a step's result equals the target, the level is **solved**, the route becomes **completed** (frozen), and the "Level complete!" modal opens.
- **Points:**
  - each difficulty has points: Easy 10, Medium 20, Hard 30, Nightmare 50;
  - solving in the minimum steps adds a **+10 bonus**, earned only once per level;
  - total points are shown on the Worlds screen.
- **Stars per level:** 0 = not solved, 1 = solved, 2 = perfect (solved in the minimum steps).
- **The minimum is a reward:** it stays hidden until the level is solved, then it's revealed ("Best: 6 · Min: 5").
- **Unlocking:**
  - inside a world, level N opens when level N−1 is solved;
  - a world opens when 70% of the previous world's levels are solved ("Solve 5 levels in Addition to unlock").
- **Progress** is saved automatically; there are no accounts.

### Routes (attempts)
- A level can have several **routes**: separate named attempts, each with its own steps and its own picks.
- The default names are "Route 1", "Route 2", …
- **Actions:**
  - **switch** between routes;
  - **rename** a route: inline text field, max 24 characters, Enter saves, Escape cancels; an empty name falls back to "Route N";
  - **delete** a route: asks for confirmation if the route has steps, deletes instantly if it's empty;
  - **add a new route**, which becomes active.
- **Limits:**
  - you can't delete the last route;
  - you can't delete a completed route.
- **A completed route is frozen:** no more steps, no undo, no clear, no changing picks. You can still view it and rename it.
- The route list shows each route's name, its step count ("4 steps"), and a ✓ if it's completed.

### History
- Shows the active route's steps in order, numbered, as math formulas: `6 + 4 = 10`, `2 + √(2 + 2) + 2³ = 14`.
- Auto-scrolls to the newest step.
- **Undo** removes the last step. **Clear** removes all steps and resets picks, after a confirmation.

### Tools (only on some levels)
A level can offer a **toolbox** with tools. Each tool has a limited number of **uses per route**.
- **Using up and returning uses:** a use is spent when a step that uses the tool is confirmed. Undo or Clear gives it back.
- **Placed tools reset:** they're removed from the equation after each Confirm (they were "spent").
- **Never on the current value:** tools only go on the template's numbers.
- **No toolbox at all** on levels without tools.

**Toolbox:**
- A row of tool buttons, each showing its symbol and "N left". It's disabled at 0 uses.
- Tapping a tool starts **placing mode**:
  - a hint appears ("Tap the first number to put under the square root." / "Tap the number to raise to a power.") with a **Cancel** button;
  - tapping the tool again, or pressing Escape, also cancels;
  - while placing, the numbers the tool can go on are highlighted as tap targets. These need a clear, inviting, animated look.

**Square root `√`:**
- **Placing:** tap √, then tap the first number. A root "roof" (the radical sign plus a bar over the top) appears over that number.
- **Resizing:** the bar's right end has a **grip handle**. Dragging it horizontally stretches the roof over more neighbouring numbers.
  - During the drag, the roof follows live and the number it would end on is highlighted, showing where releasing will land.
  - Dragging away from the numbers puts the roof in a "nowhere" state (for example grey and dashed), and releasing then changes nothing.
  - With keyboard focus, the arrow keys move the end by one number.
- **Rules:**
  - roots can't overlap or nest;
  - a root can't extend into the next root;
  - a number can have a power while it's under a root, e.g. `√(3² + 7)`.
- **Removing:** a small ✕ near the radical removes the root.
- **Examples** for `2 + 2 + 2 + 2`: `2 + √(2 + 2) + 2`, `2 + √(2 + 2 + 2)`, `2 + 2 + √(2 + 2)`.
- **Layout constraint:** with roofs, the equation must stay on one line (a roof can't span a line break), even on a 344px phone.

**Power `xⁿ`:**
- Tap xⁿ, then tap a number. A small superscript exponent appears at the number's top-right.
- If the level allows several exponents (e.g. 2 or 3), the superscript is a tiny picker.
- A small ✕ removes it.
- A number has at most one power.

## Screens

### 1. Landing / hub
- The site is a hub meant to host more games later. Chainulus is the first.
- **Contents:**
  - the title "Chainulus" and the tagline "Start from a number. Chain equations. Reach the goal.";
  - an animated example chain whose lines appear one after another:
    - `2 + 4 = 6`
    - `6 + 4 = 10`
    - `10 + 5 = 15 ✓` (the final result is highlighted as the goal);
  - a big **Play** button.
- The name hints at a **chain**. Feel free to use chain links or linking as a visual and motion motif across the game.

### 2. Worlds
- **Top bar:** Back (to the landing page) on the left, and the total points badge ("185 pts") on the right.
- **Title:** "Worlds".
- **World cards, top to bottom.** Each card has:
  - "World N", the world's name, and a one-line description;
  - a progress count ("5/7") and a progress bar;
  - **if unlocked:** a grid of level tiles;
  - **if locked:** the grid is replaced by a lock message ("Solve 5 levels in Addition to unlock"), and the whole card looks locked.
- **Level tile states:**
  - **locked:** lock icon, not clickable;
  - **open:** the level number and difficulty label;
  - **solved:** 1 star and the points earned on it;
  - **perfect:** 2 stars and the points.
- **Difficulty colors:** each tile is tinted by its difficulty: Easy (green), Medium (amber), Hard (orange-red), Nightmare (plum/purple). You can change the hues but keep 4 clearly distinct tiers.
- **Sample worlds** (7, 7, 7 and 6 levels):
  1. **Addition:** "Climb to the goal one sum at a time."
  2. **Multiplication:** "Numbers grow fast. Pick your factors wisely."
  3. **Subtraction & Division:** "Work your way down. Division must come out whole."
  4. **Power & Square root:** "Use your tools: raise a number to a power, or put numbers under a square root."
- **Sample difficulty pattern per world:** Easy, Easy, Medium, Medium, Hard, Hard, Nightmare. World 4 has one Nightmare level and no second Hard.

### 3. Level
From top to bottom:
1. **Top bar:**
   - "Worlds" back button;
   - once the level is solved on any route, and the next level is unlocked, a **"Next level →"** button.
2. **Target card:**
   - "World 4 · Level 6";
   - "Target: **300**", the most prominent number on the screen;
   - "Nightmare · 50 pts";
   - after solving: a **"Completed"** badge on the card's border and "Best: 7 · Min: 7".
   - The card is tinted by the level's difficulty.
3. **Route row:** route picker (name with "✓ 4 steps"), plus small icon buttons for rename (pen), delete (trash, hidden when not allowed) and new route (plus).
4. **Toolbox:** only if the level has tools. See above.
5. **Equation card:** `current  [op] [number]  [op] [number] …  =  result`.
   - The current value is visually distinct (accent color) and **animates whenever it changes**.
   - An error message appears under the equation when the result is "?".
   - The **CONFIRM!** button is centered at the bottom. It's hidden on a completed route.
6. **History panel:** fills the rest of the screen height; only its list scrolls.
   - **Header:** "History" and "Steps: N".
   - **List:** numbered steps as math, up to 3 per row on wide screens.
   - **Empty state:** "No steps yet. Pick your numbers and press Calculate."
   - **Footer:** Clear and Undo buttons, disabled when there are no steps or the route is completed.

**Sample level to make playable:**
- start **7**, target **300**, minimum **7** steps, Nightmare;
- template: `current [+ | −] [2 | 6] + 3`;
- tools: √ with **2 uses**, xⁿ with **2 uses** (exponents 2 or 3).

Also show a **simple level without tools**: start 1, target 11, template `current + [3 | 5]`, minimum 2, Easy.

### 4. Modals
- **Level complete:**
  - **title:** "Level complete!";
  - **badge:** a trophy if perfect, a check otherwise;
  - **perfect:** "Perfect! You solved it in the minimum 7 steps." plus "+10 bonus", but only if the bonus was earned just now;
  - **not perfect:** "Solved in 9 steps.", plus a hint if the bonus is still available: "It can be done in fewer. Want to try again for the +10 bonus?";
  - **record:** "Your best: 7 · Minimum: 7";
  - **buttons:** "New route" (only when not perfect), and "Next level →" if the next level is unlocked, otherwise "Back to worlds".
  - This is the big celebration moment.
- **Confirm modal (generic):** title, message, a confirm button and Cancel. It's used for "Clear route: Clear all steps of this route?" and "Delete route: Delete "Route 2"?".
- Modals close with Escape, a backdrop click or the close button, and they trap focus.

## All player-facing texts
- **Worlds:** "Worlds", "Back", "World N", "5/7", "185 pts", "Solve N levels in X to unlock", "Locked", "N of 2 stars".
- **Level:**
  - "World 4 · Level 6", "Target:", "Completed", "Best: 7 · Min: 7", "Nightmare · 50 pts", "Next level";
  - "CONFIRM!", "?", "History", "Steps: N", "Undo", "Clear", "Clear route";
  - "No steps yet. Pick your numbers and press Calculate.", "Clear all steps of this route?".
- **Routes:** "Route N", "Routes", "New route", "Rename route", "Delete route", "Delete "Route 2"?", "4 steps" / "1 step", "Completed".
- **Tools:**
  - "Tools", "Square root", "Power", "N left";
  - the two placing hints above, "Cancel";
  - "Remove square root", "Remove power", "Drag to choose the last number under the square root".
- **Result:**
  - "Level complete!", "Perfect! You solved it in the minimum N steps.", "+10 bonus", "Solved in N steps.";
  - "It can be done in fewer. Want to try again for the +10 bonus?", "Your best: N · Minimum: N", "New route", "Back to worlds".
- **Errors:** the five messages listed in the rules.

## Animation wish list (use your judgment; these are ideas, not requirements)
- **Calculating:** on Confirm, the equation "resolves" into its result, and the new value travels or chains into the current-value slot while the step flies into the history.
- **Numbers:** the current value rolls or ticks to the new number; changing a pick updates the preview with a subtle flip or roll.
- **Errors:** an error state gives a gentle shake and color shift, with "?".
- **Placing tools:** placing-mode targets breathe or glow. A newly placed √ roof draws itself (stroke animation). The grip responds to hover and drag, and the drop target highlights smoothly. A new power pops in.
- **Solving:** a celebration burst, with something extra for perfect (trophy shine, star fill). The level tile on the Worlds screen later shows its new stars appearing.
- **Unlocks:** a level tile or world card unlocks with an animation.
- **General:** page transitions between Landing, Worlds and Level; staggered entrance of cards and tiles; hover and press feedback on every interactive element.

## Constraints
- **Accessibility:**
  - everything works with the keyboard, with visible focus;
  - proper labels on icon-only buttons;
  - sufficient contrast in both themes;
  - pickers, the grip and the tool targets must be reachable and usable without a mouse.
- **Touch:** targets at least about 44px; the √ grip must be easy to grab on a phone; no accidental page scroll while dragging.
- **Numbers:** use tabular figures, and keep layouts stable when values change from 1 to 3 digits.
- **Equation fit:** the longest equation, `current [op] [n]^p [op] [n] [op] [n]` with a root roof, must fit on a 344px screen. The history list must stay readable when steps are long.
- **Performance:** keep it lightweight; this will become a production React app.
