# Cameron & Ana — A One-Year Quest

A small 8-bit RPG for our one-year anniversary. Plain HTML/CSS/JS: no installs, no build step.

## Play
- **Online:** https://cbirjandi.github.io/oneyear/ (after GitHub Pages is turned on: Settings → Pages → Deploy from a branch → `main` / root)
- **Locally:** double-click `index.html`

**Controls:** arrow keys or WASD to move, Z / Space / Enter for action, X / Esc for the menu.
On phones, an on-screen d-pad with A and B buttons appears.
Walk into a person or object to interact with it.

## Editing
Everything you'd want to change is in **`story.js`**:
- **Dialogue:** each scene's `say: [ ["ana", "Hi."], ... ]`. An empty name `""` is narration.
- **Maps:** `layouts` are text grids. Each letter is a tile (the key is in the file). Every row must be the same length.
- **People and objects on a map:** each map's `things` list (`at: [x, y]`, counting from 0 at the top left).
- **Characters:** names, sprite colors (`look`) and base stats.
- **Classes:** Fighter, Barbarian, Rogue, Wizard, Cleric, Bard. Each adds bonuses to STR, DEX, CON, INT, WIS and CHA.
  To make a choice appear for one class only, add `if: "cameronClass == Bard"`.

**Testing shortcuts:** `index.html?map=uchi_cam` or `index.html?scene=meet`. Add `&cameron=Wizard` to pick a class.

If the screen goes blank after an edit, a comma or quote is probably missing in `story.js`.

## Files
| File | What it is |
|---|---|
| `story.js` | Story, maps, characters, classes |
| `art.js` | Pixel art for tiles and sprites |
| `engine.js` | Movement, dialogue, dice, horse ride |
| `style.css`, `index.html` | Page layout |
| `fonts/` | Press Start 2P pixel font (SIL Open Font License) |
