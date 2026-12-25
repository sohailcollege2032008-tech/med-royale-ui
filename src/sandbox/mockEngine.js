// Interactive in-browser Mock API & Realtime Engine for Med Royale UI Sandbox.
// Supports URL overrides (?role=host&gameStatus=revealing&tournamentStatus=bracket&clean=1)
// and runtime controls via SandboxDock or window.__MED_ROYALE_SANDBOX__.

import {
  DEMO_PROFILES,
  DEMO_QUESTIONS_CARDIO,
  createInitialDecks,
  createInitialHistory,
  createInitialNotifications,
  createAnalyticsOverview,
  createAnalyticsSessions,
} from './mockData.js'

const ROLE_TO_UID = {
  owner: 'demo_owner',
  host: 'demo_host',
  player: 'demo_player',
  guest: null,
}

function readUrlOverrides() {
  if (typeof window === 'undefined') return {}
  const params = new URLSearchParams(window.location.search)
  return {
    role: params.get('role'),
    gameStatus: params.get('gameStatus'),
    tournamentStatus: params.get('tournamentStatus'),
    clean: params.get('clean') === '1',
  }
}

function stripCorrect(q) {
  const copy = { ...q }
  delete copy.correct
  return copy
}

class MockSandboxEngine {
  constructor() {
    this.listeners = new Set()
    this.reset()
  }

  reset() {
    const now = Date.now()
    const overrides = readUrlOverrides()
    this.state = {
      role: ['owner', 'host', 'player', 'guest'].includes(overrides.role)
        ? overrides.role
        : 'owner',
      gameStatus: ['lobby', 'countdown', 'playing', 'revealing', 'finished'].includes(overrides.gameStatus)
        ? overrides.gameStatus
        : 'playing',
      gamePaused: false,
      questionIndex: 0,
      version: 1,
      tournamentStatus: ['registration', 'ffa', 'bracket', 'break', 'finished'].includes(overrides.tournamentStatus)
        ? overrides.tournamentStatus
        : 'bracket',
      tournamentPaused: false,
      tournamentVersion: 1,
      announcement: 'مرحباً بكم في بطولة دفعة 62 التجريبية — الجولة الأولى شغالة الآن!',
      decks: createInitialDecks(),
      profiles: structuredClone(DEMO_PROFILES),
      history: createInitialHistory(now),
      notifications: createInitialNotifications(now),
      answers: {},
      joinRequests: {
        demo_p5: {
          profile_id: 'demo_p5',
          uid: 'demo_p5',
          nickname: 'سلمى إبراهيم',
          requested_at: now - 12_000,
        },
      },
      duelQueue: [
        {
          id: 'DUEL_DEMO',
          host_id: 'demo_opponent',
          deck_id: 'deck_cardio_62',
          deck_title: 'Cardiology & ECG — Block 62',
          nickname: 'يوسف عبد الرحمن',
          avatar_url: null,
          joined_at: new Date(now - 25_000).toISOString(),
          config: { questionCount: 5, shuffleQuestions: true, shuffleAnswers: true, excludePlayed: true },
        },
      ],
      agentLinks: [],
      hosts: [
        { id: 'demo_host', profile_id: 'demo_host', display_name: 'د. مريم الشافعي', email: 'host@medroyale.demo', role: 'host', is_active: true },
        { id: 'demo_p3', profile_id: 'demo_p3', display_name: 'نور الهدى خالد', email: 'p3@medroyale.demo', role: 'player', is_active: false },
      ],
      bracketWinners: {},
      forfeitBy: null,
      surrenderBy: null,
      startedAt: now,
    }
    this.emit('reset')
  }

  getState() {
    return this.state
  }

  getCurrentProfile() {
    const uid = ROLE_TO_UID[this.state.role] || 'demo_player'
    const base = this.state.profiles[uid] || this.state.profiles.demo_player
    return { ...base, role: this.state.role === 'guest' ? 'player' : this.state.role }
  }

