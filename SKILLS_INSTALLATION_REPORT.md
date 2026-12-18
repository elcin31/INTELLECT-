# INTELLECT · результаты фазы 0

Локальная среда готова к получению технического задания. В рабочей папке подготовлены инструкции, проверенные пакеты и данные проверки. Код приложения, интерфейс, база данных и развёртывание отсутствуют.

## Сводка


| Показатель | Результат |
|---|---|
| Репозитории с полученным и проверенным Git-снимком | **42** |
| Кандидаты, рассмотренные индивидуально | **68** |
| Установлены и обнаружены Codex CLI | **34** |
| Уже присутствовали из выбранных | **0** |
| Ошибки установки после повторных проверок | **0** |
| Д · дублирование | **16** |
| Н · несовместимость со средой или назначением | **9** |
| Л · неясные права | **2** |
| У · устаревший источник | **7** |
| Отклонены целиком по безопасности | **0** |
| Требуют обязательного перезапуска локального CLI | **0** |

Подсчёт относится к двум таблицам ниже. Единица учёта — конкретный кандидат из источника. Команды, зеркала внутри пакетов, обычные библиотеки и результаты поиска без отдельной оценки исключены. В исходном списке Codex было 10 других записей. Установка одного пакета с отключением хука не учитывается как отказ.

## Установленные скиллы

Статус «CLI» означает проверенные файлы и запись в skills/list с enabled=true и scope=repo. Знак «Я» обозначает запрет неявного вызова в agents/openai.yaml. Это не результат испытания всех функций. Подробные лицензии, полные SHA и условия применения приведены в [реестре](SKILLS_REGISTRY.md).

