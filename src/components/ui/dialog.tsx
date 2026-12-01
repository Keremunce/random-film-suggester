"use client";

import React, { createContext, useContext } from "react";
import { createPortal } from "react-dom";
import styles from "./overlay.module.css";
import { useModal } from "./useModal";

type DialogContextValue = {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
};

const DialogContext = createContext<DialogContextValue | null>(null);

type DialogProps = {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
};

export const Dialog = ({ open, onOpenChange, children }: DialogProps) => (
  <DialogContext.Provider value={{ open, onOpenChange }}>{children}</DialogContext.Provider>
);

type DialogContentProps = {
  children: React.ReactNode;
  className?: string;
  /** Accessible name for the dialog. */
  label?: string;
};

export const DialogContent = ({ children, className, label }: DialogContentProps) => {
  const context = useContext(DialogContext);
  if (!context) {
    throw new Error("DialogContent must be used within Dialog");
  }
  const { open, onOpenChange } = context;
  const panelRef = useModal(open, () => onOpenChange?.(false));

  if (!open) return null;

  return createPortal(
    <div className={`${styles.overlay} ${styles.dialogOverlay}`} onClick={() => onOpenChange?.(false)}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={`${styles.dialogContent}${className ? ` ${className}` : ""}`}
        onClick={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
};
