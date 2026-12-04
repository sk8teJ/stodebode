"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import Link from "next/link";
import { BookOpen, ArrowRight, Trash2, FileText, FileSpreadsheet, FileType2, MessageCircle, ListChecks, ChartNoAxesColumn, ChevronDown, X, AlignJustify, Grid2X2, LayoutGrid } from "lucide-react";
import { starterSubjects } from "@/lib/starter-subjects";
import { parseMaterial } from "@/lib/parse-material";
import { demoAnswer, demoQuiz } from "@/lib/demo-provider";

type Lecture = { id: string; title: string; content: string; kind?: "demo" | "upload" | "text"; format?: string };
type Question = { topic: string; question: string; options: string[]; answer: number; explanation: string };
type Attempt = { id: string; date: string; score: number; total: number; weakTopics: string[] };
type Message = { role: "user" | "ai"; text: string };
type Subject = { id: string; name: string; lectures: Lecture[]; attempts: Attempt[]; messages: Message[] };
type Tab = "materials" | "chat" | "quiz" | "progress";
type SubjectView = "list" | "compact" | "tiles";
const STORAGE = "ai-study-buddy-v1";
const SUBJECT_VIEW_STORAGE = "ai-study-buddy-subject-view";

function isCourseOutline(lecture: Lecture) {
  return lecture.kind === "demo" && lecture.content.startsWith("Демонстрационный план лекции ");
}

function isReadyStudyMaterial(lecture: Lecture) {
  return !isCourseOutline(lecture);
}

function Header({ onOpen, onSection, workspace = false, subjectName }: { onOpen: () => void; onSection?: (id: string) => void; workspace?: boolean; subjectName?: string }) {
  return <header className={"header shell"+(workspace?" workspace-header":"")}><Link className="logo" href="/"><span className="mark">✳</span><span>AI STUDY BUDDY</span></Link>{workspace ? <><nav className="nav workspace-nav"><button className={!subjectName?"current":""} onClick={onOpen}>ПРЕДМЕТЫ</button>{subjectName&&<span className="nav-current">{subjectName}</span>}</nav><span className="workspace-caption">УЧИСЬ / С ФОКУСОМ</span></> : <nav className="nav"><a href="#how" onClick={onSection ? e => {e.preventDefault();onSection("how");} : undefined}>ПРОЦЕСС</a><a href="#workspace" onClick={onSection ? e => {e.preventDefault();onSection("workspace");} : undefined}>ВОЗМОЖНОСТИ</a><button className="btn" onClick={onOpen}>ОТКРЫТЬ ПРОСТРАНСТВО ↗</button></nav>}</header>;
}

type SubjectArtKind = "biology" | "math" | "physics" | "chemistry" | "history" | "literature" | "informatics" | "geography" | "economics" | "psychology" | "general";
function subjectArtKind(id: string, name: string): SubjectArtKind {
  const key = `${id} ${name}`.toLowerCase();
  if (/biology|биолог/.test(key)) return "biology";
  if (/mathemat|math|математ/.test(key)) return "math";
  if (/physics|физик/.test(key)) return "physics";
  if (/chemistry|хими/.test(key)) return "chemistry";
  if (/history|истори/.test(key)) return "history";
  if (/literature|литератур/.test(key)) return "literature";
  if (/informatics|информат|программ|код/.test(key)) return "informatics";
  if (/geography|географ/.test(key)) return "geography";
  if (/econom|эконом|финанс/.test(key)) return "economics";
  if (/psychology|психолог/.test(key)) return "psychology";
  return "general";
}

function LectureFormatIcon({ format, demo }: { format?: string; demo: boolean }) {
  const normalized = format?.toLowerCase();
  const Icon = demo ? BookOpen : normalized === "csv" ? FileSpreadsheet : normalized === "docx" ? FileType2 : FileText;
  const tone = demo ? "demo" : normalized || "text";
  return <span className={"lecture-format-icon format-" + tone}><Icon size={20} strokeWidth={1.7} aria-hidden="true" /></span>;
}