  subscribe(fn) {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  emit(reason = 'data') {
    this.listeners.forEach((fn) => {
      try { fn(reason, this.state) } catch { /* ignore */ }
    })
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('mr-sandbox-update', { detail: { reason } }))
    }
  }

  setRole(role) {
    if (!['owner', 'host', 'player', 'guest'].includes(role)) return
    this.state.role = role
    this.emit('role')
  }

  setGameStatus(status) {
    if (!['lobby', 'countdown', 'playing', 'revealing', 'finished'].includes(status)) return
    this.state.gameStatus = status
    this.state.gamePaused = false
    this.state.version += 1
    this.state.startedAt = Date.now()
    this.emit('game')
  }

  setGamePaused(paused) {
    this.state.gamePaused = !!paused
    this.state.version += 1
    this.emit('game')
  }

  setTournamentStatus(status) {
    if (!['registration', 'ffa', 'bracket', 'break', 'finished'].includes(status)) return
    this.state.tournamentStatus = status
    this.state.tournamentVersion += 1
    this.emit('tournament')
  }

  buildGameSnapshot(id = 'ROOM62', isDuel = false) {
    const now = Date.now()
    const deck = this.state.decks[0]
    const rawQuestions = deck.questions.questions
    const qi = Math.min(this.state.questionIndex, rawQuestions.length - 1)
    const currentQ = rawQuestions[qi] || DEMO_QUESTIONS_CARDIO[0]
    const status = this.state.gameStatus
    const me = this.getCurrentProfile()

    const players = isDuel
      ? {
          [me.id]: {
            profile_id: me.id,
            user_id: me.id,
            uid: me.id,
            nickname: me.display_name,
            score: 6,
            status: 'active',
            correct_count: 3,
            total_reaction_ms: 4200,
          },
          demo_opponent: {
            profile_id: 'demo_opponent',
            user_id: 'demo_opponent',
            uid: 'demo_opponent',
            nickname: this.state.profiles.demo_opponent.display_name,
            score: 4,
            status: 'active',
            correct_count: 2,
            total_reaction_ms: 5100,
          },
        }
      : {
          [me.id]: {
            profile_id: me.id,
            user_id: me.id,
            uid: me.id,
            nickname: me.display_name,
            score: 8,
            status: 'active',
            correct_count: 4,
            total_reaction_ms: 6100,
          },
          demo_opponent: {
            profile_id: 'demo_opponent',
            user_id: 'demo_opponent',
            uid: 'demo_opponent',
            nickname: 'يوسف عبد الرحمن',
            score: 6,
            status: 'active',
            correct_count: 3,
            total_reaction_ms: 6900,
          },
          demo_p3: {
            profile_id: 'demo_p3',
            user_id: 'demo_p3',
            uid: 'demo_p3',
            nickname: 'نور الهدى خالد',
            score: 6,
            status: 'active',
            correct_count: 3,
            total_reaction_ms: 7400,
          },
          demo_p4: {
            profile_id: 'demo_p4',
            user_id: 'demo_p4',
            uid: 'demo_p4',
            nickname: 'عمر محمود',
            score: 4,
            status: 'active',
            correct_count: 2,
            total_reaction_ms: 8100,
          },
        }

    const safeQuestions = rawQuestions.map((q) => ({
      ...stripCorrect(q),
      played_by_uids: [],
    }))

    const answers = structuredClone(this.state.answers)
    if (status === 'revealing' || status === 'finished') {
      answers[String(qi)] = answers[String(qi)] || {
        [me.id]: {
          uid: me.id,
          selected_choice: currentQ.correct,
          is_correct: true,
          points_earned: 2,
          reaction_time_ms: 1850,
        },
        demo_opponent: {
          uid: 'demo_opponent',
          selected_choice: (currentQ.correct + 1) % currentQ.choices.length,
          is_correct: false,
          points_earned: 0,
          reaction_time_ms: 3120,
        },
      }
    }

    const snapshot = {
      id,
      code: isDuel ? id : 'ROOM62',
      kind: isDuel ? 'duel' : 'room',
      version: this.state.version,
      status: status === 'countdown' ? 'lobby' : status,
      creator_uid: me.id,
      host_id: this.state.role === 'player' ? 'demo_host' : me.id,
      title: isDuel ? 'مواجهة الكارديو المباشرة' : 'مسابقة الكارديو — دفعة 62',
      deck_id: deck.id,
      question_set_id: deck.id,
      deck_title: deck.title,
      total_questions: rawQuestions.length,
      current_question_index: qi,
      paused: this.state.gamePaused,
      is_paused: this.state.gamePaused,
      remaining_ms: this.state.gamePaused ? 18_000 : null,
      question_started_at: this.state.startedAt,
      deadline_at: this.state.startedAt + 30_000,
      created_at: now - 300_000,
      reveal_started_at: status === 'revealing' ? now : null,
      countdown_started_at: status === 'countdown' ? new Date(now).toISOString() : null,
      countdown_duration: status === 'countdown' ? 10 : null,
      config: { timer_seconds: 30, auto_mode: false, reveal_duration_ms: 6000 },
      players,
      answers,
      join_requests: this.state.joinRequests,
      own_membership: 'active',
      server_time: now,
      force_rtl: deck.force_rtl,
      forfeit_by: this.state.forfeitBy,
      surrender_by: this.state.surrenderBy,
      questions: isDuel ? safeQuestions : { title: deck.title, questions: safeQuestions },
    }

    if (status === 'revealing' || status === 'finished') {
      snapshot.correct_choice = currentQ.correct
      snapshot.revealed_correct_index = currentQ.correct
      snapshot.revealed_answers = { [String(qi)]: { correct_answer: currentQ.correct } }
      snapshot.reveal_data = {
        correct_count: 2,
        winners: [
          { user_id: me.id, nickname: me.display_name, reaction_time_ms: 1850 },
        ],
      }
    }

    return snapshot
  }

  buildTournamentSnapshot(id = 'TOUR62') {
    const now = Date.now()
    const me = this.getCurrentProfile()
    const status = this.state.tournamentStatus
    const isFinished = status === 'finished'

    const participants = [
      { uid: me.id, nickname: me.display_name, score: 12 },
      { uid: 'demo_opponent', nickname: 'يوسف عبد الرحمن', score: 10 },
      { uid: 'demo_p3', nickname: 'نور الهدى خالد', score: 10 },
      { uid: 'demo_p4', nickname: 'عمر محمود', score: 8 },
      { uid: 'demo_p5', nickname: 'سلمى إبراهيم', score: 8 },
      { uid: 'demo_p6', nickname: 'كريم حسام', score: 6 },
      { uid: 'demo_p7', nickname: 'فاطمة الزهراء علي', score: 6 },
      { uid: 'demo_p8', nickname: 'زياد محمد', score: 4 },
    ]

    const tourn = {
      id,
      version: this.state.tournamentVersion,
      code: 'TOUR62',
      title: 'بطولة ميد رويال الكبرى — دفعة 62',
      host_id: this.state.role === 'player' ? 'demo_host' : me.id,
      deck_id: 'deck_cardio_62',
      deck_title: 'Cardiology & ECG — Block 62',
      status: status === 'break' ? 'bracket' : status,
      paused: this.state.tournamentPaused,
      is_paused: this.state.tournamentPaused,
      top_cut: 8,
      actual_top_cut: 8,
      total_rounds: 3,
      current_round: isFinished ? 3 : 2,
      phase_transition_wait: 15000,
      round_break_time: 30000,
      break_ends_at: status === 'break' ? now + 25_000 : null,
      phase_started_at: now - 60_000,
      created_at: now - 1800_000,
      round_questions: { ffa: [0, 1], '1': [2], '2': [3], '3': [4, 5] },
      ffa_question_duration: 30000,
      duel_question_duration: 30000,
      ffa_room_id: 'ROOM62',
      winner_uid: isFinished ? me.id : null,
      winner_name: isFinished ? me.display_name : null,
      announcement: { text: this.state.announcement, updated_at: now - 15_000 },
      round_recaps: {
        '1': {
          round: 1,
          headline: 'الجولة الأولى اشتعلت بمواجهات سريعة في الكارديو!',
          fastest_player: me.display_name,
          upsets: 1,
        },
      },
      awards: isFinished
        ? [
            { title: 'بطل الدفعة', winner_name: me.display_name, badge: 'champion' },
            { title: 'أسرع إجابة', winner_name: 'نور الهدى خالد', badge: 'speed' },
          ]
        : [],
    }

    const r2m0Winner = this.state.bracketWinners.r2m0 || (isFinished ? me.id : null)
    const bracketMatches = [
      {
        match_id: 'r1m0', id: 'r1m0', round: 1, match_number: 1, status: 'completed',
        player_a_uid: me.id, player_b_uid: 'demo_p8',
        player_a_name: me.display_name, player_b_name: 'زياد محمد',
        duel_id: 'DUEL_R1M0', next_match_id: 'r2m0', winner_uid: me.id,
        player_a_score: 6, player_b_score: 2, launch_after: now - 600_000,
      },
      {
        match_id: 'r1m1', id: 'r1m1', round: 1, match_number: 2, status: 'completed',
        player_a_uid: 'demo_p4', player_b_uid: 'demo_p5',
        player_a_name: 'عمر محمود', player_b_name: 'سلمى إبراهيم',
        duel_id: 'DUEL_R1M1', next_match_id: 'r2m0', winner_uid: 'demo_p4',
        player_a_score: 4, player_b_score: 2, launch_after: now - 600_000,
      },
      {
        match_id: 'r1m2', id: 'r1m2', round: 1, match_number: 3, status: 'completed',
        player_a_uid: 'demo_opponent', player_b_uid: 'demo_p7',
        player_a_name: 'يوسف عبد الرحمن', player_b_name: 'فاطمة الزهراء علي',
        duel_id: 'DUEL_R1M2', next_match_id: 'r2m1', winner_uid: 'demo_opponent',
        player_a_score: 6, player_b_score: 4, launch_after: now - 600_000,
      },
      {
        match_id: 'r1m3', id: 'r1m3', round: 1, match_number: 4, status: 'completed',
        player_a_uid: 'demo_p3', player_b_uid: 'demo_p6',
        player_a_name: 'نور الهدى خالد', player_b_name: 'كريم حسام',
        duel_id: 'DUEL_R1M3', next_match_id: 'r2m1', winner_uid: 'demo_p3',
        player_a_score: 6, player_b_score: 2, launch_after: now - 600_000,
      },
      {
        match_id: 'r2m0', id: 'r2m0', round: 2, match_number: 1,
        status: r2m0Winner ? 'completed' : 'active',
        player_a_uid: me.id, player_b_uid: 'demo_p4',
        player_a_name: me.display_name, player_b_name: 'عمر محمود',
        duel_id: 'DUEL_DEMO', next_match_id: 'r3m0', winner_uid: r2m0Winner,
        player_a_score: 4, player_b_score: 2, launch_after: now - 60_000,
      },
      {
        match_id: 'r2m1', id: 'r2m1', round: 2, match_number: 2,
        status: isFinished ? 'completed' : 'active',
        player_a_uid: 'demo_opponent', player_b_uid: 'demo_p3',
        player_a_name: 'يوسف عبد الرحمن', player_b_name: 'نور الهدى خالد',
        duel_id: 'DUEL_R2M1', next_match_id: 'r3m0', winner_uid: isFinished ? 'demo_opponent' : null,
        player_a_score: 4, player_b_score: 4, launch_after: now - 60_000,
      },
      {
        match_id: 'r3m0', id: 'r3m0', round: 3, match_number: 1,
        status: isFinished ? 'completed' : 'pending',
        player_a_uid: r2m0Winner, player_b_uid: isFinished ? 'demo_opponent' : null,
        player_a_name: r2m0Winner ? me.display_name : null,
        player_b_name: isFinished ? 'يوسف عبد الرحمن' : null,
        duel_id: isFinished ? 'DUEL_FINAL' : null,
        next_match_id: null,
        winner_uid: isFinished ? me.id : null,
        player_a_score: isFinished ? 8 : 0,
        player_b_score: isFinished ? 6 : 0,
        launch_after: now + 120_000,
      },
    ]

    return {
      tournament: tourn,
      version: this.state.tournamentVersion,
      registrations: participants.map((p) => ({ uid: p.uid, nickname: p.nickname })),
      ffa_results: participants.map((p, i) => ({
        uid: p.uid,
        rank: i + 1,
        advanced: i < 8,
        nickname: p.nickname,
        score: p.score,
      })),
      bracket_matches: bracketMatches,
      live: {
        meta: tourn,
        matches: Object.fromEntries(
          bracketMatches.map((m) => [
            m.match_id,
            {
              status: m.status === 'active' ? 'playing' : m.status,
              scores: {
                ...(m.player_a_uid ? { [m.player_a_uid]: m.player_a_score } : {}),
                ...(m.player_b_uid ? { [m.player_b_uid]: m.player_b_score } : {}),
              },
              locked: m.status === 'active' && m.player_a_uid ? { [m.player_a_uid]: true } : {},
            },
          ]),
        ),
      },
      active_game_id: status === 'ffa' ? 'ROOM62' : null,
    }
  }

  async request(path, { method = 'GET', body } = {}) {
    const [cleanPath, queryString = ''] = path.split('?')
    const query = new URLSearchParams(queryString)
    const now = Date.now()
    const me = this.getCurrentProfile()

    // Analytics ingestion (silent accept)
    if (cleanPath === '/v1/analytics/events' && method === 'POST') {
      return { accepted: Array.isArray(body?.events) ? body.events.length : 0 }
    }

    // Auth & profile
    if (cleanPath === '/v1/me' && method === 'GET') {
      return { profile: me, server_time: now }
    }
    if (cleanPath === '/v1/me' && method === 'PATCH') {
      const uid = me.id
      if (this.state.profiles[uid]) {
        Object.assign(this.state.profiles[uid], body)
      }
      this.emit('profile')
      return { profile: this.getCurrentProfile() }
    }
    if (cleanPath === '/v1/clock') {
      return { server_time: now }
    }
    if (cleanPath === '/v1/history' || (cleanPath.startsWith('/v1/profiles/') && cleanPath.endsWith('/history'))) {
      return { items: this.state.history, next_cursor: null }
    }
    if (cleanPath.startsWith('/v1/profiles/')) {
      const uid = decodeURIComponent(cleanPath.split('/')[3] || '')
      return this.state.profiles[uid] || this.state.profiles.demo_opponent
    }
    if (cleanPath === '/v1/notifications') {
      return { items: this.state.notifications, next_cursor: null }
    }
    if (cleanPath.startsWith('/v1/notifications/') && cleanPath.endsWith('/read')) {
      const nid = decodeURIComponent(cleanPath.split('/')[3] || '')
      const found = this.state.notifications.find((n) => n.id === nid)
      if (found) found.read = true
      this.emit('notifications')
      return { ok: true }
    }

    // Decks
    if (cleanPath === '/v1/decks' && method === 'GET') {
      return { items: this.state.decks, next_cursor: null }
    }
    if (cleanPath === '/v1/decks' && method === 'POST') {
      const newDeck = {
        id: `deck_custom_${Date.now().toString(36)}`,
        host_id: me.id,
        title: body?.title || 'بنك أسئلة جديد',
        is_global: !!body?.is_global,
        revision: 1,
        question_count: Array.isArray(body?.questions) ? body.questions.length : 0,
        tags: body?.tags || ['Demo'],
        force_rtl: !!body?.force_rtl,
        source_type: body?.source_type || 'json',
        source_filename: body?.source_filename || 'questions.json',
        created_at: new Date().toISOString(),
        questions: {
          title: body?.title || 'بنك أسئلة جديد',
          questions: Array.isArray(body?.questions) ? body.questions : [],
        },
      }
      this.state.decks.unshift(newDeck)
      this.emit('decks')
      return { id: newDeck.id, revision: 1 }
    }
    if (cleanPath.startsWith('/v1/decks/')) {
      const parts = cleanPath.split('/')
      const deckId = decodeURIComponent(parts[3] || '')
      const isEdit = parts[4] === 'edit'
      const deck = this.state.decks.find((d) => d.id === deckId) || this.state.decks[0]
      if (method === 'PATCH') {
        if (body?.title !== undefined) deck.title = body.title
        if (body?.is_global !== undefined) deck.is_global = body.is_global
        if (body?.tags !== undefined) deck.tags = body.tags
        if (body?.force_rtl !== undefined) deck.force_rtl = body.force_rtl
        if (Array.isArray(body?.questions)) {
          deck.questions = { title: deck.title, questions: body.questions }
          deck.question_count = body.questions.length
        }
        deck.revision += 1
        this.emit('decks')
        return { id: deck.id, revision: deck.revision }
      }
      if (method === 'DELETE') {
        this.state.decks = this.state.decks.filter((d) => d.id !== deckId)
        this.emit('decks')
        return null
      }
      if (isEdit) return deck
      return {
        ...deck,
        questions: {
          title: deck.title,
          questions: deck.questions.questions.map(stripCorrect),
        },
      }
    }

    // Storage
    if (cleanPath === '/v1/storage/uploads' && method === 'POST') {
      return { upload_id: 'sandbox_upload_1', bucket: 'sandbox', path: body?.path || 'demo.json', token: 'sandbox_token' }
    }
    if (cleanPath.startsWith('/v1/storage/uploads/') && cleanPath.endsWith('/complete')) {
      return { asset_ref: `asset:sandbox-${Date.now()}` }
    }
    if (cleanPath === '/v1/storage/resolve') {
      return { read_url: 'data:text/plain;charset=utf-8,Sandbox%20source%20file%20preview' }
    }

    // Rooms & Games
    if (cleanPath === '/v1/rooms/active') {
      return { items: [{ id: 'ROOM62', code: 'ROOM62', title: 'مسابقة الكارديو — دفعة 62' }] }
    }
    if (cleanPath === '/v1/rooms/preview') {
      const code = (query.get('code') || '').toUpperCase()
      if (code.startsWith('TOUR')) {
        return { tournament: this.buildTournamentSnapshot().tournament }
      }
      return { id: 'ROOM62', code: 'ROOM62', title: 'مسابقة الكارديو — دفعة 62', status: this.state.gameStatus }
    }
    if (cleanPath === '/v1/rooms/join' && method === 'POST') {
      return { id: 'ROOM62', status: 'active' }
    }
    if (cleanPath === '/v1/rooms' && method === 'POST') {
      this.state.gameStatus = 'lobby'
      this.state.questionIndex = 0
      this.state.answers = {}
      this.state.version += 1
      this.emit('game')
      return { id: 'ROOM62', code: 'ROOM62' }
    }
    if (cleanPath === '/v1/duels/queue') {
      return { items: this.state.duelQueue }
    }
    if (cleanPath === '/v1/duels' && method === 'POST') {
      this.state.gameStatus = 'lobby'
      this.state.forfeitBy = null
      this.state.surrenderBy = null
      this.emit('game')
      return { id: 'DUEL_DEMO' }
    }
    if (cleanPath.startsWith('/v1/duels/') && cleanPath.endsWith('/join')) {
      this.state.gameStatus = 'playing'
      this.emit('game')
      return { id: 'DUEL_DEMO', status: 'playing' }
    }
    if (cleanPath.startsWith('/v1/duels/') && cleanPath.endsWith('/surrender')) {
      this.state.surrenderBy = me.id
      this.state.gameStatus = 'finished'
      this.state.version += 1
      this.emit('game')
      return { version: this.state.version }
    }
    if (cleanPath.startsWith('/v1/duels/') && cleanPath.endsWith('/forfeit')) {
      this.state.forfeitBy = me.id
      this.state.gameStatus = 'finished'
      this.state.version += 1
      this.emit('game')
      return { version: this.state.version }
    }
    if (cleanPath.startsWith('/v1/duels/') && cleanPath.endsWith('/cancel')) {
      this.state.gameStatus = 'finished'
      this.state.version += 1
      this.emit('game')
      return { version: this.state.version }
    }

    if (cleanPath.startsWith('/v1/games/')) {
      const parts = cleanPath.split('/')
      const gameId = decodeURIComponent(parts[3] || 'ROOM62')
      const action = parts[4]
      const isDuel = gameId.toUpperCase().includes('DUEL')

      if (action === 'snapshot') return this.buildGameSnapshot(gameId, isDuel)
      if (action === 'answer' && method === 'POST') {
        const qi = body?.question_index ?? this.state.questionIndex
        const q = this.state.decks[0].questions.questions[qi] || DEMO_QUESTIONS_CARDIO[0]
        const isCorrect = body?.choice === q.correct
        this.state.answers[String(qi)] = {
          ...(this.state.answers[String(qi)] || {}),
          [me.id]: {
            uid: me.id,
            selected_choice: body?.choice,
            is_correct: isCorrect,
            points_earned: isCorrect ? 2 : 0,
            reaction_time_ms: 1450,
          },
        }
        this.state.gameStatus = 'revealing'
        this.state.version += 1
        this.emit('game')
        return { accepted: true, question_index: qi }
      }
      if (action === 'countdown') { this.setGameStatus('countdown'); return { version: this.state.version } }
      if (action === 'start') { this.setGameStatus('playing'); return { version: this.state.version } }
      if (action === 'reveal') { this.setGameStatus('revealing'); return { version: this.state.version } }
      if (action === 'next') {
        const max = this.state.decks[0].questions.questions.length - 1
        if (this.state.questionIndex < max) {
          this.state.questionIndex += 1
          this.setGameStatus('playing')
        } else {
          this.setGameStatus('finished')
        }
        return { version: this.state.version }
      }
      if (action === 'finish') { this.setGameStatus('finished'); return { version: this.state.version } }
      if (action === 'pause') { this.setGamePaused(true); return { version: this.state.version } }
      if (action === 'resume') { this.setGamePaused(false); return { version: this.state.version } }
      if (action === 'approve') {
        delete this.state.joinRequests[body?.profile_id]
        this.state.version += 1
        this.emit('game')
        return { version: this.state.version }
      }
      return { version: this.state.version }
    }

    // Tournaments
    if (cleanPath === '/v1/tournaments' && method === 'GET') {
      return { items: [this.buildTournamentSnapshot().tournament], next_cursor: null }
    }
    if (cleanPath === '/v1/tournaments' && method === 'POST') {
      this.state.tournamentStatus = 'registration'
      this.state.tournamentVersion += 1
      this.emit('tournament')
      return { id: 'TOUR62', code: 'TOUR62' }
    }
    if (cleanPath === '/v1/tournaments/join' && method === 'POST') {
      return { id: 'TOUR62', title: 'بطولة ميد رويال الكبرى — دفعة 62' }
    }
    if (cleanPath.startsWith('/v1/tournaments/')) {
      const parts = cleanPath.split('/')
      const tid = decodeURIComponent(parts[3] || 'TOUR62')
      const action = parts[4]
      if (action === 'snapshot') return this.buildTournamentSnapshot(tid)
      if (action === 'launch') { this.setTournamentStatus('ffa'); return { version: this.state.tournamentVersion } }
      if (action === 'pause') { this.state.tournamentPaused = true; this.state.tournamentVersion += 1; this.emit('tournament'); return { version: this.state.tournamentVersion } }
      if (action === 'resume') { this.state.tournamentPaused = false; this.state.tournamentVersion += 1; this.emit('tournament'); return { version: this.state.tournamentVersion } }
      if (action === 'announcement') { this.state.announcement = body?.text || ''; this.state.tournamentVersion += 1; this.emit('tournament'); return { version: this.state.tournamentVersion } }
      if (action === 'finish') { this.setTournamentStatus('finished'); return { version: this.state.tournamentVersion } }
      if (action === 'matches' && parts[6] === 'finish') {
        const matchId = decodeURIComponent(parts[5] || '')
        if (body?.winner_uid) this.state.bracketWinners[matchId] = body.winner_uid
        this.state.tournamentVersion += 1
        this.emit('tournament')
        return { version: this.state.tournamentVersion }
      }
      this.state.tournamentVersion += 1
      this.emit('tournament')
      return { version: this.state.tournamentVersion }
    }

    // Owner endpoints
    if (cleanPath === '/v1/owner/hosts' && method === 'GET') {
      return { items: this.state.hosts }
    }
    if (cleanPath === '/v1/owner/hosts' && method === 'POST') {
      const h = this.state.hosts.find((x) => x.profile_id === body?.profile_id)
      if (h) h.is_active = !!body?.active
      this.emit('owner')
      return { ok: true }
    }
    if (cleanPath === '/v1/owner/hosts/resolve') {
      return { profile_id: 'demo_p3' }
    }
    if (cleanPath === '/v1/owner/games') {
      const isDuel = query.get('kind') === 'duel'
      return { items: [this.buildGameSnapshot(isDuel ? 'DUEL_DEMO' : 'ROOM62', isDuel)], next_cursor: null }
    }
    if (cleanPath === '/v1/owner/analytics/overview') {
      return createAnalyticsOverview(Number(query.get('days')) || 7)
    }
    if (cleanPath === '/v1/owner/analytics/sessions') {
      return createAnalyticsSessions(Number(query.get('days')) || 1)
    }
    if (cleanPath.startsWith('/v1/owner/analytics/session/')) {
      const sid = decodeURIComponent(cleanPath.split('/').pop() || 'demo-session-0001')
      return {
        session_id: sid,
        profile: this.state.profiles.demo_player,
        truncated: false,
        events: [
          { id: 1, name: 'session_start', route: '/', ms: null, props: { w: 390, h: 844 }, at: new Date(now - 600_000).toISOString() },
          { id: 2, name: 'page_view', route: '/player/join', ms: null, props: {}, at: new Date(now - 540_000).toISOString() },
          { id: 3, name: 'join_submit', route: '/player/join', ms: 180, props: { code: 'ROOM62' }, at: new Date(now - 500_000).toISOString() },
          { id: 4, name: 'answer_result', route: '/player/game/:roomId', ms: 1450, props: { correct: true }, at: new Date(now - 420_000).toISOString() },
        ],
      }
    }

    // Agent links
    if (cleanPath === '/v1/agent-links' && method === 'GET') {
      return { items: this.state.agentLinks }
    }
    if (cleanPath === '/v1/agent-links' && method === 'POST') {
      const link = {
        id: `link_${Date.now().toString(36)}`,
        label: body?.label || 'Sandbox Agent',
        token: 'sandbox-demo-token',
        created_at: new Date().toISOString(),
      }
      this.state.agentLinks.push(link)
      return link
    }

    return { ok: true, version: this.state.version }
  }
}

export const sandbox = new MockSandboxEngine()

if (typeof window !== 'undefined') {
  window.__MED_ROYALE_SANDBOX__ = sandbox

  // Intercept /api/process so UploadQuestionsModal AI tab works in sandbox mode.
  const nativeFetch = window.fetch.bind(window)
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input?.url || ''
    if (url.includes('/api/process')) {
      const payload = {
        title: 'AI Extracted Demo Deck (Sandbox)',
        model_used: 'sandbox-mock-ai',
        questions: DEMO_QUESTIONS_CARDIO.slice(0, 3),
      }
      return new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }
    return nativeFetch(input, init)
  }
}
