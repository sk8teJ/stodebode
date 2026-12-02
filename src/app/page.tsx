"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BookOpen, ArrowRight, Trash2, FileText, MessageCircle, ListChecks, ChartNoAxesColumn, X } from "lucide-react";
import { starterSubjects } from "@/lib/starter-subjects";
import { parseMaterial } from "@/lib/parse-material";
import { demoAnswer, demoQuiz } from "@/lib/demo-provider";

type Lecture = { id: string; title: string; content: string; kind?: "demo" | "upload" | "text"; format?: string };
type Question = { topic: string; question: string; options: string[]; answer: number; explanation: string };
type Attempt = { id: string; date: string; score: number; total: number; weakTopics: string[] };
type Message = { role: "user" | "ai"; text: string };
type Subject = { id: string; name: string; lectures: Lecture[]; attempts: Attempt[]; messages: Message[] };
type Tab = "materials" | "chat" | "quiz" | "progress";
const STORAGE = "ai-study-buddy-v1";

function Header({ onOpen, onSection }: { onOpen: () => void; onSection?: (id: string) => void }) {
  return <header className="header shell"><Link className="logo" href="/"><span className="mark">✳</span> AI Study Buddy</Link><nav className="nav"><a href="#how" onClick={onSection ? e => {e.preventDefault();onSection("how");} : undefined}>Как это работает</a><a href="#workspace" onClick={onSection ? e => {e.preventDefault();onSection("workspace");} : undefined}>Возможности</a><button className="btn" onClick={onOpen}>Открыть пространство ↗</button></nav></header>;
}

function ActivityMap({ days }: { days: string[] }) {
  const counts = new Map<string, number>();
  days.forEach(day => counts.set(day, (counts.get(day) || 0) + 1));
  const today = new Date();
  const dates = Array.from({length: 91}, (_, i) => { const day = new Date(today); day.setDate(today.getDate() - 90 + i); return day.toLocaleDateString("sv-SE"); });
  return <div className="activity-card"><div className="activity-head"><div><span className="eyebrow">Учебный ритм</span><h2>Каждый день имеет значение.</h2></div><span className="activity-total">{days.length} действий за 13 недель</span></div><div className="activity-grid" role="img" aria-label={"Календарь активности за 13 недель: " + days.length + " учебных действий"}>{dates.map(date => <span key={date} className={"activity-cell level-" + Math.min(4, counts.get(date) || 0)} title={date + ": " + (counts.get(date) || 0) + " действий"}/>)}</div><div className="activity-legend">Меньше <i className="activity-cell level-0"/><i className="activity-cell level-1"/><i className="activity-cell level-2"/><i className="activity-cell level-3"/><i className="activity-cell level-4"/> Больше</div></div>;
}

function Landing({ onOpen }: { onOpen: () => void }) {
  return <>
    <Header onOpen={onOpen} />
    <main>
      <section className="hero shell">
        <div><div className="eyebrow">Учиться с пониманием</div><h1>От лекции<br />к <em>пониманию.</em></h1><p>Соберите материалы по предмету, задавайте вопросы и проверяйте себя. AI Study Buddy поможет увидеть пробелы и понять, что повторить дальше.</p><div className="actions"><button className="btn" onClick={onOpen}>Начать подготовку <ArrowRight size={14} style={{display:"inline",marginLeft:8}} /></button><a className="link" href="#how">Как это работает ↗</a></div></div>
        <div className="art" aria-label="Иллюстрация учебных материалов и прогресса"><div className="paper one"><small>Предмет / Биология</small><h3>Клетка и её строение</h3><div className="line"/><div className="line mid"/><div className="line short"/><span className="pill">Материал понятен ✓</span></div><div className="paper two"><small>Ваш прогресс</small><div className="score">82<span>%</span></div><div className="bars"><i/><i/><i/><i/><i/></div></div><div className="art-tag">✦ Следующая тема: клеточный цикл</div></div>
      </section>
      <section id="how" className="section shell"><div className="eyebrow">Один понятный процесс</div><h2>Меньше хаоса.<br />Больше ясности.</h2><div className="steps">
        {[["01","▤","Соберите материалы","Держите лекции каждого предмета в одном месте."],["02","✳","Спросите помощника","Разбирайте сложное с опорой на ваши конспекты."],["03","◉","Проверьте себя","Проходите тесты по темам из лекций."],["04","↗","Повторите главное","Увидьте ошибки и составьте план повторения."]].map(([n,s,t,d])=><div className="step" key={n}><div className="number">{n} / 04</div><div className="symbol">{s}</div><h3>{t}</h3><p>{d}</p></div>)}
      </div></section>
      <section id="workspace" className="feature shell"><div><div className="eyebrow">Пространство для учёбы</div><h2>Всё на своих местах.</h2><p>Отдельный контекст для каждого предмета. Материалы, вопросы, тесты и результаты связаны между собой, чтобы подготовка была последовательной.</p><button className="btn light" onClick={onOpen}>Открыть пространство ↗</button></div><div className="preview"><header>✳ AI Study Buddy <span style={{float:"right",color:"#89948b"}}>Мои предметы / Биология</span></header><h3 style={{font:"27px Georgia,serif",margin:"25px 0 15px"}}>Биология</h3><div className="preview-row">▤ &nbsp; Строение клетки <span>Лекция 01</span></div><div className="preview-row">▤ &nbsp; Клеточный цикл <span>Лекция 02</span></div><div className="preview-row">✳ &nbsp; Что стоит повторить? <span>Спросить AI</span></div><div className="preview-row">◉ &nbsp; Проверка знаний <span>Начать тест</span></div></div></section>
    </main><footer className="footer shell"><span>© AI Study Buddy</span><span>От лекции к пониманию.</span></footer>
  </>;
}

