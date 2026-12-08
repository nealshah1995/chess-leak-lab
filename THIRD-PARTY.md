# Third-party components

| Component | Where | Licence | Note |
| - | - | - | - |
| Chessground 9.1.1 (board) | bundled in `vendor/vendor.js`, CSS in `vendor/` | GPL-3.0-or-later | A site that ships it must offer its own source under the GPL. Text in `vendor/chessground-LICENSE.txt`. |
| cburnett piece set | inside `vendor/chessground.cburnett.css` | to confirm (Lichess lists it as GPL-2.0-or-later) | Confirm before launch. |
| chess.js 0.10.3 (rules) | bundled in `vendor/vendor.js` | BSD-2-Clause | |
| Opening names (lichess-org/chess-openings) | `src/parts/00b_openings.js` | CC0 | |
| Stockfish 17.1 (npm `stockfish`) | loaded at run time from jsDelivr | GPL-3.0 | Self-hosting it means linking to its source. |
| Stockfish 10 (stockfish.js) | loaded at run time from cdnjs | GPL-3.0 | Fallback engine. A copy sits in `tests/fixtures/sf.js` for tests only. |
| onnxruntime-web 1.31.1 | loaded at run time from jsDelivr | MIT | Runs the Maia model. |
| Maia 3 model (npm `maia3-js`) | loaded at run time | to confirm | Confirm the model's licence before self-hosting it. |
| Firebase JS SDK 13.4.0 (sign-in and saved data) | loaded at run time from gstatic, only for signed-in users | Apache-2.0 | Runs against the owner's Firebase project. |
| Archivo typeface | Google Fonts | SIL Open Font License | |
| Lichess puzzles and tablebase | called at run time | puzzle data CC0 | Plan: bundle a puzzle set instead. |
