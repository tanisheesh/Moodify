"use client";

import { type ReactNode, useSyncExternalStore } from "react";
import type { ToastActionElement, ToastProps } from "@/components/ui/toast";

const TOAST_LIMIT = 3;
// Long enough for the closing animation to finish before the node is removed.
const REMOVE_DELAY_MS = 1000;

type ToastEntry = Omit<ToastProps, "title"> & {
  id: string;
  title?: ReactNode;
  description?: ReactNode;
  action?: ToastActionElement;
};

const EMPTY: ToastEntry[] = [];
const listeners = new Set<() => void>();
let toasts: ToastEntry[] = EMPTY;
let nextId = 0;

function setToasts(next: ToastEntry[]) {
  toasts = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function dismissToast(id: string) {
  setToasts(
    toasts.map((entry) =>
      entry.id === id ? { ...entry, open: false } : entry,
    ),
  );
  setTimeout(() => {
    setToasts(toasts.filter((entry) => entry.id !== id));
  }, REMOVE_DELAY_MS);
}

export function toast(entry: Omit<ToastEntry, "id" | "open" | "onOpenChange">) {
  nextId += 1;
  const id = String(nextId);
  setToasts(
    [
      {
        ...entry,
        id,
        open: true,
        onOpenChange: (open: boolean) => {
          if (!open) dismissToast(id);
        },
      },
      ...toasts,
    ].slice(0, TOAST_LIMIT),
  );
}

export function useToasts(): ToastEntry[] {
  return useSyncExternalStore(
    subscribe,
    () => toasts,
    () => EMPTY,
  );
}