function SubjectArtwork({ id, name }: { id: string; name: string }) {
  const kind = subjectArtKind(id, name);
  return <svg className={`subject-artwork art-${kind}`} viewBox="0 0 220 140" aria-hidden="true">
    <rect className="art-ground" width="220" height="140"/>
    <path className="art-grain-lines" d="M0 24h220M0 116h220M24 0v140M196 0v140"/>
    {kind === "biology" && <><path className="art-ink" d="M66 31c18-14 54-13 72 3 21 18 20 52 3 70-18 20-59 17-78-1-18-17-16-55 3-72Z"/><circle className="art-accent" cx="111" cy="69" r="18"/><circle className="art-ink-fill" cx="111" cy="69" r="6"/><path className="art-accent-line" d="m61 55-17-9m100 48 18 13M91 32l-2-13m36 93 4 14"/><circle className="art-accent-fill" cx="73" cy="86" r="4"/><circle className="art-accent-fill" cx="144" cy="50" r="5"/></>}
    {kind === "math" && <><path className="art-grid" d="M53 28v84M81 28v84M109 28v84M137 28v84M165 28v84M42 42h136M42 70h136M42 98h136"/><path className="art-accent-line" d="M48 101c23 0 21-55 46-55s19 46 43 46 19-28 37-41"/><path className="art-ink-line" d="M43 70h136M110 27v86"/><circle className="art-accent-fill" cx="137" cy="92" r="5"/></>}
    {kind === "physics" && <><ellipse className="art-ink" cx="110" cy="70" rx="68" ry="25" transform="rotate(-28 110 70)"/><ellipse className="art-accent-line" cx="110" cy="70" rx="68" ry="25" transform="rotate(28 110 70)"/><circle className="art-accent-fill" cx="110" cy="70" r="13"/><circle className="art-ink-fill" cx="163" cy="44" r="7"/><circle className="art-accent-fill" cx="57" cy="90" r="5"/></>}
    {kind === "chemistry" && <><path className="art-ink-line" d="m63 48 42-19 44 24-5 47-44 17-42-25 5-44Zm42-19v41m44-17-44 17m0 0-5 47"/><circle className="art-accent-fill" cx="63" cy="48" r="8"/><circle className="art-accent-fill" cx="105" cy="29" r="8"/><circle className="art-ink-fill" cx="149" cy="53" r="8"/><circle className="art-accent-fill" cx="144" cy="100" r="8"/><circle className="art-ink-fill" cx="100" cy="117" r="8"/></>}
    {kind === "history" && <><path className="art-ink-fill" d="M49 105V60a61 61 0 0 1 122 0v45h-15V62a46 46 0 0 0-92 0v43Z"/><path className="art-accent" d="M73 105V69a37 37 0 0 1 74 0v36M55 108h108M65 117h88"/><path className="art-accent-line" d="M110 39v50M93 55h34"/><circle className="art-accent-fill" cx="110" cy="55" r="5"/></>}
    {kind === "literature" && <><path className="art-ink" d="M45 41c24-7 45-3 65 11v62c-18-14-42-19-65-12V41Zm130 0c-24-7-45-3-65 11v62c18-14 42-19 65-12V41Z"/><path className="art-accent-line" d="M57 55c14-3 27-1 39 5m-39 9c14-3 27-1 39 5m-39 9c12-2 23 0 34 5m32-28c12-6 25-8 39-5m-39 19c12-6 25-8 39-5m-39 19c11-5 22-7 34-5"/><path className="art-ink-line" d="M110 52v62"/></>}
    {kind === "informatics" && <><rect className="art-ink-fill" x="48" y="27" width="124" height="86" rx="2"/><path className="art-accent-line" d="m89 52-17 17 17 17m42-34 17 17-17 17m-11-25-14 31"/><path className="art-muted-line" d="M58 39h104"/><circle className="art-accent-fill" cx="62" cy="33" r="2"/><circle className="art-muted-fill" cx="70" cy="33" r="2"/></>}
    {kind === "geography" && <><circle className="art-ink" cx="110" cy="70" r="48"/><ellipse className="art-accent-line" cx="110" cy="70" rx="22" ry="48"/><path className="art-accent-line" d="M64 70h92M73 47h74M73 93h74"/><path className="art-accent-fill" d="m83 45 12 4 4 12-9 7 3 9-12 8-8-12 4-16Zm43 25 14-7 10 5-4 14-12 6-7-8Z"/></>}
    {kind === "economics" && <><path className="art-grid" d="M51 34v74h121M61 94h18V76H61Zm29 0h18V59H90Zm29 0h18V44h-18Zm29 0h18V32h-18Z"/><path className="art-accent-line" d="m59 81 35-20 27 9 43-34"/><circle className="art-accent-fill" cx="164" cy="36" r="5"/><path className="art-ink-line" d="M62 112h106"/></>}
    {kind === "psychology" && <><path className="art-ink-fill" d="M120 28c-26 0-45 19-45 45 0 14 6 25 16 33v19h43v-19c11-8 17-20 17-34 0-25-13-44-31-44Zm-29 89h53v12H91Z"/><path className="art-accent-line" d="M110 39v68m0-47-17-9m17 25 18-11m-18 28-17-10m17-5 18 11"/><circle className="art-accent-fill" cx="93" cy="60" r="4"/><circle className="art-accent-fill" cx="128" cy="64" r="4"/><circle className="art-accent-fill" cx="94" cy="83" r="4"/><circle className="art-accent-fill" cx="129" cy="96" r="4"/></>}
    {kind === "general" && <><circle className="art-ink" cx="110" cy="70" r="48"/><path className="art-accent-line" d="M110 22v96M62 70h96m-82-34 68 68m0-68-68 68"/><path className="art-accent-fill" d="m110 42 9 19 21 3-15 14 4 21-19-10-19 10 4-21-15-14 21-3Z"/></>}
  </svg>;
}

