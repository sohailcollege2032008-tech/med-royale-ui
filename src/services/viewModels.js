const CLOCK_FIELDS = new Set([
  'created_at',
  'played_at',
  'scheduled_start_at',
  'phase_started_at',
  'question_started_at',
  'countdown_started_at',
  'reveal_started_at',
  'deadline_at',
  'finished_at',
  'last_seen',
  'submitted_at',
  'registered_at',
  'pause_started_at',
  'updated_at',
  'launch_after',
  'due_at',
  'invite_expires_at',
  'disconnect_deadline_at',
  'disconnect_deadline',
  'expires_at',
])
export function asMillis(value) {
  if (typeof value === 'number') return value
  if (value == null) return null
  return Date.parse(value)
}
// Convert only display-clock fields in the domain API view model, never raw data
// or arbitrary JSON. Authoritative precision/deadlines remain on the server.
export function clocks(value) {
  if (Array.isArray(value)) return value.map(clocks)
  if (!value || typeof value !== 'object') return value
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      CLOCK_FIELDS.has(key) && typeof item === 'string'
        ? asMillis(item)
        : clocks(item),
    ]),
  )
}
export function gameView(data) {
  const result = clocks(data)
  if (!result) return result
  if (result.config)
    result.config = {
      ...result.config,
      shuffle_choices:
        result.config.shuffle_answers ?? result.config.shuffle_choices ?? false,
    }
  if (result.players && typeof result.players === 'object') {
    result.players = Object.fromEntries(
      Object.entries(result.players).map(([uid, player]) => [
        uid,
        player && typeof player === 'object'
          ? {
              ...player,
              uid: player.uid || uid,
              user_id: player.user_id || uid,
              profile_id: player.profile_id || uid,
            }
          : player,
      ]),
    )
  }
  result.question_set_id = result.question_set_id || result.deck_id
  result.membership_status = result.own_membership || result.membership_status
  result.answers = Object.fromEntries(Object.entries(result.answers || {}).map(([qi, answers]) => [qi,
    Object.fromEntries(Object.entries(answers).map(([uid, answer]) => [uid,
      answer && typeof answer === 'object'
        ? { ...answer, user_id: uid, player_name: result.players?.[uid]?.nickname, reaction_time: answer.reaction_time_ms }
        : answer,
    ])),
  ]))
  if (result.kind !== 'room') {
    const visibleAnswers = { ...result.answers }
    for (const [key, locked] of Object.entries(result.answer_locks || {})) {
      if (locked && !visibleAnswers[result.current_question_index]?.[key]) {
        const qi = String(result.current_question_index)
        visibleAnswers[qi] = { ...visibleAnswers[qi], [key]: { locked: true } }
      }
    }
    for (const [key, reveal] of Object.entries(result.revealed_answers || {})) {
      const correct = reveal.correct_choice ?? reveal.correct_answer
      if (Number.isInteger(correct))
        visibleAnswers[key] = {
          ...visibleAnswers[key],
          correct_reveal: correct,
        }
    }
    if (result.status === 'revealing' && result.correct_choice != null) {
      const key = String(result.current_question_index)
      visibleAnswers[key] = {
        ...visibleAnswers[key],
        correct_reveal: result.correct_choice,
      }
    }
    result.answers = visibleAnswers
  }
  if (result.presence && !result.presence.players) {
    const people = Object.fromEntries(
      Object.entries(result.presence).map(([uid, value]) => [
        uid,
        {
          online: value.connected,
          disconnect_deadline_at: value.disconnect_deadline,
        },
      ]),
    )
    result.presence = {
      players: people,
      host: { online: people[result.host_id]?.online ?? false },
    }
  }
  result.is_paused = result.paused ?? result.is_paused ?? false
  result.paused_remaining_ms = result.remaining_ms ?? result.paused_remaining_ms
  const questions = Array.isArray(result.questions)
    ? result.questions
    : result.questions?.questions
  if (
    Array.isArray(questions) &&
    Number.isInteger(result.total_questions) &&
    result.total_questions >= questions.length
  ) {
    questions.length = result.total_questions
  }
  return result
}

export function tournamentView(raw) {
  const data = clocks(raw)
  const matches = data.bracket_matches || []
  const projections = data.live?.matches || {}
  data.tournament = {
    ...data.tournament,
    version: data.tournament?.version ?? data.version,
    is_paused: data.tournament?.paused ?? data.tournament?.is_paused ?? false,
  }
  data.live = {
    ...data.live,
    meta: data.tournament,
    matches: Object.fromEntries(
      matches.map((match) => {
        const key = match.match_id || match.id
        const live = projections[key] || projections[match.duel_id] || {}
        return [
          key,
          {
            ...match,
            id: key,
            match_id: key,
            a_uid: match.player_a_uid,
            b_uid: match.player_b_uid,
            a_name: match.player_a_name,
            b_name: match.player_b_name,
            a_score: match.player_a_score,
            b_score: match.player_b_score,
            live: {
              ...live,
              status: live.status === 'playing' ? 'question' : live.status,
              qi: live.current_question_index,
              total: live.total_questions,
              scores: live.scores || {},
              locked: live.locked || {},
            },
          },
        ]
      }),
    ),
    ffa:
      data.live?.ffa ||
      (projections.ffa
        ? {
            ...projections.ffa,
            room_id: data.tournament.ffa_room_id,
            top: projections.ffa.top || [],
            qi: projections.ffa.current_question_index,
            total: projections.ffa.total_questions,
          }
        : null),
  }
  return data
}
export function historyView(row) {
  const result = clocks(row)
  return {
    ...result,
    type:
      result.type === 'room'
        ? 'competition'
        : result.type === 'tournament_duel'
          ? 'tournament_match'
          : result.type,
    played_at: result.played_at || result.finished_at || result.created_at,
    outcome: [
      'win',
      'lose',
      'tie',
      'win_forfeit',
      'lose_forfeit',
      'draw_surrender',
    ].includes(result.outcome)
      ? result.outcome
      : { loss: 'lose', draw: 'tie' }[result.result] || result.result,
    my_score: result.my_score ?? result.score,
    host_uid: result.host_uid || result.host_id,
  }
}
