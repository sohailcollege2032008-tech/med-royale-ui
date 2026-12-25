import { clocks, tournamentView } from './viewModels'
import { api, allPages, command, createCommand, idPath } from './apiClient'
import { watchResource } from './liveResource'
const route = (id) => `/v1/tournaments/${idPath(id)}`
export const tournamentService = {
  list: signal => allPages('/v1/tournaments', { signal }).then(clocks),
  get: (id, signal) => api(`${route(id)}/snapshot`, { signal }).then(tournamentView),
  watch: (id, onData, onError) =>
    watchResource({
      topic: `tournament:${id}`,
      load: signal => tournamentService.get(id, signal),
      onData,
      onError,
      version: (result) => result.version ?? result.tournament?.version,
    }),
  watchList: (uid, onData, onError) =>
    watchResource({
      topic: `user:${uid}`,
      load: signal => tournamentService.list(signal),
      onData,
      onError,
    }),
  create: (data) => createCommand('/v1/tournaments', data),
  join: (code) => command('/v1/tournaments/join', { code }),
  register: (id, registered) =>
    command(`${route(id)}/registration`, { registered }),
  assignments: (id, tournament, round_questions) =>
    command(`${route(id)}/assignments`, {
      version: tournament.version,
      round_questions,
    }),
  topCut: (id, tournament, top_cut) =>
    command(`${route(id)}/top-cut`, { version: tournament.version, top_cut }),
  launch: (id, tournament) =>
    command(`${route(id)}/launch`, { version: tournament.version }),
  pause: (id, tournament) =>
    command(
      `${route(id)}/${tournament.paused || tournament.is_paused ? 'resume' : 'pause'}`,
      { version: tournament.version },
    ),
  cancel: (id, tournament) =>
    command(`${route(id)}/cancel`, { version: tournament.version }),
  schedule: (id, tournament, scheduled_start_at) =>
    command(`${route(id)}/schedule`, {
      version: tournament.version,
      scheduled_start_at,
    }),
  announcement: (id, text) => command(`${route(id)}/announcement`, { text }),
  extendBreak: (id, tournament, milliseconds) =>
    command(`${route(id)}/break`, {
      version: tournament.version,
      milliseconds,
    }),
  roundNow: (id, tournament) =>
    command(`${route(id)}/round-now`, { version: tournament.version }),
  end: (id, tournament) =>
    command(`${route(id)}/finish`, { version: tournament.version }),
  forceMatch: (id, match_id, tournament) =>
    command(`${route(id)}/matches/${idPath(match_id)}/start`, {
      version: tournament.version,
    }),
  forceFinish: (id, match_id, tournament, winner_uid) =>
    command(`${route(id)}/matches/${idPath(match_id)}/finish`, {
      version: tournament.version,
      ...(winner_uid ? { winner_uid } : {}),
    }),
}
