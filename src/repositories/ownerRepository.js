import { api, command, allPages } from '../services/apiClient'
export const ownerRepository = {
  hosts: () =>
    api('/v1/owner/hosts').then((data) =>
      data.items.map((row) => ({
        ...row,
        profile_id: row.profile_id || row.id,
        is_active: row.is_active ?? row.role === 'host',
      })),
    ),
  setHost: (profile_id, active) =>
    command('/v1/owner/hosts', { profile_id, active }),
  resolveHost: (email) => command('/v1/owner/hosts/resolve', { email }),
  games: (kind) => allPages(`/v1/owner/games?kind=${encodeURIComponent(kind)}`),
}