export default function Home() {
  const [opened, setOpened] = useState(false);
  const [subjects, setSubjects] = useState<Subject[]>(() => {
    if (typeof window === "undefined") return starterSubjects;
    try { const value = JSON.parse(localStorage.getItem(STORAGE) || "[]"); const saved = Array.isArray(value) ? value : []; const unique = saved.filter((item: Subject, index: number, list: Subject[]) => item && item.name && list.findIndex(candidate => candidate.name.trim().toLowerCase() === item.name.trim().toLowerCase()) === index); return [...starterSubjects.filter(demo => !unique.some((item: Subject) => item.id === demo.id)), ...unique]; } catch { return starterSubjects; }
  });
  const [activity, setActivity] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try { const value = JSON.parse(localStorage.getItem("ai-study-buddy-activity") || "[]"); return Array.isArray(value) ? value : []; } catch { return []; }
  });
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("materials");
  const [modal, setModal] = useState<"subject" | "lecture" | null>(null);
  const [name, setName] = useState("");
  const [lectureTitle, setLectureTitle] = useState("");
  const [lectureText, setLectureText] = useState("");
  const [previewLecture, setPreviewLecture] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [quiz, setQuiz] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<number,number>>({});
  const [finished, setFinished] = useState(false);
  const [count, setCount] = useState(5);
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!modal) return;
    const previous = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    dialog?.querySelector<HTMLElement>("input:not([disabled]), button")?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setModal(null);
      if (event.key !== "Tab" || !dialog) return;
      const focusable = [...dialog.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), textarea:not([disabled])')].filter(element => element.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", handleKey);
    return () => { document.removeEventListener("keydown", handleKey); previous?.focus(); };
  }, [modal]);
  useEffect(() => { try { localStorage.setItem(STORAGE, JSON.stringify(subjects)); } catch { console.error("Недостаточно места для сохранения учебных материалов в браузере."); } }, [subjects]);
  useEffect(() => { try { localStorage.setItem("ai-study-buddy-activity", JSON.stringify(activity)); } catch {} }, [activity]);
  const recordActivity = () => setActivity(days => [...days, new Date().toLocaleDateString("sv-SE")]);
  const subject = subjects.find(x => x.id === selected);
  const realLectures = subject?.lectures.filter(lecture => lecture.kind !== "demo") || [];
  const update = (id: string, fn: (subject: Subject) => Subject) => setSubjects(prev => prev.map(x => x.id === id ? fn(x) : x));
  const openSubject = (id: string) => { setSelected(id); setTab("materials"); setQuiz([]); setFinished(false); setError(""); };
  const addSubject = () => { if (!name.trim()) return; const id = crypto.randomUUID(); setSubjects(prev => [...prev, {id,name:name.trim(),lectures:[],attempts:[],messages:[]}]); recordActivity(); setName(""); setModal(null); openSubject(id); };
  const addLecture = () => { if (!subject || !lectureTitle.trim() || !lectureText.trim()) return; update(subject.id, x => ({...x, lectures:[...x.lectures,{id:crypto.randomUUID(),title:lectureTitle.trim(),content:lectureText.trim(),kind:"text"}]})); recordActivity(); setLectureTitle("");setLectureText("");setModal(null); };
  const addFiles = async (files: FileList | null) => {
    if (!subject || !files?.length) return;
    setBusy(true); setError("");
    try {
      const parsed = await Promise.all(Array.from(files).map(parseMaterial));
      update(subject.id, current => ({...current, lectures:[...current.lectures, ...parsed.map(item => ({id:crypto.randomUUID(),title:item.title,content:item.content,format:item.format,kind:"upload" as const}))]}));
      parsed.forEach(recordActivity);
      setModal(null);
    } catch (e) { setError(e instanceof Error ? e.message : "Не удалось прочитать файл."); }
    finally { setBusy(false); }
  };
  const callAi = async (mode: "chat" | "quiz") => {
    const sourceLectures = realLectures.length ? realLectures : subject?.lectures || [];
    if (!subject || !sourceLectures.length || (mode === "chat" && !question.trim())) return;
    setBusy(true); setError("");
    try {
      const sentQuestion = question.trim();
      if (mode === "chat") { update(subject.id, x => ({...x,messages:[...x.messages,{role:"user",text:sentQuestion}]})); setQuestion(""); }
      const demoMode = sourceLectures.some(lecture => lecture.kind === "demo");
      if (demoMode) {
        const data = mode === "chat" ? { text: demoAnswer(subject.name, sourceLectures, sentQuestion) } : { questions: demoQuiz(subject.name, sourceLectures, count) };
        if (mode === "chat") update(subject.id, x => ({...x,messages:[...x.messages,{role:"ai",text:data.text}]}));
        else { setQuiz(data.questions); setAnswers({}); setFinished(false); }
      } else {
        const response = await fetch("/api/ai", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode,lectures:sourceLectures.map(({title,content})=>({title,content})),question:sentQuestion,count})});
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Ошибка AI-сервиса");
        if (mode === "chat") update(subject.id, x => ({...x,messages:[...x.messages,{role:"ai",text:data.text}]}));
        else { setQuiz(data.questions); setAnswers({}); setFinished(false); }
      }
      recordActivity();
    } catch (e) { setError(e instanceof Error ? e.message : "Не удалось получить ответ."); }
    finally { setBusy(false); }
  };
  const finishQuiz = () => {
    if (!subject || Object.keys(answers).length !== quiz.length) return;
    const score = quiz.reduce((n,q,i) => n + (answers[i] === q.answer ? 1 : 0),0);
    const weakTopics = [...new Set(quiz.filter((q,i) => answers[i] !== q.answer).map(q => q.topic))];
    update(subject.id, x => ({...x,attempts:[{id:crypto.randomUUID(),date:new Date().toISOString(),score,total:quiz.length,weakTopics},...x.attempts]}));
    recordActivity();
    setFinished(true);
  };
  if (!opened) return <Landing onOpen={() => setOpened(true)} />;
  return <>
    <Header onOpen={() => {setSelected(null);setTab("materials");}} onSection={id => {setOpened(false);requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({behavior:"smooth"}));}} />
    <div className="app"><aside className="sidebar"><div className="side-label">Пространство</div><button className={"side-link "+(!selected?"active":"")} onClick={() => setSelected(null)}>▦ &nbsp; Все предметы</button><div className="side-label">Предметы</div>{subjects.map(x => <button className={"side-link "+(selected===x.id?"active":"")} key={x.id} onClick={() => openSubject(x.id)}>▤ &nbsp; {x.name}</button>)}<button className="side-link" onClick={()=>setModal("subject")}>＋ &nbsp; Новый предмет</button></aside>
    <main className="main">{!subject ? <>
      <div className="workspace-hero"><div><div className="eyebrow">Учебное пространство / 01</div><h1>Мои<br/><em>предметы.</em></h1><p className="muted">Выберите тему, чтобы продолжить подготовку. Материалы, вопросы и повторение собраны в одном месте.</p></div><div className="workspace-aside"><span className="aside-index">СТАТУС / СЕГОДНЯ</span><strong>{subjects.length}<small> предметов</small></strong><button className="btn" onClick={()=>setModal("subject")}>＋ Новый предмет</button></div></div>
      <div className="stats-strip"><div><span>Материалы</span><strong>{subjects.reduce((n,x)=>n+x.lectures.filter(l=>l.kind!=="demo").length,0)}</strong></div><div><span>Проверки</span><strong>{subjects.reduce((n,x)=>n+x.attempts.length,0)}</strong></div><div><span>Демо-библиотека</span><strong>10 × 10</strong></div><div className="stats-note">Начните с одного предмета<br/>и двигайтесь по шагам.</div></div>
      <ActivityMap days={activity}/>
      <div className="course-heading"><div><span className="eyebrow">Библиотека / 02</span><h2>Выберите<br/><em>направление.</em></h2></div><span className="muted">Демо-планы лекций можно дополнить своими материалами</span></div>
      {subjects.length ? <div className="grid">{subjects.map((x,i)=><button className="subject-card" key={x.id} onClick={()=>openSubject(x.id)}><div className="subject-icon">{["◉","∑","◈","⬡","⌛","✦","⌘","◎","↗","✳"][i%10]}</div><div className="course-index">КУРС {String(i+1).padStart(2,"0")}</div><h3>{x.name}</h3><p>{x.lectures.length} лекций · {x.attempts.length} тестов</p><span className="course-arrow">↗</span></button>)}</div> : <div className="empty"><BookOpen size={30}/><h3>Начните с одного предмета</h3><p>Добавьте дисциплину, затем лекции — и можно готовиться.</p><button className="btn" onClick={()=>setModal("subject")}>Создать предмет</button></div>}
    </> : <>
      <div className="head"><div><div className="eyebrow">Учебное пространство</div><h1>{subject.name}</h1><p className="muted">{subject.lectures.length} материалов · {subject.attempts.length} попыток тестирования</p></div>{tab==="materials" && <button className="btn" onClick={()=>setModal("lecture")}>＋ Добавить лекцию</button>}</div>
      <div className="tabs">{([["materials","Материалы"],["chat","AI-помощник"],["quiz","Тест"],["progress","Прогресс"]] as [Tab,string][]).map(([key,label])=><button key={key} className={"tab "+(tab===key?"active":"")} onClick={()=>{setTab(key);setError("");}}>{label}</button>)}</div>
{tab==="materials" && (subject.lectures.length ? <>
        <p className="notice">Демо-лекции показывают план курса. Для AI и тестов добавьте собственный текст или файл PDF, DOCX, TXT, MD, CSV.</p>
        {subject.lectures.map((x,i)=><div className="row" key={x.id}><div><strong><FileText size={15} style={{display:"inline",verticalAlign:"middle",marginRight:9}}/>{x.title}</strong><small>Лекция {String(i+1).padStart(2,"0")} · {x.kind==="demo"?"демо-план, без конспекта":(x.format||"ТЕКСТ")+" · "+x.content.length+" символов"}</small></div><div className="row-actions"><button className="icon-btn" onClick={()=>setPreviewLecture(previewLecture===x.id?null:x.id)}>{previewLecture===x.id?"Скрыть":"Открыть"}</button><button className="icon-btn" title="Удалить лекцию" aria-label={"Удалить "+x.title} onClick={()=>update(subject.id,s=>({...s,lectures:s.lectures.filter(l=>l.id!==x.id)}))}><Trash2 size={16}/></button></div>{previewLecture===x.id&&<div className="lecture-preview">{x.content}</div>}</div>)}
        <p className="muted">Файлы обрабатываются в браузере; хранится извлечённый текст, а не исходный файл.</p>
      </> : <div className="empty"><FileText size={30}/><h3>Здесь появятся лекции</h3><p>Добавьте лекцию или файл, чтобы задавать вопросы и проходить тесты.</p><button className="btn" onClick={()=>setModal("lecture")}>Добавить лекцию</button></div>)}
      {tab==="chat" && <><p className="muted">Задайте вопрос по лекции. В демо-режиме ответы подготовлены заранее и привязаны к темам материала.</p><div className="chat">{subject.messages.length ? subject.messages.map((m,i)=><div className={"bubble "+m.role} key={i}>{m.text}</div>) : <div className="muted" style={{textAlign:"center",padding:70}}><MessageCircle size={28}/><p>О чём хотите спросить?</p></div>}</div><div className="compose"><input className="chat-input" value={question} onChange={e=>setQuestion(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")callAi("chat")}} placeholder="Например: почему номинальный ВВП растёт?" aria-label="Вопрос помощнику"/><button className="btn" disabled={busy||!subject.lectures.length||!question.trim()} onClick={()=>callAi("chat")}>{busy?"Готовлю ответ…":"Спросить →"}</button></div></>}
      {tab==="quiz" && <>{!quiz.length ? <div className="empty"><ListChecks size={30}/><h3>Проверьте понимание</h3><p>В демо-режиме вопросы выбираются из подготовленного банка по теме.</p><label className="field" style={{maxWidth:220,margin:"20px auto"}}><span>Количество вопросов</span><input type="number" min={3} max={15} value={count} onChange={e=>setCount(Number(e.target.value))}/></label><button className="btn" disabled={busy||!subject.lectures.length} onClick={()=>callAi("quiz")}>{busy?"Готовлю тест…":"Создать тест"}</button></div> : <><div className="head"><p className="muted">{quiz.length} вопросов из демонстрационного банка</p><button className="btn ghost" onClick={()=>{setQuiz([]);setFinished(false);}}>Новый тест</button></div>{quiz.map((q,i)=><div className="quiz-card" key={i}><div className="eyebrow">Вопрос {i+1} / {quiz.length} · {q.topic}</div><h3>{q.question}</h3>{q.options.map((option,j)=><button key={j} disabled={finished} onClick={()=>setAnswers(a=>({...a,[i]:j}))} className={"option "+(answers[i]===j?"selected":"")}>{String.fromCharCode(65+j)}. {option}</button>)}{finished && <p className="notice">{answers[i]===q.answer?"Верно. ":"Верный ответ: "+q.options[q.answer]+". "}{q.explanation}</p>}</div>)}{finished ? <div className="quiz-card"><div className="eyebrow">Результат попытки</div><div className="big-score">{Math.round(quiz.reduce((n,q,i)=>n+(answers[i]===q.answer?1:0),0)/quiz.length*100)}%</div><p className="muted">Это результат данного теста, а не полная оценка ваших знаний.</p><h3>Что повторить</h3><p className="muted">{[...new Set(quiz.filter((q,i)=>answers[i]!==q.answer).map(q=>q.topic))].join(", ")||"Ошибок нет — попробуйте новый тест позже."}</p></div> : <button className="btn" disabled={Object.keys(answers).length!==quiz.length} onClick={finishQuiz}>Завершить тест →</button>}</>}</>}
      {tab==="progress" && <><div className="eyebrow">История обучения</div><h2 style={{fontSize:30,letterSpacing:"-.05em"}}>Ваши попытки</h2>{subject.attempts.length ? <>{subject.attempts.map(a=><div className="row" key={a.id}><div><strong>{new Date(a.date).toLocaleDateString("ru-RU")} · {a.score} из {a.total}</strong><small>{a.weakTopics.length?"Повторить: "+a.weakTopics.join(", "):"Все ответы верны"}</small></div><strong>{Math.round(a.score/a.total*100)}%</strong></div>)}<p className="notice">План повторения: начните с тем, в которых были ошибки, перечитайте соответствующие лекции и пройдите новый тест.</p></> : <div className="empty"><ChartNoAxesColumn size={30}/><h3>Прогресс начнётся с первого теста</h3><p>После проверки здесь появятся результаты и темы для повторения.</p></div>}</>}
      {error&&<div className="error" role="alert">{error}</div>}
    </>}</main></div>
    {modal&&<div className="modal-bg" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(null)}}><div ref={dialogRef} className="modal" role="dialog" aria-modal="true" aria-label={modal==="subject"?"Новый предмет":"Новая лекция"}>
      <div style={{display:"flex",justifyContent:"space-between"}}><h2>{modal==="subject"?"Новый предмет":"Добавить лекцию"}</h2><button className="icon-btn" aria-label="Закрыть" onClick={()=>setModal(null)}><X size={20}/></button></div>
      {modal==="subject"?<label className="field"><span>Название предмета</span><input autoFocus placeholder="Например, биология" value={name} onChange={e=>setName(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")addSubject()}}/></label>:<>
        <label className="upload-zone"><span>↑</span><strong>{busy?"Читаю файлы…":"Загрузить материалы"}</strong><small>PDF, DOCX, TXT, MD, CSV · до 12 МБ на файл</small><input type="file" multiple accept=".pdf,.docx,.txt,.md,.markdown,.csv" disabled={busy} onChange={e=>{void addFiles(e.target.files);e.target.value="";}}/></label>
        <div className="upload-divider">или вставьте текст</div>
        <label className="field"><span>Название лекции</span><input autoFocus placeholder="Например, строение клетки" value={lectureTitle} onChange={e=>setLectureTitle(e.target.value)}/></label>
        <label className="field"><span>Текст лекции</span><textarea placeholder="Вставьте текст конспекта или лекции" value={lectureText} onChange={e=>setLectureText(e.target.value)}/></label>
      </>}
      {error&&<div className="error" role="alert">{error}</div>}
      <div className="modal-actions"><button className="btn ghost" onClick={()=>setModal(null)}>Отмена</button><button className="btn" disabled={modal==="subject"?!name.trim():!lectureTitle.trim()||!lectureText.trim()} onClick={modal==="subject"?addSubject:addLecture}>Сохранить</button></div>
    </div></div>}
  </>;
}
