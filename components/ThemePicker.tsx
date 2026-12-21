"use client";

import { useEffect, useId, useRef, useState } from "react";

import { useTheme } from "../contexts/ThemeContext";
import { skinIds, skins } from "../lib/site-theme";

export default function ThemePicker() {
  const { skin, mode, selectSkin, selectMode } = useTheme();
  const [open, setOpen] = useState(false);
  const id = useId();
  const picker = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: Event) {
      if (!picker.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={picker} className="theme-picker">
      <button
        type="button"
        ref={trigger}
        className="header-action theme-trigger"
        aria-label={`切换主题，当前为${skins[skin].name}`}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}
      >
        主题
      </button>
      {open && (
        <div className="theme-panel" id={id} role="group" aria-label="切换主题">
          {skinIds.map((key) => (
            <button
              type="button"
              key={key}
              data-preview={key}
              aria-pressed={skin === key}
              onClick={() => {
                selectSkin(key);
                setOpen(false);
                trigger.current?.focus({ preventScroll: true });
              }}
            >
              <span className="theme-sample" aria-hidden="true">
                {key === "notebook" && "Aa"}
              </span>
              {skins[key].name}
              {skin === key && <small>当前</small>}
            </button>
          ))}
          {skin === "notebook" && (
            <div
              className="theme-modes"
              role="group"
              aria-label="笔记本明暗模式"
            >
              <button
                type="button"
                aria-pressed={mode === "light"}
                onClick={() => selectMode("light")}
              >
                浅色
              </button>
              <button
                type="button"
                aria-pressed={mode === "dark"}
                onClick={() => selectMode("dark")}
              >
                深色
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
