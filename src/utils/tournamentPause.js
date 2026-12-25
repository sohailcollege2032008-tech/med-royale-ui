import { tournamentService } from '../services/tournamentService'

export async function toggleTournamentPause({ tournamentId }) {
  const current = await tournamentService.get(tournamentId)
  return tournamentService.pause(tournamentId, current.tournament)
}
