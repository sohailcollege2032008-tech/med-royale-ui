// Rich, realistic medical-student mock fixtures for Med Royale UI Sandbox.
// Zero real user data, zero secrets — purely synthetic Arabic & English demo data.

export const SAMPLE_IMAGE_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 320">
      <rect width="640" height="320" fill="#1C1A14"/>
      <g stroke="#B08944" stroke-width="2" fill="none" opacity="0.25">
        <path d="M0 160 H640 M0 80 H640 M0 240 H640 M160 0 V320 M320 0 V320 M480 0 V320"/>
      </g>
      <path d="M20 170 L110 170 L130 145 L150 170 L175 170 L188 188 L205 68 L224 218 L242 170 L285 170 L308 136 L336 170 L420 170 L440 145 L460 170 L485 170 L498 188 L515 68 L534 218 L552 170 L620 170"
            stroke="#3C6E47" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="24" y="38" fill="#F4F1EA" font-family="monospace" font-size="14" letter-spacing="2">LEAD II · 25 mm/s · NORMAL SINUS RHYTHM</text>
      <text x="24" y="296" fill="#9E9B90" font-family="monospace" font-size="12">SANDBOX CLINICAL SPECIMEN · DEMO IMAGE</text>
    </svg>`
  )

export const DEMO_PROFILES = {
  demo_owner: {
    id: 'demo_owner',
    display_name: 'د. سيف الدين المنصور',
    email: 'owner@medroyale.demo',
    role: 'owner',
    avatar_url: null,
    created_at: '2026-09-01T08:00:00Z',
  },
  demo_host: {
    id: 'demo_host',
    display_name: 'د. مريم الشافعي',
    email: 'host@medroyale.demo',
    role: 'host',
    avatar_url: null,
    created_at: '2026-09-05T10:00:00Z',
  },
  demo_player: {
    id: 'demo_player',
    display_name: 'أحمد طارق',
    email: 'player@medroyale.demo',
    role: 'player',
    avatar_url: null,
    created_at: '2026-09-10T12:00:00Z',
  },
  demo_opponent: {
    id: 'demo_opponent',
    display_name: 'يوسف عبد الرحمن',
    email: 'opponent@medroyale.demo',
    role: 'player',
    avatar_url: null,
    created_at: '2026-09-11T12:00:00Z',
  },
  demo_p3: {
    id: 'demo_p3',
    display_name: 'نور الهدى خالد',
    email: 'p3@medroyale.demo',
    role: 'player',
    avatar_url: null,
    created_at: '2026-09-12T12:00:00Z',
  },
  demo_p4: {
    id: 'demo_p4',
    display_name: 'عمر محمود',
    email: 'p4@medroyale.demo',
    role: 'player',
    avatar_url: null,
    created_at: '2026-09-12T13:00:00Z',
  },
  demo_p5: {
    id: 'demo_p5',
    display_name: 'سلمى إبراهيم',
    email: 'p5@medroyale.demo',
    role: 'player',
    avatar_url: null,
    created_at: '2026-09-13T12:00:00Z',
  },
  demo_p6: {
    id: 'demo_p6',
    display_name: 'كريم حسام',
    email: 'p6@medroyale.demo',
    role: 'player',
    avatar_url: null,
    created_at: '2026-09-13T14:00:00Z',
  },
  demo_p7: {
    id: 'demo_p7',
    display_name: 'فاطمة الزهراء علي',
    email: 'p7@medroyale.demo',
    role: 'player',
    avatar_url: null,
    created_at: '2026-09-14T09:00:00Z',
  },
  demo_p8: {
    id: 'demo_p8',
    display_name: 'زياد محمد',
    email: 'p8@medroyale.demo',
    role: 'player',
    avatar_url: null,
    created_at: '2026-09-14T11:00:00Z',
  },
}

export const DEMO_QUESTIONS_CARDIO = [
  {
    id: 'q0',
    question:
      'A 58-year-old man presents with crushing substernal chest pain radiating to the left arm. ECG shows ST-segment elevation in leads II, III, and aVF. Which coronary artery is most likely occluded?',
    question_ar:
      'مريض عمره 58 سنة يعاني من ألم شديد في الصدر يمتد للذراع الأيسر مع ارتفاع ST في الوصلات II و III و aVF. أي شريان تاجي يُرجّح انسداده؟',
    choices: [
      'Left anterior descending artery (LAD)',
      'Right coronary artery (RCA)',
      'Left circumflex artery (LCx)',
      'Left main coronary artery',
    ],
    correct: 1,
    needs_image: true,
    image_url: SAMPLE_IMAGE_SVG,
  },
  {
    id: 'q1',
    question:
      'أي من الأدوية التالية يُعدّ خط العلاج الأول لتقليل معدل الوفيات في مرضى فشل القلب المزمن مع انخفاض الكسر القذفي (HFrEF)؟',
    choices: [
      'Digoxin',
      'ACE inhibitors (مثل Enalapril)',
      'Diltiazem',
      'Furosemide وحده فقط',
    ],
    correct: 1,
    needs_image: false,
    image_url: null,
  },
  {
    id: 'q2',
    question:
      'Calculate the Mean Arterial Pressure (MAP) for a patient with blood pressure 120/60 mmHg using $\\text{MAP} = \\text{DBP} + \\frac{1}{3}(\\text{SBP} - \\text{DBP})$:',
    choices: ['70 mmHg', '80 mmHg', '90 mmHg', '100 mmHg'],
    correct: 1,
    needs_image: false,
    image_url: null,
  },
  {
    id: 'q3',
    question:
      'Which heart sound is best heard at the apex in the left lateral decubitus position and indicates rapid ventricular filling in heart failure?',
    choices: ['S1 split', 'S2 physiological split', 'S3 gallop', 'S4 gallop'],
    correct: 2,
    needs_image: false,
    image_url: null,
  },
  {
    id: 'q4',
    question:
      'ما هو العرض الأكثر تميزاً لتضيق الصمام الأورطي الشديد (Severe Aortic Stenosis) عند فحص الصدر بالسماعة؟',
    choices: [
      'لغط انقباضي خشن يمتد للشريان السباتي (Crescendo-decrescendo)',
      'لغط انبساطي مبكر عند الحافة اليسرى للقص',
      'صوت نقرة انفتاح (Opening snap) يتبعه لغط منخفض',
      'لغط مستمر يشبه صوت الآلات (Machinery murmur)',
    ],
    correct: 0,
    needs_image: false,
    image_url: null,
  },
  {
    id: 'q5',
    question:
      'A patient taking warfarin starts erythromycin and develops epistaxis with INR = 7.2. What is the underlying pharmacological mechanism?',
    choices: [
      'CYP450 enzyme induction',
      'CYP450 enzyme inhibition',
      'Increased renal clearance',
      'Vitamin K receptor antagonism',
    ],
    correct: 1,
    needs_image: false,
    image_url: null,
  },
]

export const DEMO_QUESTIONS_ANATOMY = [
  {
    id: 'a0',
    question:
      'أي عصب يمر عبر النفق الرسغي (Carpal Tunnel) ويُصاب بالانضغاط مسبباً تنميلاً في الإبهام والسبابة والوسطى؟',
    choices: [
      'العصب الزندي (Ulnar nerve)',
      'العصب الناصف (Median nerve)',
      'العصب الكعبري (Radial nerve)',
      'العصب الإبطي (Axillary nerve)',
    ],
    correct: 1,
    needs_image: false,
    image_url: null,
  },
  {
    id: 'a1',
    question: 'Which cranial nerve exits the skull through the stylomastoid foramen?',
    choices: ['Trigeminal nerve (CN V)', 'Facial nerve (CN VII)', 'Glossopharyngeal (CN IX)', 'Hypoglossal (CN XII)'],
    correct: 1,
    needs_image: false,
    image_url: null,
  },
  {
    id: 'a2',
    question: 'The blood supply to the head of the femur in adults primarily comes from which artery?',
    choices: [
      'Medial femoral circumflex artery',
      'Obturator artery alone',
      'Inferior gluteal artery',
      'Popliteal artery',
    ],
    correct: 0,
    needs_image: false,
    image_url: null,
  },
  {
    id: 'a3',
    question: 'أي عضلة مسؤولة عن بدء تبعيد الذراع (First 15° of abduction) عند مفصل الكتف؟',
    choices: ['Deltoid', 'Supraspinatus', 'Infraspinatus', 'Teres major'],
    correct: 1,
    needs_image: false,
    image_url: null,
  },
]

export const DEMO_QUESTIONS_NEURO = [
  {
    id: 'n0',
    question: 'A lesion in Broca area (inferior frontal gyrus of dominant hemisphere) classically produces:',
    choices: [
      'Fluent speech with poor comprehension',
      'Non-fluent, effortful speech with intact comprehension',
      'Inability to repeat phrases only',
      'Complete loss of both fluency and comprehension',
    ],
    correct: 1,
    needs_image: false,
    image_url: null,
  },
  {
    id: 'n1',
    question: 'أي ناقل عصبي ينقص بشكل أساسي في المادة السوداء (Substantia Nigra) لدى مرضى باركنسون؟',
    choices: ['Serotonin', 'Dopamine', 'GABA', 'Acetylcholine'],
    correct: 1,
    needs_image: false,
    image_url: null,
  },
  {
    id: 'n2',
    question: 'What is the classical triad of Normal Pressure Hydrocephalus (NPH)?',
    choices: [
      'Headache, papilledema, vomiting',
      'Gait ataxia, urinary incontinence, dementia',
      'Tremor, rigidity, bradykinesia',
      'Fever, neck stiffness, photophobia',
    ],
    correct: 1,
    needs_image: false,
    image_url: null,
  },
]

export function createInitialDecks() {
  return [
    {
      id: 'deck_cardio_62',
      host_id: 'demo_host',
      title: 'Cardiology & ECG — Block 62',
      is_global: true,
      revision: 3,
      question_count: DEMO_QUESTIONS_CARDIO.length,
      tags: ['Cardiology', 'ECG', 'Internal Medicine'],
      force_rtl: false,
      source_type: 'ai',
      source_filename: 'cardio-block-62.pdf',
      created_at: '2026-10-12T10:00:00Z',
      questions: {
        title: 'Cardiology & ECG — Block 62',
        questions: structuredClone(DEMO_QUESTIONS_CARDIO),
      },
    },
    {
      id: 'deck_anatomy_ar',
      host_id: 'demo_host',
      title: 'التشريح السريري — الأطراف العلوية',
      is_global: true,
      revision: 2,
      question_count: DEMO_QUESTIONS_ANATOMY.length,
      tags: ['Anatomy', 'عربي', 'Year 1'],
      force_rtl: true,
      source_type: 'json',
      source_filename: 'upper-limb-anatomy.json',
      created_at: '2026-10-15T14:30:00Z',
      questions: {
        title: 'التشريح السريري — الأطراف العلوية',
        questions: structuredClone(DEMO_QUESTIONS_ANATOMY),
      },
    },
    {
      id: 'deck_neuro_clinical',
      host_id: 'demo_owner',
      title: 'Neurology High-Yield Cases',
      is_global: true,
      revision: 1,
      question_count: DEMO_QUESTIONS_NEURO.length,
      tags: ['Neurology', 'Clinical', 'USMLE'],
      force_rtl: false,
      source_type: 'ai',
      source_filename: 'neuro-high-yield.pptx',
      created_at: '2026-10-20T09:15:00Z',
      questions: {
        title: 'Neurology High-Yield Cases',
        questions: structuredClone(DEMO_QUESTIONS_NEURO),
      },
    },
  ]
}

export function createInitialHistory(now) {
  return [
    {
      id: 'hist_1',
      game_id: 'ROOM62',
      kind: 'room',
      deck_title: 'Cardiology & ECG — Block 62',
      title: 'مسابقة الكارديو الأسبوعية',
      score: 10,
      max_score: 12,
      rank: 1,
      total_players: 24,
      outcome: 'win',
      played_at: new Date(now - 3600_000 * 5).toISOString(),
    },
    {
      id: 'hist_2',
      game_id: 'DUEL_DEMO_1',
      kind: 'duel',
      deck_title: 'التشريح السريري — الأطراف العلوية',
      title: 'مواجهة 1 ضد 1',
      opponent_name: 'يوسف عبد الرحمن',
      score: 8,
      opponent_score: 6,
      outcome: 'win',
      played_at: new Date(now - 86400_000).toISOString(),
    },
    {
      id: 'hist_3',
      game_id: 'DUEL_DEMO_2',
      kind: 'duel',
      deck_title: 'Neurology High-Yield Cases',
      title: 'مواجهة 1 ضد 1',
      opponent_name: 'نور الهدى خالد',
      score: 4,
      opponent_score: 6,
      outcome: 'loss',
      played_at: new Date(now - 86400_000 * 3).toISOString(),
    },
  ]
}

export function createInitialNotifications(now) {
  return [
    {
      id: 'notif_1',
      title: 'بطولة الكارديو الكبرى بدأت التسجيل',
      body: 'سجّل الآن في بطولة دفعة 62 قبل اكتمال العدد.',
      read: false,
      created_at: new Date(now - 900_000).toISOString(),
    },
    {
      id: 'notif_2',
      title: 'فزت في المواجهة ضد يوسف عبد الرحمن',
      body: 'النتيجة النهائية 8 - 6 في بنك التشريح السريري.',
      read: true,
      created_at: new Date(now - 86400_000).toISOString(),
    },
  ]
}

export function createAnalyticsOverview(days = 7) {
  return {
    days,
    generated_at: new Date().toISOString(),
    totals: {
      events: 1482,
      sessions: 128,
      visitors: 94,
      profiles: 86,
      page_views: 740,
      errors: 4,
      slow_calls: 2,
      sessions_today: 37,
    },
    routes: [
      { route: '/', views: 210, sessions: 94, errors: 0 },
      { route: '/player/dashboard', views: 164, sessions: 72, errors: 0 },
      { route: '/player/game/:roomId', views: 142, sessions: 64, errors: 1 },
      { route: '/player/decks', views: 96, sessions: 51, errors: 0 },
      { route: '/duel/game/:duelId', views: 68, sessions: 34, errors: 1 },
      { route: '/tournament/:tournamentId/live', views: 60, sessions: 41, errors: 0 },
    ],
    errors: [
      {
        name: 'api_error',
        route: '/player/join',
        api: '/v1/rooms/join',
        code: 'room_not_available',
        count: 3,
        sessions: 3,
        last_at: new Date(Date.now() - 1800_000).toISOString(),
      },
      {
        name: 'live_disconnect',
        route: '/duel/game/:duelId',
        api: '',
        code: 'channel_error',
        count: 1,
        sessions: 1,
        last_at: new Date(Date.now() - 7200_000).toISOString(),
      },
    ],
    slow: [
      {
        route: '/host/dashboard',
        api: '/v1/decks',
        p95_ms: 3420,
        count: 2,
      },
    ],
    funnel: [
      { step: 'visited', sessions: 94 },
      { step: 'login_started', sessions: 86 },
      { step: 'signed_in', sessions: 84 },
      { step: 'after_login', sessions: 82 },
      { step: 'tried_join', sessions: 69 },
      { step: 'joined', sessions: 64 },
      { step: 'in_game', sessions: 62 },
      { step: 'answered', sessions: 59 },
    ],
    event_counts: [
      { name: 'page_view', count: 740 },
      { name: 'answer_result', count: 412 },
      { name: 'session_start', count: 128 },
      { name: 'join_submit', count: 69 },
      { name: 'duel_created', count: 31 },
    ],
  }
}

export function createAnalyticsSessions(days = 1) {
  const now = Date.now()
  return {
    days,
    items: [
      {
        session_id: 'demo-session-0001',
        started_at: new Date(now - 2400_000).toISOString(),
        last_at: new Date(now - 300_000).toISOString(),
        idle_seconds: 300,
        events: 14,
        errors: 0,
        last_event: 'answer_result',
        last_route: '/player/game/:roomId',
        profile_id: 'demo_player',
        role: 'player',
        display_name: 'أحمد طارق',
        avatar_url: null,
      },
      {
        session_id: 'demo-session-0002',
        started_at: new Date(now - 5400_000).toISOString(),
        last_at: new Date(now - 1800_000).toISOString(),
        idle_seconds: 1800,
        events: 9,
        errors: 1,
        last_event: 'api_error',
        last_route: '/player/join',
        profile_id: 'demo_opponent',
        role: 'player',
        display_name: 'يوسف عبد الرحمن',
        avatar_url: null,
      },
      {
        session_id: 'demo-session-0003',
        started_at: new Date(now - 7200_000).toISOString(),
        last_at: new Date(now - 600_000).toISOString(),
        idle_seconds: 600,
        events: 22,
        errors: 0,
        last_event: 'room_created',
        last_route: '/host/dashboard',
        profile_id: 'demo_host',
        role: 'host',
        display_name: 'د. مريم الشافعي',
        avatar_url: null,
      },
    ],
  }
}
