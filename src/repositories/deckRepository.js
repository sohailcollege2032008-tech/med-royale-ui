import { api, allPages, idPath, createCommand } from '../services/apiClient'
export const deckRepository = {
  list: (scope = 'global') => allPages(`/v1/decks?scope=${idPath(scope)}`),
  get: (id) => api(`/v1/decks/${idPath(id)}`),
  edit: (id) => api(`/v1/decks/${idPath(id)}/edit`),
  create: ({
    title,
    questions,
    is_global = false,
    tags = [],
    force_rtl = false,
    source_type,
    source_filename,
    source_file_url,
  }) =>
    createCommand('/v1/decks', {
      title,
      questions: Array.isArray(questions) ? questions : questions.questions,
      is_global,
      tags,
      force_rtl,
      ...(source_type !== undefined ? { source_type } : {}),
      ...(source_filename !== undefined ? { source_filename } : {}),
      ...(source_file_url !== undefined ? { source_file_url } : {}),
    }),
  update: (id, revision, fields) =>
    api(`/v1/decks/${idPath(id)}`, {
      method: 'PATCH',
      body: {
        revision,
        ...fields,
        ...(fields.questions
          ? {
              questions: Array.isArray(fields.questions)
                ? fields.questions
                : fields.questions.questions,
            }
          : {}),
      },
    }),
  remove: (id, revision) =>
    api(`/v1/decks/${idPath(id)}`, { method: 'DELETE', body: { revision } }),
}
