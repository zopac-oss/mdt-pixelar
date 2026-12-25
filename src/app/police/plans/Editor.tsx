"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import {
  ArrowRight, ChevronLeft, ChevronRight, Circle, Copy, Eraser, FileEdit, Globe, ImagePlus, LayoutGrid, Layers, Minus,
  MousePointer2, Pencil, Play, Plus, Redo2, Save, Share2, Square, Trash2, Type, Undo2, Upload, X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { formatDate, formatTime } from "@/lib/data/format";
import { shrinkPhoto } from "../citizens/photo";
import { imagesOf, usePhotoPaste } from "@/components/photo-paste";
import { deletePlan, savePlan } from "./actions";
import { SlideView, isBox } from "./SlideView";
import { COLORS, EMOJIS, H, LIMITS, PRESETS, W, type ItemType, type OpPlan, type PlanItem, type PlanStatus, type Slide } from "./types";

type Tool = "select" | "pen" | "eraser" | "line" | "arrow" | "rect" | "ellipse" | "text";
type Drag = {
  mode: "move" | "se" | "rot" | "p1" | "p2" | "pen" | "end" | "draw" | "erase";
  id?: string;
  start: { x: number; y: number };
  orig?: PlanItem;
  before: Slide[];
};

const TOOLS: { id: Tool; label: string; icon: typeof Pencil }[] = [
  { id: "select", label: "Sélection", icon: MousePointer2 },
  { id: "pen", label: "Crayon", icon: Pencil },
  { id: "eraser", label: "Gomme", icon: Eraser },
  { id: "line", label: "Ligne", icon: Minus },
  { id: "arrow", label: "Flèche", icon: ArrowRight },
  { id: "rect", label: "Rectangle", icon: Square },
  { id: "ellipse", label: "Ellipse", icon: Circle },
  { id: "text", label: "Texte", icon: Type },
];

const uid = () => Math.random().toString(36).slice(2, 10);
const blank = (n: number): Slide => ({ id: uid(), name: n === 1 ? "Nouvelle diapositive" : `Diapositive ${n}`, items: [] });
const round = (n: number) => Math.round(n);

