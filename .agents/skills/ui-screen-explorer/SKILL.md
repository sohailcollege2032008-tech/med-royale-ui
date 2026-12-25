---
name: ui-screen-explorer
description: Complete map of all 25 Med Royale screens, their source files, components, and Sandbox URL parameters for rapid UI iteration.
---

# Med Royale Screen & Component Map

Use this map to jump straight to any screen in code or in the browser (`npm run dev`).
Append `?clean=1` to hide the floating Sandbox Dock when taking screenshots.

## Public & Utility Screens
| Route | Page File | Sandbox URL |
|---|---|---|
| `/` | `src/pages/Landing.jsx` | `/?role=guest` |
| `/auth/callback` | `src/pages/AuthCallback.jsx` | `/auth/callback` |
| `/not-authorized` | `src/pages/NotAuthorized.jsx` | `/not-authorized?role=player` |
| `/test-math` | `src/pages/TestMathRendering.jsx` | `/test-math?role=player` |
| `/sound-test` | `src/pages/owner/SoundTest.jsx` | `/sound-test?role=owner` |

## Player Screens
| Route | Page File | Sandbox URL |
|---|---|---|
| `/player/dashboard` | `src/pages/player/PlayerDashboard.jsx` | `/player/dashboard?role=player` |
| `/player/decks` | `src/pages/player/DeckBrowser.jsx` | `/player/decks?role=player` |
| `/player/join` | `src/pages/player/JoinGame.jsx` | `/player/join?role=player` |
| `/player/waiting/:roomId` | `src/pages/player/WaitingRoom.jsx` | `/player/waiting/ROOM62?role=player&gameStatus=lobby` |
| `/player/game/:roomId` | `src/pages/player/PlayerGameView.jsx` | `/player/game/ROOM62?role=player&gameStatus=playing` (also `revealing`, `finished`, `countdown`) |
| `/player/profile` | `src/pages/player/PlayerProfile.jsx` | `/player/profile?role=player` |
| `/player/profile/:uid` | `src/pages/player/PublicProfile.jsx` | `/player/profile/demo_opponent?role=player` |

## 1v1 Duel Screens
| Route | Page File | Sandbox URL |
|---|---|---|
| `/duel/lobby/:duelId` | `src/pages/duel/DuelLobby.jsx` | `/duel/lobby/DUEL_DEMO?role=player&gameStatus=lobby` |
| `/duel/game/:duelId` | `src/pages/duel/DuelGame.jsx` | `/duel/game/DUEL_DEMO?role=player&gameStatus=playing` |
| `/duel/results/:duelId` | `src/pages/duel/DuelResults.jsx` | `/duel/results/DUEL_DEMO?role=player&gameStatus=finished` |

## Host Screens
| Route | Page File | Key Components | Sandbox URL |
|---|---|---|---|
| `/host/dashboard` | `src/pages/host/HostDashboard.jsx` | `UploadQuestionsModal`, `QuestionBankModal`, `AgentLinksPanel` | `/host/dashboard?role=host` |
| `/host/game/:roomId` | `src/pages/host/HostGameRoom.jsx` | `HostGameReport`, `ActivityLogViewer` | `/host/game/ROOM62?role=host&gameStatus=playing` |

## Tournament Screens
| Route | Page File | Key Components | Sandbox URL |
|---|---|---|---|
| `/tournament/create` | `src/pages/tournament/TournamentCreate.jsx` | `QuestionAssignmentPanel` | `/tournament/create?role=host` |
| `/tournament/join` | `src/pages/tournament/TournamentJoin.jsx` | — | `/tournament/join?role=player` |
| `/tournament/:id/lobby` | `src/pages/tournament/TournamentLobby.jsx` | `TournamentCountdown`, `QuestionAssignmentPanel` | `/tournament/TOUR62/lobby?role=host&tournamentStatus=registration` |
| `/tournament/:id/bracket` | `src/pages/tournament/TournamentBracket.jsx` | `BracketBoard`, `BracketTree`, `BracketMatch`, `HonoursBoard`, `RoundRecap` | `/tournament/TOUR62/bracket?role=host&tournamentStatus=bracket` |
| `/tournament/:id/wait` | `src/pages/tournament/TournamentPlayerWait.jsx` | `TournamentCountdown` | `/tournament/TOUR62/wait?role=player&tournamentStatus=registration` |
| `/tournament/:id/duel/:matchId` | `src/pages/tournament/TournamentDuelWrapper.jsx` | `DuelGame` | `/tournament/TOUR62/duel/r2m0?role=player&gameStatus=playing` |
| `/tournament/:id/live` | `src/pages/tournament/TournamentLive.jsx` | `BracketBoard`, `LockLamp`, `ShareWatchLink` | `/tournament/TOUR62/live?role=player&tournamentStatus=bracket` |

## Owner Screens
| Route | Page File | Sandbox URL |
|---|---|---|
| `/owner/dashboard` | `src/pages/owner/OwnerDashboard.jsx` | `/owner/dashboard?role=owner` |
| `/owner/logs` | `src/pages/owner/OwnerLogs.jsx` | `/owner/logs?role=owner` |
| `/owner/analytics` | `src/pages/owner/OwnerAnalytics.jsx` | `/owner/analytics?role=owner` |
