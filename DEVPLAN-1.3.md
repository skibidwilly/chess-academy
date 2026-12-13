# Chess Academy 1.3 – architecture notes and development plan

## Existing architecture (1.2)
- `main.js`: Electron main process. Serves `app/` over `app://local/`, runs the Piper voice (IPC `tts:say`).
- `preload.js`: exposes `window.coachVoice`.
- `app/engine.js`: rules engine (move generation, FEN, SAN, small search). Perft-verified.
- `app/stockfish.js`: Stockfish 19 lite (WASM worker) wrapper `SF.analyse`.
- `app/review.js`: move classification (Brilliant…Blunder), accuracy, rating icons.
- `app/coachface.js`: Coach Sam SVG face and expressions.
- `app/lessons.js`, `app/openings.js`, `app/puzzles-db.js`: content (17 lessons, 26 openings, 6,000 Lichess puzzles).
- `app/app.js`: one block containing the UI: Board widget, Game (bots/coach), lessons, openings, puzzles,
  drills, analysis, Elo, progress, daily plan. All user data in `localStorage['chessAcademy']`.

## Reusable pieces
Board (drag/drop, premoves, badges, arrows), Game (bots/coach), SF wrapper, classify/explain, speak/coachFace,
SRS (srsAdd/srsResult/srsDue), daily counters (bump), toast, mini boards.

## 1.3 approach
1. `app.js` exposes a small API `window.CA` (board, game, store, coach, SRS, events) and a view registry,
   so every new system is its own file and does not destabilise existing code.
2. Data safety first: schema migration + integrity repair, automatic file backups (main process), restore,
   export/import, crash recovery for unfinished games, threefold repetition, PGN export.
3. New modules (each registers its sidebar link and view):
   - `diagnose` (in review.js): advanced mistake categories, with engine facts kept separate from inferences.
   - `intel.js`: Chess Intelligence (weakness profile, findings with evidence, recommendations) and
     Training Effectiveness (before/after with data-sufficiency checks).
   - `calc.js`: Calculation trainer (2–5 move lines, typed or click-entered, compared with Stockfish).
   - `vision.js`: Visualization (blindfold lines, memory, square colours, knight routes, threats, coordination).
   - `middlegame.js` + `middlegame-data.js`: Middlegame Academy (12 topics, interactive exercises).
   - `repertoire.js`: Opening repertoire manager (trees, practice, per-line accuracy, spaced repetition).
   - `library.js` + `games-data.js`: Master games (search, replay, key moments, Ask Sam, guess-the-move, PGN import/export).
   - `extras.js`: Daily challenge, mate patterns, defensive puzzles, position evaluation, tournament, dictionary.
   - `system.js`: Settings, backups, About & licences, version 1.3.
4. Audit: rules tests (perft, castling, en passant, promotion, mate/stalemate/draws), puzzle validation,
   PGN round-trip, bot calibration matches, store integrity, performance with thousands of games, packaged build test.
