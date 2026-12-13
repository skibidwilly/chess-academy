# Chess Academy 1.3 – technical audit

All checks were run automatically against the real application (Electron, same code as the release).

| Area | Result |
|---|---|
| Move generation (perft: start position d3, Kiwipete d2, en-passant position d3, promotion position d3) | Pass: 8902 / 2039 / 2812 / 9483, all exact |
| Castling (both sides; blocked through attacked squares) | Pass |
| En passant, promotion (4 choices) | Pass |
| Checkmate, stalemate, insufficient material, 50-move rule | Pass |
| Threefold repetition (new in 1.3, in bot and coach games) | Pass: "Draw by threefold repetition" |
| Stockfish 19 integration | Pass: finds Rd8# in ~7 ms; also verified inside the packaged .exe |
| Puzzle database | Pass: 6,000 / 6,000 solutions legal |
| Opening courses, master games | Pass: 26 / 26 and 11 / 11 legal; mates and resignations where expected |
| Middlegame Academy | Pass: 24 / 24 positions legal; every "play a move" answer checked with Stockfish (depth 18) |
| PGN export → import round trip | Pass |
| Mistake diagnosis | Pass on known cases (hanging queen, back-rank mate missed, Blackburne Shilling trap) |
| Bot strength ladder (engine-vs-engine matches) | Each bot beats the one below: 4.5/6, 5.5/6, 4/6, 3.5/4, 3/4. Ratings are estimates, not FIDE-calibrated |
| Every screen renders (16 views) | Pass, no console errors |
| Corrupted saved data | App starts; damaged data kept as a copy; newest backup restored automatically in the desktop app |
| Unfinished game recovery | Pass: resume offer after restart |
| Performance with 3,000 checked games and 2,000 saved games | Intelligence 2 ms, effectiveness report 18 ms, progress 24 ms, game list 115 ms, save 13 ms; data 1.5 MB |
| Training-effectiveness statistics | Pass: flags a real trend as "Improved", random noise as "No clear change yet"; needs 16+ games |

## Licensing
- Stockfish 19 (stockfish.js 19.0.2): GPL v3. Full licence text shipped (app/licenses, app/sf). Source links in Settings & about.
- Piper (MIT), espeak-ng (GPL v3), ONNX Runtime (MIT); voice "Ryan" CC BY-NC-SA 4.0 (non-commercial).
- cburnett pieces via chessground (GPL v3); Lichess puzzle sample; fonts SIL OFL 1.1; Electron MIT.
- If copies are ever distributed, the GPL requires making the corresponding source of the GPL components available.
