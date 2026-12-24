"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Button } from "./button";

type Toast = { id: number; text: string; undo?: () => void };
const Context = createContext<(text: string, undo?: () => void) => void>(() => {});

/** Says that something happened, and takes it back if asked. */
export const useToast = () => useContext(Context);

/** Long enough to read and to reach. It waits while it is pointed at or focused. */
const STAY = 8000;
let count = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const [held, setHeld] = useState(false);
  const show = useCallback((text: string, undo?: () => void) => { setHeld(false); setToast({ id: ++count, text, undo }); }, []);
  const value = useMemo(() => show, [show]);

  useEffect(() => {
    if (!toast || held) return;
    const timer = setTimeout(() => setToast(null), STAY);
    return () => clearTimeout(timer);
  }, [toast, held]);

  return (
    <Context.Provider value={value}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--tabbar)+0.75rem)] z-30 flex justify-center px-4 md:bottom-6">
        {toast && (
          <div
            key={toast.id} onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}
            className="on-panel pointer-events-auto flex min-h-12 max-w-md animate-enter items-center gap-4 rounded-control bg-panel py-1 pl-4 pr-1 text-support text-on-panel shadow-float"
          >
            <span className="min-w-0 truncate py-2 pr-3">{toast.text}</span>
            {toast.undo && <Button tone="panel-quiet" className="min-h-10 shrink-0" onClick={() => { toast.undo!(); setToast(null); }}>Undo</Button>}
          </div>
        )}
      </div>
    </Context.Provider>
  );
}
