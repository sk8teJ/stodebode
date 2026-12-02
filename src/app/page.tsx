"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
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

function Header({ onOpen, onSection, workspace = false, subjectName }: { onOpen: () => void; onSection?: (id: string) => void; workspace?: boolean; subjectName?: string }) {
  return <header className={"header shell"+(workspace?" workspace-header":"")}><Link className="logo" href="/"><span className="mark">✳</span><span>AI STUDY BUDDY</span></Link>{workspace ? <><nav className="nav workspace-nav"><button className={!subjectName?"current":""} onClick={onOpen}>ПРЕДМЕТЫ</button>{subjectName&&<span className="nav-current">{subjectName}</span>}</nav><span className="workspace-caption">LEARN / WITH FOCUS</span></> : <nav className="nav"><a href="#how" onClick={onSection ? e => {e.preventDefault();onSection("how");} : undefined}>ПРОЦЕСС</a><a href="#workspace" onClick={onSection ? e => {e.preventDefault();onSection("workspace");} : undefined}>ВОЗМОЖНОСТИ</a><button className="btn" onClick={onOpen}>ОТКРЫТЬ ПРОСТРАНСТВО ↗</button></nav>}</header>;
}

function InterfaceEffects() {
  const previewRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const preview = previewRef.current;
    if (!preview) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reducedMotion;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, speed: 0, lastAt: 0, active: false };
    let frame = 0;
    const followPointer = () => {
      pointer.x += (pointer.tx - pointer.x) * .16;
      pointer.y += (pointer.ty - pointer.y) * .16;
      pointer.vx += ((pointer.tx - pointer.x) - pointer.vx) * .12;
      pointer.vy += ((pointer.ty - pointer.y) - pointer.vy) * .12;
      const width = 250, height = 306;
      const x = pointer.x + width + 34 > innerWidth ? pointer.x - width - 26 : pointer.x + 26;
      const y = pointer.y + height + 24 > innerHeight ? pointer.y - height - 24 : pointer.y + 24;
      const angle = Math.max(-9, Math.min(9, pointer.vx * .11));
      const lean = Math.max(-7, Math.min(7, pointer.vy * .08));
      preview.style.setProperty("--pointer-tilt", `${angle}deg`);
      preview.style.setProperty("--pointer-lean", `${lean}deg`);
      preview.style.setProperty("--pointer-speed", String(Math.min(1, pointer.speed)));
      preview.style.setProperty("--peek-x", `${Math.max(12, Math.min(innerWidth - width - 12, x))}px`);
      preview.style.setProperty("--peek-y", `${Math.max(12, Math.min(innerHeight - height - 12, y))}px`);
      if (Math.abs(pointer.tx - pointer.x) + Math.abs(pointer.ty - pointer.y) > .35) frame = requestAnimationFrame(followPointer);
      else frame = 0;
    };
    const onMove = (event: PointerEvent) => {
      const now = performance.now();
      const elapsed = Math.max(8, now - (pointer.lastAt || now));
      pointer.vx = (event.clientX - pointer.tx) * 16 / elapsed;
      pointer.vy = (event.clientY - pointer.ty) * 16 / elapsed;
      pointer.speed = Math.hypot(pointer.vx, pointer.vy) / 24;
      pointer.lastAt = now;
      pointer.tx = event.clientX; pointer.ty = event.clientY;
      if (pointer.active && !frame) frame = requestAnimationFrame(followPointer);
    };
    const onOver = (event: PointerEvent) => {
      if (!finePointer) return;
      const target = (event.target as HTMLElement | null)?.closest<HTMLElement>(".subject-card");
      pointer.active = Boolean(target);
      if (!target) { preview.classList.remove("is-visible"); cancelAnimationFrame(frame); frame = 0; return; }
      const title = preview.querySelector<HTMLElement>("[data-preview-title]");
      const code = preview.querySelector<HTMLElement>("[data-preview-code]");
      const detail = preview.querySelector<HTMLElement>("[data-preview-detail]");
      if (title && title.textContent !== (target.dataset.previewTitle || "Предмет")) {
        title.textContent = target.dataset.previewTitle || "Предмет";
        preview.classList.remove("is-switching");
        requestAnimationFrame(() => preview.classList.add("is-switching"));
      }
      if (code) code.textContent = target.dataset.previewCode || "01";
      if (detail) detail.textContent = target.dataset.previewDetail || "МАТЕРИАЛЫ · ТЕСТЫ";
      preview.style.setProperty("--subject-index", `"${target.dataset.previewCode || "01"}"`);
      preview.classList.add("is-visible");
      if (!frame) frame = requestAnimationFrame(followPointer);
    };
    const onLeave = () => { pointer.active = false; preview.classList.remove("is-visible"); cancelAnimationFrame(frame); frame = 0; };
    document.body.classList.add("has-reveal-motion");
    const revealTargets = [...document.querySelectorAll<HTMLElement>("[data-reveal]")];
    const revealObserver = "IntersectionObserver" in window ? new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: .12, rootMargin: "0px 0px -7% 0px" }) : null;
    if (revealObserver) revealTargets.forEach(target => revealObserver.observe(target));
    else revealTargets.forEach(target => target.classList.add("is-revealed"));
    if (finePointer) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerover", onOver, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.body.classList.remove("has-reveal-motion");
      revealObserver?.disconnect();
    };
  }, []);
  return <div ref={previewRef} className="subject-peek" aria-hidden="true"><div className="peek-paper peek-paper-back"/><div className="peek-paper peek-paper-mid"/><div className="subject-peek-face"><div className="subject-peek-top"><span>STUDY INDEX</span><span data-preview-code>01</span></div><div className="subject-peek-art"><i/><i/><i/><b>✳</b><span>FIELD NOTES<br/>/ 2026</span></div><div className="subject-peek-copy"><span>SUBJECT / NOTE</span><strong data-preview-title>Биология</strong><small data-preview-detail>МАТЕРИАЛЫ · ТЕСТЫ</small></div><div className="subject-peek-rule"/></div></div>;
}

