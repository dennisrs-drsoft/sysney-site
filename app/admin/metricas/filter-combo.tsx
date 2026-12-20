import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import styles from "./analytics.module.css";

type FilterProps = {
  label: string;
  all: string;
  value: string;
  options: string[];
  format?: (value: string) => string;
  onChange: (value: string) => void;
};

const normalize = (text: string) => text.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/\p{M}/gu, "");

export function FilterCombo({label, all, value, options, format = x => x, onChange}: FilterProps) {
  const id = useId();
  const control = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const search = useRef({text:"", time:0});
  const [cursor, setCursor] = useState<number | null>(null);
  const choices = ["", ...options];
  const caption = (item: string) => item ? format(item) : all;
  const selected = Math.max(0, choices.indexOf(value));
  const open = cursor !== null;
  const active = Math.min(cursor ?? selected, choices.length - 1);

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (!control.current?.contains(event.target as Node)) setCursor(null);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
    };
  }, [open]);

  useLayoutEffect(() => {
    const menu = list.current;
    const anchor = control.current;
    if (!menu || !anchor) return;
    const fit = () => {
      const rect = anchor.getBoundingClientRect();
      const below = window.innerHeight - rect.bottom;
      const above = below < 185 && rect.top > below;
      menu.dataset.above = String(above);
      menu.style.maxHeight = Math.min(300, (above ? rect.top : below) - 16) + "px";
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [open]);

  useLayoutEffect(() => {
    const menu = list.current;
    const item = menu?.children[active] as HTMLElement | undefined;
    if (!menu || !item) return;
    if (item.offsetTop < menu.scrollTop) menu.scrollTop = item.offsetTop;
    else if (item.offsetTop + item.offsetHeight > menu.scrollTop + menu.clientHeight)
      menu.scrollTop = item.offsetTop + item.offsetHeight - menu.clientHeight;
  }, [open, active]);

  function choose(index: number) {
    setCursor(null);
    if (choices[index] !== value) onChange(choices[index]);
  }

  function navigate(event: React.KeyboardEvent<HTMLButtonElement>) {
    const key = event.key;
    if (key === "Tab") { setCursor(null); return; }
    if (key === "Escape" && open) { event.stopPropagation(); setCursor(null); }
    else if (key === "Enter" || key === " ") {
      if (open) choose(active);
      else setCursor(selected);
    } else if (key === "Home") setCursor(0);
    else if (key === "End") setCursor(choices.length - 1);
    else if (key === "ArrowDown") setCursor(Math.min(choices.length - 1, active + 1));
    else if (key === "ArrowUp") setCursor(Math.max(0, active - 1));
    else if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const time = performance.now();
      const text = (open && time - search.current.time < 750 ? search.current.text : "") + normalize(key);
      search.current = {text, time};
      const match = choices.findIndex(item => normalize(caption(item)).startsWith(text));
      if (match >= 0) setCursor(match);
    } else return;
    event.preventDefault();
  }

  return <div className={styles.field}>
    <span id={id + "-label"}>{label}</span>
    <div ref={control} className={styles.combo}>
      <button type="button" role="combobox" aria-labelledby={id + "-label"} aria-expanded={open}
        aria-controls={open ? id : undefined} aria-activedescendant={open ? id + active : undefined}
        onKeyDown={navigate} onClick={() => setCursor(open ? null : selected)}>
        <span>{caption(value)}</span>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 8 5 5 5-5"/></svg>
      </button>
      {open && <ul ref={list} id={id} role="listbox" aria-label={label}
        onMouseDown={event => event.preventDefault()}>
        {choices.map((item, index) => <li key={item} id={id + index} role="option"
          aria-selected={item === value} data-active={index === active} onClick={() => choose(index)}>
          {caption(item)}
          {item === value && <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10 4 4 8-8"/></svg>}
        </li>)}
      </ul>}
    </div>
  </div>;
}
