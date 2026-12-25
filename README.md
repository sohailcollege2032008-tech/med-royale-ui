# Med Royale — UI Collaboration Workspace 🎨

واجهة مشروع **Med Royale** (مسابقات طبية تفاعلية لطلبة الطب) — نسخة مخصّصة لتطوير وتصميم الواجهة بالكامل بدون الحاجة لأي باك إند أو مفاتيح سرية.

> **Everything works out of the box:** A built-in interactive **UI Sandbox** mocks all APIs, realtime updates, user roles, live games, 1v1 duels, tournaments, and analytics right in your browser.

---

## التشغيل السريع (Quick Start)

```bash
npm install
npm run dev
```

افتح الرابط اللي هيظهرلك، وهتلاقي في الزاوية تحت على الشمال زرار **`UI SANDBOX`** تقدر منه:
- تبدّل الدور بضغطة زر (`Player` / `Host` / `Owner` / `Guest`)
- تبدّل حالة الجيم الحية (`Lobby` / `Countdown` / `Playing` / `Revealing` / `Paused` / `Finished`)
- تبدّل حالة البطولة (`Registration` / `FFA` / `Bracket` / `Break` / `Finished`)
- تنط لأي شاشة من الـ **25 صفحة** في المشروع فوراً!

---

## الاختبارات على كل الأجهزة (Desktop + Tablet + Mobile)

```bash
# 1. اختبارات الوحدة وحماية عقود الـ API
npm run test:unit

# 2. التأكد من نجاح الـ Build
npm run build

# 3. اختبارات Playwright على الكمبيوتر (1440x900) والتابلت (768x1024) والتلفون (390x844)
npm run test:ui

# تشغيل جهاز واحد فقط:
npm run test:ui:desktop
npm run test:ui:tablet
npm run test:ui:mobile

# تصوير كل الشاشات على الـ 3 أجهزة (تتحفظ في test-results/screenshots/):
npm run screenshots
```

---

## جاهز للـ AI Coding Agents

المشروع فيه ملفات إرشادات و **Agent Skills** جاهزة لأي إيجنت بتشتغل بيه (Claude Code / Cursor / Codex / Antigravity / Windsurf):
- [`AGENTS.md`](./AGENTS.md) و [`CLAUDE.md`](./CLAUDE.md)
- `.agents/skills/med-royale-design-system/SKILL.md` — الهوية البصرية والألوان والخطوط والـ Dark Mode والـ RTL
- `.agents/skills/ui-screen-explorer/SKILL.md` — خريطة كل الشاشات والملفات
- `.agents/skills/responsive-ui-qa/SKILL.md` — بروتوكول مراجعة التصميم على 3 مقاسات
- `.agents/skills/safe-ui-contribution/SKILL.md` — قواعد الحفاظ على التوافق مع الباك إند

كده مش ناقص غير ذوقك الفني وتوجيهك للإيجنت! ✨
