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

function Header({ onOpen, onSection, workspace = false, subjectName }: { onOpen: () => void; onSection?: (id: string) => void; workspace?: boolean; subjectName?: string }) {
  return <header className={"header shell"+(workspace?" workspace-header":"")}><Link className="logo" href="/"><span className="mark">✳</span><span>AI STUDY BUDDY</span></Link>{workspace ? <><nav className="nav workspace-nav"><button className={!subjectName?"current":""} onClick={onOpen}>ПРЕДМЕТЫ</button>{subjectName&&<span className="nav-current">{subjectName}</span>}</nav><span className="workspace-caption">LEARN / WITH FOCUS</span></> : <nav className="nav"><a href="#how" onClick={onSection ? e => {e.preventDefault();onSection("how");} : undefined}>ПРОЦЕСС</a><a href="#workspace" onClick={onSection ? e => {e.preventDefault();onSection("workspace");} : undefined}>ВОЗМОЖНОСТИ</a><button className="btn" onClick={onOpen}>ОТКРЫТЬ ПРОСТРАНСТВО ↗</button></nav>}</header>;
}

function InterfaceEffects() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const cursor = cursorRef.current;
    const context = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !cursor || !context) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reducedMotion;
    const pointer = { x: innerWidth / 2, y: innerHeight / 2, tx: innerWidth / 2, ty: innerHeight / 2, vx: 0, vy: 0, active: false };
    let width = 0, height = 0, dpr = 1, frame = 0, time = 0;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth; height = window.innerHeight;
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      canvas.style.width = width + "px"; canvas.style.height = height + "px";
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = (animate: boolean) => {
      context.clearRect(0, 0, width, height);
      if (animate) {
        pointer.x += (pointer.tx - pointer.x) * .14;
        pointer.y += (pointer.ty - pointer.y) * .14;
        pointer.vx *= .88; pointer.vy *= .88; time += .012;
      }
      const gap = Math.max(34, Math.min(56, width / 24));
      const rows = Math.ceil(height / gap);
      for (let row = 0; row <= rows; row++) {
        const baseY = row * gap;
        context.beginPath();
        for (let x = 0; x <= width + 2; x += 22) {
          const wave = animate ? Math.sin(x / 145 + row * .42 + time) * 2.2 : 0;
          const dx = x - pointer.x, dy = baseY - pointer.y;
          const influence = animate && pointer.active ? Math.exp(-(dx * dx + dy * dy) / 26000) : 0;
          const bend = influence * (Math.sin(Math.hypot(dx, dy) / 24 - time * 3) * 25 + pointer.vy * .06);
          const y = baseY + wave + bend;
          if (x === 0) context.moveTo(x, y); else context.lineTo(x, y);
        }
        context.strokeStyle = row % 5 === 0 ? "rgba(82, 157, 48, .17)" : "rgba(17, 18, 15, .065)";
        context.lineWidth = row % 5 === 0 ? 1 : .65;
        context.stroke();
      }
      if (animate && pointer.active) {
        const glow = context.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 190);
        glow.addColorStop(0, "rgba(140,255,85,.11)"); glow.addColorStop(1, "rgba(140,255,85,0)");
        context.fillStyle = glow; context.fillRect(pointer.x - 190, pointer.y - 190, 380, 380);
      }
      if (finePointer) cursor.style.transform = `translate3d(${pointer.x}px, ${pointer.y}px, 0) translate(-50%, -50%)`;
      if (animate) frame = requestAnimationFrame(() => draw(true));
    };
    const onMove = (event: PointerEvent) => {
      pointer.vx = event.clientX - pointer.tx; pointer.vy = event.clientY - pointer.ty;
      pointer.tx = event.clientX; pointer.ty = event.clientY; pointer.active = true;
      cursor.classList.add("is-visible");
    };
    const onOver = (event: PointerEvent) => {
      if (!finePointer) return;
      const target = (event.target as HTMLElement | null)?.closest<HTMLElement>("a, button, [data-cursor-label]");
      cursor.dataset.label = target?.dataset.cursorLabel || (target ? "OPEN" : "MOVE");
      cursor.classList.toggle("is-active", Boolean(target));
    };
    const onLeave = () => { pointer.active = false; cursor.classList.remove("is-visible", "is-active"); };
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
    resize(); draw(!reducedMotion);
    window.addEventListener("resize", resize, { passive: true });
    if (finePointer) {
      document.body.classList.add("has-pointer-orbit");
      window.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerover", onOver, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.body.classList.remove("has-pointer-orbit");
      document.body.classList.remove("has-reveal-motion");
      revealObserver?.disconnect();
    };
  }, []);
  return <><canvas ref={canvasRef} className="ambient-canvas" aria-hidden="true"/><div ref={cursorRef} className="pointer-orbit" data-label="MOVE" aria-hidden="true"/></>;
}

