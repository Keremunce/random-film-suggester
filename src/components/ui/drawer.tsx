"use client";

import React, { createContext, useContext } from "react";
import { createPortal } from "react-dom";
import styles from "./overlay.module.css";
import { useModal } from "./useModal";

type DrawerContextValue = {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
};

const DrawerContext = createContext<DrawerContextValue | null>(null);

type DrawerProps = {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
};

export const Drawer = ({ open, onOpenChange, children }: DrawerProps) => (
  <DrawerContext.Provider value={{ open, onOpenChange }}>{children}</DrawerContext.Provider>
);

type DrawerContentProps = {
  children: React.ReactNode;
  className?: string;
  /** Accessible name for the dialog. */
  label?: string;
};

export const DrawerContent = ({ children, className, label }: DrawerContentProps) => {
  const context = useContext(DrawerContext);
  if (!context) {
    throw new Error("DrawerContent must be used within Drawer");
  }
  const { open, onOpenChange } = context;
  const panelRef = useModal(open, () => onOpenChange?.(false));

  if (!open) return null;

  return createPortal(
    <div className={`${styles.overlay} ${styles.drawerOverlay}`} onClick={() => onOpenChange?.(false)}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={`${styles.drawerContent}${className ? ` ${className}` : ""}`}
        onClick={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
};
