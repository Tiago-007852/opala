import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, Pause, Play, Plus } from "lucide-react";
import type { MenuItem } from "../types";
import { categories } from "../data/categories";
import { featuredDishIds } from "../data/featured";
import { getDishPhoto } from "../utils/photos";
import { formatKz } from "../utils/format";
import Ornament from "./Ornament";

const AUTOPLAY_MS = 5500;
const ease = [0.22, 1, 0.36, 1] as const;

const categoryLabel = (id: string) => categories.find(c => c.id === id)?.label ?? id;

type Props = {
  items: MenuItem[];
  onOpen: (item: MenuItem) => void;
  onSeeCategory: (categoryId: string) => void;
};

export default function FeaturedCarousel({ items, onOpen, onSeeCategory }: Props) {
  const slides = useMemo(
    () =>
      featuredDishIds
        .map(id => items.find(i => i.id === id))
        .filter((i): i is MenuItem => !!i)
        .map(item => ({ item, photo: getDishPhoto(item).src }))
        .filter(s => !!s.photo) as { item: MenuItem; photo: string }[],
    [items]
  );

  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [paused, setPaused] = useState(false);   // pausa temporária (rato por cima / toque)
  const [stopped, setStopped] = useState(false); // pausa escolhida pelo cliente
  const [visible, setVisible] = useState(true);
  const reduceMotion = useReducedMotion();
  const rootRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLDivElement>(null);

  const count = slides.length;
  const go = useCallback(
    (next: number, dir?: number) => {
      if (!count) return;
      const n = (next + count) % count;
      setDirection(dir ?? (n > index ? 1 : -1));
      setIndex(n);
    },
    [count, index]
  );
  const next = useCallback(() => go(index + 1, 1), [go, index]);
  const prev = useCallback(() => go(index - 1, -1), [go, index]);

  // Só anda quando o carrossel está no ecrã
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const running = !paused && !stopped && visible && !reduceMotion && count > 1;

  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(next, AUTOPLAY_MS);
    return () => window.clearTimeout(t);
  }, [running, next, index]);

  // Mantém a miniatura ativa visível na faixa (telemóvel)
  useEffect(() => {
    const rail = railRef.current;
    const active = rail?.querySelector<HTMLElement>(`[data-index="${index}"]`);
    if (rail && active) {
      rail.scrollTo({ left: active.offsetLeft - rail.clientWidth / 2 + active.clientWidth / 2, behavior: "smooth" });
    }
  }, [index]);

  if (!count) return null;
  const { item, photo } = slides[index];

  const imageVariants = {
    enter: (d: number) => ({ opacity: 0, x: d * 60, scale: 1.08 }),
    center: { opacity: 1, x: 0, scale: 1 },
    exit: (d: number) => ({ opacity: 0, x: d * -60, scale: 0.98 }),
  };

  return (
    <section
      ref={rootRef}
      aria-roledescription="carrossel"
      aria-label="Destaques da casa"
      className="relative py-20 md:py-24 overflow-hidden"
      onKeyDown={e => {
        if (e.key === "ArrowRight") next();
        if (e.key === "ArrowLeft") prev();
      }}
    >
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-white via-brand-mist to-white" />
      <div aria-hidden="true" className="absolute top-1/3 -left-40 w-[520px] h-[520px] rounded-full bg-brand-light/25 blur-[120px]" />
      <div aria-hidden="true" className="absolute bottom-0 -right-40 w-[460px] h-[460px] rounded-full bg-brand/15 blur-[120px]" />

      <div className="relative max-w-6xl mx-auto px-6">
        <div className="text-center mb-10 md:mb-14">
          <span className="text-brand-deep text-xs uppercase tracking-[0.3em] font-semibold block mb-2">Destaques da casa</span>
          <h2 className="text-3xl md:text-4xl font-serif tracking-wide">Os favoritos de cada secção</h2>
          <Ornament className="mt-5" />
        </div>

        <div
          className="relative grid md:grid-cols-[1.15fr_1fr] gap-0 md:gap-0 rounded-[2rem] bg-white border border-line shadow-[0_50px_100px_-50px_rgba(43,114,181,0.55)] overflow-hidden"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          {/* Foto */}
          <div className="relative h-72 sm:h-96 md:h-[480px] overflow-hidden bg-brand-mist">
            <AnimatePresence initial={false} custom={direction} mode="popLayout">
              <motion.div
                key={item.id}
                custom={direction}
                variants={imageVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: reduceMotion ? 0 : 0.9, ease }}
                drag={count > 1 ? "x" : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.18}
                onDragStart={() => setPaused(true)}
                onDragEnd={(_, info) => {
                  setPaused(false);
                  if (info.offset.x < -60 || info.velocity.x < -400) next();
                  else if (info.offset.x > 60 || info.velocity.x > 400) prev();
                }}
                className="absolute inset-0 cursor-grab active:cursor-grabbing touch-pan-y"
              >
                <motion.img
                  src={photo}
                  alt={item.name}
                  draggable={false}
                  initial={{ scale: 1 }}
                  animate={{ scale: reduceMotion ? 1 : 1.07 }}
                  transition={{ duration: AUTOPLAY_MS / 1000 + 1, ease: "linear" }}
                  className="w-full h-full object-cover select-none pointer-events-none"
                />
              </motion.div>
            </AnimatePresence>

            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink/45 via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:via-transparent md:to-white/10 pointer-events-none" />

            {/* Contador */}
            <div className="absolute top-5 left-5 flex items-center gap-2 rounded-full bg-white/85 backdrop-blur px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.2em] text-ink shadow-sm pointer-events-none">
              <span className="text-brand-deep">{String(index + 1).padStart(2, "0")}</span>
              <span className="w-5 h-px bg-ink/30" />
              <span className="text-ink/50">{String(count).padStart(2, "0")}</span>
            </div>

            {/* Setas */}
            {count > 1 && (
              <div className="absolute bottom-5 right-5 flex gap-2">
                <button
                  onClick={prev}
                  aria-label="Prato anterior"
                  className="w-11 h-11 rounded-full bg-white/90 backdrop-blur border border-white text-ink hover:bg-white hover:text-brand-deep shadow-lg flex items-center justify-center transition-all hover:-translate-x-0.5"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={next}
                  aria-label="Próximo prato"
                  className="w-11 h-11 rounded-full btn-primary text-white shadow-lg flex items-center justify-center transition-all hover:translate-x-0.5"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Texto */}
          <div className="relative p-7 sm:p-10 md:p-12 flex flex-col justify-center min-h-[320px]">
            <div aria-hidden="true" className="absolute inset-0 bg-pattern-soft opacity-[0.07]" />
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: reduceMotion ? 0 : 0.5, ease }}
                className="relative"
                aria-live="polite"
              >
                <span className="inline-flex items-center gap-2 rounded-full bg-brand-soft border border-brand/20 px-3.5 py-1 text-[10px] uppercase tracking-[0.25em] font-semibold text-brand-deep">
                  {categoryLabel(item.category)}
                </span>
                <h3 className="mt-5 text-3xl sm:text-4xl md:text-[2.6rem] font-serif leading-[1.1] text-ink">{item.name}</h3>
                <span className="block h-px w-16 bg-gradient-to-r from-brand to-brand-light my-5" />
                <p className="text-ink/60 font-light leading-relaxed line-clamp-3 min-h-[3lh]">
                  {item.description || "Preparado na hora, com todo o cuidado e o sabor da casa Opala."}
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
                  <span className="text-3xl font-serif font-semibold text-brand-deep whitespace-nowrap">Kz {formatKz(item.price)}</span>
                  <div className="flex gap-2.5">
                    <button
                      onClick={() => onOpen(item)}
                      className="btn-primary text-white font-bold py-3 px-6 rounded-full tracking-widest text-[11px] uppercase flex items-center gap-2"
                    >
                      <Plus className="w-3.5 h-3.5" /> Pedir
                    </button>
                    <button
                      onClick={() => onSeeCategory(item.category)}
                      className="btn-ghost font-bold py-3 px-5 rounded-full tracking-widest text-[11px] uppercase"
                    >
                      Ver secção
                    </button>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Barra de progresso + pausa */}
            {count > 1 && (
              <div className="relative mt-9 flex items-center gap-3">
                <div className="flex-1 h-[3px] rounded-full bg-line overflow-hidden">
                  <motion.div
                    key={`${index}-${running}`}
                    className="h-full bg-gradient-to-r from-brand-light to-brand-deep origin-left"
                    initial={{ scaleX: running ? 0 : 1 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: running ? AUTOPLAY_MS / 1000 : 0, ease: "linear" }}
                    style={{ opacity: running ? 1 : 0.35 }}
                  />
                </div>
                <button
                  onClick={() => setStopped(s => !s)}
                  aria-label={stopped ? "Retomar carrossel" : "Pausar carrossel"}
                  className="w-8 h-8 rounded-full border border-line text-ink/60 hover:text-brand-deep hover:border-brand/40 flex items-center justify-center transition-colors"
                >
                  {stopped ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Miniaturas */}
        {count > 1 && (
          <div
            ref={railRef}
            role="tablist"
            aria-label="Escolher prato em destaque"
            className="mt-5 flex md:grid md:grid-cols-8 gap-3 overflow-x-auto pt-2 pb-3 -mx-6 px-6 md:mx-0 md:px-0 snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {slides.map((s, i) => {
              const active = i === index;
              return (
                <button
                  key={s.item.id}
                  data-index={i}
                  role="tab"
                  aria-selected={active}
                  aria-label={`${categoryLabel(s.item.category)}: ${s.item.name}`}
                  onClick={() => go(i)}
                  className={`group relative shrink-0 w-28 md:w-auto snap-center text-left rounded-2xl p-1.5 border transition-all duration-500 ${
                    active ? "bg-white border-brand/50 shadow-[0_18px_36px_-20px_rgba(43,114,181,0.7)] -translate-y-1" : "bg-white/60 border-line hover:border-brand/30 hover:bg-white"
                  }`}
                >
                  <div className="relative h-16 rounded-xl overflow-hidden">
                    <img
                      src={s.photo}
                      alt=""
                      className={`w-full h-full object-cover transition-all duration-500 ${active ? "" : "grayscale-[35%] opacity-75 group-hover:opacity-100 group-hover:grayscale-0"}`}
                    />
                  </div>
                  <span className={`block mt-1.5 px-1 text-[9px] uppercase tracking-[0.06em] font-semibold whitespace-nowrap ${active ? "text-brand-deep" : "text-ink/50"}`}>
                    {categoryLabel(s.item.category)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