function StudyCardStack({ className, stackRef }: { className: string; stackRef?: RefObject<HTMLDivElement | null> }) {
  return <div ref={stackRef} className={"study-card-stack "+className} aria-hidden="true">
    <div className="study-card study-card-one"><small>01 / BIOLOGY</small><strong>CELL<br/>NOTES</strong><span>READ · ASK · RECALL</span></div>
    <div className="study-card study-card-two"><small>02 / PHYSICS</small><strong>FORCE<br/>&amp; MOTION</strong><span>FIG. 02 — VECTOR</span></div>
    <div className="study-card study-card-three"><small>03 / HISTORY</small><strong>TIME<br/>&amp; MEMORY</strong><span>FIELD NOTES / A</span></div>
  </div>;
}

function IntroSequence({ exiting, onSkip }: { exiting: boolean; onSkip: () => void }) {
  const stackRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!exiting || !stackRef.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const target = document.querySelector<HTMLElement>(".hero-study-stack");
    if (!target) return;
    const from = stackRef.current.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    stackRef.current.animate([
      { transform: "translate3d(0,0,0)" },
      { transform: `translate3d(${dx}px,${dy}px,0)` }
    ], { duration: 760, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" });
  }, [exiting]);
  return <div className={"intro-screen"+(exiting?" is-exiting":"")} role="status" aria-label="AI Study Buddy загружается">
    <div className="intro-topline"><span>STUDY INDEX / 001</span><span>FOCUS IS A PRACTICE</span></div>
    <div className="intro-center"><div className="intro-brand">AI STUDY <em>BUDDY.</em></div><StudyCardStack className="intro-stack" stackRef={stackRef}/></div>
    <div className="intro-bottom"><span>AI STUDY BUDDY / 01—03</span><button type="button" onClick={onSkip}>ПРОПУСТИТЬ ↗</button></div>
  </div>;
}

function ActivityMap({ days }: { days: string[] }) {
  const counts = new Map<string, number>();
  days.forEach(day => counts.set(day, (counts.get(day) || 0) + 1));
  const today = new Date();
  const dates = Array.from({length: 91}, (_, i) => { const day = new Date(today); day.setDate(today.getDate() - 90 + i); return day.toLocaleDateString("sv-SE"); });
  return <div className="activity-card" data-reveal><div className="activity-head"><div><span className="eyebrow">Учебный ритм</span><h2>Каждый день имеет значение.</h2></div><span className="activity-total">{days.length} действий за 13 недель</span></div><div className="activity-grid" role="img" aria-label={"Календарь активности за 13 недель: " + days.length + " учебных действий"}>{dates.map(date => <span key={date} className={"activity-cell level-" + Math.min(4, counts.get(date) || 0)} title={date + ": " + (counts.get(date) || 0) + " действий"}/>)}</div><div className="activity-legend">Меньше <i className="activity-cell level-0"/><i className="activity-cell level-1"/><i className="activity-cell level-2"/><i className="activity-cell level-3"/><i className="activity-cell level-4"/> Больше</div></div>;
}

