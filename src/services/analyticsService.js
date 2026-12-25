import { api, idPath } from './apiClient'

export const ownerAnalyticsService = {
  overview: (days = 7) =>
    api(`/v1/owner/analytics/overview?days=${encodeURIComponent(days)}`),
  sessions: (days = 1, limit = 60, errorsOnly = false) =>
    api(
      `/v1/owner/analytics/sessions?days=${encodeURIComponent(days)}&limit=${encodeURIComponent(limit)}&errors_only=${errorsOnly ? 'true' : 'false'}`,
    ),
  session: (id) => api(`/v1/owner/analytics/session/${idPath(id)}`),
}
