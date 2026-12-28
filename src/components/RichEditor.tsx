"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Code2,
  Highlighter,
  ImagePlus,
  Indent,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Outdent,
  Palette,
  Plus,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Table2,
  Trash2,
  Underline,
  Undo2,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { emojiImages } from "@/lib/html";
import { shrinkPhoto } from "@/app/police/citizens/photo";

/* L'éditeur s'appuie sur execCommand : ancien mais toujours pris en charge par les navigateurs, et sans dépendance. */
const run = (cmd: string, value?: string) => document.execCommand(cmd, false, value);

/** Retire scripts et gestionnaires d'événements avant d'afficher du HTML saisi à la main (le serveur nettoie aussi). */
const strip = (html: string) =>
  html
    .replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<(script|iframe|object|embed)[^>]*>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");

const STYLES = [
  { label: "Paragraphe", tag: "P" },
  { label: "Titre 1", tag: "H1" },
  { label: "Titre 2", tag: "H2" },
  { label: "Titre 3", tag: "H3" },
  { label: "Citation", tag: "BLOCKQUOTE" },
  { label: "Code", tag: "PRE" },
];
const SIZES = [
  { label: "Petit", value: "2" },
  { label: "Normal", value: "3" },
  { label: "Grand", value: "5" },
  { label: "Très grand", value: "6" },
];

function Tool({ label, onClick, children, active }: { label: string; onClick: () => void; children: React.ReactNode; active?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      // Garde la sélection dans la zone de texte
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="grid size-8 place-items-center rounded text-text-2 hover:bg-hover hover:text-text aria-pressed:bg-raised aria-pressed:text-text"
    >
      {children}
    </button>
  );
}
const Sep = () => <span aria-hidden className="mx-0.5 h-5 w-px bg-line" />;
const ico = "size-4";

/** Empêche les cellules vidées au clavier de s'effondrer et de casser la grille. */
function stabilizeTables(root: HTMLElement | null) {
  if (!root) return;
  root.querySelectorAll("td, th").forEach((cell) => {
    const el = cell as HTMLElement;
    if (!el.textContent?.replace(/\u200b/g, "").trim() && !el.querySelector("img, input, select, textarea")) {
      if (!el.innerHTML.includes("&nbsp;") && !el.innerHTML.includes("<br")) {
        el.innerHTML = "<br>";
      }
    }
  });
}

/**
 * Éditeur de texte riche : le HTML part dans un champ caché `name`.
 * Le serveur le nettoie avant de l'enregistrer.
 */