function Landing({ onOpen, introVisible, introExiting, onSkipIntro }: { onOpen: () => void; introVisible: boolean; introExiting: boolean; onSkipIntro: () => void }) {
  return <>
    <InterfaceEffects />
    {introVisible&&<IntroSequence exiting={introExiting} onSkip={onSkipIntro}/>}
    <Header onOpen={onOpen} />
    <main>
      <section className="hero shell">
        <div className="hero-copy" data-reveal><div className="eyebrow">INDEPENDENT STUDY / 2026</div><h1><span>AI STUDY</span><em>BUDDY.</em></h1><div className="hero-intro"><p>Учебное пространство, где лекции превращаются в понимание. Материалы, вопросы и повторение — в одном ясном ритме.</p><div className="actions"><button className="btn" data-cursor-label="START" onClick={onOpen}>Начать подготовку <ArrowRight size={14} style={{display:"inline",marginLeft:8}} /></button><a className="link" href="#how">Смотреть процесс ↗</a></div></div></div>
        <div className="hero-art" data-reveal role="img" aria-label="Три карточки учебных материалов собираются в одном месте"><div className="hero-art-meta"><span>STUDY / SESSION 01</span><span>READ · ASK · RECALL</span></div><svg className="study-figure" viewBox="0 0 1200 600" role="presentation" aria-hidden="true"><defs><linearGradient id="paper-light" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f3f2ec"/><stop offset="1" stopColor="#d9d8d1"/></linearGradient></defs><rect width="1200" height="600" fill="url(#paper-light)"/><circle cx="970" cy="300" r="240" fill="#a1ff45"/><path d="M0 480 258 414 397 427 516 376 657 405 795 359 962 404 1200 351V600H0Z" fill="#c7c6bf"/><path d="M0 508h1200" stroke="#111210" strokeWidth="2"/><path d="M64 126h219M64 145h152" stroke="#111210" strokeWidth="7" opacity=".7"/><text x="64" y="100" fill="#111210" fontFamily="Arial,sans-serif" fontSize="16" fontWeight="700" letterSpacing="4">A CLEAR PLACE TO THINK</text><text x="78" y="558" fill="#111210" fontFamily="Arial,sans-serif" fontSize="15" fontWeight="700" letterSpacing="3">THREE SUBJECTS / ONE STUDY SPACE</text></svg><StudyCardStack className="hero-study-stack"/><div className="hero-art-stamp">01<br/><span>LEARN<br/>WITH FOCUS</span></div></div>
      </section>
      <section id="how" className="section shell" data-reveal><div className="eyebrow">Один понятный процесс</div><h2>Меньше хаоса.<br />Больше ясности.</h2><div className="steps">
        {[["01","▤","Соберите материалы","Держите лекции каждого предмета в одном месте."],["02","✳","Спросите помощника","Разбирайте сложное с опорой на ваши конспекты."],["03","◉","Проверьте себя","Проходите тесты по темам из лекций."],["04","↗","Повторите главное","Увидьте ошибки и составьте план повторения."]].map(([n,s,t,d])=><div className="step" data-reveal key={n}><div className="number">{n}</div><div className="symbol">{s}</div><h3>{t}</h3><p>{d}</p></div>)}
      </div></section>
      <section id="workspace" className="feature shell" data-reveal><div><div className="eyebrow">Пространство для учёбы</div><h2>Всё на своих местах.</h2><p>Отдельный контекст для каждого предмета. Материалы, вопросы, тесты и результаты связаны между собой, чтобы подготовка была последовательной.</p><button className="btn light" onClick={onOpen}>Открыть пространство ↗</button></div><div className="preview" data-reveal><header>✳ AI Study Buddy <span style={{float:"right",color:"#89948b"}}>Мои предметы / Биология</span></header><h3 style={{font:"27px Georgia,serif",margin:"25px 0 15px"}}>Биология</h3><div className="preview-row">▤ &nbsp; Строение клетки <span>Лекция 01</span></div><div className="preview-row">▤ &nbsp; Клеточный цикл <span>Лекция 02</span></div><div className="preview-row">✳ &nbsp; Что стоит повторить? <span>Спросить AI</span></div><div className="preview-row">◉ &nbsp; Проверка знаний <span>Начать тест</span></div></div></section>
    </main><footer className="footer"><div className="footer-meta"><span>© AI STUDY BUDDY / 2026</span><span>MADE FOR CURIOSITY ↗</span></div><strong>LEARN<br/>IN FOCUS.</strong><div className="footer-bottom"><span>От лекции к пониманию.</span><span>01 — 04 / ПОДГОТОВКА</span></div></footer>
  </>;
}

