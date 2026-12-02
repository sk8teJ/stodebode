export type DemoQuestion = {
  topic: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
};

type DemoLecture = { title: string; content: string };

const questions: Record<string, DemoQuestion[]> = {
  "Экономика": [
    { topic: "ВВП", question: "Что измеряет валовой внутренний продукт?", options: ["Стоимость конечных товаров и услуг внутри страны за период", "Количество денег в экономике", "Только доходы государства", "Стоимость всех перепродаж"], answer: 0, explanation: "ВВП считает рыночную стоимость конечных товаров и услуг, произведённых внутри страны за определённый период." },
    { topic: "ВВП", question: "Почему номинальный ВВП может вырасти при неизменном выпуске?", options: ["Из-за роста цен", "Из-за сокращения населения", "Из-за падения зарплат", "Только из-за роста экспорта"], answer: 0, explanation: "Номинальный ВВП рассчитывается в текущих ценах. Если цены растут, показатель может увеличиться при том же объёме производства." },
    { topic: "ВВП", question: "Что делает реальный ВВП?", options: ["Учитывает изменение объёма выпуска в сопоставимых ценах", "Считает только импорт", "Показывает курс валюты", "Измеряет уровень безработицы"], answer: 0, explanation: "Реальный ВВП очищает результат от изменения цен и помогает сравнивать физический объём производства." },
    { topic: "ВВП", question: "Какая формула соответствует методу расходов?", options: ["C + I + G + NX", "M + V = P + Y", "Доходы − расходы", "Цена × налог"], answer: 0, explanation: "Метод расходов складывает потребление, инвестиции, государственные расходы и чистый экспорт." },
    { topic: "Инфляция", question: "Что такое инфляция?", options: ["Устойчивый рост общего уровня цен", "Рост выпуска одного товара", "Снижение налоговой ставки", "Изменение курса одной валюты"], answer: 0, explanation: "Инфляция относится к общему уровню цен и снижает покупательную способность денег." },
    { topic: "Чистый экспорт", question: "Чистый экспорт равен…", options: ["Экспорт минус импорт", "Экспорт плюс импорт", "Импорт минус инвестиции", "Потребление минус экспорт"], answer: 0, explanation: "Чистый экспорт показывает разницу между стоимостью экспорта и импорта." },
  ],
  "Информатика": [
    { topic: "Алгоритмы", question: "Что такое алгоритм?", options: ["Конечная последовательность шагов для решения задачи", "Любая программа без цели", "Только математическая формула", "Название языка программирования"], answer: 0, explanation: "Алгоритм задаёт конечную и понятную последовательность действий для получения результата." },
    { topic: "Типы данных", question: "Для чего нужен тип данных?", options: ["Чтобы определить допустимые значения и операции", "Чтобы ускорить интернет", "Чтобы хранить только изображения", "Чтобы удалить переменную"], answer: 0, explanation: "Тип описывает, какие значения хранит переменная и какие операции над ними допустимы." },
    { topic: "Циклы", question: "Когда применяют цикл?", options: ["Когда действие нужно повторить несколько раз", "Только при создании базы данных", "Чтобы объявить класс", "Для изменения расширения файла"], answer: 0, explanation: "Цикл позволяет повторять блок действий, пока выполняется условие или пока не закончилась последовательность." },
  ],
  "Биология": [
    { topic: "Клетка", question: "Какую функцию выполняет клеточная мембрана?", options: ["Отделяет клетку и регулирует обмен веществ", "Хранит наследственную информацию", "Синтезирует белок", "Производит свет"], answer: 0, explanation: "Мембрана отделяет клетку от окружающей среды и выборочно пропускает вещества." },
    { topic: "Органоиды", question: "Где хранится основная часть наследственной информации эукариотической клетки?", options: ["В ядре", "В рибосомах", "В клеточной стенке", "В вакуоли"], answer: 0, explanation: "У эукариот основная часть ДНК находится в ядре, хотя небольшие геномы есть и у некоторых органоидов." },
  ],
};

function findQuestions(subjectName: string, lectures: DemoLecture[]) {
  const direct = questions[subjectName];
  if (direct) return direct;
  const text = lectures.map(lecture => lecture.content).join(" ").toLowerCase();
  const pool = Object.values(questions).flat();
  return pool.filter(item => text.includes(item.topic.toLowerCase())).length ? pool.filter(item => text.includes(item.topic.toLowerCase())) : pool;
}

export function demoQuiz(subjectName: string, lectures: DemoLecture[], count: number): DemoQuestion[] {
  const pool = findQuestions(subjectName, lectures);
  return [...pool].sort(() => Math.random() - 0.5).slice(0, Math.max(3, Math.min(count, pool.length)));
}

export function demoAnswer(subjectName: string, lectures: DemoLecture[], prompt: string): string {
  const pool = findQuestions(subjectName, lectures);
  const normalized = prompt.toLowerCase();
  const match = pool.find(item => item.question.toLowerCase().split(" ").some(word => word.length > 4 && normalized.includes(word)));
  if (match) return `${match.explanation}\n\nИсточник: ${match.topic}, демонстрационный материал предмета «${subjectName}».`;
  if (normalized.includes("проще") || normalized.includes("пример")) return `Попробуйте сформулировать вопрос точнее: например, «объясни тему ${pool[0]?.topic || "лекции"} простыми словами». В демонстрационной библиотеке доступно ${pool.length} подготовленных объяснений.`;
  return `Я нашёл подготовленные объяснения по темам: ${[...new Set(pool.map(item => item.topic))].join(", ")}. Задайте вопрос с одним из этих понятий.`;
}