export function Editor({
  plan,
  editable,
  deletable,
  author,
  editor,
}: {
  plan: OpPlan | null;
  editable: boolean;
  deletable: boolean;
  author?: string;
  editor?: string;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(plan?.title ?? "Nouveau plan");
  const [status, setStatus] = useState<PlanStatus>(plan?.status ?? "Brouillon");
  const [slides, setSlides] = useState<Slide[]>(plan?.slides.length ? plan.slides : [blank(1)]);
  const [curRaw, setCur] = useState(0);
  // Après une annulation, la diapositive ouverte peut ne plus exister
  const cur = Math.min(curRaw, slides.length - 1);
  const [sel, setSel] = useState<string | null>(null);
  const [tool, setTool] = useState<Tool>("select");
  const [color, setColor] = useState("#ff6b6b");
  const [stroke, setStroke] = useState(5);
  const [past, setPast] = useState<Slide[][]>([]);
  const [future, setFuture] = useState<Slide[][]>([]);
  const [dirty, setDirty] = useState(!plan);
  const [tab, setTab] = useState<"elements" | "slide" | "share">("elements");
  const [presenting, setPresenting] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "error" | "info"; text: string } | null>(null);
  const [saved, setSaved] = useState({ version: plan?.version ?? 0, at: plan?.updatedAt, by: editor });
  const [confirm, setConfirm] = useState<string | null>(null);
  const [customEmoji, setCustomEmoji] = useState("");
  const [saving, start] = useTransition();
  const svg = useRef<SVGSVGElement>(null);
  const zone = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const labelField = useRef<HTMLTextAreaElement>(null);
  const drag = useRef<Drag | null>(null);
  const readOnly = !editable;

  const slide = slides[cur];
  const selected = slide.items.find((i) => i.id === sel) ?? null;

  // Les messages d'aide s'effacent seuls pour laisser la place au plan
  useEffect(() => {
    if (msg?.tone !== "info") return;
    const t = setTimeout(() => setMsg(null), 4000);
    return () => clearTimeout(t);
  }, [msg]);

  /* ---------- Historique ---------- */

  const remember = useCallback((before: Slide[]) => {
    setPast((p) => [...p.slice(-60), before]);
    setFuture([]);
    setDirty(true);
  }, []);
  const change = (fn: (s: Slide[]) => Slide[], record = true) => {
    if (record) remember(slides);
    setSlides(fn);
    setDirty(true);
  };
  const editSlide = (fn: (s: Slide) => Slide, record = true) => change((all) => all.map((s, i) => (i === cur ? fn(s) : s)), record);
  const editItem = (id: string, patch: Partial<PlanItem>, record = true) =>
    editSlide((s) => ({ ...s, items: s.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) }), record);

  const undo = () => {
    if (!past.length) return;
    setFuture((f) => [slides, ...f]);
    setSlides(past[past.length - 1]);
    setPast(past.slice(0, -1));
    setDirty(true);
  };
  const redo = () => {
    if (!future.length) return;
    setPast((p) => [...p, slides]);
    setSlides(future[0]);
    setFuture(future.slice(1));
    setDirty(true);
  };

  /* ---------- Clavier (pratique sur ordinateur, jamais indispensable) ---------- */

  useEffect(() => {
    if (readOnly || presenting) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]")) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && k === "y") {
        e.preventDefault();
        redo();
      } else if ((k === "delete" || k === "backspace") && sel) {
        e.preventDefault();
        editSlide((s) => ({ ...s, items: s.items.filter((i) => i.id !== sel) }));
        setSel(null);
      } else if (k === "escape") setSel(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  /* ---------- Photo de fond ---------- */

  const setBackground = async (files: File[] | FileList | null) => {
    const img = imagesOf(files)[0];
    if (!img || readOnly) return;
    try {
      let data = await shrinkPhoto(img, 1600, 0.8);
      if (data.length > LIMITS.bg) data = await shrinkPhoto(img, 1200, 0.7);
      editSlide((s) => ({ ...s, bg: data }));
      setMsg({ tone: "info", text: "Photo importée. Choisissez le crayon, une forme ou un élément pour dessiner dessus." });
    } catch {
      setMsg({ tone: "error", text: "Cette image est illisible." });
    }
  };
  usePhotoPaste(zone, (f) => void setBackground(f), !readOnly);

  /* ---------- Ajout d'éléments ---------- */

  const place = (item: Omit<PlanItem, "id">, at?: { x: number; y: number }) => {
    const n = slide.items.length;
    const x = at ? at.x - (item.type === "arrow" || item.type === "line" ? item.w / 2 : item.w / 2) : W / 2 - item.w / 2 + ((n * 30) % 240) - 120;
    const y = at ? at.y - item.h / 2 : H / 2 - item.h / 2 + ((n * 30) % 180) - 90;
    const it: PlanItem = { ...item, id: uid(), x: round(x), y: round(y) };
    editSlide((s) => ({ ...s, items: [...s.items, it] }));
    setSel(it.id);
    setTool("select");
    setTab("elements");
    return it;
  };
  const addPreset = (key: string, at?: { x: number; y: number }) => {
    const p = PRESETS.find((x) => x.key === key);
    if (!p) return;
    place(
      {
        type: p.type,
        x: 0,
        y: 0,
        w: p.w,
        h: p.h,
        color: p.color,
        emoji: p.emoji,
        fill: p.fill,
        stroke: p.type === "arrow" || p.type === "ellipse" ? 6 : undefined,
        label: p.type === "text" ? "Texte" : p.type === "arrow" ? undefined : p.label,
        size: p.type === "text" ? 30 : undefined,
      },
      at,
    );
  };
  const addEmoji = (emoji: string, at?: { x: number; y: number }) => {
    const e = emoji.trim().slice(0, 16);
    if (e) place({ type: "icon", x: 0, y: 0, w: 80, h: 80, color, emoji: e }, at);
  };

  /* ---------- Dessin à la souris ou au doigt ---------- */

  const pointOf = (e: { clientX: number; clientY: number }) => {
    const m = svg.current?.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };
  const itemAt = (clientX: number, clientY: number) =>
    (document.elementFromPoint(clientX, clientY) as Element | null)?.closest("[data-item]")?.getAttribute("data-item") ?? null;

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (readOnly || e.button > 0) return;
    const p = pointOf(e);
    const target = e.target as Element;
    const handle = target.closest("[data-handle]")?.getAttribute("data-handle");
    const hit = target.closest("[data-item]")?.getAttribute("data-item") ?? null;
    const before = slides;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === "select") {
      if (handle && selected) {
        drag.current = { mode: handle as Drag["mode"], id: selected.id, start: p, orig: selected, before };
      } else if (hit) {
        setSel(hit);
        drag.current = { mode: "move", id: hit, start: p, orig: slide.items.find((i) => i.id === hit), before };
      } else setSel(null);
      return;
    }
    if (tool === "eraser") {
      drag.current = { mode: "erase", start: p, before };
      if (hit) editSlide((s) => ({ ...s, items: s.items.filter((i) => i.id !== hit) }), false);
      return;
    }
    if (tool === "text") {
      const it = place({ type: "text", x: 0, y: 0, w: 280, h: 50, color: color === "#0b0f19" ? "#ffffff" : color, label: "", size: 30 }, { x: p.x + 140, y: p.y + 25 });
      setTimeout(() => labelField.current?.focus(), 50);
      setSel(it.id);
      return;
    }
    const base = { id: uid(), x: round(p.x), y: round(p.y), w: 0, h: 0, color, stroke };
    const it: PlanItem =
      tool === "pen" ? { ...base, type: "pen", points: [0, 0] } : { ...base, type: tool as ItemType, fill: false };
    setSlides((all) => all.map((s, i) => (i === cur ? { ...s, items: [...s.items, it] } : s)));
    drag.current = { mode: tool === "pen" ? "pen" : tool === "line" || tool === "arrow" ? "end" : "draw", id: it.id, start: p, before };
  };

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    const p = pointOf(e);
    const dx = p.x - d.start.x;
    const dy = p.y - d.start.y;
    if (d.mode === "erase") {
      const hit = itemAt(e.clientX, e.clientY);
      if (hit) setSlides((all) => all.map((s, i) => (i === cur ? { ...s, items: s.items.filter((x) => x.id !== hit) } : s)));
      return;
    }
    const update = (fn: (it: PlanItem) => PlanItem) =>
      setSlides((all) => all.map((s, i) => (i === cur ? { ...s, items: s.items.map((it) => (it.id === d.id ? fn(it) : it)) } : s)));
    const o = d.orig;
    switch (d.mode) {
      case "move":
        if (o) update((it) => ({ ...it, x: round(o.x + dx), y: round(o.y + dy) }));
        break;
      case "se":
        if (o) {
          // Le déplacement du coin est lu dans le repère de l'élément tourné
          const r = ((o.rot ?? 0) * Math.PI) / 180;
          const lx = dx * Math.cos(r) + dy * Math.sin(r);
          const ly = -dx * Math.sin(r) + dy * Math.cos(r);
          let w = Math.max(20, o.w + lx);
          let h = Math.max(20, o.h + ly);
          if (o.type === "icon") w = h = Math.max(w, h);
          update((it) => ({ ...it, w: round(w), h: round(h) }));
        }
        break;
      case "rot":
        if (o) {
          const a = (Math.atan2(p.y - (o.y + o.h / 2), p.x - (o.x + o.w / 2)) * 180) / Math.PI + 90;
          let deg = ((Math.round(a) % 360) + 360) % 360;
          if (deg > 180) deg -= 360;
          // Petit aimant sur les angles droits
          for (const s of [-180, -90, 0, 90, 180]) if (Math.abs(deg - s) < 5) deg = s;
          update((it) => ({ ...it, rot: deg }));
        }
        break;
      case "p1":
        if (o) update((it) => ({ ...it, x: round(p.x), y: round(p.y), w: round(o.x + o.w - p.x), h: round(o.y + o.h - p.y) }));
        break;
      case "p2":
      case "end":
        update((it) => ({ ...it, w: round(p.x - it.x), h: round(p.y - it.y) }));
        break;
      case "draw":
        update((it) => ({ ...it, x: round(Math.min(d.start.x, p.x)), y: round(Math.min(d.start.y, p.y)), w: round(Math.abs(dx)), h: round(Math.abs(dy)) }));
        break;
      case "pen":
        update((it) => {
          const pts = it.points ?? [];
          const lx = round(p.x - it.x);
          const ly = round(p.y - it.y);
          if (pts.length >= LIMITS.points * 2) return it;
          if (Math.hypot(lx - pts[pts.length - 2], ly - pts[pts.length - 1]) < 4) return it;
          return { ...it, points: [...pts, lx, ly] };
        });
        break;
    }
  };

  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    let next = slides;
    // Un trait ou une forme trop petits (simple clic) ne sont pas gardés
    if (d.mode === "pen" || d.mode === "end" || d.mode === "draw") {
      next = slides.map((s, i) => {
        if (i !== cur) return s;
        return {
          ...s,
          items: s.items.filter((it) => {
            if (it.id !== d.id) return true;
            if (it.type === "pen") return (it.points?.length ?? 0) >= 4;
            if (it.type === "line" || it.type === "arrow") return Math.hypot(it.w, it.h) > 12;
            return it.w > 8 && it.h > 8;
          }),
        };
      });
      setSlides(next);
    }
    if (JSON.stringify(next[cur]?.items) !== JSON.stringify(d.before[cur]?.items)) remember(d.before);
  };

  const onDrop = (e: React.DragEvent<SVGSVGElement>) => {
    if (readOnly) return;
    e.preventDefault();
    const at = pointOf(e);
    const files = imagesOf(e.dataTransfer.files);
    if (files.length) return void setBackground(files);
    const preset = e.dataTransfer.getData("text/x-plan-preset");
    if (preset) return addPreset(preset, at);
    const emoji = e.dataTransfer.getData("text/x-plan-emoji");
    if (emoji) addEmoji(emoji, at);
  };

  /* ---------- Diapositives ---------- */

  const addSlide = () => {
    if (slides.length >= LIMITS.slides) return setMsg({ tone: "error", text: `${LIMITS.slides} diapositives au plus.` });
    change((all) => [...all, blank(all.length + 1)]);
    setCur(slides.length);
    setSel(null);
  };
  const duplicateSlide = () => {
    if (slides.length >= LIMITS.slides) return setMsg({ tone: "error", text: `${LIMITS.slides} diapositives au plus.` });
    const copy: Slide = { ...slide, id: uid(), name: `${slide.name} (copie)`, items: slide.items.map((it) => ({ ...it, id: uid() })) };
    change((all) => [...all.slice(0, cur + 1), copy, ...all.slice(cur + 1)]);
    setCur(cur + 1);
    setSel(null);
  };
  const moveSlide = (dir: -1 | 1) => {
    const to = cur + dir;
    if (to < 0 || to >= slides.length) return;
    change((all) => {
      const a = [...all];
      [a[cur], a[to]] = [a[to], a[cur]];
      return a;
    });
    setCur(to);
  };
  const removeSlide = () => {
    if (slides.length < 2) return;
    change((all) => all.filter((_, i) => i !== cur));
    setCur(Math.max(0, cur - 1));
    setSel(null);
    setConfirm(null);
  };

  /* ---------- Enregistrement ---------- */

  const save = () => {
    setMsg(null);
    start(async () => {
      const r = await savePlan({ id: plan?.id, title, status, slides });
      if (r.error) return setMsg({ tone: "error", text: r.error });
      setDirty(false);
      setSaved({ version: r.version ?? 0, at: r.updatedAt, by: "vous" });
      setMsg({ tone: "ok", text: status === "Public" ? "Plan enregistré et visible par tous." : "Brouillon enregistré : vous seul le voyez." });
      if (!plan && r.id) router.replace(`/police/plans/${r.id}`);
    });
  };
  const remove = () => {
    if (!plan) return;
    start(async () => {
      const r = await deletePlan(plan.id);
      if (r.error) return setMsg({ tone: "error", text: r.error });
      router.push("/police/plans");
    });
  };
  const leave = () => {
    if (dirty && !readOnly && confirm !== "leave") return setConfirm("leave");
    router.push("/police/plans");
  };

  const canvasCursor = readOnly ? "default" : tool === "select" ? "default" : tool === "eraser" ? "cell" : "crosshair";

  return (
    // data-wide-page : la page prend toute la largeur et toute la hauteur de l'écran (voir globals.css)
    <div data-wide-page className="flex flex-col gap-3 lg:h-[calc(100dvh-var(--topbar-h)-24px)] lg:min-h-[560px]">
      {/* En-tête : nom du plan, état, actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-[min(100%,18rem)] flex-1 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-[var(--radius)] border border-line-strong bg-accent-soft text-accent">
            <MapIconSmall />
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-x-3 text-[10.5px] font-semibold tracking-[0.12em] text-accent uppercase">
              Plans opérationnels
              {!readOnly && (
                <span className="flex items-center gap-3 tracking-normal normal-case">
                  <span className={cn("flex items-center gap-1", status === "Public" ? "text-ok" : "text-warn")}>
                    {status === "Public" ? <Globe aria-hidden className="size-3" /> : <FileEdit aria-hidden className="size-3" />}
                    {status}
                  </span>
                  <span className={cn("flex items-center gap-1", dirty ? "text-warn" : "text-text-3")}>
                    <span className="size-1.5 rounded-full bg-current" />
                    {dirty ? "Non enregistré" : `Version ${saved.version}`}
                  </span>
                </span>
              )}
            </p>
            {readOnly ? (
              <p className="truncate text-[18px] font-semibold tracking-[-0.01em]">{title}</p>
            ) : (
              <input
                aria-label="Nom du plan"
                value={title}
                maxLength={LIMITS.title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setDirty(true);
                }}
                className="-ml-1.5 h-9 w-full rounded-[var(--radius-sm)] border border-transparent bg-transparent px-1.5 text-[18px] font-semibold outline-none hover:border-line-strong focus:border-accent focus:bg-bg"
              />
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={leave} className={cn("btn h-10", confirm === "leave" ? "btn-danger" : "btn-ghost")}>
            <ChevronLeft aria-hidden className="size-4" />
            {confirm === "leave" ? "Quitter sans enregistrer ?" : "Tous les plans"}
          </button>
          {readOnly ? (
            <button type="button" onClick={() => setPresenting(true)} className="btn btn-primary h-10">
              <Play aria-hidden className="size-4" />
              Présenter
            </button>
          ) : (
            <>
              {plan && (
                <Link href="/police/plans/nouveau" className="btn btn-ghost h-10 px-3" aria-label="Nouveau plan" title="Nouveau plan">
                  <Plus aria-hidden className="size-4" />
                </Link>
              )}
              <button type="button" onClick={save} disabled={saving} className="btn btn-primary h-10 disabled:opacity-60">
                <Save aria-hidden className="size-4" />
                {saving ? "Enregistrement…" : "Enregistrer"}
              </button>
            </>
          )}
        </div>
      </div>

      {msg && (
        <div
          role="status"
          className={cn(
            "flex items-center justify-between gap-3 rounded-[var(--radius)] border px-4 py-2.5 text-[13px]",
            msg.tone === "error" ? "border-danger/40 bg-danger-soft text-danger" : msg.tone === "ok" ? "border-ok/40 bg-ok-soft text-ok" : "border-accent/40 bg-accent-soft text-accent-ink",
          )}
        >
          {msg.text}
          <button type="button" onClick={() => setMsg(null)} aria-label="Fermer" className="grid size-8 place-items-center rounded-md hover:bg-hover">
            <X aria-hidden className="size-4" />
          </button>
        </div>
      )}

      <div className={cn("grid gap-3 lg:min-h-0 lg:flex-1", !readOnly && "lg:grid-cols-[minmax(0,1fr)_250px] 2xl:grid-cols-[minmax(0,1fr)_290px]")}>
        {/* Zone de dessin */}
        <div className="card flex min-w-0 flex-col overflow-hidden lg:min-h-0">
          {!readOnly && (
            <div className="space-y-1.5 border-b border-line px-2 py-1.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
              <div className="flex flex-wrap gap-0.5">
                {TOOLS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTool(t.id);
                      if (t.id !== "select") setSel(null);
                    }}
                    className={cn(
                      "flex h-11 w-[50px] flex-col items-center justify-center gap-0.5 rounded-[var(--radius-sm)] text-[10px] font-medium transition-colors",
                      tool === t.id ? "bg-accent-soft text-accent-ink ring-1 ring-accent/50" : "text-text-2 hover:bg-hover",
                    )}
                  >
                    <t.icon aria-hidden className="size-4" />
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="flex gap-0.5">
                <IconBtn label="Annuler" onClick={undo} disabled={!past.length}><Undo2 className="size-4" /></IconBtn>
                <IconBtn label="Rétablir" onClick={redo} disabled={!future.length}><Redo2 className="size-4" /></IconBtn>
              </div>
              <button type="button" onClick={() => file.current?.click()} aria-label="Photo de fond" title="Photo de fond" className="btn btn-ghost ml-auto h-10 px-3 text-[12.5px]">
                <ImagePlus aria-hidden className="size-4" />
                <span className="hidden xl:inline">Photo de fond</span>
              </button>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1">
              <div className="flex items-center gap-1.5">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Couleur ${c}`}
                    onClick={() => {
                      setColor(c);
                      if (selected) editItem(selected.id, { color: c });
                    }}
                    className={cn("size-6 rounded-full border-2 transition-transform", color === c ? "scale-110 border-white" : "border-line-strong")}
                    style={{ background: c }}
                  />
                ))}
                <label className="relative grid size-6 cursor-pointer place-items-center overflow-hidden rounded-full border-2 border-line-strong bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)]" aria-label="Autre couleur">
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => {
                      setColor(e.target.value);
                      if (selected) editItem(selected.id, { color: e.target.value }, false);
                    }}
                    className="absolute inset-0 opacity-0"
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 text-[11px] text-text-2">
                Épaisseur
                <input
                  type="range"
                  min={1}
                  max={20}
                  value={stroke}
                  onChange={(e) => {
                    setStroke(+e.target.value);
                    if (selected && selected.type !== "icon" && selected.type !== "text") editItem(selected.id, { stroke: +e.target.value }, false);
                  }}
                  className="w-20 accent-[var(--accent)]"
                />
                <span className="tabular w-8 text-text">{stroke} px</span>
              </label>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between px-3 pt-2 text-[11.5px] text-text-2">
            <span className="flex items-center gap-1.5 truncate"><Layers aria-hidden className="size-3.5" />{slide.name}</span>
            <span className="tabular shrink-0">Page {cur + 1} sur {slides.length}</span>
          </div>

          <div ref={zone} data-photo-zone="main" className="relative m-2 overflow-hidden rounded-[var(--radius-sm)] border border-line bg-[#0c1428] lg:min-h-0 lg:flex-1">
            <SlideView
              ref={svg}
              slide={slide}
              selected={!readOnly && tool === "select" ? selected : null}
              cursor={canvasCursor}
              className="block aspect-video w-full lg:aspect-auto lg:h-full"
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onDoubleClick={() => selected && labelField.current?.focus()}
              onDragOver={(e) => !readOnly && e.preventDefault()}
              onDrop={onDrop}
            />
            {!readOnly && !slide.bg && !slide.items.length && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center p-4 text-center">
                <div className="grid justify-items-center gap-2">
                  <span className="grid size-12 place-items-center rounded-[var(--radius)] border border-line-strong bg-panel text-accent">
                    <ImagePlus aria-hidden className="size-5" />
                  </span>
                  <p className="text-[17px] font-semibold">Votre opération commence ici</p>
                  <p className="max-w-xs text-[12.5px] text-text-2">Glissez une carte ou une photo ici (ou Ctrl+V), puis dessinez votre plan.</p>
                  <button type="button" onClick={() => file.current?.click()} className="btn btn-primary pointer-events-auto mt-1 h-10">
                    <Upload aria-hidden className="size-4" />
                    Importer une image
                  </button>
                  <p className="text-[11.5px] text-text-3">Vous pouvez aussi dessiner sur le fond vierge.</p>
                </div>
              </div>
            )}
            <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { void setBackground(e.target.files); e.target.value = ""; }} />
          </div>
          {!readOnly && (
            <p className="flex items-center justify-between gap-3 px-3 pb-2 text-[11px] text-text-3">
              <span className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-ok" />
                {tool === "select" ? "Touchez un élément pour le déplacer, l'agrandir (carré) ou le tourner (rond)." : tool === "eraser" ? "Touchez ou glissez sur un élément pour l'effacer." : tool === "text" ? "Touchez le plan pour écrire un texte." : "Glissez sur le plan pour dessiner."}
              </span>
              <span className="hidden sm:inline">Ctrl Z / Ctrl Maj Z</span>
            </p>
          )}
        </div>

        {/* Panneau de droite */}
        {!readOnly && (
          <aside className="card flex min-w-0 flex-col overflow-hidden lg:min-h-0">
            <div className="grid grid-cols-3 gap-1 border-b border-line p-1.5">
              {([
                { id: "elements", label: "Éléments", icon: LayoutGrid },
                { id: "slide", label: "Page", icon: Layers },
                { id: "share", label: "Partage", icon: Share2 },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "flex h-12 flex-col items-center justify-center gap-0.5 rounded-[var(--radius-sm)] text-[11px] font-semibold",
                    tab === t.id ? "bg-accent-soft text-accent-ink ring-1 ring-accent/40" : "text-text-2 hover:bg-hover",
                  )}
                >
                  <t.icon aria-hidden className="size-4" />
                  {t.label}
                </button>
              ))}
            </div>
            <div className="scroll-thin min-h-0 flex-1 overflow-y-auto p-3">
              {tab === "elements" && (
                <div className="space-y-4">
                  {selected && (
                    <ItemPanel
                      it={selected}
                      labelRef={labelField}
                      onSnap={() => remember(slides)}
                      onChange={(patch) => editItem(selected.id, patch, false)}
                      onDuplicate={() => place({ ...selected, x: 0, y: 0 }, { x: selected.x + 40 + (selected.type === "line" || selected.type === "arrow" || selected.type === "pen" ? 0 : selected.w / 2), y: selected.y + 40 + (isBox(selected.type) ? selected.h / 2 : 0) })}
                      onDelete={() => {
                        editSlide((s) => ({ ...s, items: s.items.filter((i) => i.id !== selected.id) }));
                        setSel(null);
                      }}
                      onOrder={(front) =>
                        editSlide((s) => {
                          const rest = s.items.filter((i) => i.id !== selected.id);
                          return { ...s, items: front ? [...rest, selected] : [selected, ...rest] };
                        })
                      }
                    />
                  )}
                  <div>
                    <p className="text-[13px] font-semibold">Ajouter un élément</p>
                    <p className="mb-2 text-[11.5px] text-text-2">Un clic pour le placer. Glissez pour le positionner.</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {PRESETS.map((p) => (
                        <button
                          key={p.key}
                          type="button"
                          draggable
                          onDragStart={(e) => e.dataTransfer.setData("text/x-plan-preset", p.key)}
                          onClick={() => addPreset(p.key)}
                          className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-[var(--radius-sm)] border border-line-strong bg-bg/40 px-1 py-2 text-center text-[11px] font-medium hover:border-accent/50 hover:bg-hover"
                        >
                          <span className="grid h-6 place-items-center text-[20px] leading-none" style={{ color: p.color }}>
                            {p.emoji ?? (p.type === "arrow" ? <ArrowRight className="size-5" /> : p.type === "text" ? <Type className="size-5" /> : <Circle className="size-5" />)}
                          </span>
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-[13px] font-semibold">Emojis</p>
                    <p className="mb-2 text-[11.5px] text-text-2">Pour identifier n&apos;importe quoi. Donnez-lui ensuite un nom.</p>
                    <div className="grid grid-cols-6 gap-1">
                      {EMOJIS.map((e) => (
                        <button
                          key={e}
                          type="button"
                          draggable
                          onDragStart={(ev) => ev.dataTransfer.setData("text/x-plan-emoji", e)}
                          onClick={() => addEmoji(e)}
                          className="grid aspect-square place-items-center rounded-md text-[20px] hover:bg-hover"
                        >
                          {e}
                        </button>
                      ))}
                    </div>
                    <div className="mt-2 flex gap-1.5">
                      <input
                        value={customEmoji}
                        onChange={(e) => setCustomEmoji(e.target.value)}
                        placeholder="Autre emoji…"
                        maxLength={16}
                        className="h-9 min-w-0 flex-1 rounded-[var(--radius-sm)] border border-line-strong bg-bg px-2.5 text-[13px] outline-none focus:border-accent"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          addEmoji(customEmoji);
                          setCustomEmoji("");
                        }}
                        disabled={!customEmoji.trim()}
                        className="btn btn-ghost h-9 px-3 text-[12.5px] disabled:opacity-50"
                      >
                        Ajouter
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {tab === "slide" && (
                <div className="space-y-4">
                  <Field label="Nom de la diapositive">
                    <input
                      value={slide.name}
                      maxLength={60}
                      onFocus={() => remember(slides)}
                      onChange={(e) => editSlide((s) => ({ ...s, name: e.target.value }), false)}
                      className="h-10 w-full rounded-[var(--radius-sm)] border border-line-strong bg-bg px-2.5 text-[13px] outline-none focus:border-accent"
                    />
                  </Field>
                  <div className="space-y-1.5">
                    <p className="text-[11.5px] text-text-2">Photo de fond</p>
                    <button type="button" onClick={() => file.current?.click()} className="btn btn-ghost h-10 w-full justify-center">
                      <ImagePlus aria-hidden className="size-4" />
                      {slide.bg ? "Changer la photo" : "Importer une photo"}
                    </button>
                    {slide.bg && (
                      <button type="button" onClick={() => editSlide((s) => ({ ...s, bg: undefined }))} className="btn btn-ghost h-10 w-full justify-center">
                        <X aria-hidden className="size-4" />
                        Retirer la photo
                      </button>
                    )}
                    <p className="text-[11px] text-text-3">Carte, vue aérienne, capture du jeu… Collez-la aussi avec Ctrl+V.</p>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button type="button" onClick={() => moveSlide(-1)} disabled={cur === 0} className="btn btn-ghost h-10 justify-center px-2 text-[12.5px] disabled:opacity-40">
                      <ChevronLeft aria-hidden className="size-4" />Avant
                    </button>
                    <button type="button" onClick={() => moveSlide(1)} disabled={cur === slides.length - 1} className="btn btn-ghost h-10 justify-center px-2 text-[12.5px] disabled:opacity-40">
                      Après<ChevronRight aria-hidden className="size-4" />
                    </button>
                    <button type="button" onClick={duplicateSlide} className="btn btn-ghost col-span-2 h-10 justify-center text-[12.5px]">
                      <Copy aria-hidden className="size-4" />Dupliquer la diapositive
                    </button>
                    {slides.length > 1 && (
                      <button
                        type="button"
                        onClick={() => (confirm === "slide" ? removeSlide() : setConfirm("slide"))}
                        className={cn("btn col-span-2 h-10 justify-center text-[12.5px]", confirm === "slide" ? "btn-danger" : "btn-ghost text-danger")}
                      >
                        <Trash2 aria-hidden className="size-4" />
                        {confirm === "slide" ? "Confirmer la suppression" : "Supprimer la diapositive"}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {tab === "share" && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <p className="text-[11.5px] text-text-2">Visibilité</p>
                    {(["Brouillon", "Public"] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          setStatus(s);
                          setDirty(true);
                        }}
                        className={cn(
                          "flex w-full items-start gap-2.5 rounded-[var(--radius-sm)] border p-3 text-left",
                          status === s ? "border-accent/60 bg-accent-soft" : "border-line-strong hover:bg-hover",
                        )}
                      >
                        {s === "Public" ? <Globe aria-hidden className="mt-0.5 size-4 shrink-0 text-ok" /> : <FileEdit aria-hidden className="mt-0.5 size-4 shrink-0 text-warn" />}
                        <span>
                          <span className="block text-[13px] font-semibold">{s}</span>
                          <span className="block text-[11.5px] text-text-2">
                            {s === "Public" ? "Tous les agents le consultent. La Metro peut le modifier." : "Vous seul le voyez et le modifiez."}
                          </span>
                        </span>
                      </button>
                    ))}
                    <p className="text-[11px] text-text-3">Le choix compte au prochain « Enregistrer ».</p>
                  </div>
                  {plan && (
                    <div className="space-y-1 border-t border-line pt-3 text-[12px] text-text-2">
                      <p>Créé par {author}</p>
                      {saved.at && <p>Version {saved.version}, modifiée le {formatDate(saved.at)} à {formatTime(saved.at)}{saved.by ? ` par ${saved.by}` : ""}</p>}
                    </div>
                  )}
                  {plan && deletable && (
                    <button
                      type="button"
                      onClick={() => (confirm === "plan" ? remove() : setConfirm("plan"))}
                      disabled={saving}
                      className={cn("btn h-10 w-full justify-center", confirm === "plan" ? "btn-danger" : "btn-ghost text-danger")}
                    >
                      <Trash2 aria-hidden className="size-4" />
                      {confirm === "plan" ? "Confirmer : supprimer le plan" : "Supprimer le plan"}
                    </button>
                  )}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Diapositives */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setCur(i);
                setSel(null);
              }}
              className={cn(
                "h-10 max-w-48 truncate rounded-[var(--radius-sm)] border px-3 text-[12.5px] font-semibold",
                i === cur ? "border-accent/60 bg-accent-soft text-accent-ink" : "border-line-strong text-text-2 hover:bg-hover",
              )}
            >
              {i + 1}. {s.name}
            </button>
          ))}
          {!readOnly && (
            <button type="button" onClick={addSlide} className="h-10 rounded-[var(--radius-sm)] border border-dashed border-line-strong px-3 text-[12.5px] text-text-2 hover:bg-hover">
              + Diapositive
            </button>
          )}
        </div>
        {!readOnly && (
          <button type="button" onClick={() => setPresenting(true)} className="btn btn-ghost h-10">
            <Play aria-hidden className="size-4" />
            Présenter
          </button>
        )}
      </div>
      {readOnly && author && (
        <p className="text-[12px] text-text-3">
          Préparé par {author}
          {saved.at && ` · version ${saved.version} du ${formatDate(saved.at)} à ${formatTime(saved.at)}`}
        </p>
      )}

      {presenting && <Presenter title={title} slides={slides} start={cur} onClose={(i) => { setCur(i); setPresenting(false); }} />}
    </div>
  );
}

function MapIconSmall() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z" />
      <path d="M15 5.764v15M9 3.236v15" />
    </svg>
  );
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} className="grid size-10 place-items-center rounded-[var(--radius-sm)] text-text-2 hover:bg-hover disabled:opacity-35">
      {children}
    </button>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-[11.5px] text-text-2">{label}</span>
      {children}
    </label>
  );
}

const INPUT = "h-9 w-full rounded-[var(--radius-sm)] border border-line-strong bg-bg px-2.5 text-[13px] tabular outline-none focus:border-accent";

function ItemPanel({
  it,
  labelRef,
  onSnap,
  onChange,
  onDuplicate,
  onDelete,
  onOrder,
}: {
  it: PlanItem;
  labelRef: React.RefObject<HTMLTextAreaElement | null>;
  onSnap: () => void;
  onChange: (patch: Partial<PlanItem>) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onOrder: (front: boolean) => void;
}) {
  const box = isBox(it.type);
  const numField = (label: string, key: "x" | "y" | "w" | "h" | "rot" | "size", min?: number) => (
    <Field label={label}>
      <input
        type="number"
        inputMode="numeric"
        value={Math.round(Number(it[key] ?? (key === "size" ? 30 : 0)))}
        min={min}
        onFocus={onSnap}
        onChange={(e) => {
          let v = Number(e.target.value) || 0;
          if (min !== undefined) v = Math.max(min, v);
          onChange(it.type === "icon" && (key === "w" || key === "h") ? { w: v, h: v } : { [key]: v });
        }}
        className={INPUT}
      />
    </Field>
  );
  return (
    <div className="space-y-2.5 border-b border-line pb-4">
      <p className="text-[13px] font-semibold">Élément sélectionné</p>
      {it.type === "icon" && (
        <Field label="Emoji">
          <input value={it.emoji ?? ""} maxLength={16} onFocus={onSnap} onChange={(e) => onChange({ emoji: e.target.value })} className={cn(INPUT, "text-[18px]")} />
        </Field>
      )}
      <Field label={it.type === "text" ? "Texte" : "Nom / identification"}>
        <textarea
          ref={labelRef}
          value={it.label ?? ""}
          rows={it.type === "text" ? 3 : 2}
          maxLength={it.type === "text" ? 600 : LIMITS.label}
          placeholder={it.type === "text" ? "Écrivez ici…" : "Ex. Lincoln 12, Sniper 1, Entrée nord…"}
          onFocus={onSnap}
          onChange={(e) => onChange({ label: e.target.value })}
          className="w-full resize-y rounded-[var(--radius-sm)] border border-line-strong bg-bg px-2.5 py-2 text-[13px] outline-none focus:border-accent"
        />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        {numField("Position X", "x")}
        {numField("Position Y", "y")}
        {box && numField("Largeur", "w", 20)}
        {box && numField("Hauteur", "h", 20)}
        {box && numField("Rotation (°)", "rot")}
        {it.type === "text" && numField("Taille du texte", "size", 10)}
      </div>
      {(it.type === "rect" || it.type === "ellipse" || it.type === "text") && (
        <label className="flex h-9 items-center gap-2 text-[12.5px]">
          <input type="checkbox" checked={!!it.fill} onChange={() => { onSnap(); onChange({ fill: !it.fill }); }} className="size-4 accent-[var(--accent)]" />
          {it.type === "text" ? "Fond sombre derrière le texte" : "Zone remplie (périmètre)"}
        </label>
      )}
      <div className="grid grid-cols-2 gap-1.5">
        <button type="button" onClick={() => onOrder(true)} className="btn btn-ghost h-9 justify-center px-2 text-[12px]">Au-dessus</button>
        <button type="button" onClick={() => onOrder(false)} className="btn btn-ghost h-9 justify-center px-2 text-[12px]">En dessous</button>
        <button type="button" onClick={onDuplicate} className="btn btn-ghost h-9 justify-center px-2 text-[12px]"><Copy aria-hidden className="size-3.5" />Dupliquer</button>
        <button type="button" onClick={onDelete} className="btn btn-ghost h-9 justify-center px-2 text-[12px] text-danger"><Trash2 aria-hidden className="size-3.5" />Supprimer</button>
      </div>
    </div>
  );
}

/** Présentation plein cadre, dans la page (pas de plein écran du navigateur). */
function Presenter({ title, slides, start, onClose }: { title: string; slides: Slide[]; start: number; onClose: (i: number) => void }) {
  const [i, setI] = useState(start);
  const go = (d: number) => setI((x) => Math.min(slides.length - 1, Math.max(0, x + d)));
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") setI((x) => Math.min(slides.length - 1, x + 1));
      else if (e.key === "ArrowLeft") setI((x) => Math.max(0, x - 1));
      else if (e.key === "Escape") onClose(i);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return (
    <div className="pop-in fixed inset-0 z-[100] flex flex-col bg-[#03060d]">
      <div className="flex items-center justify-between gap-3 px-4 py-2.5">
        <p className="min-w-0 truncate text-[14px] font-semibold">
          {title} <span className="font-normal text-text-2">· {slides[i].name}</span>
        </p>
        <button type="button" onClick={() => onClose(i)} className="btn btn-ghost h-10">
          <X aria-hidden className="size-4" />
          Quitter
        </button>
      </div>
      <div className="grid min-h-0 flex-1 place-items-center px-4">
        <SlideView slide={slides[i]} className="max-h-full w-full max-w-[calc((100dvh-130px)*16/9)] rounded-[var(--radius-sm)]" />
      </div>
      <div className="flex items-center justify-center gap-3 py-3">
        <button type="button" onClick={() => go(-1)} disabled={i === 0} className="btn btn-ghost h-11 disabled:opacity-40">
          <ChevronLeft aria-hidden className="size-4" />
          Précédente
        </button>
        <span className="tabular w-20 text-center text-[13px] text-text-2">{i + 1} / {slides.length}</span>
        <button type="button" onClick={() => go(1)} disabled={i === slides.length - 1} className="btn btn-primary h-11 disabled:opacity-40">
          Suivante
          <ChevronRight aria-hidden className="size-4" />
        </button>
      </div>
    </div>
  );
}
