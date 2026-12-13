# Chess Academy

Personal chess training app: lessons, 70 openings and traps, 6,000 rated puzzles, calculation and visualization
trainers, Middlegame Academy, master games, bots, Coach Sam (Stockfish move ratings and explanations),
game analysis, Chess.com import with a personal training plan, and Chess Intelligence.

## Play on your phone
Open **https://skibidwilly.github.io/chess-academy/** on your phone, then use the browser menu: "Add to Home Screen" (iPhone: Share → Add to Home Screen). It works offline after the first visit.

To publish changes to the website: `node tools/publish-web.js` (copies `app/` to the `gh-pages` branch).

## Two ways to run it
- **Website / phone** – the `app/` folder is a complete static website. Open it from any web host (for example
  GitHub Pages), then use "Add to Home Screen" on your phone. It works offline after the first visit.
  On the web, Coach Sam uses the device's built-in voice and progress is saved in that browser.
- **Windows desktop** – Electron app with the Piper neural voice, automatic backups and file dialogs.

## Desktop build
```
npm install
npm run dist
```
The desktop build also needs the voice files, which are not stored in git (they are large):
- `vendor/piper/` – Piper 2023.11.14-2 for Windows: https://github.com/rhasspy/piper/releases
- `vendor/voices/en_US-ryan-medium.onnx` and `.onnx.json` – https://huggingface.co/rhasspy/piper-voices

Test the website locally with `node tools/serve-web.js` and open http://127.0.0.1:8765.

## Licences
Includes Stockfish 19 (GPL v3), cburnett pieces via chessground (GPL v3), Piper (MIT), fonts (SIL OFL),
puzzles from the Lichess database. See `app/licenses/` and Settings & about in the app.
The "Ryan" voice (desktop only) is CC BY-NC-SA 4.0: non-commercial use only.