function IntroSequence({ exiting, onSkip }: { exiting: boolean; onSkip: () => void }) {
  return <div className={"intro-screen"+(exiting?" is-exiting":"")} role="status" aria-label="AI Study Buddy загружается">
    <div className="intro-topline"><span>STUDY INDEX / 001</span><span>FOCUS IS A PRACTICE</span></div>
    <div className="intro-center"><div className="intro-brand">AI STUDY <em>BUDDY.</em></div><div className="intro-stack" aria-hidden="true">
      <div className="intro-object intro-object-one"><small>01 / BIOLOGY</small><strong>CELL<br/>NOTES</strong><span>READ · ASK · RECALL</span></div>
      <div className="intro-object intro-object-two"><small>02 / PHYSICS</small><strong>FORCE<br/>&amp; MOTION</strong><span>FIG. 02 — VECTOR</span></div>
      <div className="intro-object intro-object-three"><small>03 / HISTORY</small><strong>TIME<br/>&amp; MEMORY</strong><span>FIELD NOTES / A</span></div>
    </div></div>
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
        <div className="hero-art" data-reveal data-cursor-label="FOCUS" role="img" aria-label="Монохромная графическая композиция об учёбе и концентрации"><div className="hero-art-meta"><span>VISUAL NOTE / 001</span><span>FOCUS IS A PRACTICE</span></div><svg className="study-figure" viewBox="0 0 1200 600" role="presentation" aria-hidden="true"><defs><filter id="paper-grain"><feTurbulence type="fractalNoise" baseFrequency=".72" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .18"/></feComponentTransfer><feBlend in="SourceGraphic" mode="multiply"/></filter><linearGradient id="paper-light" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f3f2ec"/><stop offset="1" stopColor="#b8b8b1"/></linearGradient></defs><rect width="1200" height="600" fill="url(#paper-light)"/><circle cx="842" cy="285" r="236" fill="#8cff55"/><path d="M0 495 258 414 397 427 516 376 657 405 795 359 962 404 1200 351V600H0Z" fill="#dad9d2"/><path d="M520 600c-5-101 12-193 50-251 32-49 90-77 152-83 43-59 115-75 175-40 59 34 85 105 67 169 34 26 52 68 47 112 76 41 117 97 131 193Z" fill="#111210"/><path d="M714 239c-10-66 18-126 77-151 68-29 153 5 174 76 14 48 0 91-25 122l-14 47-49-9-24-45-39 16-52-15-16-29-34 8-20-20 27-21Z" fill="#111210"/><path d="M868 297c19-20 35-26 57-21" fill="none" stroke="#e9e8e2" strokeWidth="6" opacity=".8"/><path d="M0 508h1200" stroke="#111210" strokeWidth="2"/><path d="M63 130h219M63 149h152" stroke="#111210" strokeWidth="7" opacity=".7"/><text x="64" y="105" fill="#111210" fontFamily="Arial,sans-serif" fontSize="16" fontWeight="700" letterSpacing="4">STUDY / SESSION 01</text><text x="78" y="558" fill="#111210" fontFamily="Arial,sans-serif" fontSize="15" fontWeight="700" letterSpacing="3">READ  /  ASK  /  RECALL</text><text x="1048" y="558" fill="#111210" fontFamily="Arial,sans-serif" fontSize="15" fontWeight="700" letterSpacing="3">✳</text><rect width="1200" height="600" filter="url(#paper-grain)" opacity=".2"/></svg><div className="hero-art-stamp">01<br/><span>LEARN<br/>WITH FOCUS</span></div></div>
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
      {subjects.length ? <div className="grid">{subjects.map((x,i)=><button className="subject-card" data-reveal data-cursor-label="OPEN" key={x.id} onClick={()=>openSubject(x.id)}><span className="course-index"><strong>{String(i+1).padStart(2,"0")}</strong><small>ПРЕДМЕТ</small></span><h3>{x.name}</h3><p>{x.lectures.length} материалов <span aria-hidden="true">·</span> {x.attempts.length} тестов</p><span className="course-arrow">↗</span></button>)}</div> : <div className="empty"><BookOpen size={30}/><h3>Начните с одного предмета</h3><p>Добавьте дисциплину, затем лекции — и можно готовиться.</p><button className="btn" onClick={()=>setModal("subject")}>Создать предмет</button></div>}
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
