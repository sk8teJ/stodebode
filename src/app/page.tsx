"use client";

import { useEffect, useState } from "react";
import { BookOpen, ArrowRight, Trash2, FileText, MessageCircle, ListChecks, ChartNoAxesColumn, X } from "lucide-react";

type Lecture = { id: string; title: string; content: string };
type Question = { topic: string; question: string; options: string[]; answer: number; explanation: string };
type Attempt = { id: string; date: string; score: number; total: number; weakTopics: string[] };
type Message = { role: "user" | "ai"; text: string };
type Subject = { id: string; name: string; lectures: Lecture[]; attempts: Attempt[]; messages: Message[] };
type Tab = "materials" | "chat" | "quiz" | "progress";
const STORAGE = "ai-study-buddy-v1";

function Header({ onOpen }: { onOpen: () => void }) {
  return <header className="header shell"><a className="logo" href="/"><span className="mark">✳</span> AI Study Buddy</a><nav className="nav"><a href="#how">Как это работает</a><a href="#workspace">Возможности</a><button className="btn" onClick={onOpen}>Открыть пространство ↗</button></nav></header>;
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
  const [loaded, setLoaded] = useState(false);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("materials");
  const [modal, setModal] = useState<"subject" | "lecture" | null>(null);
  const [name, setName] = useState("");
  const [lectureTitle, setLectureTitle] = useState("");
  const [lectureText, setLectureText] = useState("");
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [quiz, setQuiz] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<number,number>>({});
  const [finished, setFinished] = useState(false);
  const [count, setCount] = useState(5);
  useEffect(() => { try { const raw = localStorage.getItem(STORAGE); if (raw) { const value = JSON.parse(raw); if (Array.isArray(value)) setSubjects(value); } } catch {} setLoaded(true); }, []);
  useEffect(() => { if (loaded) localStorage.setItem(STORAGE, JSON.stringify(subjects)); }, [subjects, loaded]);
  const subject = subjects.find(x => x.id === selected);
  const update = (id: string, fn: (subject: Subject) => Subject) => setSubjects(prev => prev.map(x => x.id === id ? fn(x) : x));
  const openSubject = (id: string) => { setSelected(id); setTab("materials"); setQuiz([]); setFinished(false); setError(""); };
  const addSubject = () => { if (!name.trim()) return; const id = crypto.randomUUID(); setSubjects(prev => [...prev, {id,name:name.trim(),lectures:[],attempts:[],messages:[]}]); setName(""); setModal(null); openSubject(id); };
  const addLecture = () => { if (!subject || !lectureTitle.trim() || !lectureText.trim()) return; update(subject.id, x => ({...x, lectures:[...x.lectures,{id:crypto.randomUUID(),title:lectureTitle.trim(),content:lectureText.trim()}]})); setLectureTitle("");setLectureText("");setModal(null); };
  const callAi = async (mode: "chat" | "quiz") => {
    if (!subject || !subject.lectures.length || (mode === "chat" && !question.trim())) return;
    setBusy(true); setError("");
    try {
      const sentQuestion = question.trim();
      if (mode === "chat") { update(subject.id, x => ({...x,messages:[...x.messages,{role:"user",text:sentQuestion}]})); setQuestion(""); }
      const response = await fetch("/api/ai", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode,lectures:subject.lectures.map(({title,content})=>({title,content})),question:sentQuestion,count})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Ошибка AI-сервиса");
      if (mode === "chat") update(subject.id, x => ({...x,messages:[...x.messages,{role:"ai",text:data.text}]}));
      else { setQuiz(data.questions); setAnswers({}); setFinished(false); }
    } catch (e) { setError(e instanceof Error ? e.message : "Не удалось получить ответ."); }
    finally { setBusy(false); }
  };
  const finishQuiz = () => {
    if (!subject || Object.keys(answers).length !== quiz.length) return;
    const score = quiz.reduce((n,q,i) => n + (answers[i] === q.answer ? 1 : 0),0);
    const weakTopics = [...new Set(quiz.filter((q,i) => answers[i] !== q.answer).map(q => q.topic))];
    update(subject.id, x => ({...x,attempts:[{id:crypto.randomUUID(),date:new Date().toISOString(),score,total:quiz.length,weakTopics},...x.attempts]}));
    setFinished(true);
  };
  if (!opened) return <Landing onOpen={() => setOpened(true)} />;
  return <>
    <Header onOpen={() => {setSelected(null);setTab("materials");}} />
    <div className="app"><aside className="sidebar"><div className="side-label">Пространство</div><button className={"side-link "+(!selected?"active":"")} onClick={() => setSelected(null)}>▦ &nbsp; Все предметы</button><div className="side-label">Предметы</div>{subjects.map(x => <button className={"side-link "+(selected===x.id?"active":"")} key={x.id} onClick={() => openSubject(x.id)}>▤ &nbsp; {x.name}</button>)}<button className="side-link" onClick={()=>setModal("subject")}>＋ &nbsp; Новый предмет</button></aside>
    <main className="main">{!subject ? <>
      <div className="head"><div><div className="eyebrow">Ваше учебное пространство</div><h1>Мои предметы</h1><p className="muted">Организуйте подготовку по дисциплинам.</p></div><button className="btn" onClick={()=>setModal("subject")}>＋ Новый предмет</button></div>
      {subjects.length ? <div className="grid">{subjects.map(x=><button className="subject-card" key={x.id} onClick={()=>openSubject(x.id)}><div className="subject-icon">▤</div><h3>{x.name}</h3><p>{x.lectures.length} материалов · {x.attempts.length} тестов</p></button>)}</div> : <div className="empty"><BookOpen size={30}/><h3>Начните с одного предмета</h3><p>Добавьте дисциплину, затем лекции — и можно готовиться.</p><button className="btn" onClick={()=>setModal("subject")}>Создать предмет</button></div>}
    </> : <>
      <div className="head"><div><div className="eyebrow">Учебное пространство</div><h1>{subject.name}</h1><p className="muted">{subject.lectures.length} материалов · {subject.attempts.length} попыток тестирования</p></div>{tab==="materials" && <button className="btn" onClick={()=>setModal("lecture")}>＋ Добавить лекцию</button>}</div>
      <div className="tabs">{([["materials","Материалы"],["chat","AI-помощник"],["quiz","Тест"],["progress","Прогресс"]] as [Tab,string][]).map(([key,label])=><button key={key} className={"tab "+(tab===key?"active":"")} onClick={()=>{setTab(key);setError("");}}>{label}</button>)}</div>
      {tab==="materials" && (subject.lectures.length ? <>{subject.lectures.map((x,i)=><div className="row" key={x.id}><div><strong><FileText size={15} style={{display:"inline",verticalAlign:"middle",marginRight:9}}/>{x.title}</strong><small>Лекция {String(i+1).padStart(2,"0")} · {x.content.length} символов</small></div><button className="icon-btn" title="Удалить лекцию" aria-label={"Удалить "+x.title} onClick={()=>update(subject.id,s=>({...s,lectures:s.lectures.filter(l=>l.id!==x.id)}))}><Trash2 size={16}/></button></div>)}<p className="notice">Материалы сохранены в этом браузере. Для другого устройства пока понадобится добавить их снова.</p></> : <div className="empty"><FileText size={30}/><h3>Здесь появятся лекции</h3><p>Добавьте текст первой лекции, чтобы задавать вопросы и проходить тесты.</p><button className="btn" onClick={()=>setModal("lecture")}>Добавить лекцию</button></div>)}
      {tab==="chat" && <><p className="muted">Задайте вопрос по материалам предмета. Ответ будет опираться на добавленные лекции.</p><div className="chat">{subject.messages.length ? subject.messages.map((m,i)=><div className={"bubble "+m.role} key={i}>{m.text}</div>) : <div className="muted" style={{textAlign:"center",padding:70}}><MessageCircle size={28}/><p>О чём хотите спросить?</p></div>}</div><div className="compose"><input className="chat-input" value={question} onChange={e=>setQuestion(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")callAi("chat")}} placeholder="Например: объясни тему простыми словами" aria-label="Вопрос помощнику"/><button className="btn" disabled={busy||!subject.lectures.length||!question.trim()} onClick={()=>callAi("chat")}>{busy?"Думаю…":"Спросить →"}</button></div>{!subject.lectures.length&&<p className="notice">Для вопросов сначала добавьте хотя бы одну лекцию.</p>}</>}
      {tab==="quiz" && <>{!quiz.length ? <div className="empty"><ListChecks size={30}/><h3>Проверьте понимание</h3><p>AI составит вопросы по добавленным лекциям.</p><label className="field" style={{maxWidth:220,margin:"20px auto"}}><span>Количество вопросов</span><input type="number" min={3} max={15} value={count} onChange={e=>setCount(Number(e.target.value))}/></label><button className="btn" disabled={busy||!subject.lectures.length} onClick={()=>callAi("quiz")}>{busy?"Составляю тест…":"Создать тест"}</button>{!subject.lectures.length&&<p className="notice">Сначала добавьте лекцию.</p>}</div> : <><div className="head"><p className="muted">{quiz.length} вопросов по вашим материалам</p><button className="btn ghost" onClick={()=>{setQuiz([]);setFinished(false);}}>Новый тест</button></div>{quiz.map((q,i)=><div className="quiz-card" key={i}><div className="eyebrow">Вопрос {i+1} / {quiz.length} · {q.topic}</div><h3>{q.question}</h3>{q.options.map((option,j)=><button key={j} disabled={finished} onClick={()=>setAnswers(a=>({...a,[i]:j}))} className={"option "+(answers[i]===j?"selected":"")}>{String.fromCharCode(65+j)}. {option}</button>)}{finished && <p className="notice">{answers[i]===q.answer?"Верно. ":"Верный ответ: "+q.options[q.answer]+". "}{q.explanation}</p>}</div>)}{finished ? <div className="quiz-card"><div className="eyebrow">Результат попытки</div><div className="big-score">{Math.round(quiz.reduce((n,q,i)=>n+(answers[i]===q.answer?1:0),0)/quiz.length*100)}%</div><p className="muted">Это результат данного теста, а не полная оценка ваших знаний.</p><h3>Что повторить</h3><p className="muted">{[...new Set(quiz.filter((q,i)=>answers[i]!==q.answer).map(q=>q.topic))].join(", ")||"Ошибок нет — попробуйте новый тест позже."}</p></div> : <button className="btn" disabled={Object.keys(answers).length!==quiz.length} onClick={finishQuiz}>Завершить тест →</button>}</>}</>}
      {tab==="progress" && <><div className="eyebrow">История обучения</div><h2 style={{fontSize:30,letterSpacing:"-.05em"}}>Ваши попытки</h2>{subject.attempts.length ? <>{subject.attempts.map(a=><div className="row" key={a.id}><div><strong>{new Date(a.date).toLocaleDateString("ru-RU")} · {a.score} из {a.total}</strong><small>{a.weakTopics.length?"Повторить: "+a.weakTopics.join(", "):"Все ответы верны"}</small></div><strong>{Math.round(a.score/a.total*100)}%</strong></div>)}<p className="notice">План повторения: начните с тем, в которых были ошибки, перечитайте соответствующие лекции и пройдите новый тест.</p></> : <div className="empty"><ChartNoAxesColumn size={30}/><h3>Прогресс начнётся с первого теста</h3><p>После проверки здесь появятся результаты и темы для повторения.</p></div>}</>}
      {error&&<div className="error" role="alert">{error}</div>}
    </>}</main></div>
    {modal&&<div className="modal-bg" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(null)}}><div className="modal" role="dialog" aria-modal="true" aria-label={modal==="subject"?"Новый предмет":"Новая лекция"}><div style={{display:"flex",justifyContent:"space-between"}}><h2>{modal==="subject"?"Новый предмет":"Добавить лекцию"}</h2><button className="icon-btn" aria-label="Закрыть" onClick={()=>setModal(null)}><X size={20}/></button></div>{modal==="subject"?<label className="field"><span>Название предмета</span><input autoFocus placeholder="Например, биология" value={name} onChange={e=>setName(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")addSubject()}}/></label>:<><label className="field"><span>Название лекции</span><input autoFocus placeholder="Например, строение клетки" value={lectureTitle} onChange={e=>setLectureTitle(e.target.value)}/></label><label className="field"><span>Текст лекции</span><textarea placeholder="Вставьте текст конспекта или лекции" value={lectureText} onChange={e=>setLectureText(e.target.value)}/></label></>}<div className="modal-actions"><button className="btn ghost" onClick={()=>setModal(null)}>Отмена</button><button className="btn" disabled={modal==="subject"?!name.trim():!lectureTitle.trim()||!lectureText.trim()} onClick={modal==="subject"?addSubject:addLecture}>Сохранить</button></div></div></div>}
  </>;
}