function CursorInk() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !context || !window.matchMedia("(hover: hover) and (pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    type Dab = { x: number; y: number; speed: number; alpha: number; size: number };
    const pending: Dab[] = [];
    const pointer = { x: -1, y: -1, lastX: -1, lastY: -1 };
    let frame = 0;
    let scale = 1;
    let lastFrame = 0;
    let energy = 0;
    let previousWidth = 0;
    let previousHeight = 0;
    const makeGlow = (core: string, halo: string) => {
      const sprite = document.createElement("canvas");
      sprite.width = sprite.height = 128;
      const spriteContext = sprite.getContext("2d");
      if (!spriteContext) return sprite;
      const glow = spriteContext.createRadialGradient(64, 64, 1, 64, 64, 63);
      glow.addColorStop(0, core);
      glow.addColorStop(.28, halo);
      glow.addColorStop(1, "rgba(255,255,255,0)");
      spriteContext.fillStyle = glow;
      spriteContext.fillRect(0, 0, 128, 128);
      return sprite;
    };
    const glowSprites = [
      makeGlow("rgba(239,255,202,.2)", "rgba(190,239,105,.13)"),
      makeGlow("rgba(255,242,219,.25)", "rgba(255,143,69,.18)"),
      makeGlow("rgba(255,225,211,.28)", "rgba(255,71,49,.2)"),
    ];
    const resize = () => {
      // Match the previously approved canvas resolution and coordinate space.
      scale = Math.min(.55, 900 / Math.max(innerWidth, innerHeight), devicePixelRatio || 1);
      canvas.width = Math.round(innerWidth * scale);
      canvas.height = Math.round(innerHeight * scale);
      canvas.style.width = `${innerWidth}px`;
      canvas.style.height = `${innerHeight}px`;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      previousWidth = innerWidth;
      previousHeight = innerHeight;
      energy = 0;
      pending.length = 0;
    };
    const addDab = (x: number, y: number, speed: number) => {
      pending.push({ x, y, speed, alpha: .3 + speed * .12, size: 60 + speed * 36 });
      if (pending.length > 180) pending.splice(0, pending.length - 180);
      energy = 1;
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const bounds = canvas.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      const dx = pointer.lastX < 0 ? 0 : x - pointer.lastX;
      const dy = pointer.lastY < 0 ? 0 : y - pointer.lastY;
      const distance = Math.hypot(dx, dy);
      const steps = Math.min(16, Math.ceil(distance / 13));
      const speed = Math.min(1, distance / 55);
      for (let index = 1; index <= steps; index++) {
        const ratio = index / steps;
        addDab(pointer.lastX < 0 ? x : pointer.lastX + dx * ratio, pointer.lastY < 0 ? y : pointer.lastY + dy * ratio, speed);
      }
      pointer.lastX = pointer.x = x;
      pointer.lastY = pointer.y = y;
      if (!frame) frame = requestAnimationFrame(draw);
    };
    function draw(now: number) {
      frame = 0;
      const dt = lastFrame ? Math.min(50, now - lastFrame) : 16;
      lastFrame = now;
      if (innerWidth !== previousWidth || innerHeight !== previousHeight) resize();
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.globalCompositeOperation = "destination-out";
      context.globalAlpha = 1 - Math.exp(-dt / 90);
      context.fillStyle = "#000";
      context.fillRect(0, 0, innerWidth, innerHeight);
      context.globalCompositeOperation = "screen";
      for (const dab of pending) {
        context.globalAlpha = dab.alpha;
        context.setTransform(scale, 0, 0, scale, 0, 0);
        const spriteIndex = dab.speed < .28 ? 0 : dab.speed < .68 ? 1 : 2;
        const sprite = glowSprites[spriteIndex];
        context.drawImage(sprite, dab.x - dab.size / 2, dab.y - dab.size / 2, dab.size, dab.size);
      }
      pending.length = 0;
      energy *= Math.exp(-dt / 90);
      context.globalCompositeOperation = "source-over";
      context.globalAlpha = 1;
      if (energy > .025 || pending.length) frame = requestAnimationFrame(draw);
      else { context.clearRect(0, 0, innerWidth, innerHeight); lastFrame = 0; }
    }
    resize();
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    function onVisibilityChange() {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
        pending.length = 0;
        energy = 0;
        context.clearRect(0, 0, innerWidth, innerHeight);
        lastFrame = 0;
      }
    }
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      cancelAnimationFrame(frame);
    };
  }, []);
  return <canvas ref={canvasRef} className="cursor-ink" aria-hidden="true"/>;
}

function InterfaceEffects() {
  const activeCardRef = useRef<HTMLElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reducedMotion;
    const hidePreview = () => {
      const preview = previewRef.current;
      if (!preview) return;
      preview.classList.remove("is-visible");
      preview.classList.add("is-burning");
      window.setTimeout(() => preview.classList.remove("is-burning"), 220);
    };
    const onOver = (event: PointerEvent) => {
      if (!finePointer) return;
      const target = (event.target as HTMLElement | null)?.closest<HTMLElement>(".subject-card");
      if (target === activeCardRef.current) return;
      activeCardRef.current?.classList.remove("is-hovered");
      activeCardRef.current = target;
      target?.classList.add("is-hovered");
      const preview = previewRef.current;
      if (!target || !preview) { hidePreview(); return; }
      const artwork = target.querySelector<HTMLElement>(".subject-card-art");
      const title = target.querySelector<HTMLElement>("h3");
      const index = target.querySelector<HTMLElement>(".course-index strong");
      const artCopy = artwork?.cloneNode(true) as HTMLElement | undefined;
      const heading = document.createElement("strong");
      heading.className = "subject-preview-title";
      heading.textContent = title?.textContent?.trim() || "Предмет";
      const label = document.createElement("span");
      label.className = "subject-preview-index";
      label.textContent = `УЧЕБНАЯ ТЕМА / ${index?.textContent?.trim() || "01"}`;
      preview.classList.remove("is-visible", "is-burning");
      void preview.offsetWidth;
      preview.replaceChildren(...[artCopy, label, heading].filter((node): node is Node => Boolean(node)));
      preview.dataset.art = artwork?.querySelector("svg")?.getAttribute("class") || "art-general";
      requestAnimationFrame(() => preview.classList.add("is-visible"));
    };
    const onMove = (event: PointerEvent) => {
      const preview = previewRef.current;
      if (!preview || !activeCardRef.current) return;
      const left = Math.min(event.clientX + 28, innerWidth - 350);
      const top = Math.min(event.clientY + 24, innerHeight - 245);
      preview.style.left = `${Math.max(14, left)}px`;
      preview.style.top = `${Math.max(14, top)}px`;
    };
    const onLeave = () => {
      activeCardRef.current?.classList.remove("is-hovered");
      activeCardRef.current = null;
      hidePreview();
    };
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
      document.addEventListener("pointerover", onOver, { passive: true });
      document.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }
    return () => {
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.body.classList.remove("has-reveal-motion");
      revealObserver?.disconnect();
    };
  }, []);
  return <div className="subject-hover-preview" ref={previewRef} aria-hidden="true" />;
}

