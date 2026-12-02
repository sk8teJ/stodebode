type Subject = { name: string; icon: string; topics: string[] };
const subjectSeeds: [string, string, string[]][] = [
  ["Биология","◉",["Клетка","Генетика","Экосистемы"]],["Математика","∑",["Функции","Производная","Вероятность"]],["Физика","◈",["Кинематика","Энергия","Оптика"]],["Химия","⬡",["Атом","Растворы","Реакции"]],["История","⌛",["Античность","Средние века","XX век"]],["Литература","✦",["Композиция","Жанры","Анализ"]],["Информатика","⌘",["Алгоритмы","Данные","Сети"]],["География","◎",["Климат","Население","Экономика"]],["Экономика","↗",["Рынок","Финансы","Торговля"]],["Психология","✳",["Память","Эмоции","Мотивация"]]
];
const subjects: Subject[] = subjectSeeds.map(([name, icon, topics]) => ({name, icon, topics}));
const grid = document.querySelector<HTMLElement>("#subject-grid");
const dialog = document.querySelector<HTMLDialogElement>("#subject-dialog");
const title = document.querySelector<HTMLElement>("#dialog-title");
const copy = document.querySelector<HTMLElement>("#dialog-copy");
const materials = document.querySelector<HTMLElement>("#materials");
const files = document.querySelector<HTMLInputElement>("#file-input");
const activityKey = "ai-study-buddy-activity";
let activity: string[] = JSON.parse(localStorage.getItem(activityKey) || "[]") as string[];
const today = () => new Date().toLocaleDateString("sv-SE");
function record(): void { activity = [...activity, today()]; localStorage.setItem(activityKey, JSON.stringify(activity)); renderActivity(); }
function renderSubjects(): void { if (!grid) return; grid.innerHTML = subjects.map((subject,index) => `<button class="subject-card" data-subject="${index}"><span class="index">ПРЕДМЕТ ${String(index+1).padStart(2,"0")}</span><div class="subject-icon">${subject.icon}</div><h3>${subject.name}</h3><p>10 лекций · 0 тестов</p><span class="arrow">↗</span></button>`).join(""); grid.querySelectorAll<HTMLButtonElement>("[data-subject]").forEach(button => button.addEventListener("click", () => openSubject(Number(button.dataset.subject)))); }
function openSubject(index: number): void { const subject = subjects[index]; if (!subject || !dialog || !title || !copy || !materials) return; title.textContent = subject.name; copy.textContent = `Демо-план: ${subject.topics.join(", ")}. Загрузите свои лекции, чтобы использовать AI и тесты.`; materials.innerHTML = subject.topics.map((topic, i) => `<div class="material"><b>Лекция ${String(i+1).padStart(2,"0")} / ${topic}</b><small>Демо-план темы · добавьте свой материал</small></div>`).join(""); dialog.showModal(); record(); }
function renderActivity(): void { const element = document.querySelector<HTMLElement>("#activity-grid"); const total = document.querySelector<HTMLElement>("#activity-total"); if (!element || !total) return; const counts = new Map<string, number>(); activity.forEach(day => counts.set(day, (counts.get(day) || 0) + 1)); const now = new Date(); const cells: string[] = []; for (let i=90;i>=0;i--) { const date = new Date(now); date.setDate(now.getDate()-i); const key = date.toLocaleDateString("sv-SE"); const count = counts.get(key) || 0; cells.push(`<i class="activity-cell ${count>3?"l4":count>2?"l3":count>1?"l2":count?"l1":""}" title="${key}: ${count} действий"></i>`); } element.innerHTML = cells.join(""); total.textContent = `${activity.length} действий`; }
document.querySelector("#close-dialog")?.addEventListener("click", () => dialog?.close());
document.querySelector("#text-action")?.addEventListener("click", () => { if (!materials) return; const item = document.createElement("div"); item.className = "material"; item.innerHTML = "<b>Новая лекция / вставленный текст</b><small>Материал готов к обработке AI</small>"; materials.prepend(item); record(); });
files?.addEventListener("change", () => { if (!files.files || !materials) return; [...files.files].forEach(file => { const item = document.createElement("div"); item.className = "material"; item.innerHTML = `<b>${file.name}</b><small>${Math.round(file.size/1024)} КБ · файл добавлен</small>`; materials.prepend(item); record(); }); files.value = ""; });
renderSubjects(); renderActivity();
