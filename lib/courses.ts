import { t } from "./db";
import { classics } from "./books";
export function courses() {
  const open = "https://openstax.org/books/principles-finance/pages/",
    sep = "https://plato.stanford.edu/entries/";
  return [
    {
      title: t("Цена денег во времени", "Money over time"),
      genre: t("Финансы", "Finance"),
      body: t(
        "Сравните платежи по датам, проверьте прибыль по отчётности и оцените риск.",
        "Compare payments, read financial statements and understand risk.",
      ),
      lessons: [
        [
          t("Сложный процент", "Compound interest"),
          t(
            "При ежегодной капитализации доход следующего периода начисляют и на прошлый доход. Для суммы P, ставки r и n лет будущая стоимость равна P × (1 + r)ⁿ. Сравнивая два платежа, приведите их к одной дате и используйте одну валюту.",
            "Annual compounding pays interest on previous interest. Future value is P × (1 + r)ⁿ. Compare cash flows in one currency on the same date.",
          ),
          t(
            "Составьте таблицу роста 100 единиц под 10% за три года. Сравните с простым процентом.",
            "Tabulate 100 at 10% over three years. Compare simple interest.",
          ),
          t(
            "Сколько будет через два года с капитализацией?",
            "What is the compounded value after two years?",
          ),
          "121",
          open + "7-1-now-versus-later-concepts",
        ],
        [
          t("Прибыль и денежный поток", "Profit and cash flow"),
          t(
            "При учёте по начислению продажа с отсрочкой может дать выручку раньше оплаты. Проверьте дебиторскую задолженность и сопоставьте прибыль с денежным потоком от операций.",
            "Under accrual accounting a credit sale can lead to revenue before cash arrives. Compare receivables, income and cash from operations.",
          ),
          t(
            "Разберите продажу в кредит на 120 при себестоимости 70. Что меняется в балансе?",
            "Trace a credit sale for 120 with cost of goods sold of 70 through the balance sheet.",
          ),
          t("Какова валовая прибыль?", "What is gross profit?"),
          "50",
          open + "5-1-the-income-statement",
        ],
        [
          t("Потери и восстановление", "Loss and recovery"),
          t(
            "Проценты применяются к разной базе. После снижения цены со 100 до 80 прирост на 20% даёт только 96. Для оценки риска сравнивайте сценарии потерь и горизонт вложения.",
            "Percentages have different bases. A fall from 100 to 80 followed by a 20% gain gives only 96. Consider both downside and horizon.",
          ),
          t(
            "Рассчитайте восстановление после падений на 10%, 20% и 50%.",
            "Calculate recovery after 10%, 20% and 50% losses.",
          ),
          t(
            "На сколько процентов нужно вырасти с 80 до 100? Введите число.",
            "What percentage increase takes 80 to 100? Enter a number.",
          ),
          "25",
          open + "15-1-risk-and-return-to-an-individual-asset",
        ],
      ],
    },
    {
      title: t("Как разбирать аргумент", "Reading an argument"),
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
      title: t(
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
