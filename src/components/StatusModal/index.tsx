"use client";

import React from "react";
import { CheckCircle } from "@phosphor-icons/react/dist/csr/CheckCircle";
import { WarningCircle } from "@phosphor-icons/react/dist/csr/WarningCircle";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import styles from "./style.module.css";

type StatusVariant = "success" | "error" | "confirm";

type StatusModalProps = {
  open: boolean;
  variant: StatusVariant;
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
  onClose: () => void;
  closeLabel?: string;
};

/** Small result / confirmation dialog built on the shared accessible Dialog. */
export const StatusModal: React.FC<StatusModalProps> = ({
  open,
  variant,
  title,
  description,
  actionLabel,
  onAction,
  onClose,
  closeLabel = "Close",
}) => (
  <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
    <DialogContent className={styles.modal} label={title}>
      <div className={`${styles.icon} ${styles[variant]}`} aria-hidden="true">
        {variant === "success" ? <CheckCircle weight="fill" /> : <WarningCircle weight="fill" />}
      </div>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.description}>{description}</p>
      <div className={styles.actions}>
        <Button variant="ghost" onClick={onClose}>
          {closeLabel}
        </Button>
        <Button variant={variant === "confirm" ? "secondary" : "primary"} className={variant === "confirm" ? styles.destructive : ""} onClick={onAction}>
          {actionLabel}
        </Button>
      </div>
    </DialogContent>
  </Dialog>
);