export function RichEditor({ name, placeholder, minHeight = 260, initial }: { name: string; placeholder?: string; minHeight?: number; initial?: string }) {
  const area = useRef<HTMLDivElement>(null);
  const hidden = useRef<HTMLInputElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState(false);
  const [source, setSource] = useState("");
  const [empty, setEmpty] = useState(true);
  // Ajout d'un lien : petit champ sous la barre d'outils (window.prompt ne s'affiche pas dans la tablette en jeu)
  const [link, setLink] = useState<string | null>(null);
  const saved = useRef<Range | null>(null);

  const sync = () => {
    if (!code) stabilizeTables(area.current);
    const html = code ? source : (area.current?.innerHTML ?? "");
    if (hidden.current) hidden.current.value = html;
    setEmpty(!code && !area.current?.textContent?.replace(/\u200b/g, "").trim() && !area.current?.querySelector("img,hr,table"));
  };

  // Contenu de départ (modification d'un document existant)
  useEffect(() => {
    if (!initial || !area.current) return;
    area.current.innerHTML = strip(initial);
    stabilizeTables(area.current);
    if (hidden.current) hidden.current.value = area.current.innerHTML;
    setEmpty(false);
  }, [initial]);

  // Le formulaire remis à zéro vide aussi l'éditeur
  useEffect(() => {
    const form = hidden.current?.form;
    if (!form) return;
    const reset = () => {
      if (area.current) area.current.innerHTML = "";
      setCode(false);
      setSource("");
      setEmpty(true);
    };
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, []);

  const act = (cmd: string, value?: string) => {
    area.current?.focus();
    run(cmd, value);
    sync();
  };

  const currentRow = (): HTMLTableRowElement | null => {
    const sel = window.getSelection();
    const node = sel?.anchorNode instanceof Element ? sel.anchorNode : sel?.anchorNode?.parentElement;
    return node?.closest("tr") ?? null;
  };

  const insertTable = () => {
    const tpl =
      "<table><thead><tr><th>Colonne 1</th><th>Colonne 2</th><th>Colonne 3</th></tr></thead><tbody><tr><td><br></td><td><br></td><td><br></td></tr></tbody></table><p><br></p>";
    act("insertHTML", tpl);
  };

  const addTableRow = () => {
    const tr = currentRow();
    const table = tr?.closest("table") ?? area.current?.querySelector("table");
    if (!table) return insertTable();
    const tbody = table.querySelector("tbody") ?? table;
    const colCount = Math.max(1, (tr ?? table.querySelector("tr"))?.children.length ?? 3);
    const next = document.createElement("tr");
    for (let i = 0; i < colCount; i++) {
      const td = document.createElement("td");
      td.innerHTML = "<br>";
      next.appendChild(td);
    }
    if (tr && tr.parentElement === tbody) tr.after(next);
    else tbody.appendChild(next);
    sync();
  };

  const removeTableRow = () => {
    const tr = currentRow();
    if (!tr || tr.closest("thead")) return;
    const tbody = tr.parentElement;
    tr.remove();
    if (tbody && tbody.children.length === 0) {
      const td = document.createElement("td");
      td.innerHTML = "<br>";
      const fallback = document.createElement("tr");
      fallback.appendChild(td);
      tbody.appendChild(fallback);
    }
    sync();
  };

  const toggleCode = () => {
    if (code) {
      if (area.current) {
        area.current.innerHTML = strip(source);
        stabilizeTables(area.current);
      }
      setCode(false);
      setTimeout(sync);
    } else {
      setSource(area.current?.innerHTML ?? "");
      setCode(true);
    }
  };

  const openLink = () => {
    const sel = window.getSelection();
    const r = sel?.rangeCount ? sel.getRangeAt(0) : null;
    saved.current = r && area.current?.contains(r.commonAncestorContainer) ? r.cloneRange() : null;
    setLink(link === null ? "https://" : null);
  };

  const addLink = () => {
    const raw = (link ?? "").trim();
    const url = /^https?:\/\/\S+\.\S+/i.test(raw) ? raw : /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(raw) ? `https://${raw}` : "";
    if (!url) return;
    area.current?.focus();
    const sel = window.getSelection();
    if (saved.current && sel) {
      sel.removeAllRanges();
      sel.addRange(saved.current);
    }
    if (sel && !sel.isCollapsed) run("createLink", url);
    else {
      const safe = url.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
      run("insertHTML", `<a href="${safe}">${safe}</a>`);
    }
    sync();
    setLink(null);
  };

  const addImage = async (f?: File) => {
    if (!f) return;
    const data = await shrinkPhoto(f, 1000);
    act("insertImage", data);
  };

  return (
    <div className="overflow-hidden rounded-md border border-line bg-raised focus-within:border-accent">
      <input ref={hidden} type="hidden" name={name} />
      <div role="toolbar" aria-label="Mise en forme" className="flex flex-wrap items-center gap-0.5 border-b border-line bg-panel px-1.5 py-1">
        <Tool label="Annuler" onClick={() => act("undo")}><Undo2 className={ico} /></Tool>
        <Tool label="Rétablir" onClick={() => act("redo")}><Redo2 className={ico} /></Tool>
        <Sep />
        <select
          aria-label="Style"
          defaultValue=""
          onChange={(e) => {
            act("formatBlock", e.target.value);
            e.target.value = "";
          }}
          className="h-8 rounded border-0 bg-transparent px-1.5 text-[12.5px] text-text-2 outline-none hover:bg-hover"
        >
          <option value="" disabled>Style</option>
          {STYLES.map((s) => <option key={s.tag} value={s.tag}>{s.label}</option>)}
        </select>
        <Sep />
        <Tool label="Gras" onClick={() => act("bold")}><Bold className={ico} /></Tool>
        <Tool label="Italique" onClick={() => act("italic")}><Italic className={ico} /></Tool>
        <Tool label="Souligné" onClick={() => act("underline")}><Underline className={ico} /></Tool>
        <Tool label="Barré" onClick={() => act("strikeThrough")}><Strikethrough className={ico} /></Tool>
        <Sep />
        <Tool label="Liste à puces" onClick={() => act("insertUnorderedList")}><List className={ico} /></Tool>
        <Tool label="Liste numérotée" onClick={() => act("insertOrderedList")}><ListOrdered className={ico} /></Tool>
        <Tool label="Diminuer le retrait" onClick={() => act("outdent")}><Outdent className={ico} /></Tool>
        <Tool label="Augmenter le retrait" onClick={() => act("indent")}><Indent className={ico} /></Tool>
        <Sep />
        <Tool label="Aligner à gauche" onClick={() => act("justifyLeft")}><AlignLeft className={ico} /></Tool>
        <Tool label="Centrer" onClick={() => act("justifyCenter")}><AlignCenter className={ico} /></Tool>
        <Tool label="Aligner à droite" onClick={() => act("justifyRight")}><AlignRight className={ico} /></Tool>
        <Tool label="Justifier" onClick={() => act("justifyFull")}><AlignJustify className={ico} /></Tool>
        <Sep />
        <label title="Couleur du texte" className="relative grid size-8 cursor-pointer place-items-center rounded text-text-2 hover:bg-hover hover:text-text">
          <Palette aria-hidden className={ico} />
          <input type="color" aria-label="Couleur du texte" defaultValue="#ffffff" onMouseDown={() => area.current?.focus()} onChange={(e) => act("foreColor", e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
        </label>
        <label title="Surlignage" className="relative grid size-8 cursor-pointer place-items-center rounded text-text-2 hover:bg-hover hover:text-text">
          <Highlighter aria-hidden className={ico} />
          <input type="color" aria-label="Couleur de surlignage" defaultValue="#f5b947" onChange={(e) => act("hiliteColor", e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
        </label>
        <select
          aria-label="Taille"
          defaultValue=""
          onChange={(e) => {
            act("fontSize", e.target.value);
            e.target.value = "";
          }}
          className="h-8 rounded border-0 bg-transparent px-1.5 text-[12.5px] text-text-2 outline-none hover:bg-hover"
        >
          <option value="" disabled>Taille</option>
          {SIZES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <Sep />
        <Tool label="Lien" onClick={openLink} active={link !== null}>
          <Link2 className={ico} />
        </Tool>
        <Tool label="Image" onClick={() => file.current?.click()}><ImagePlus className={ico} /></Tool>
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { addImage(e.target.files?.[0]); e.target.value = ""; }} />
        <Tool label="Insérer un tableau" onClick={insertTable}><Table2 className={ico} /></Tool>
        <Tool label="Ajouter une ligne" onClick={addTableRow}><Plus className={ico} /></Tool>
        <Tool label="Supprimer la ligne" onClick={removeTableRow}><Trash2 className={ico} /></Tool>
        <Tool label="Ligne de séparation" onClick={() => act("insertHorizontalRule")}><Minus className={ico} /></Tool>
        <Tool label="Effacer la mise en forme" onClick={() => act("removeFormat")}><RemoveFormatting className={ico} /></Tool>
        <Tool label="Code HTML" onClick={toggleCode} active={code}><Code2 className={ico} /></Tool>
      </div>
      {link !== null && (
        <div className="flex flex-wrap items-center gap-2 border-b border-line bg-panel px-2 py-1.5">
          <label htmlFor={`${name}-link`} className="text-[12.5px] text-text-2">Adresse du lien</label>
          <input
            id={`${name}-link`}
            autoFocus
            value={link}
            onChange={(e) => setLink(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addLink();
              } else if (e.key === "Escape") setLink(null);
            }}
            placeholder="https://..."
            className="h-9 min-w-0 flex-1 rounded-md border border-line bg-raised px-2.5 text-[13px] outline-none focus:border-accent"
          />
          <button type="button" onClick={addLink} className="btn btn-primary h-9">Ajouter</button>
          <button type="button" onClick={() => setLink(null)} className="btn btn-ghost h-9">Annuler</button>
        </div>
      )}
      <div className="relative">
        {code ? (
          <textarea
            aria-label="Code HTML du document"
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              if (hidden.current) hidden.current.value = e.target.value;
            }}
            style={{ minHeight }}
            className="block w-full resize-y bg-transparent px-3 py-2.5 font-mono text-[12.5px] outline-none"
          />
        ) : (
          <>
            {empty && placeholder && <p aria-hidden className="pointer-events-none absolute top-2.5 left-3 text-[13.5px] text-text-3">{placeholder}</p>}
            <div
              ref={area}
              role="textbox"
              aria-multiline="true"
              aria-label="Contenu du document"
              contentEditable
              suppressContentEditableWarning
              onInput={sync}
              onBlur={sync}
              onPaste={(e) => {
                const img = [...e.clipboardData.files].find((f) => f.type.startsWith("image/"));
                const html = e.clipboardData.getData("text/html");
                if (img && !html) {
                  e.preventDefault();
                  addImage(img);
                } else if (html) {
                  e.preventDefault();
                  const clean = emojiImages(strip(html))
                    .replace(/<\/?(html|body|head|meta)[^>]*>/gi, "")
                    .replace(/(background(-color)?|color)\s*:[^;"']*;?/gi, "");
                  run("insertHTML", clean);
                  sync();
                }
              }}
              style={{ minHeight }}
              className={cn("rich max-h-[50vh] overflow-y-auto px-3 py-2.5 text-[13.5px] leading-relaxed outline-none")}
            />
          </>
        )}
      </div>
    </div>
  );
}