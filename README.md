# Cameron & Ana — A One-Year Quest ♥

A tiny D&D-style browser game for our one-year anniversary. Plain HTML/CSS/JS: no installs, no build step.

## Play it online (GitHub Pages)
1. Put `index.html`, `style.css`, `engine.js` and `story.js` in the root of this repo.
2. On GitHub, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, pick `main` and `/ (root)`, then click **Save**.
4. After a minute or two, the game will be live at **https://cbirjandi.github.io/oneyear/**

(Pages is free for public repos. A private repo needs a paid GitHub plan for Pages.)

To play locally, just double-click `index.html`.

## Editing the story
All dialogue, choices, characters, stats, backgrounds, and ride settings are in **`story.js`**.
The instructions are at the top of that file. A few tips:

- Change any `text: "..."` to change what's said.
- `{flowers}` inserts the flowers chosen at the shop (`{Flowers}` capitalizes it).
- To jump straight to a scene while testing, open `index.html?scene=c1_see_her`.
- If the screen goes blank after an edit, a comma or quote is probably missing.
- **Classes:** at the start of a new game, Cameron and Ana each pick a class (Fighter, Rogue, Wizard, Cleric, Bard, Paladin).
  Each class adds bonuses to the six stats (STR, DEX, CON, INT, WIS, CHA). Edit the list under `classes:` in `story.js`.
  To show a choice only for one class, add `if: "cameronClass == Bard"` to it. `{cameronClass}` / `{anaClass}` work in text.
  To test a class, use `index.html?scene=c1_see_her&cameron=Wizard`.
- Progress is saved in the browser, so "Continue" picks up where you left off.

## Files
| File | What it is |
|---|---|
| `story.js` | Everything you'd want to edit |
| `engine.js` | Dialogue system, dice rolls, horseback mini-game |
| `style.css` | Look and feel |
| `index.html` | The page itself |
