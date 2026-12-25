import { clocks, historyView } from '../services/viewModels'
import { api, allPages, idPath, command } from '../services/apiClient'
import { watchResource } from '../services/liveResource'
export const profileRepository = {
  get: (id) => api(`/v1/profiles/${idPath(id)}`),
  history: (id) =>
    allPages(id ? `/v1/profiles/${idPath(id)}/history` : '/v1/history').then(
      (items) => items.map(historyView),
    ),
  notifications: signal => allPages('/v1/notifications', { signal }).then(clocks),
  markRead: (id) => command(`/v1/notifications/${idPath(id)}/read`),
  watchNotifications: (uid, onData, onError) =>
    watchResource({
      topic: `user:${uid}`,
      load: signal => profileRepository.notifications(signal),
      onData,
      onError,
    }),
}
