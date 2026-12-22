import { t } from "./db";
import { classics } from "./books";
function names(ru: string, en: string) {
  return { title: t(ru, en), titles: [ru, en] };
}
export function courses() {
  const sep = "https://plato.stanford.edu/entries/";
  return [
    {
      ...names("Как разбирать аргумент", "Reading an argument"),
      genre: t("Философия", "Philosophy"),
      body: t(
        "От античной этики к проблеме знания и личному выбору.",
        "From ancient ethics to knowledge and individual choice.",
      ),
      lessons: [
        [
          t("Вопрос Сократа", "The Socratic question"),
          t(
            "Если одно действие смелое, то что делает смелыми остальные? Чтобы исследовать определение добродетели, отделите единичный пример от общего признака.",
            "If one act is brave, what makes others brave? Separate an example of virtue from a general definition.",
          ),
          t(
            "Предложите определение справедливости. Придумайте случай, в котором оно даёт неожиданный результат.",
            "Define justice. Find a case where your definition gives an unexpected result.",
          ),
          t(
            "Как называется пример, опровергающий общее утверждение?",
            "What do we call a case refuting a universal statement?",
          ),
          t("контрпример", "counterexample"),
          sep + "plato-ethics/",
        ],
        [
          t("Условия знания", "Conditions for knowledge"),
          t(
            "Классический анализ знания требует истинности, убеждения и обоснования. Случайно угаданная истина ставит вопрос о роли оснований. Случаи Геттиера заставляют проверить даже достаточность всех трёх условий.",
            "A classical analysis asks for truth, belief and justification. A lucky guess highlights the need for reasons. Gettier cases challenge the sufficiency of all three conditions.",
          ),
          t(
            "Сравните два показания часов, одно из которых снято с остановившихся часов в момент совпадения.",
            "Compare a reliable clock with a stopped clock read at the one moment it is right.",
          ),
          t(
            "Сколько условий в классическом трёхчастном анализе?",
            "How many conditions are in the traditional tripartite analysis?",
          ),
          "3",
          sep + "epistemology/",
        ],
        [
          t("Выбор в ситуации", "Situated choice"),
          t(
            "В экзистенциализме свободу рассматривают в связи с данностью обстоятельств. Для анализа поступка различайте то, что человек уже застал, и то, как он относится к этим условиям.",
            "Existentialism considers freedom in relation to given circumstances. Distinguish what someone encounters from what they decide to do about it.",
          ),
          t(
            "Запишите два возможных решения одного героя и аргумент против каждого.",
            "List two possible choices of a character and an objection to each.",
          ),
          t(
            "Как называется данность ситуации в экзистенциальной философии?",
            "What term names the givenness of a situation?",
          ),
          t("фактичность", "facticity"),
          sep + "existentialism/",
        ],
      ],
    },
    {
      ...names(
        "Голос и перспектива в русской прозе",
        "Voice and perspective in Russian fiction",
      ),
      genre: t("Литература", "Literature"),
      body: t(
        "Проверяйте интерпретации по трём первоисточникам.",
        "Test interpretations against three primary sources.",
      ),
      lessons: [
        [
          t("Дистанция рассказчика", "Narrative distance"),
          t(
            "В начале «Белых ночей» рассказчик обращается к читателю. Это приглашение к близости. Отметьте место, где наблюдение переходит в предположение.",
            "White Nights begins by addressing the reader. Locate the shift from observation to conjecture.",
          ),
          t(
            "Сопоставьте первые два абзаца с последним и запишите, кто оценивает пережитое.",
            "Compare opening and closing paragraphs. Who evaluates the events?",
          ),
          t(
            "Сколько ночей вынесено в названия частей?",
            "How many nights appear in the chapter titles?",
          ),
          "4",
          classics[0].url,
        ],
        [
          t("Рассказ по памяти", "Remembering"),
          t(
            "«Ася» открывается воспоминанием Н. Н. Позиция героя во время события может расходиться с поздней оценкой.",
            "Asya opens with a recollection. A character’s view during the event can differ from a later assessment.",
          ),
          t(
            "Разделите страницу на две колонки и выпишите слова молодого героя и рассказчика.",
            "Separate the younger self’s words from the narrator’s perspective.",
          ),
          t(
            "Сколько лет было герою в начале воспоминания?",
            "How old was the narrator at the start of the recollection?",
          ),
          "25",
          classics[1].url,
        ],
        [
          t("Незавершённый финал", "An open ending"),
          t(
            "В «Даме с собачкой» разделите завершение рассказа и разрешение конфликта. Какие решения остаются за пределами текста?",
            "In The Lady with the Dog distinguish the end of narration from the resolution of the conflict.",
          ),
          t(
            "Обоснуйте два прочтения финала разными деталями последнего раздела.",
            "Support two readings of the ending using distinct details.",
          ),
          t(
            "В каком городе происходит знакомство героев? Ответ в именительном падеже.",
            "Where do the protagonists meet?",
          ),
          t("Ялта", "Yalta"),
          classics[3].url,
        ],
      ],
    },
  ];
}
