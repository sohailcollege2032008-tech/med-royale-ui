import { gameView } from './viewModels'
import { api, command, createCommand, idPath } from './apiClient'
import { watchResource } from './liveResource'
export const gameService = {
  get: (id, signal) => api(`/v1/games/${idPath(id)}/snapshot`, { signal }).then(gameView),
  watch: (id, onData, onError, { host = false } = {}) =>
    watchResource({
      topic: `game:${id}`,
      extraTopics: host ? [`gamehost:${id}`] : [],
      load: signal => gameService.get(id, signal),
      onData,
      onError,
    }),
  answer: (id, game, choice) =>
    command(`/v1/games/${idPath(id)}/answer`, {
      question_index: game.current_question_index,
      version: game.version,
      choice,
    }),
  countdown: (id, game) =>
    command(`/v1/games/${idPath(id)}/countdown`, { version: game.version }),
  start: (id, game) =>
    command(`/v1/games/${idPath(id)}/start`, { version: game.version }),
  reveal: (id, game) =>
    command(`/v1/games/${idPath(id)}/reveal`, { version: game.version }),
  next: (id, game) =>
    command(`/v1/games/${idPath(id)}/next`, { version: game.version }),
  finish: (id, game) =>
    command(`/v1/games/${idPath(id)}/finish`, { version: game.version }),
  pause: (id, game) =>
    command(
      `/v1/games/${idPath(id)}/${game.paused || game.is_paused ? 'resume' : 'pause'}`,
      { version: game.version },
    ),
  config: (id, game, config) =>
    command(`/v1/games/${idPath(id)}/config`, {
      version: game.version,
      config,
    }),
  approve: (id, profile_id, approved) =>
    command(`/v1/games/${idPath(id)}/approve`, { profile_id, approved }),
  presence: (id, session_id, connected) =>
    command(`/v1/games/${idPath(id)}/presence`, { session_id, connected }),
}
export const roomService = {
  ...gameService,
  create: (deck_id, title, config) =>
    createCommand('/v1/rooms', { deck_id, title, ...(config ? { config } : {}) }),
  join: (code) => command('/v1/rooms/join', { code }),
  preview: (code) =>
    api(`/v1/rooms/preview?code=${idPath(code)}`).then((data) =>
      data.tournament ? { ...data.tournament, status: 'tournament' } : data,
    ),
  active: () =>
    api('/v1/rooms/active').then((data) => {
      const first = data.items?.[0]
      return first ? { ...first, code: first.code || first.id } : null
    }),
}
export const duelService = {
  ...gameService,
  create: (deck_id, config) => createCommand('/v1/duels', { deck_id, config }),
  join: (id) => command(`/v1/duels/${idPath(id)}/join`),
  cancel: async (id) => {
    const game = await gameService.get(id)
    return command(`/v1/duels/${idPath(id)}/cancel`, { version: game.version })
  },
  queue: (deck, signal) =>
    api(`/v1/duels/queue${deck ? `?deck_id=${idPath(deck)}` : ''}`, { signal }).then((data) =>
      data.items.map((row) => ({
        ...row,
        duel_id: row.id,
        creator_uid: row.host_id,
        uid: row.host_id,
      })),
    ),
  watchQueue: (deck, onData, onError) =>
    watchResource({
      topic: `queue:${deck || 'all'}`,
      load: signal => duelService.queue(deck, signal),
      onData,
      onError,
    }),
  surrender: (id, duel) =>
    command(`/v1/duels/${idPath(id)}/surrender`, { version: duel.version }),
  forfeit: (id, duel) =>
    command(`/v1/duels/${idPath(id)}/forfeit`, { version: duel.version }),
}