function StudyCardStack({ className, stackRef }: { className: string; stackRef?: RefObject<HTMLDivElement | null> }) {
  return <div ref={stackRef} className={"study-card-stack "+className} aria-hidden="true">
    <div className="study-card study-card-one"><small>01 / БИОЛОГИЯ</small><strong>ЗАПИСИ<br/>О КЛЕТКЕ</strong><span>ЧИТАЙ · СПРАШИВАЙ · ПОВТОРЯЙ</span></div>
    <div className="study-card study-card-two"><small>02 / ФИЗИКА</small><strong>СИЛА<br/>И ДВИЖЕНИЕ</strong><span>РИС. 02 — ВЕКТОР</span></div>
    <div className="study-card study-card-three"><small>03 / ИСТОРИЯ</small><strong>ВРЕМЯ<br/>И ПАМЯТЬ</strong><span>ЗАМЕТКИ / А</span></div>
  </div>;
}

function LetterRun({ text, className, startIndex = 0 }: { text: string; className: string; startIndex?: number }) {
  return Array.from(text).map((letter, index) => <span className={className} data-glyph={startIndex + index} key={startIndex + index}>{letter === " " ? "\u00a0" : letter}</span>);
}

function IntroSequence({ exiting, onSkip, heroTitleRef }: { exiting: boolean; onSkip: () => void; heroTitleRef?: RefObject<HTMLHeadingElement | null> }) {
  const stackRef = useRef<HTMLDivElement>(null);
  const brandRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!exiting || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let flightLayer: HTMLDivElement | null = null;
    const flights: Animation[] = [];
    const stack = stackRef.current;
    const stackTarget = document.querySelector<HTMLElement>(".hero-study-stack");
    if (stack && stackTarget) {
      const from = stack.getBoundingClientRect();
      const to = stackTarget.getBoundingClientRect();
      const dx = to.left + to.width / 2 - (from.left + from.width / 2);
      const dy = to.top + to.height / 2 - (from.top + from.height / 2);
      stack.animate([
        { transform: "translate3d(0,0,0)" },
        { transform: `translate3d(${dx}px,${dy}px,0)` }
      ], { duration: 820, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" });
    }

    const brand = brandRef.current;
    const heroTitle = heroTitleRef?.current;
    if (!brand || !heroTitle) return;
    const destinations = new Map([...heroTitle.querySelectorAll<HTMLElement>(".hero-glyph")].map(glyph => [glyph.dataset.glyph, glyph]));
    const letters = [...brand.querySelectorAll<HTMLElement>(".intro-glyph")].flatMap((glyph, index) => {
      const target = destinations.get(glyph.dataset.glyph);
      return target ? [{ glyph, target, index, from: glyph.getBoundingClientRect(), to: target.getBoundingClientRect(), style: getComputedStyle(target) }] : [];
    });
    if (!letters.length) return;

    flightLayer = document.createElement("div");
    flightLayer.className = "intro-flight-layer";
    flightLayer.setAttribute("aria-hidden", "true");
    document.body.appendChild(flightLayer);
    brand.classList.add("is-flight");
    brand.style.animation = "none";
    letters.forEach(({ glyph, index, from, to, style }) => {
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      const initialTransform = `translate3d(${dx}px,${dy}px,0) scale(${from.width / to.width},${from.height / to.height})`;
      const flyer = document.createElement("span");
      flyer.className = "intro-flight-glyph";
      flyer.textContent = glyph.textContent;
      Object.assign(flyer.style, {
        left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px`,
        transform: initialTransform,
        fontFamily: style.fontFamily, fontSize: style.fontSize,
        fontWeight: style.fontWeight, fontStyle: style.fontStyle, lineHeight: style.lineHeight,
        letterSpacing: style.letterSpacing, color: style.color
      });
      flightLayer?.appendChild(flyer);
      const angle = (index % 2 ? 1 : -1) * (2 + (index % 3));
      const arc = 18 + (index % 4) * 5;
      const drift = (index % 2 ? 1 : -1) * (7 + (index % 3) * 3);
      flights.push(flyer.animate([
        { offset: 0, transform: `translate3d(${dx}px,${dy}px,0) scale(${from.width / to.width},${from.height / to.height})` },
        { offset: .48, transform: `translate3d(${dx * .46 + drift}px,${dy * .46 - arc}px,0) scale(1.035) rotate(${angle}deg)` },
        { offset: .84, transform: `translate3d(${dx * .07}px,${dy * .07 + 2}px,0) scale(.985) rotate(${-angle * .25}deg)` },
        { offset: .93, transform: "translate3d(0,-2px,0) scale(1.025,.99)" },
        { offset: 1, transform: "translate3d(0,0,0) scale(1,1) rotate(0deg)" }
      ], { duration: 840, delay: index * 14, easing: "cubic-bezier(.42,0,.2,1)", fill: "forwards" }));
    });
    brand.style.visibility = "hidden";
    return () => {
      flights.forEach(flight => flight.cancel());
      flightLayer?.remove();
    };
  }, [exiting, heroTitleRef]);
  return <div className={"intro-screen"+(exiting?" is-exiting":"")} role="status" aria-label="Загрузка учебного пространства">
    <div className="intro-topline"><span>УЧЕБНЫЙ ПЛАН / 001</span><span>ФОКУС — ЭТО ПРИВЫЧКА</span></div>
    <div className="intro-center"><div className="intro-brand" ref={brandRef} aria-hidden="true"><span className="intro-word"><LetterRun text="AI STUDY" className="intro-glyph"/></span><em className="intro-word"><LetterRun text="BUDDY." className="intro-glyph" startIndex={9}/></em></div><StudyCardStack className="intro-stack" stackRef={stackRef}/></div>
    <div className="intro-bottom"><span>AI STUDY BUDDY / 01—03</span><button type="button" onClick={onSkip}>ПРОПУСТИТЬ ↗</button></div>
  </div>;
}

function ActivityMap({ days }: { days: string[] }) {
  const counts = new Map<string, number>();
  days.forEach(day => counts.set(day, (counts.get(day) || 0) + 1));
  const today = new Date();
  const dates = Array.from({length: 91}, (_, i) => { const day = new Date(today); day.setDate(today.getDate() - 90 + i); return day.toLocaleDateString("sv-SE"); });
  return <div className={"activity-card"+(days.length<8?" activity-card-early":"")} data-reveal><div className="activity-head"><div><span className="eyebrow">Учебный ритм</span><h2>Каждый день имеет значение.</h2></div><span className="activity-total">{days.length} действий за 13 недель</span></div><div className="activity-grid" role="img" aria-label={"Календарь активности за 13 недель: " + days.length + " учебных действий"}>{dates.map(date => <span key={date} className={"activity-cell level-" + Math.min(4, counts.get(date) || 0)} title={date + ": " + (counts.get(date) || 0) + " действий"}/>)}</div><div className="activity-legend">Меньше <i className="activity-cell level-0"/><i className="activity-cell level-1"/><i className="activity-cell level-2"/><i className="activity-cell level-3"/><i className="activity-cell level-4"/> Больше</div></div>;
}

function Landing({ onOpen, introVisible, introExiting, onSkipIntro }: { onOpen: () => void; introVisible: boolean; introExiting: boolean; onSkipIntro: () => void }) {
  const heroTitleRef = useRef<HTMLHeadingElement>(null);
  return <>
    <CursorInk />
    <InterfaceEffects />
    {introVisible&&<IntroSequence exiting={introExiting} onSkip={onSkipIntro} heroTitleRef={heroTitleRef}/>}
    <Header onOpen={onOpen} />
    <main>
      <section className="hero shell">
        <div className="hero-copy" data-reveal><div className="eyebrow">САМОСТОЯТЕЛЬНАЯ УЧЁБА / 2026</div><h1 ref={heroTitleRef} className={"hero-title"+(introVisible?" is-intro-covered":"")} aria-label="AI STUDY BUDDY."><span className="hero-title-line" aria-hidden="true"><LetterRun text="AI STUDY" className="hero-glyph"/></span><em className="hero-title-line" aria-hidden="true"><LetterRun text="BUDDY." className="hero-glyph" startIndex={9}/></em></h1><div className="hero-intro"><p>Учебное пространство, где лекции превращаются в понимание. Материалы, вопросы и повторение — в одном ясном ритме.</p><div className="actions"><button className="btn" data-cursor-label="НАЧАТЬ" onClick={onOpen}>Начать подготовку <ArrowRight size={14} style={{display:"inline",marginLeft:8}} /></button><a className="link" href="#how">Смотреть процесс ↗</a></div></div></div>
        <div className="hero-art" data-reveal role="img" aria-label="Три карточки учебных материалов собираются в одном месте"><div className="hero-art-meta"><span>УЧЁБА / ЗАНЯТИЕ 01</span><span>ЧИТАЙ · СПРАШИВАЙ · ПОВТОРЯЙ</span></div><svg className="study-figure" viewBox="0 0 1200 600" role="presentation" aria-hidden="true"><defs><linearGradient id="paper-light" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f3f2ec"/><stop offset="1" stopColor="#d9d8d1"/></linearGradient></defs><rect width="1200" height="600" fill="url(#paper-light)"/><circle cx="970" cy="300" r="240" fill="#a1ff45"/><path d="M0 480 258 414 397 427 516 376 657 405 795 359 962 404 1200 351V600H0Z" fill="#c7c6bf"/><path d="M0 508h1200" stroke="#111210" strokeWidth="2"/><path d="M64 126h219M64 145h152" stroke="#111210" strokeWidth="7" opacity=".7"/><text x="64" y="100" fill="#111210" fontFamily="Arial,sans-serif" fontSize="16" fontWeight="700" letterSpacing="4">МЕСТО ДЛЯ ЯСНЫХ МЫСЛЕЙ</text><text x="78" y="558" fill="#111210" fontFamily="Arial,sans-serif" fontSize="15" fontWeight="700" letterSpacing="3">ТРИ ПРЕДМЕТА / ОДНО ПРОСТРАНСТВО</text></svg><StudyCardStack className="hero-study-stack"/><div className="hero-art-stamp">01<br/><span>УЧИСЬ<br/>С ФОКУСОМ</span></div></div>
      </section>
      <section id="how" className="section shell" data-reveal><div className="eyebrow">Один понятный процесс</div><h2>Меньше хаоса.<br />Больше ясности.</h2><div className="steps">
        {[["01","▤","Соберите материалы","Держите лекции каждого предмета в одном месте."],["02","✳","Спросите помощника","Разбирайте сложное с опорой на ваши конспекты."],["03","◉","Проверьте себя","Проходите тесты по темам из лекций."],["04","↗","Повторите главное","Увидьте ошибки и составьте план повторения."]].map(([n,s,t,d])=><div className="step" data-reveal key={n}><div className="number">{n}</div><div className="symbol">{s}</div><h3>{t}</h3><p>{d}</p></div>)}
      </div></section>
      <section id="workspace" className="feature shell" data-reveal><div><div className="eyebrow">Пространство для учёбы</div><h2>Всё на своих местах.</h2><p>Отдельный контекст для каждого предмета. Материалы, вопросы, тесты и результаты связаны между собой, чтобы подготовка была последовательной.</p><button className="btn light" onClick={onOpen}>Открыть пространство ↗</button></div><div className="preview" data-reveal><header>✳ AI Study Buddy <span style={{float:"right",color:"#89948b"}}>Мои предметы / Биология</span></header><h3 style={{font:"27px Georgia,serif",margin:"25px 0 15px"}}>Биология</h3><div className="preview-row">▤ &nbsp; Строение клетки <span>Лекция 01</span></div><div className="preview-row">▤ &nbsp; Клеточный цикл <span>Лекция 02</span></div><div className="preview-row">✳ &nbsp; Что стоит повторить? <span>Спросить помощника</span></div><div className="preview-row">◉ &nbsp; Проверка знаний <span>Начать тест</span></div></div></section>
    </main><footer className="footer"><div className="footer-meta"><span>© AI STUDY BUDDY / 2026</span><span>СОЗДАНО ИЗ ЛЮБОПЫТСТВА ↗</span></div><strong><span>УЧИСЬ</span><span>С ФОКУСОМ.</span></strong><div className="footer-bottom"><span>От лекции к пониманию.</span><span>01 — 04 / ПОДГОТОВКА</span></div></footer>
  </>;
}

export default function Home() {
  const [opened, setOpened] = useState(false);
  const [subjectView, setSubjectView] = useState<SubjectView>(() => {
    if (typeof window === "undefined") return "compact";
    try {
      const saved = localStorage.getItem(SUBJECT_VIEW_STORAGE);
      return saved === "compact" || saved === "tiles" ? saved : "compact";
    } catch { return "compact"; }
  });
  const [introVisible, setIntroVisible] = useState(true);
  const [introExiting, setIntroExiting] = useState(false);
  const skipIntro = () => {
    setIntroExiting(true);
    window.setTimeout(() => setIntroVisible(false), 1120);
  };
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setIntroVisible(false); return; }
    const exitTimer = window.setTimeout(() => setIntroExiting(true), 1700);
    const finishTimer = window.setTimeout(() => setIntroVisible(false), 2870);
    const skipOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") skipIntro(); };
    window.addEventListener("keydown", skipOnEscape);
    return () => { window.clearTimeout(exitTimer); window.clearTimeout(finishTimer); window.removeEventListener("keydown", skipOnEscape); };
  }, []);
  const [subjects, setSubjects] = useState<Subject[]>(() => {
    if (typeof window === "undefined") return starterSubjects;
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE) || "[]");
      const saved = Array.isArray(value) ? value : [];
      const unique = saved.filter((item: Subject, index: number, list: Subject[]) => item && item.name && list.findIndex(candidate => candidate.name.trim().toLowerCase() === item.name.trim().toLowerCase()) === index);
      const migrated = unique.map((item: Subject) => {
        const demo = starterSubjects.find(seed => seed.id === item.id);
        const firstDemoLecture = demo?.lectures[0];
        if (!firstDemoLecture) return item;
        const lectures = Array.isArray(item.lectures) ? item.lectures : [];
        return { ...item, lectures: lectures.map(lecture => lecture.id === firstDemoLecture.id ? { ...lecture, content: firstDemoLecture.content } : lecture) };
      });
      return [...starterSubjects.filter(demo => !migrated.some((item: Subject) => item.id === demo.id)), ...migrated];
    } catch { return starterSubjects; }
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
  useEffect(() => { try { localStorage.setItem(SUBJECT_VIEW_STORAGE, subjectView); } catch {} }, [subjectView]);
  useEffect(() => { try { localStorage.setItem("ai-study-buddy-activity", JSON.stringify(activity)); } catch {} }, [activity]);
  const recordActivity = () => setActivity(days => [...days, new Date().toLocaleDateString("sv-SE")]);
  const subject = subjects.find(x => x.id === selected);
  const readyMaterialCount = subjects.reduce((total, item) => total + item.lectures.filter(isReadyStudyMaterial).length, 0);
  const topicCount = subjects.reduce((total, item) => total + item.lectures.length, 0);
  const realLectures = subject?.lectures.filter(isReadyStudyMaterial) || [];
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
      const response = await fetch("/api/ai", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode,lectures:sourceLectures.map(({title,content})=>({title,content})),question:sentQuestion,count})});
      const data = await response.json();
      if (!response.ok) {
        if (!(demoMode && response.status === 503)) throw new Error(data.error || "Ошибка AI-сервиса");
        if (mode === "chat") update(subject.id, x => ({...x,messages:[...x.messages,{role:"ai",text:demoAnswer(subject.name, sourceLectures, sentQuestion)}]}));
        else { setQuiz(demoQuiz(subject.name, sourceLectures, count)); setAnswers({}); setFinished(false); }
      } else {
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
    <CursorInk />
    <InterfaceEffects />
    {introVisible&&<IntroSequence exiting={introExiting} onSkip={skipIntro}/>}
    <Header workspace onOpen={() => {setSelected(null);setTab("materials");}} subjectName={subject?.name} />
    <div className="app">
    <main className="main">{!subject ? <>
      <div className="workspace-hero" data-reveal><div><div className="eyebrow">УЧЕБНОЕ ПРОСТРАНСТВО <span className="hero-index">/ 01</span></div><h1>Мои<br/><em>предметы.</em></h1><p className="muted">Место, где лекции превращаются в понимание. Выберите тему, с которой продолжим.</p></div><div className="workspace-aside"><span className="aside-index">ВАША БИБЛИОТЕКА</span><strong>{String(subjects.length).padStart(2,"0")}<small> направлений</small></strong><button className="btn" onClick={()=>setModal("subject")}>＋ Добавить предмет</button></div></div>
      <div className="stats-strip" data-reveal><div><span>Готовые материалы</span><strong>{readyMaterialCount}</strong></div><div><span>Проверки знаний</span><strong>{subjects.reduce((n,x)=>n+x.attempts.length,0)}</strong></div><div><span>Темы предметов</span><strong>{topicCount}</strong></div><div className="stats-note">Начните с одного предмета<br/>и двигайтесь по шагам.</div></div>
      {activity.length ? <ActivityMap days={activity}/> : <div className="activity-first-step" data-reveal><div><span className="eyebrow">СЛЕДУЮЩИЙ ШАГ</span><h2>Начните с одной лекции.</h2><p>Откройте предмет и продолжите с подготовленного материала. История занятий появится здесь.</p></div><button className="btn" onClick={()=>document.getElementById("library")?.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}>Выбрать предмет<ArrowRight size={15}/></button></div>}
      <div id="library" className="course-heading library-heading" data-reveal><div><span className="eyebrow">БИБЛИОТЕКА <span className="hero-index">/ 02</span></span><h2>С чего<br/><em>начнём?</em></h2></div><div className="library-tools"><span className="muted">Откройте предмет, чтобы добавить материалы и заниматься в своём темпе.</span><div className="view-switch" role="group" aria-label="Вид предметов">
        {([{id:"list",label:"Список",Icon:AlignJustify},{id:"compact",label:"Две колонки",Icon:Grid2X2},{id:"tiles",label:"Крупные плитки",Icon:LayoutGrid}] as const).map(({id,label,Icon})=><button key={id} type="button" className={"view-switch-button"+(subjectView===id?" active":"")} aria-label={label} title={label} aria-pressed={subjectView===id} onClick={()=>setSubjectView(id)}><Icon size={16} strokeWidth={1.7}/></button>)}
      </div></div></div>
      {subjects.length ? <div className={"grid subject-library view-"+subjectView}>{subjects.map((x,i)=>{const readyCount=x.lectures.filter(isReadyStudyMaterial).length;const outlineCount=x.lectures.filter(isCourseOutline).length;return <button className="subject-card" key={x.id} onClick={()=>openSubject(x.id)}><span className="subject-card-art"><SubjectArtwork id={x.id} name={x.name}/><span className="art-index">ЗАМЕТКА / {String(i+1).padStart(2,"0")}</span></span><span className="course-index"><strong>{String(i+1).padStart(2,"0")}</strong><small>ПРЕДМЕТ</small></span><h3><span>{x.name}</span></h3><p>{readyCount} лекц. <span aria-hidden="true">·</span> {outlineCount?`${outlineCount} тем в плане`:`${x.attempts.length} тестов`}</p><span className="course-arrow">↗</span></button>})}</div> : <div className="empty"><BookOpen size={30}/><h3>Начните с одного предмета</h3><p>Добавьте дисциплину, затем лекции — и можно готовиться.</p><button className="btn" onClick={()=>setModal("subject")}>Создать предмет</button></div>}
    </> : <>
      <div className="head subject-detail-head">
        <div>
          <div className="eyebrow">ПРЕДМЕТ / {String(subjects.findIndex(item => item.id === subject.id) + 1).padStart(2, "0")}</div>
          <h1>{subject.name}</h1>
          <p className="muted">Лекций: {subject.lectures.filter(isReadyStudyMaterial).length} · Тем в плане: {subject.lectures.filter(isCourseOutline).length} · Проверок знаний: {subject.attempts.length}</p>
        </div>
        {tab==="materials" && <button className="btn" onClick={()=>setModal("lecture")}><FileText size={16}/>Добавить лекцию</button>}
      </div>
      <nav className="tabs subject-tabs" aria-label="Разделы предмета">
        <button className={"tab "+(tab==="materials"?"active":"")} onClick={()=>{setTab("materials");setError("");}}><BookOpen size={16}/>Лекции</button>
        <button className={"tab "+(tab==="chat"?"active":"")} onClick={()=>{setTab("chat");setError("");}}><MessageCircle size={16}/>Помощник</button>
        <button className={"tab "+(tab==="quiz"?"active":"")} onClick={()=>{setTab("quiz");setError("");}}><ListChecks size={16}/>Проверка знаний</button>
        <button className={"tab "+(tab==="progress"?"active":"")} onClick={()=>{setTab("progress");setError("");}}><ChartNoAxesColumn size={16}/>Прогресс</button>
      </nav>
      {tab==="materials" && (subject.lectures.length ? <section className="subject-content lecture-list" aria-label="Лекции предмета">
        {subject.lectures.some(isCourseOutline) && <div className="subject-note"><BookOpen size={17}/><p>Готовых материалов: {subject.lectures.filter(isReadyStudyMaterial).length}. Тем без конспекта: {subject.lectures.filter(isCourseOutline).length}. Добавьте свои заметки, чтобы помощник учитывал их.</p></div>}
        {subject.lectures.map((x,i)=>{
          const expanded = previewLecture === x.id;
          const outline = isCourseOutline(x);
          const format = outline ? "План курса" : x.kind === "demo" ? "Готовая лекция" : x.format || "Текст";
          return <article className={"lecture-item"+(expanded?" is-expanded":"")} data-reveal key={x.id}>
            <LectureFormatIcon format={x.format} demo={x.kind==="demo"}/>
            <div className="lecture-main">
              <div className="lecture-title-line"><span className="lecture-number">{String(i+1).padStart(2,"0")}</span><h2>{x.title}</h2></div>
              <div className="lecture-meta"><span>{format}</span><span>{outline?"Тема без конспекта":x.content.length.toLocaleString("ru-RU")+" знаков"}</span></div>
            </div>
            <div className="lecture-actions">
              <button className="lecture-open" aria-expanded={expanded} onClick={()=>setPreviewLecture(expanded?null:x.id)}>{expanded?"Свернуть":"Читать"}<ChevronDown size={16}/></button>
              <button className="lecture-delete" title="Удалить лекцию" aria-label={"Удалить лекцию «"+x.title+"»"} onClick={()=>update(subject.id,s=>({...s,lectures:s.lectures.filter(l=>l.id!==x.id)}))}><Trash2 size={16}/></button>
            </div>
            {expanded&&<div className="lecture-preview">
              <div className="lecture-preview-head"><span>ТЕКСТ / {format.toUpperCase()}</span><span>{x.content.length.toLocaleString("ru-RU")} знаков</span></div>
              <p>{x.content}</p>
            </div>}
          </article>;
        })}
        <p className="materials-footnote">Загруженные файлы разбираются в браузере. В пространстве сохраняется извлечённый текст.</p>
      </section> : <div className="empty subject-empty"><BookOpen size={30}/><h3>Добавьте первую лекцию</h3><p>Загрузите файл или вставьте текст — здесь будет собрана библиотека материалов по предмету.</p><button className="btn" onClick={()=>setModal("lecture")}><FileText size={16}/>Добавить лекцию</button></div>)}
      {tab==="chat" && <section className="subject-content chat-section"><p className="muted">Помощник отвечает по материалам этого предмета.</p><div className="chat">{subject.messages.length ? subject.messages.map((m,i)=><div className={"bubble "+m.role} key={i}>{m.text}</div>) : <div className="chat-empty"><MessageCircle size={28}/><p>С чего начнём?</p><span>Выберите подсказку или задайте свой вопрос по лекции.</span><div className="chat-suggestions">{[{label:"Объяснить тему",question:`Объясни простыми словами тему «${(realLectures[0]||subject.lectures[0])?.title||subject.name}».`},{label:"Задать вопрос",question:`Задай мне вопрос для самопроверки по теме «${(realLectures[0]||subject.lectures[0])?.title||subject.name}».`},{label:"Связать понятия",question:"Как эта тема связана с остальными материалами предмета?"}].map(suggestion=><button type="button" key={suggestion.label} disabled={busy} onClick={()=>setQuestion(suggestion.question)}>{suggestion.label}</button>)}</div></div>}</div><div className="compose"><input className="chat-input" value={question} onChange={e=>setQuestion(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")callAi("chat")}} placeholder="Например: объясни главную идею темы…" aria-label="Вопрос помощнику"/><button className="btn" disabled={busy||!subject.lectures.length||!question.trim()} onClick={()=>callAi("chat")}>{busy?"Готовлю ответ…":"Спросить"}<ArrowRight size={15}/></button></div></section>}
      {tab==="quiz" && <section className="subject-content quiz-section">{!quiz.length ? <div className="empty quiz-start"><ListChecks size={30}/><h3>Проверьте понимание</h3><p>Соберите короткий тест по темам и материалам этого предмета.</p><label className="field"><span>Количество вопросов</span><input type="number" min={3} max={15} value={count} onChange={e=>setCount(Number(e.target.value))}/></label><button className="btn" disabled={busy||!subject.lectures.length} onClick={()=>callAi("quiz")}>{busy?"Готовлю тест…":"Составить тест"}<ArrowRight size={15}/></button></div> : <>
        <div className="quiz-toolbar"><span>{quiz.length} вопросов · тренировочная попытка</span><button className="btn ghost" onClick={()=>{setQuiz([]);setFinished(false);}}>Завершить просмотр</button></div>
        {quiz.map((q,i)=><article className="quiz-card" data-reveal key={i}><div className="eyebrow">ВОПРОС {String(i+1).padStart(2,"0")} / {String(quiz.length).padStart(2,"0")} <span className="quiz-topic">· {q.topic}</span></div><h3>{q.question}</h3><div className="quiz-options">{q.options.map((option,j)=><button key={j} disabled={finished} onClick={()=>setAnswers(a=>({...a,[i]:j}))} className={"option "+(answers[i]===j?"selected":"")}><span className="option-letter">{String.fromCharCode(65+j)}</span><span>{option}</span></button>)}</div>{finished && <p className="notice">{answers[i]===q.answer?"Верно. ":"Верный ответ: "+q.options[q.answer]+". "}{q.explanation}</p>}</article>)}
        {finished ? <div className="quiz-card quiz-result"><div className="eyebrow">РЕЗУЛЬТАТ ПОПЫТКИ</div><div className="big-score">{Math.round(quiz.reduce((n,q,i)=>n+(answers[i]===q.answer?1:0),0)/quiz.length*100)}%</div><p>Это результат текущего теста, а не общая оценка знаний.</p><h3>Темы для повторения</h3><p>{[...new Set(quiz.filter((q,i)=>answers[i]!==q.answer).map(q=>q.topic))].join(", ")||"Ошибок нет — можно перейти к следующей теме."}</p><button className="btn ghost" onClick={()=>{setQuiz([]);setFinished(false);}}>К экрану теста</button></div> : <button className="btn quiz-submit" disabled={Object.keys(answers).length!==quiz.length} onClick={finishQuiz}>Проверить ответы<ArrowRight size={15}/></button>}
      </>}</section>}
      {tab==="progress" && <section className="subject-content progress-section"><div className="progress-heading"><div className="eyebrow">ВАША ПРАКТИКА</div><h2>История проверок</h2><p>Результаты попыток и темы, к которым стоит вернуться.</p></div>{subject.attempts.length ? <><div className="progress-list">{subject.attempts.map(a=><article className="progress-row" key={a.id}><div className="progress-date"><span>{new Date(a.date).toLocaleDateString("ru-RU",{day:"2-digit",month:"short"})}</span><small>{a.score} из {a.total} верных ответов</small></div><div className="progress-topics">{a.weakTopics.length ? <><span>ПОВТОРИТЬ</span><strong>{a.weakTopics.join(", ")}</strong></> : <strong>Все ответы верны</strong>}</div><strong className="progress-score">{Math.round(a.score/a.total*100)}%</strong></article>)}</div><div className="subject-note progress-note"><BookOpen size={17}/><p>Начните повторение с тем, где были ошибки, затем пройдите новый тест.</p></div></> : <div className="empty"><ChartNoAxesColumn size={30}/><h3>Начните с первой проверки</h3><p>После теста здесь появятся ваши результаты и темы для повторения.</p><button className="btn" onClick={()=>setTab("quiz")}><ListChecks size={16}/>Перейти к тесту</button></div>}</section>}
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
