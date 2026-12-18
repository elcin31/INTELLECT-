# INTELLECT · реестр Agent Skills

Всего 34 проектных скилла из 21 репозитория. Пути заданы от `/workspace`. Ссылка ведёт в каталог исходного пакета на зафиксированном коммите. Прочерк означает отсутствие отдельной версии скилла, тогда точная версия определяется по SHA. Приоритеты 1–3 зарезервированы под ТЗ, безопасность с доступностью и стандарты проекта. Правила применения описаны в [AGENTS.md](AGENTS.md).

¹ Для frontend-craft в README приведена инструкция установки в Codex. Отдельная лицензия в дереве не найдена. Копия предназначена для внутренней проверки. Права на распространение, включение текстов в продукт и иное коммерческое использование не подтверждены. До такого использования уточнить условия у автора.

Названия соответствуют полю name. Лицензия относится к скиллу. У вложенных материалов могут быть собственные условия. Локальные изменения и ограничения перечислены в [отчёте](SKILLS_INSTALLATION_REPORT.md).

## Основные

| Имя | Назначение | GitHub | Commit SHA | Версия | Лицензия | Путь | Приоритет | Когда применять |
|---|---|---|---|---|---|---|---|---|
| `frontend-design` | Визуальная концепция | [anthropics/skills](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design) | `c82f95bc9d46711013adb11f692bcd915f559ce0` | — | Apache-2.0 | `.agents/skills/frontend-design/` | 4 | Новые поверхности и существенный редизайн |
| `vercel-composition-patterns` | Композиция и API компонентов | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/composition-patterns) | `18e8440f8e9eebe072fe1617bf19af957e942a97` | 1.0.0 | MIT | `.agents/skills/vercel-composition-patterns/` | 6 | Если выбран React, архитектура компонентов |
| `supabase` | Auth, RLS, Storage и API | [supabase/agent-skills](https://github.com/supabase/agent-skills/tree/c9be0e931b7930f7d02126d04774d904c381e7d7/skills/supabase) | `c9be0e931b7930f7d02126d04774d904c381e7d7` | 0.1.2 | MIT | `.agents/skills/supabase/` | 6 | Если выбрана платформа Supabase |
| `supabase-postgres-best-practices` | Схемы, индексы, RLS и запросы | [supabase/agent-skills](https://github.com/supabase/agent-skills/tree/c9be0e931b7930f7d02126d04774d904c381e7d7/skills/supabase-postgres-best-practices) | `c9be0e931b7930f7d02126d04774d904c381e7d7` | 1.1.1 | MIT | `.agents/skills/supabase-postgres-best-practices/` | 6 | Проектирование или проверка PostgreSQL |
| `pwa-skill` | Установка PWA, манифест и Service Worker | [scharss/pwa-skill](https://github.com/scharss/pwa-skill/tree/2c62489a189c154839259b478322363f8a6b2614) | `2c62489a189c154839259b478322363f8a6b2614` | 1.0.0 | Apache-2.0 | `.agents/skills/pwa-skill/` | 6 | Жизненный цикл приложения и офлайн-режим |
| `indexeddb` | Транзакции и версии IndexedDB | [ScaleDockHQ/scaledock-skills](https://github.com/ScaleDockHQ/scaledock-skills/tree/c19e46b24b84991a3a1100e353a31167d9646d1f/skills/indexeddb) | `c19e46b24b84991a3a1100e353a31167d9646d1f` | 1.0.0 | MIT | `.agents/skills/indexeddb/` | 6 | Локальные данные, миграции и синхронизация |
| `offline-first` | Офлайн-очередь, конфликты и повторная синхронизация | [Dev-Toolbelt/dev-team-agents](https://github.com/Dev-Toolbelt/dev-team-agents/tree/44a6a3ac164d320781273238c91792168e954474/skills/integrations/offline-first) | `44a6a3ac164d320781273238c91792168e954474` | — | MIT | `.agents/skills/offline-first/` | 6 | Явно подключать при изменении локальной записи и синхронизации |

## Вспомогательные

| Имя | Назначение | GitHub | Commit SHA | Версия | Лицензия | Путь | Приоритет | Когда применять |
|---|---|---|---|---|---|---|---|---|
| `design-first-ui-prompting` | Спецификация концепции | [deepakkapse/DesignSkills](https://github.com/deepakkapse/DesignSkills/tree/321c769739b823de5eb94eb3a52aa1974fe783a2/agent-skills/ui/design-first-ui-prompting) | `321c769739b823de5eb94eb3a52aa1974fe783a2` | — | MIT | `.agents/skills/design-first-ui-prompting/` | 7 | Сравнение вариантов по одному брифу |
| `html-to-interaction-prompts` | Анализ поведения HTML-референса | [deepakkapse/DesignSkills](https://github.com/deepakkapse/DesignSkills/tree/321c769739b823de5eb94eb3a52aa1974fe783a2/agent-skills/codex/html-to-interaction-prompts) | `321c769739b823de5eb94eb3a52aa1974fe783a2` | — | MIT | `.agents/skills/html-to-interaction-prompts/` | 7 | Только предоставленный безопасный материал |
| `ui-ux-pro-max` | UX, токены, шрифты и палитры | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/b8120d26abb98dd435d8fdc47f780e44475b357b/.claude/skills/ui-ux-pro-max) | `b8120d26abb98dd435d8fdc47f780e44475b357b` | — | MIT | `.agents/skills/ui-ux-pro-max/` | 7 | Поиск вариантов, проверка мобильного UX |
| `typography` | Микротипографика RU и EN | [glebis/claude-skills](https://github.com/glebis/claude-skills/tree/6445d5845e6e15394cf9e37a9568555b0ebe9f74/typography) | `6445d5845e6e15394cf9e37a9568555b0ebe9f74` | — | MIT | `.agents/skills/typography/` | 7 | Редакторский текст интерфейса с просмотром изменений |
| `sitemaps` | Информационная архитектура | [bbulman/information-architecture-skill](https://github.com/bbulman/information-architecture-skill/tree/58b182a27fb42f062cc905a16bef11ea5b5f03a6/skills/sitemaps) | `58b182a27fb42f062cc905a16bef11ea5b5f03a6` | — | MIT | `.agents/skills/sitemaps/` | 6 | Изменение структуры разделов |
| `navigation` | Навигация, мобильное меню и клавиатура | [bbulman/information-architecture-skill](https://github.com/bbulman/information-architecture-skill/tree/58b182a27fb42f062cc905a16bef11ea5b5f03a6/skills/navigation) | `58b182a27fb42f062cc905a16bef11ea5b5f03a6` | — | MIT | `.agents/skills/navigation/` | 6 | Изменение маршрутов пользователя |
| `deploy-to-vercel` | Публикация в Vercel | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/deploy-to-vercel) | `18e8440f8e9eebe072fe1617bf19af957e942a97` | 4.0.0 | MIT | `.agents/skills/deploy-to-vercel/` | 6 | Только при явном поручении на деплой |
| `epub` | EPUB Reading Systems и доступность | [ScaleDockHQ/scaledock-skills](https://github.com/ScaleDockHQ/scaledock-skills/tree/c19e46b24b84991a3a1100e353a31167d9646d1f/skills/epub) | `c19e46b24b84991a3a1100e353a31167d9646d1f` | 1.0.0 | MIT | `.agents/skills/epub/` | 6 | Импорт и отображение EPUB |
| `antv-g6-graph` | Раскладка графа знаний | [antvis/chart-visualization-skills](https://github.com/antvis/chart-visualization-skills/tree/abbec8d5e535fd2ce218c99483442c4edbd6f5eb/skills/antv-g6-graph) | `abbec8d5e535fd2ce218c99483442c4edbd6f5eb` | — | MIT | `.agents/skills/antv-g6-graph/` | 7 | При оценке или выборе G6, локальные примеры |
| `antv-g2-chart` | Визуализация данных | [antvis/chart-visualization-skills](https://github.com/antvis/chart-visualization-skills/tree/abbec8d5e535fd2ce218c99483442c4edbd6f5eb/skills/antv-g2-chart) | `abbec8d5e535fd2ce218c99483442c4edbd6f5eb` | — | MIT | `.agents/skills/antv-g2-chart/` | 7 | При оценке или выборе G2, локальные примеры |
| `technical-documentation-skill` | ADR, API, архитектурные диаграммы | [mdasif114/technical-documentation-skill](https://github.com/mdasif114/technical-documentation-skill/tree/4a47741feed94e4903f2a69bea11774794e74b11) | `4a47741feed94e4903f2a69bea11774794e74b11` | — | MIT | `.agents/skills/technical-documentation-skill/` | 6 | Фиксация инженерных решений и контрактов |

## Аудит

| Имя | Назначение | GitHub | Commit SHA | Версия | Лицензия | Путь | Приоритет | Когда применять |
|---|---|---|---|---|---|---|---|---|
| `impeccable` | Типографика, композиция, адаптация, взаимодействие | [pbakaus/impeccable](https://github.com/pbakaus/impeccable/tree/c4e8ace6101d33025a047676096752e8d470cc74/.agents/skills/impeccable) | `c4e8ace6101d33025a047676096752e8d470cc74` | 4.13.16 | Apache-2.0 | `.agents/skills/impeccable/` | 5 | Перед сдачей UI и при точечной полировке |
| `frontend-craft` | Композиция, читаемость, шаблоны | [nattergabriel/frontend-craft](https://github.com/nattergabriel/frontend-craft/tree/c0e0cea5244ed36a8c4b7b76c27dfc4e5dc01011/skills/frontend-craft) | `c0e0cea5244ed36a8c4b7b76c27dfc4e5dc01011` | — | Не указана¹ | `.agents/skills/frontend-craft/` | 5 | Каждая проверка UI, включая клавиатуру |
| `design-taste-frontend` | Визуальная критика и редизайн | [leonxlnx/taste-skill](https://github.com/leonxlnx/taste-skill/tree/952435f63acece7d2fcb4b4d3c1786c1c43603e0/skills/taste-skill) | `952435f63acece7d2fcb4b4d3c1786c1c43603e0` | 2.5.1 | MIT | `.agents/skills/design-taste-frontend/` | 5 | Риск шаблонного решения, только ручная оценка |
| `audit-reference-originality` | Оригинальность относительно референсов | [deepakkapse/DesignSkills](https://github.com/deepakkapse/DesignSkills/tree/321c769739b823de5eb94eb3a52aa1974fe783a2/agent-skills/codex/audit-reference-originality) | `321c769739b823de5eb94eb3a52aa1974fe783a2` | — | MIT | `.agents/skills/audit-reference-originality/` | 5 | При наличии исходных образцов |
| `web-design-guidelines` | Проверка кода UI | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/web-design-guidelines) | `18e8440f8e9eebe072fe1617bf19af957e942a97` | 1.1.0 | MIT | `.agents/skills/web-design-guidelines/` | 5 | Ревью веб-интерфейса по локальной копии |
| `accessibility` | Доступность WCAG | [addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills/tree/afa8da942115f2961fdbfa80807ea0b232ff6c00/skills/accessibility) | `afa8da942115f2961fdbfa80807ea0b232ff6c00` | 2.0 | MIT | `.agents/skills/accessibility/` | 2 | Любое изменение пользовательского сценария |
| `pwa-review` | Проверка PWA и восстановления связи | [NexFabric/pwa-review-skill](https://github.com/NexFabric/pwa-review-skill/tree/ec6b9ef9dc19cc6cc6c4d9520e4fac31fa52a794) | `ec6b9ef9dc19cc6cc6c4d9520e4fac31fa52a794` | 6.2.1 | MIT | `.agents/skills/pwa-review/` | 6 | Перед выпуском и при изменениях кеша |

## Тестирование

| Имя | Назначение | GitHub | Commit SHA | Версия | Лицензия | Путь | Приоритет | Когда применять |
|---|---|---|---|---|---|---|---|---|
| `frontend-testing-debugging` | Браузерная проверка, скриншоты, отладка | [openai/plugins](https://github.com/openai/plugins/tree/b81fd9eb0c96f5cfa06cab4479560bdec4c52592/plugins/build-web-apps/skills/frontend-testing-debugging) | `b81fd9eb0c96f5cfa06cab4479560bdec4c52592` | — | MIT | `.agents/skills/frontend-testing-debugging/` | 6 | Любые изменения видимого поведения |
| `playwright-cli` | Автоматизация браузера | [microsoft/playwright-cli](https://github.com/microsoft/playwright-cli/tree/d959ce0253a77c2d3762a7d723991c27b42911b4/skills/playwright-cli) | `d959ce0253a77c2d3762a7d723991c27b42911b4` | — | Apache-2.0 | `.agents/skills/playwright-cli/` | 6 | Интерактивная проверка сценариев и снимки |
| `playwright-best-practices` | Надёжные E2E, фикстуры, CI | [currents-dev/playwright-best-practices-skill](https://github.com/currents-dev/playwright-best-practices-skill/tree/0b75b5835a87de1fdd202ba965f3bc5a27738fdf/playwright-best-practices) | `0b75b5835a87de1fdd202ba965f3bc5a27738fdf` | 1.2 | MIT | `.agents/skills/playwright-best-practices/` | 6 | При написании и исправлении тестов Playwright |

## Безопасность

| Имя | Назначение | GitHub | Commit SHA | Версия | Лицензия | Путь | Приоритет | Когда применять |
|---|---|---|---|---|---|---|---|---|
| `best-practices` | Защита браузера и веб-платформы | [addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills/tree/afa8da942115f2961fdbfa80807ea0b232ff6c00/skills/best-practices) | `afa8da942115f2961fdbfa80807ea0b232ff6c00` | 2.0 | MIT | `.agents/skills/best-practices/` | 2 | Зависимости, заголовки, доверие к контенту |
| `stride-analysis-patterns` | Модель угроз STRIDE | [wshobson/agents](https://github.com/wshobson/agents/tree/ec7a90c03fcb6a453bf79e14de611b23d04c1c53/plugins/security-scanning/skills/stride-analysis-patterns) | `ec7a90c03fcb6a453bf79e14de611b23d04c1c53` | — | MIT | `.agents/skills/stride-analysis-patterns/` | 2 | Перед изменениями границ доверия и потоков данных |

## Производительность

| Имя | Назначение | GitHub | Commit SHA | Версия | Лицензия | Путь | Приоритет | Когда применять |
|---|---|---|---|---|---|---|---|---|
| `vercel-react-best-practices` | React и Next.js | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/react-best-practices) | `18e8440f8e9eebe072fe1617bf19af957e942a97` | 1.0.0 | MIT | `.agents/skills/vercel-react-best-practices/` | 6 | Если выбран React, рендеринг и загрузка данных |
| `vercel-optimize` | Сигналы Vercel и расходы | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/vercel-optimize) | `18e8440f8e9eebe072fe1617bf19af957e942a97` | 1.2.0 | MIT | `.agents/skills/vercel-optimize/` | 6 | Только для разрешённого подключённого проекта |
| `performance` | Бюджет загрузки и выполнения | [addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills/tree/afa8da942115f2961fdbfa80807ea0b232ff6c00/skills/performance) | `afa8da942115f2961fdbfa80807ea0b232ff6c00` | 2.0 | MIT | `.agents/skills/performance/` | 6 | Тяжёлые ресурсы, рендеринг, сеть |
| `core-web-vitals` | LCP, INP, CLS | [addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills/tree/afa8da942115f2961fdbfa80807ea0b232ff6c00/skills/core-web-vitals) | `afa8da942115f2961fdbfa80807ea0b232ff6c00` | 2.0 | MIT | `.agents/skills/core-web-vitals/` | 6 | Измерения и регрессии страниц |
