# Game Hall

A home page for the boys' learning games. Plain files, no build step.

- `index.html` is the portal page.
- `games.js` is the list of games shown on it.
- `games/<folder>/index.html` is one game.
- `img/<folder>.jpg` is that game's picture.
- `shared/portal.js` gives every game on-device saving and an "all games" button.

## Put it online (GitHub Pages)
1. Create a new public repository, for example `game-hall`.
2. Upload everything in this folder to it (Add file, Upload files, drag it all in, including the hidden `.nojekyll` file if you can).
3. In the repository: Settings, Pages, Source "Deploy from a branch", Branch `main`, folder `/ (root)`, Save.
4. About a minute later the site is at `https://<username>.github.io/game-hall/`.

## Add or update a game
Replace `games/<folder>/index.html`. For a new game, also add a picture and one line in `games.js`.