| Название | Источник | Назначение | Версия или SHA | Путь | Проверка |
|---|---|---|---|---|---|
| `frontend-design` | [anthropics/skills](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design) | Визуальная концепция | `c82f95bc9d46` | `.agents/skills/frontend-design/` | CLI |
| `impeccable` | [pbakaus/impeccable](https://github.com/pbakaus/impeccable/tree/c4e8ace6101d33025a047676096752e8d470cc74/.agents/skills/impeccable) | Типографика, композиция, адаптация, взаимодействие | `c4e8ace6101d` | `.agents/skills/impeccable/` | CLI |
| `frontend-craft` | [nattergabriel/frontend-craft](https://github.com/nattergabriel/frontend-craft/tree/c0e0cea5244ed36a8c4b7b76c27dfc4e5dc01011/skills/frontend-craft) | Композиция, читаемость, шаблоны | `c0e0cea5244e` | `.agents/skills/frontend-craft/` | CLI |
| `design-taste-frontend` | [leonxlnx/taste-skill](https://github.com/leonxlnx/taste-skill/tree/952435f63acece7d2fcb4b4d3c1786c1c43603e0/skills/taste-skill) | Визуальная критика и редизайн | `952435f63ace` | `.agents/skills/design-taste-frontend/` | CLI · Я |
| `audit-reference-originality` | [deepakkapse/DesignSkills](https://github.com/deepakkapse/DesignSkills/tree/321c769739b823de5eb94eb3a52aa1974fe783a2/agent-skills/codex/audit-reference-originality) | Оригинальность относительно референсов | `321c769739b8` | `.agents/skills/audit-reference-originality/` | CLI |
| `design-first-ui-prompting` | [deepakkapse/DesignSkills](https://github.com/deepakkapse/DesignSkills/tree/321c769739b823de5eb94eb3a52aa1974fe783a2/agent-skills/ui/design-first-ui-prompting) | Спецификация концепции | `321c769739b8` | `.agents/skills/design-first-ui-prompting/` | CLI |
| `html-to-interaction-prompts` | [deepakkapse/DesignSkills](https://github.com/deepakkapse/DesignSkills/tree/321c769739b823de5eb94eb3a52aa1974fe783a2/agent-skills/codex/html-to-interaction-prompts) | Анализ поведения HTML-референса | `321c769739b8` | `.agents/skills/html-to-interaction-prompts/` | CLI |
| `ui-ux-pro-max` | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/b8120d26abb98dd435d8fdc47f780e44475b357b/.claude/skills/ui-ux-pro-max) | UX, токены, шрифты и палитры | `b8120d26abb9` | `.agents/skills/ui-ux-pro-max/` | CLI |
| `typography` | [glebis/claude-skills](https://github.com/glebis/claude-skills/tree/6445d5845e6e15394cf9e37a9568555b0ebe9f74/typography) | Микротипографика RU и EN | `6445d5845e6e` | `.agents/skills/typography/` | CLI |
| `sitemaps` | [bbulman/information-architecture-skill](https://github.com/bbulman/information-architecture-skill/tree/58b182a27fb42f062cc905a16bef11ea5b5f03a6/skills/sitemaps) | Информационная архитектура | `58b182a27fb4` | `.agents/skills/sitemaps/` | CLI |
| `navigation` | [bbulman/information-architecture-skill](https://github.com/bbulman/information-architecture-skill/tree/58b182a27fb42f062cc905a16bef11ea5b5f03a6/skills/navigation) | Навигация, мобильное меню и клавиатура | `58b182a27fb4` | `.agents/skills/navigation/` | CLI |
| `vercel-react-best-practices` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/react-best-practices) | React и Next.js | `18e8440f8e9e` | `.agents/skills/vercel-react-best-practices/` | CLI |
| `vercel-composition-patterns` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/composition-patterns) | Композиция и API компонентов | `18e8440f8e9e` | `.agents/skills/vercel-composition-patterns/` | CLI |
| `web-design-guidelines` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/web-design-guidelines) | Проверка кода UI | `18e8440f8e9e` | `.agents/skills/web-design-guidelines/` | CLI |
| `vercel-optimize` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/vercel-optimize) | Сигналы Vercel и расходы | `18e8440f8e9e` | `.agents/skills/vercel-optimize/` | CLI · Я |
| `deploy-to-vercel` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/deploy-to-vercel) | Публикация в Vercel | `18e8440f8e9e` | `.agents/skills/deploy-to-vercel/` | CLI · Я |
| `supabase` | [supabase/agent-skills](https://github.com/supabase/agent-skills/tree/c9be0e931b7930f7d02126d04774d904c381e7d7/skills/supabase) | Auth, RLS, Storage и API | `c9be0e931b79` | `.agents/skills/supabase/` | CLI |
| `supabase-postgres-best-practices` | [supabase/agent-skills](https://github.com/supabase/agent-skills/tree/c9be0e931b7930f7d02126d04774d904c381e7d7/skills/supabase-postgres-best-practices) | Схемы, индексы, RLS и запросы | `c9be0e931b79` | `.agents/skills/supabase-postgres-best-practices/` | CLI |
| `frontend-testing-debugging` | [openai/plugins](https://github.com/openai/plugins/tree/b81fd9eb0c96f5cfa06cab4479560bdec4c52592/plugins/build-web-apps/skills/frontend-testing-debugging) | Браузерная проверка, скриншоты, отладка | `b81fd9eb0c96` | `.agents/skills/frontend-testing-debugging/` | CLI |
| `playwright-cli` | [microsoft/playwright-cli](https://github.com/microsoft/playwright-cli/tree/d959ce0253a77c2d3762a7d723991c27b42911b4/skills/playwright-cli) | Автоматизация браузера | `d959ce0253a7` | `.agents/skills/playwright-cli/` | CLI |
| `playwright-best-practices` | [currents-dev/playwright-best-practices-skill](https://github.com/currents-dev/playwright-best-practices-skill/tree/0b75b5835a87de1fdd202ba965f3bc5a27738fdf/playwright-best-practices) | Надёжные E2E, фикстуры, CI | `0b75b5835a87` | `.agents/skills/playwright-best-practices/` | CLI |
| `accessibility` | [addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills/tree/afa8da942115f2961fdbfa80807ea0b232ff6c00/skills/accessibility) | Доступность WCAG | `afa8da942115` | `.agents/skills/accessibility/` | CLI |
| `performance` | [addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills/tree/afa8da942115f2961fdbfa80807ea0b232ff6c00/skills/performance) | Бюджет загрузки и выполнения | `afa8da942115` | `.agents/skills/performance/` | CLI |
| `core-web-vitals` | [addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills/tree/afa8da942115f2961fdbfa80807ea0b232ff6c00/skills/core-web-vitals) | LCP, INP, CLS | `afa8da942115` | `.agents/skills/core-web-vitals/` | CLI |
| `best-practices` | [addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills/tree/afa8da942115f2961fdbfa80807ea0b232ff6c00/skills/best-practices) | Защита браузера и веб-платформы | `afa8da942115` | `.agents/skills/best-practices/` | CLI |
| `stride-analysis-patterns` | [wshobson/agents](https://github.com/wshobson/agents/tree/ec7a90c03fcb6a453bf79e14de611b23d04c1c53/plugins/security-scanning/skills/stride-analysis-patterns) | Модель угроз STRIDE | `ec7a90c03fcb` | `.agents/skills/stride-analysis-patterns/` | CLI |
| `pwa-skill` | [scharss/pwa-skill](https://github.com/scharss/pwa-skill/tree/2c62489a189c154839259b478322363f8a6b2614) | Установка PWA, манифест и Service Worker | `2c62489a189c` | `.agents/skills/pwa-skill/` | CLI |
| `pwa-review` | [NexFabric/pwa-review-skill](https://github.com/NexFabric/pwa-review-skill/tree/ec6b9ef9dc19cc6cc6c4d9520e4fac31fa52a794) | Проверка PWA и восстановления связи | `ec6b9ef9dc19` | `.agents/skills/pwa-review/` | CLI |
| `indexeddb` | [ScaleDockHQ/scaledock-skills](https://github.com/ScaleDockHQ/scaledock-skills/tree/c19e46b24b84991a3a1100e353a31167d9646d1f/skills/indexeddb) | Транзакции и версии IndexedDB | `c19e46b24b84` | `.agents/skills/indexeddb/` | CLI |
| `epub` | [ScaleDockHQ/scaledock-skills](https://github.com/ScaleDockHQ/scaledock-skills/tree/c19e46b24b84991a3a1100e353a31167d9646d1f/skills/epub) | EPUB Reading Systems и доступность | `c19e46b24b84` | `.agents/skills/epub/` | CLI |
| `antv-g6-graph` | [antvis/chart-visualization-skills](https://github.com/antvis/chart-visualization-skills/tree/abbec8d5e535fd2ce218c99483442c4edbd6f5eb/skills/antv-g6-graph) | Раскладка графа знаний | `abbec8d5e535` | `.agents/skills/antv-g6-graph/` | CLI · Я |
| `antv-g2-chart` | [antvis/chart-visualization-skills](https://github.com/antvis/chart-visualization-skills/tree/abbec8d5e535fd2ce218c99483442c4edbd6f5eb/skills/antv-g2-chart) | Визуализация данных | `abbec8d5e535` | `.agents/skills/antv-g2-chart/` | CLI · Я |
| `technical-documentation-skill` | [mdasif114/technical-documentation-skill](https://github.com/mdasif114/technical-documentation-skill/tree/4a47741feed94e4903f2a69bea11774794e74b11) | ADR, API, архитектурные диаграммы | `4a47741feed9` | `.agents/skills/technical-documentation-skill/` | CLI |
| `offline-first` | [Dev-Toolbelt/dev-team-agents](https://github.com/Dev-Toolbelt/dev-team-agents/tree/44a6a3ac164d320781273238c91792168e954474/skills/integrations/offline-first) | Офлайн-очередь, конфликты и повторная синхронизация | `44a6a3ac164d` | `.agents/skills/offline-first/` | CLI · Я |

## Не установлены

Обозначения причин приведены в сводке. Отказ от отдельного пакета не означает, что весь репозиторий непригоден.

| Название | Источник | Причина | Альтернатива |
|---|---|---|---|
| `interface-design` | [Dammyjay93/interface-design](https://github.com/Dammyjay93/interface-design/tree/2f9be3206855bcb2d1d0af262c8bae25cba6658d) | Д · Другая система хранения дизайн-решений и общий UI-аудит | frontend-design, DESIGN_STANDARDS.md |
| `design-deslop` | [DennisKo/design-deslop](https://github.com/DennisKo/design-deslop/tree/ef31e0311181751597ef5ec099682cee5d9e1238) | Д · Аналогичный поиск шаблонов | frontend-craft |
| `hallmark` | [Nutlope/hallmark](https://github.com/Nutlope/hallmark/tree/04977e15f3dfd6ee4b74c887dac3eb52665d6c92) | Д · Ещё один ведущий генератор и аудит | frontend-design, impeccable |
| `design-motion-principles` | [kylezantos/design-motion-principles](https://github.com/kylezantos/design-motion-principles/tree/4a9ca879f24a361f4dca4174fe2da0f67b5ddee3) | Д · Дублирование проверки движения на этапе подготовки | impeccable animate |
| `make-interfaces-feel-better` | [jakubkrehel/make-interfaces-feel-better](https://github.com/jakubkrehel/make-interfaces-feel-better/tree/10f53d8368fdb7c28c3116ce33dc337d29a3e034) | Д · Повторяет критерии полировки | impeccable polish |
| `design-audit` | [Kappaemme-git/codex-design-audit-skill](https://github.com/Kappaemme-git/codex-design-audit-skill/tree/e930352db79d377c0d47ecea4c4b520c5ae0d0ff) | Д · Ещё одна общая балльная проверка | impeccable audit |
| `design-system` | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/b8120d26abb98dd435d8fdc47f780e44475b357b) | Д · Токены уже доступны в основном пакете, слайды избыточны | ui-ux-pro-max --tokens |
| `audit-ai-design-slop` | [deepakkapse/DesignSkills](https://github.com/deepakkapse/DesignSkills/tree/321c769739b823de5eb94eb3a52aa1974fe783a2) | Д · Повторяет общую проверку шаблонов | frontend-craft |
| `frontend-app-builder` | [openai/plugins](https://github.com/openai/plugins/tree/b81fd9eb0c96f5cfa06cab4479560bdec4c52592) | Д · Самостоятельное визуальное руководство дублирует выбранное | frontend-design |
| `react-best-practices` | [openai/plugins](https://github.com/openai/plugins/tree/b81fd9eb0c96f5cfa06cab4479560bdec4c52592) | Д · Встроенная в Build Web Apps копия | vercel-react-best-practices |
| `supabase-postgres-best-practices` | [openai/plugins](https://github.com/openai/plugins/tree/b81fd9eb0c96f5cfa06cab4479560bdec4c52592) | Д · Версия 1.1.0 в Build Web Apps | 1.1.1 из Supabase |
| `web-quality-audit` | [addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills/tree/afa8da942115f2961fdbfa80807ea0b232ff6c00) | Д · Сводная проверка с SEO сверх четырёх выбранных направлений | accessibility, best-practices, performance, core-web-vitals |
| `service-workers` | [ScaleDockHQ/scaledock-skills](https://github.com/ScaleDockHQ/scaledock-skills/tree/c19e46b24b84991a3a1100e353a31167d9646d1f) | Д · Второй комплект инструкций для той же части PWA | pwa-skill и pwa-review |
| `sitemap-generate` | [dandye/information-architecture](https://github.com/dandye/information-architecture/tree/cac7d683eff66161d0ded027ce336bc2023d38fb) | Д · Повторяет картирование разделов | sitemaps |
| `threat-model-analyze` | [jusso-dev/threat-modeling-skills](https://github.com/jusso-dev/threat-modeling-skills/tree/3a77db75abd5f47bcc4481f05ffb97be57c26ce6) | Д · Многоступенчатый процесс с зависимостью от discovery и дополнительных модулей | stride-analysis-patterns |
| `offline-first-design` | [lionelsimai/claude-skills-collection](https://github.com/lionelsimai/claude-skills-collection/tree/c605eae5729892d78c0b76dfdd58d3533bb26a91) | Д · Универсальный шаблон планирования без правил синхронизации | offline-first |
| `figma-design-to-code` | [openai/plugins](https://github.com/openai/plugins/tree/b81fd9eb0c96f5cfa06cab4479560bdec4c52592) | Н · Требуется Figma MCP, действуют Figma Developer Terms, бета | При наличии доступа использовать официальный плагин Figma |
| `figma-generate-library` | [openai/plugins](https://github.com/openai/plugins/tree/b81fd9eb0c96f5cfa06cab4479560bdec4c52592) | Н · Требуется запись через use_figma, те же условия | Локальные токены ui-ux-pro-max |
| `threat-model` | [openai/plugins](https://github.com/openai/plugins/tree/b81fd9eb0c96f5cfa06cab4479560bdec4c52592) | Н · Proprietary, нужны общие ресурсы Codex Security за пределами пакета | stride-analysis-patterns |
| `propose-security-hardening` | [openai/plugins](https://github.com/openai/plugins/tree/b81fd9eb0c96f5cfa06cab4479560bdec4c52592) | Н · Proprietary, зависит от инфраструктуры и хранилища плагина | best-practices и модель угроз |
| `pdf-viewer` | [mattwoodco/skills](https://github.com/mattwoodco/skills/tree/180267883f58c5ae4253ca29b2389dad1bdece49) | Н · Фиксирует Next.js App Router без src и требует add-shadcn | После выбора стека сверить API движка и доступность |
| `viewer-lifecycle` | [mblink/document-viewer-ts](https://github.com/mblink/document-viewer-ts/tree/3f6146902944561ffdb2ef3b8f8aae1c94d624a6) | Н · Привязан к src/base.ts и инвариантам конкретной библиотеки | Документация выбранного PDF-движка |
| `epub-reader-verify` | [liyafly/epub-handbook](https://github.com/liyafly/epub-handbook/tree/deb0c8b561ffe88eb2f9b785981115b1a816b5cf) | Н · Зависит от внешней структуры handbook и проверок для Kindle | epub и тесты целевых браузеров |
| `epub` | [aliceisjustplaying/claude-skill-epub-reader](https://github.com/aliceisjustplaying/claude-skill-epub-reader/tree/03e3e4ef0431ef7effbea32d359c1da882406dc8) | Н · Извлечение текста книги в Markdown вместо разработки читалки | epub от ScaleDockHQ |
| `pdf-reader` | [vichhka-git/pdf-reader-skills](https://github.com/vichhka-git/pdf-reader-skills/tree/f5db6763abc78ef98bca2ce287d5de71edd8b9f1) | Н · Извлечение PDF и OCR для агента | Проверки рендеринга в браузере |
| `offline-first-pwa` | [mattiasgeniar/offline-first-pwa](https://github.com/mattiasgeniar/offline-first-pwa/tree/295ccd331bf58428f39d306e1e5e385b6b9eea73) | Л · Нет явной лицензии в проверенном дереве | pwa-skill и offline-first |
| `secure-system-design` | [Thanarak-q/secure-system-design](https://github.com/Thanarak-q/secure-system-design/tree/8c6d830e2c332297eb875290eb0fccf6508a3223) | Л · В README предложено добавить лицензию, в дереве её нет | stride-analysis-patterns |
| `playwright` | [openai/skills](https://github.com/openai/skills/tree/49f948faa9258a0c61caceaf225e179651397431) | У · Устаревший источник | playwright-cli от Microsoft |
| `playwright-interactive` | [openai/skills](https://github.com/openai/skills/tree/49f948faa9258a0c61caceaf225e179651397431) | У · Устаревший источник | frontend-testing-debugging |
| `screenshot` | [openai/skills](https://github.com/openai/skills/tree/49f948faa9258a0c61caceaf225e179651397431) | У · Устаревший источник, системная съёмка вне задачи | Снимки страниц через Playwright |
| `figma-implement-design` | [openai/skills](https://github.com/openai/skills/tree/49f948faa9258a0c61caceaf225e179651397431) | У · Устаревший источник | figma-design-to-code в актуальном плагине |
| `figma-create-design-system-rules` | [openai/skills](https://github.com/openai/skills/tree/49f948faa9258a0c61caceaf225e179651397431) | У · Устаревший источник | figma-generate-library или локальные токены |
| `security-best-practices` | [openai/skills](https://github.com/openai/skills/tree/49f948faa9258a0c61caceaf225e179651397431) | У · Устаревший источник | best-practices для веб-клиента, охват уже |
| `security-threat-model` | [openai/skills](https://github.com/openai/skills/tree/49f948faa9258a0c61caceaf225e179651397431) | У · Устаревший источник | Codex Security или локальный STRIDE |

## Что использовать при разработке

- **Визуальное проектирование.** Единственный основной скилл — Anthropic `frontend-design`. В нём есть работа с реальным содержанием, обоснование набора и короткая самопроверка. Встроить его в Codex удалось без адаптации. Приоритеты закреплены в [AGENTS.md](AGENTS.md).
- **Критика.** Impeccable 4.13.16 поставляется единым пакетом. Из каталога `.agents/skills/impeccable` взяты режимы Read и Operate, команды audit, critique, polish, typeset, colorize, layout, adapt, animate, справочники и инструменты. У Frontend Craft проверены design-foundations.md, slop-tells.md и craft-checklist.md. Taste даёт второе мнение по редизайну. Отдельных версий Taste в проверенной ветке не требовалось.
- **Система и структура.** UI/UX Pro Max ищет варианты локально в CSV и поддерживает экспорт токенов CSS и DTCG. Для мобильного меню и структуры выбраны navigation и sitemaps. Три пакета DesignSkills разделяют работу с концепцией, оригинальностью и взаимодействиями. Для типографики набор текста отделён от форматирования русской пунктуации.
- **PWA и чтение.** Разделены создание PWA, аудит, конфликты офлайн-записи и правила IndexedDB. Пакет epub охватывает EPUB 3.3, Reading Systems 3.3 и Accessibility 1.1. Это нормативная опора для разработки. Готового универсального скилла реализации веб-читалки EPUB или PDF среди проверенных вариантов не найдено. Выбор движков отложен до ТЗ. Предустановленный pdf не решает задачу разработки просмотрщика.
- **Инженерия.** Все пять запрошенных пакетов Vercel установлены с реальными именами. Два пакета Supabase распределяют Auth, платформу, RLS, схемы, ограничения, миграции, индексы и оптимизацию запросов. В том числе присутствуют security-rls-basics.md и security-rls-performance.md. Конкретный стек, хостинг, библиотеки графов и базы данных пока не выбраны.
- **Проверка качества.** Основной браузерный процесс взят из OpenAI Build Web Apps, автоматизация — из Microsoft, практики E2E — из Currents. Для WCAG 2.2, производительности, Core Web Vitals и базовой веб-защиты выбраны отдельные руководства Addy Osmani. Модель угроз по STRIDE дополняет их. Ни тесты продукта, ни аудит работающего приложения в эту фазу не входили.

## Как проводилась проверка

1. Исходная папка `/workspace` не являлась Git-репозиторием. Пользовательского AGENTS.md в ней не было. При первом запуске Codex CLI 0.172.0-alpha.2 развернул системный набор, включая skill-installer в `$CODEX_HOME/skills/.system/skill-installer`. До установки запрос skills/list вернул 4 пользовательских и 6 системных записей.
2. Выполнены поиск GitHub и выборочные проверки исходных пакетов из публичных Git-снимков. Сверены адреса, HEAD и структура. Для всех 42 деревьев пройден git fsck --full в пределах неглубоких клонов. Отдельный предварительный запрос к googlechrome/web-ai-demos вернул Repository not found. Он не относится к обязательным источникам и не включён в число проверенных снимков. Все обязательные репозитории доступны.
3. Проверены поля name и description, вложенные метаданные, дубли имён, ссылки на локальные ресурсы, лицензии и внешние зависимости. Статический поиск охватывал сетевые обращения, переменные окружения, работу с секретами, запуск процессов, удаление файлов, хуки и подозрительные инструкции. Для отмеченных мест оценивался контекст. Сторонние установочные сценарии не запускались. Не выполнялись входы в сервисы, публикации, изменение глобальных настроек или удаление прежних пакетов.
4. Для frontend-design использован штатный install-skill-from-github.py с --ref на конкретный SHA и промежуточным каталогом. После сравнения с Git пакет перенесён в проект. Для остальных применены функции _validate_skill и _copy_skill того же локального установщика на уже проверенных каталогах Git. Скрытые каталоги Git и служебные процессы GitHub из корневых пакетов исключены. Лицензии, уведомления и подтверждающие манифесты сохранены, если они присутствовали у источника.
5. Все установленные исходные файлы сверены побайтно с выбранными деревьями с учётом описанных исключений. Отдельно проверены JSON, синтаксис Python, символические ссылки и отсутствие указателей Git LFS вместо данных. В `.agents/SHA256SUMS` записаны 2660 файлов. Для двух ссылок «Related skills» из accessibility и best-practices не установлен необязательный web-quality-audit. В playwright-cli два пути к YAML — образцы будущего вывода. Обязательных отсутствующих локальных ресурсов в проверенных точках входа не выявлено.
6. Повторный запуск локального codex app-server с запросом skills/list, рабочим каталогом /workspace и forceReload=true вернул 44 активные записи. У 34 новых записей совпали имя и путь, scope равен repo. Ошибок загрузки и совпадающих имён нет. Результат сохранён в `.agents/codex-discovery.json`. Отдельный каталог скиллов текущего облачного чата после установки оставался пуст. Регистрация в локальном CLI подтверждена отдельно от интерфейса чата.

## Безопасность, адаптации и лицензии

- **Impeccable.** По умолчанию запускатель умеет загружать движок, а движок поддерживает сетевой каталог, обновления и телеметрию. Заранее получен [релиз Linux x64 0.1.51](https://github.com/pbakaus/impeccable/releases/download/engine-v0.1.51/impeccable-linux-x64). SHA-256 `0354725e3ddf16801514decb27d0a21d41c2451b524608065f07689cfa57c3d8` совпал с scripts/engine-checksums.txt. Файл размещён в scripts/bin/linux-x64/impeccable. Команды --version и context проверены с изолированной файловой системой, без сети и без переменных авторизации. Получены 4.13.16 и ожидаемое сообщение об отсутствии PRODUCT.md в пустой папке. Офлайн-флаги закреплены как правила запуска в AGENTS.md. Они не являются системным запретом сети.
- **Taste.** Удалён блок hooks.Stop для Claude в YAML локальной копии SKILL.md. Остальные файлы пакета сохранены. Скрипты умеют запускать браузер, удалять временные профили и обращаться за изображениями и иконками. Они не запускались. Для проекта разрешена только текстовая критика. Нельзя автоматически использовать чужие фотографии, логотипы или эффекты из пакета в коммерческом продукте.
- **Явное подключение.** Для Taste, deploy-to-vercel, vercel-optimize и обоих пакетов AntV добавлен локальный agents/openai.yaml с allow_implicit_invocation=false. У offline-first это правило было у автора. Формат ограничивает выбор скилла, права ОС он не ограничивает. Самостоятельная памятка offline-first не использует учётную запись фреймворка Dev-Toolbelt. Фреймворк не установлен.
- **Сетевые функции.** AntV предлагает внешний поиск по запросу, Supabase запрашивает публичный changelog, PWA-сценарии могут читать адреса, Vercel использует CLI и данные проекта. Внешние рабочие сценарии не запускались. Рекомендации деплоя с глобальной установкой, git add . или передачей проекта не являются разрешением на такие действия. Для Vercel Optimize потребуются Vercel CLI 53+, авторизация и привязка. CLI Vercel в PATH отсутствует.
- **Права.** Для frontend-craft отдельная лицензия не обнаружена. В README автора прямо предусмотрена установка в Codex. Локальная копия подготовлена для внутреннего ревью. До коммерческого использования его материалов и распространения необходимо уточнить права. Для Vercel источник MIT указан в README, для OpenAI Build Web Apps — в манифесте плагина. У сторонних активов и цитируемых стандартов сохраняются собственные условия.
- **Состав.** У двух пакетов DesignSkills исключены каталоги demo, у technical-documentation-skill исключён сайт автора site. Внутренние примеры и шаблоны, необходимые самим скиллам, остаются в .agents. Дополнительный экспорт книг в PDF и HTML имеет собственный scripts/book/package-lock.json. Его зависимости не устанавливались, экспорт не проверялся. Markdown, ADR и справочники доступны без него.
- Проверка исходников и хешей не доказывает абсолютную безопасность. Анализ машинного кода, полное выполнение всех ветвей, тесты удалённых сервисов и проверка прав на каждое изображение не проводились. Подтверждённой скрытой отправки секретов в проверенных путях не выявлено. Критических конфликтов загрузки нет. Противоречия визуальных рекомендаций разрешаются по правилам AGENTS.md.

## OpenAI и Anti-Slop Atlas

[openai/skills](https://github.com/openai/skills) помечен deprecated. Актуальная точка входа — [openai/plugins](https://github.com/openai/plugins). Из Build Web Apps установлен автономный frontend-testing-debugging, который допускает обычный Playwright без Browser plugin. Скриншоты страниц покрываются этим процессом и Microsoft Playwright. Отдельный новый системный screenshot в проверенном дереве не найден. Пакеты Figma и Codex Security не отделялись от обязательной инфраструктуры и условий лицензий. Локальные веб-проверки и STRIDE покрывают часть функций Codex Security.

[Anti-Slop Atlas](https://github.com/phcodesage/anti-slop-atlas) использован как каталог. SKILL.md не найден. В README подтверждены источники Interface Design, Hallmark, Design Motion Principles и Make Interfaces Feel Better. По дополнительному поиску найдены DennisKo/design-deslop, glebis/claude-skills/typography и Kappaemme-git/codex-design-audit-skill. Для трёх последних совпадение с конкретным историческим вариантом каталога не установлено. У thatjonwilliams/web-typography-skill найден web-typography-skill.md под CC BY-NC 4.0, у Alpha-Park — skill.json и Python без SKILL.md. Alejo12G проверен как подборка альтернатив. Эти источники не добавлялись как отдельные кандидаты в статистику.

## Практические проверки и повторение

- В изоляции без сети проверены поиск UI/UX Pro Max по домену typography, справка check_pwa.py и collect.py, а также преобразование кавычек, тире и многоточия в русском примере. При изолированном npm ci для typograf получен ECONNREFUSED. Архив 7.7.0 получен через доступный HTTPS, сверен по SHA-512 из lock-файла и распакован локально без lifecycle-скриптов. Ошибка устранена.
- Проверены Node.js 24.22.3, Python Playwright 1.62.0, Node Playwright 1.62.1 и Chromium 156.0.8078.79. Справка Playwright CLI открылась. В отдельном офлайн-контексте Python Playwright снят и проверен PNG пустой about:blank в памяти. Сайт не создавался. Команда playwright-cli отдельно в PATH не установлена. Доступен подрежим cli существующего Node Playwright.
- Для проверки из корня проекта доступны следующие команды. Вторая использует фактический путь данного Cloud-окружения.

```bash
sha256sum --quiet --check .agents/SHA256SUMS
node /opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/cli.js cli --help
python -B .agents/skills/ui-ux-pro-max/scripts/search.py reading --domain typography -n 1
printf '%s\n' '"Пример" - это тест...' | node .agents/skills/typography/scripts/typo.js --locale=ru
```

Для восстановления зависимости типографики после переноса без node_modules используй следующий вариант с доступом к публичному npm и сохранённым lock-файлом. Для полной копии повторная установка не нужна.

```bash
cd /workspace/.agents/skills/typography/scripts
test -d node_modules/typograf || npm ci --ignore-scripts --no-audit --no-fund
```

Для повторной проверки обнаружения запусти из /workspace следующий код. Он не отправляет модельный запрос.

```bash
python - <<'PY'
import subprocess,json,sys
p=subprocess.Popen(['codex','app-server','--stdio'],stdin=-1,stdout=-1,stderr=subprocess.DEVNULL,text=True)
def send(m,params,i=None):
 print(json.dumps(dict(method=m,params=params,**({} if i==None else dict(id=i)))),file=p.stdin,flush=True)
 if i!=None:
  for line in p.stdout:
   r=json.loads(line)
   if r.get('id')==i:
    if 'error' in r: raise ValueError(r)
    return r['result']
send('initialize',dict(clientInfo=dict(name='intellect_check',version='0.1'),capabilities=dict(experimentalApi=True)),1)
send('initialized',{})
r=send('skills/list',dict(cwds=['/workspace'],forceReload=True),2)
for d in r['data']:
 print(d['cwd'],d.get('errors'))
 for s in d['skills']: print(s['name'],s.get('enabled'),s['path'])
p.terminate()
PY
```

## Готовность и ручные действия

Для разработки после ТЗ локальный CLI готов. В этой среде для обнаружения новых скиллов хватило обновления списка. Обязательного перезапуска CLI не выявлено. В уже открытом чате перечень может отличаться. На следующем ходе проверь доступность через список клиента. Если клиент использует старый список, открой новую сессию в /workspace или перезапусти клиент. В любом случае AGENTS.md указывает точные пути для чтения с диска.

До ТЗ обязательных действий нет. Вопрос прав frontend-craft нужно решить до коммерческого использования материалов. Подключать Figma MCP или авторизовать Vercel следует только при выборе соответствующего процесса. При переносе сохрани скрытую папку .agents, включая локальные зависимости и права исполнения. Не публикуй её как часть приложения.

Подготовлены [AGENTS.md](AGENTS.md), [SKILLS_REGISTRY.md](SKILLS_REGISTRY.md), [DESIGN_STANDARDS.md](DESIGN_STANDARDS.md) и настоящий отчёт SKILLS_INSTALLATION_REPORT.md.

## Проверенные снимки GitHub

Ссылки фиксируют состояние каждого проверенного дерева. Глубина отбора различается. Для исключённых источников проверялись дерево и релевантность, для установленных пакетов дополнительно проверялись содержимое и зависимости.

| Репозиторий | Commit SHA |
|---|---|
| [addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills/commit/afa8da942115f2961fdbfa80807ea0b232ff6c00) | `afa8da942115f2961fdbfa80807ea0b232ff6c00` |
| [Alejo12G/frontend-visual-skills](https://github.com/Alejo12G/frontend-visual-skills/commit/e8c16e4d9d9d9c9eabfb1eb87eb2260450b1362d) | `e8c16e4d9d9d9c9eabfb1eb87eb2260450b1362d` |
| [aliceisjustplaying/claude-skill-epub-reader](https://github.com/aliceisjustplaying/claude-skill-epub-reader/commit/03e3e4ef0431ef7effbea32d359c1da882406dc8) | `03e3e4ef0431ef7effbea32d359c1da882406dc8` |
| [Alpha-Park/technical-documentation-writer-agent-skill](https://github.com/Alpha-Park/technical-documentation-writer-agent-skill/commit/7ef415cb64e473782b0ea1c3e51725e7c2fd183a) | `7ef415cb64e473782b0ea1c3e51725e7c2fd183a` |
| [anthropics/skills](https://github.com/anthropics/skills/commit/c82f95bc9d46711013adb11f692bcd915f559ce0) | `c82f95bc9d46711013adb11f692bcd915f559ce0` |
| [antvis/chart-visualization-skills](https://github.com/antvis/chart-visualization-skills/commit/abbec8d5e535fd2ce218c99483442c4edbd6f5eb) | `abbec8d5e535fd2ce218c99483442c4edbd6f5eb` |
| [bbulman/information-architecture-skill](https://github.com/bbulman/information-architecture-skill/commit/58b182a27fb42f062cc905a16bef11ea5b5f03a6) | `58b182a27fb42f062cc905a16bef11ea5b5f03a6` |
| [currents-dev/playwright-best-practices-skill](https://github.com/currents-dev/playwright-best-practices-skill/commit/0b75b5835a87de1fdd202ba965f3bc5a27738fdf) | `0b75b5835a87de1fdd202ba965f3bc5a27738fdf` |
| [Dammyjay93/interface-design](https://github.com/Dammyjay93/interface-design/commit/2f9be3206855bcb2d1d0af262c8bae25cba6658d) | `2f9be3206855bcb2d1d0af262c8bae25cba6658d` |
| [dandye/information-architecture](https://github.com/dandye/information-architecture/commit/cac7d683eff66161d0ded027ce336bc2023d38fb) | `cac7d683eff66161d0ded027ce336bc2023d38fb` |
| [deepakkapse/DesignSkills](https://github.com/deepakkapse/DesignSkills/commit/321c769739b823de5eb94eb3a52aa1974fe783a2) | `321c769739b823de5eb94eb3a52aa1974fe783a2` |
| [DennisKo/design-deslop](https://github.com/DennisKo/design-deslop/commit/ef31e0311181751597ef5ec099682cee5d9e1238) | `ef31e0311181751597ef5ec099682cee5d9e1238` |
| [Dev-Toolbelt/dev-team-agents](https://github.com/Dev-Toolbelt/dev-team-agents/commit/44a6a3ac164d320781273238c91792168e954474) | `44a6a3ac164d320781273238c91792168e954474` |
| [glebis/claude-skills](https://github.com/glebis/claude-skills/commit/6445d5845e6e15394cf9e37a9568555b0ebe9f74) | `6445d5845e6e15394cf9e37a9568555b0ebe9f74` |
| [jakubkrehel/make-interfaces-feel-better](https://github.com/jakubkrehel/make-interfaces-feel-better/commit/10f53d8368fdb7c28c3116ce33dc337d29a3e034) | `10f53d8368fdb7c28c3116ce33dc337d29a3e034` |
| [jusso-dev/threat-modeling-skills](https://github.com/jusso-dev/threat-modeling-skills/commit/3a77db75abd5f47bcc4481f05ffb97be57c26ce6) | `3a77db75abd5f47bcc4481f05ffb97be57c26ce6` |
| [Kappaemme-git/codex-design-audit-skill](https://github.com/Kappaemme-git/codex-design-audit-skill/commit/e930352db79d377c0d47ecea4c4b520c5ae0d0ff) | `e930352db79d377c0d47ecea4c4b520c5ae0d0ff` |
| [kylezantos/design-motion-principles](https://github.com/kylezantos/design-motion-principles/commit/4a9ca879f24a361f4dca4174fe2da0f67b5ddee3) | `4a9ca879f24a361f4dca4174fe2da0f67b5ddee3` |
| [leonxlnx/taste-skill](https://github.com/leonxlnx/taste-skill/commit/952435f63acece7d2fcb4b4d3c1786c1c43603e0) | `952435f63acece7d2fcb4b4d3c1786c1c43603e0` |
| [lionelsimai/claude-skills-collection](https://github.com/lionelsimai/claude-skills-collection/commit/c605eae5729892d78c0b76dfdd58d3533bb26a91) | `c605eae5729892d78c0b76dfdd58d3533bb26a91` |
| [liyafly/epub-handbook](https://github.com/liyafly/epub-handbook/commit/deb0c8b561ffe88eb2f9b785981115b1a816b5cf) | `deb0c8b561ffe88eb2f9b785981115b1a816b5cf` |
| [mattiasgeniar/offline-first-pwa](https://github.com/mattiasgeniar/offline-first-pwa/commit/295ccd331bf58428f39d306e1e5e385b6b9eea73) | `295ccd331bf58428f39d306e1e5e385b6b9eea73` |
| [mattwoodco/skills](https://github.com/mattwoodco/skills/commit/180267883f58c5ae4253ca29b2389dad1bdece49) | `180267883f58c5ae4253ca29b2389dad1bdece49` |
| [mblink/document-viewer-ts](https://github.com/mblink/document-viewer-ts/commit/3f6146902944561ffdb2ef3b8f8aae1c94d624a6) | `3f6146902944561ffdb2ef3b8f8aae1c94d624a6` |
| [mdasif114/technical-documentation-skill](https://github.com/mdasif114/technical-documentation-skill/commit/4a47741feed94e4903f2a69bea11774794e74b11) | `4a47741feed94e4903f2a69bea11774794e74b11` |
| [microsoft/playwright-cli](https://github.com/microsoft/playwright-cli/commit/d959ce0253a77c2d3762a7d723991c27b42911b4) | `d959ce0253a77c2d3762a7d723991c27b42911b4` |
| [nattergabriel/frontend-craft](https://github.com/nattergabriel/frontend-craft/commit/c0e0cea5244ed36a8c4b7b76c27dfc4e5dc01011) | `c0e0cea5244ed36a8c4b7b76c27dfc4e5dc01011` |
| [NexFabric/pwa-review-skill](https://github.com/NexFabric/pwa-review-skill/commit/ec6b9ef9dc19cc6cc6c4d9520e4fac31fa52a794) | `ec6b9ef9dc19cc6cc6c4d9520e4fac31fa52a794` |
| [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/commit/b8120d26abb98dd435d8fdc47f780e44475b357b) | `b8120d26abb98dd435d8fdc47f780e44475b357b` |
| [Nutlope/hallmark](https://github.com/Nutlope/hallmark/commit/04977e15f3dfd6ee4b74c887dac3eb52665d6c92) | `04977e15f3dfd6ee4b74c887dac3eb52665d6c92` |
| [openai/plugins](https://github.com/openai/plugins/commit/b81fd9eb0c96f5cfa06cab4479560bdec4c52592) | `b81fd9eb0c96f5cfa06cab4479560bdec4c52592` |
| [openai/skills](https://github.com/openai/skills/commit/49f948faa9258a0c61caceaf225e179651397431) | `49f948faa9258a0c61caceaf225e179651397431` |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable/commit/c4e8ace6101d33025a047676096752e8d470cc74) | `c4e8ace6101d33025a047676096752e8d470cc74` |
| [phcodesage/anti-slop-atlas](https://github.com/phcodesage/anti-slop-atlas/commit/011ef0c086f7a3e7054e3f95a26e2b6fbfe1fb18) | `011ef0c086f7a3e7054e3f95a26e2b6fbfe1fb18` |
| [ScaleDockHQ/scaledock-skills](https://github.com/ScaleDockHQ/scaledock-skills/commit/c19e46b24b84991a3a1100e353a31167d9646d1f) | `c19e46b24b84991a3a1100e353a31167d9646d1f` |
| [scharss/pwa-skill](https://github.com/scharss/pwa-skill/commit/2c62489a189c154839259b478322363f8a6b2614) | `2c62489a189c154839259b478322363f8a6b2614` |
| [supabase/agent-skills](https://github.com/supabase/agent-skills/commit/c9be0e931b7930f7d02126d04774d904c381e7d7) | `c9be0e931b7930f7d02126d04774d904c381e7d7` |
| [Thanarak-q/secure-system-design](https://github.com/Thanarak-q/secure-system-design/commit/8c6d830e2c332297eb875290eb0fccf6508a3223) | `8c6d830e2c332297eb875290eb0fccf6508a3223` |
| [thatjonwilliams/web-typography-skill](https://github.com/thatjonwilliams/web-typography-skill/commit/23f14db985dd2d2fca464e3df768a62fe77d5781) | `23f14db985dd2d2fca464e3df768a62fe77d5781` |
| [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/commit/18e8440f8e9eebe072fe1617bf19af957e942a97) | `18e8440f8e9eebe072fe1617bf19af957e942a97` |
| [vichhka-git/pdf-reader-skills](https://github.com/vichhka-git/pdf-reader-skills/commit/f5db6763abc78ef98bca2ce287d5de71edd8b9f1) | `f5db6763abc78ef98bca2ce287d5de71edd8b9f1` |
| [wshobson/agents](https://github.com/wshobson/agents/commit/ec7a90c03fcb6a453bf79e14de611b23d04c1c53) | `ec7a90c03fcb6a453bf79e14de611b23d04c1c53` |