export default function Home() {
  const [opened, setOpened] = useState(false);
  const [introVisible, setIntroVisible] = useState(true);
  const [introExiting, setIntroExiting] = useState(false);
  const skipIntro = () => {
    setIntroExiting(true);
    try { sessionStorage.setItem("ai-study-buddy-intro-seen", "1"); } catch {}
    window.setTimeout(() => setIntroVisible(false), 900);
  };
  useEffect(() => {
    const key = "ai-study-buddy-intro-seen";
    try { if (sessionStorage.getItem(key)) { setIntroVisible(false); return; } } catch {}
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setIntroVisible(false); return; }
    const exitTimer = window.setTimeout(() => setIntroExiting(true), 1700);
    const finishTimer = window.setTimeout(() => {
      setIntroVisible(false);
      try { sessionStorage.setItem(key, "1"); } catch {}
    }, 2650);
    const skipOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") skipIntro(); };
    window.addEventListener("keydown", skipOnEscape);
    return () => { window.clearTimeout(exitTimer); window.clearTimeout(finishTimer); window.removeEventListener("keydown", skipOnEscape); };
  }, []);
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
  if (!opened) return <Landing onOpen={() => setOpened(true)} introVisible={introVisible} introExiting={introExiting} onSkipIntro={skipIntro} />;
  return <>
    <InterfaceEffects />
    {introVisible&&<IntroSequence exiting={introExiting} onSkip={skipIntro}/>}
    <Header workspace onOpen={() => {setSelected(null);setTab("materials");}} subjectName={subject?.name} />
    <div className="app">
    <main className="main">{!subject ? <>
      <div className="workspace-hero" data-reveal><div><div className="eyebrow">УЧЕБНОЕ ПРОСТРАНСТВО <span className="hero-index">/ 01</span></div><h1>Мои<br/><em>предметы.</em></h1><p className="muted">Место, где лекции превращаются в понимание. Выберите тему, с которой продолжим.</p></div><div className="workspace-aside"><span className="aside-index">ВАША БИБЛИОТЕКА</span><strong>{String(subjects.length).padStart(2,"0")}<small> направлений</small></strong><button className="btn" onClick={()=>setModal("subject")}>＋ Добавить предмет</button></div></div>
      <div className="stats-strip" data-reveal><div><span>Материалы</span><strong>{subjects.reduce((n,x)=>n+x.lectures.filter(l=>l.kind!=="demo").length,0)}</strong></div><div><span>Проверки</span><strong>{subjects.reduce((n,x)=>n+x.attempts.length,0)}</strong></div><div><span>Демо-библиотека</span><strong>10 × 10</strong></div><div className="stats-note">Начните с одного предмета<br/>и двигайтесь по шагам.</div></div>
      <ActivityMap days={activity}/>
      <div className="course-heading" data-reveal><div><span className="eyebrow">БИБЛИОТЕКА <span className="hero-index">/ 02</span></span><h2>С чего<br/><em>начнём?</em></h2></div><span className="muted">Откройте предмет, чтобы добавить материалы и заниматься в своём темпе.</span></div>
      {subjects.length ? <div className="grid">{subjects.map((x,i)=><button className="subject-card" data-reveal data-preview-title={x.name} data-preview-code={String(i+1).padStart(2,"0")} data-preview-detail={`${x.lectures.length} МАТЕРИАЛОВ · ${x.attempts.length} ТЕСТОВ`} key={x.id} onClick={()=>openSubject(x.id)}><span className="course-index"><strong>{String(i+1).padStart(2,"0")}</strong><small>ПРЕДМЕТ</small></span><h3>{x.name}</h3><p>{x.lectures.length} материалов <span aria-hidden="true">·</span> {x.attempts.length} тестов</p><span className="course-arrow">↗</span></button>)}</div> : <div className="empty"><BookOpen size={30}/><h3>Начните с одного предмета</h3><p>Добавьте дисциплину, затем лекции — и можно готовиться.</p><button className="btn" onClick={()=>setModal("subject")}>Создать предмет</button></div>}
    </> : <>
      <div className="head"><div><div className="eyebrow">Учебное пространство</div><h1>{subject.name}</h1><p className="muted">{subject.lectures.length} материалов · {subject.attempts.length} попыток тестирования</p></div>{tab==="materials" && <button className="btn" onClick={()=>setModal("lecture")}>＋ Добавить лекцию</button>}</div>
      <div className="tabs">{([["materials","Материалы"],["chat","AI-помощник"],["quiz","Тест"],["progress","Прогресс"]] as [Tab,string][]).map(([key,label])=><button key={key} className={"tab "+(tab===key?"active":"")} onClick={()=>{setTab(key);setError("");}}>{label}</button>)}</div>
{tab==="materials" && (subject.lectures.length ? <>
        <p className="notice">Демо-лекции показывают план курса. Для AI и тестов добавьте собственный текст или файл PDF, DOCX, TXT, MD, CSV.</p>
        {subject.lectures.map((x,i)=><div className="row" data-reveal key={x.id}><div><strong><FileText size={15} style={{display:"inline",verticalAlign:"middle",marginRight:9}}/>{x.title}</strong><small>Лекция {String(i+1).padStart(2,"0")} · {x.kind==="demo"?"демо-план, без конспекта":(x.format||"ТЕКСТ")+" · "+x.content.length+" символов"}</small></div><div className="row-actions"><button className="icon-btn" onClick={()=>setPreviewLecture(previewLecture===x.id?null:x.id)}>{previewLecture===x.id?"Скрыть":"Открыть"}</button><button className="icon-btn" title="Удалить лекцию" aria-label={"Удалить "+x.title} onClick={()=>update(subject.id,s=>({...s,lectures:s.lectures.filter(l=>l.id!==x.id)}))}><Trash2 size={16}/></button></div>{previewLecture===x.id&&<div className="lecture-preview">{x.content}</div>}</div>)}
        <p className="muted">Файлы обрабатываются в браузере; хранится извлечённый текст, а не исходный файл.</p>
      </> : <div className="empty"><FileText size={30}/><h3>Здесь появятся лекции</h3><p>Добавьте лекцию или файл, чтобы задавать вопросы и проходить тесты.</p><button className="btn" onClick={()=>setModal("lecture")}>Добавить лекцию</button></div>)}
      {tab==="chat" && <><p className="muted">Задайте вопрос по лекции. В демо-режиме ответы подготовлены заранее и привязаны к темам материала.</p><div className="chat">{subject.messages.length ? subject.messages.map((m,i)=><div className={"bubble "+m.role} key={i}>{m.text}</div>) : <div className="muted" style={{textAlign:"center",padding:70}}><MessageCircle size={28}/><p>О чём хотите спросить?</p></div>}</div><div className="compose"><input className="chat-input" value={question} onChange={e=>setQuestion(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")callAi("chat")}} placeholder="Например: почему номинальный ВВП растёт?" aria-label="Вопрос помощнику"/><button className="btn" disabled={busy||!subject.lectures.length||!question.trim()} onClick={()=>callAi("chat")}>{busy?"Готовлю ответ…":"Спросить →"}</button></div></>}
      {tab==="quiz" && <>{!quiz.length ? <div className="empty"><ListChecks size={30}/><h3>Проверьте понимание</h3><p>В демо-режиме вопросы выбираются из подготовленного банка по теме.</p><label className="field" style={{maxWidth:220,margin:"20px auto"}}><span>Количество вопросов</span><input type="number" min={3} max={15} value={count} onChange={e=>setCount(Number(e.target.value))}/></label><button className="btn" disabled={busy||!subject.lectures.length} onClick={()=>callAi("quiz")}>{busy?"Готовлю тест…":"Создать тест"}</button></div> : <><div className="head"><p className="muted">{quiz.length} вопросов из демонстрационного банка</p><button className="btn ghost" onClick={()=>{setQuiz([]);setFinished(false);}}>Новый тест</button></div>{quiz.map((q,i)=><div className="quiz-card" data-reveal key={i}><div className="eyebrow">Вопрос {i+1} / {quiz.length} · {q.topic}</div><h3>{q.question}</h3>{q.options.map((option,j)=><button key={j} disabled={finished} onClick={()=>setAnswers(a=>({...a,[i]:j}))} className={"option "+(answers[i]===j?"selected":"")}>{String.fromCharCode(65+j)}. {option}</button>)}{finished && <p className="notice">{answers[i]===q.answer?"Верно. ":"Верный ответ: "+q.options[q.answer]+". "}{q.explanation}</p>}</div>)}{finished ? <div className="quiz-card"><div className="eyebrow">Результат попытки</div><div className="big-score">{Math.round(quiz.reduce((n,q,i)=>n+(answers[i]===q.answer?1:0),0)/quiz.length*100)}%</div><p className="muted">Это результат данного теста, а не полная оценка ваших знаний.</p><h3>Что повторить</h3><p className="muted">{[...new Set(quiz.filter((q,i)=>answers[i]!==q.answer).map(q=>q.topic))].join(", ")||"Ошибок нет — попробуйте новый тест позже."}</p></div> : <button className="btn" disabled={Object.keys(answers).length!==quiz.length} onClick={finishQuiz}>Завершить тест →</button>}</>}</>}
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
