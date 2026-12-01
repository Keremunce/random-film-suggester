import React from "react";
import { WarningCircle } from "@phosphor-icons/react/dist/csr/WarningCircle";
import styles from "./style.module.css";

type Props = {
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: "neutral" | "error";
  compact?: boolean;
};

/** Shared empty / error state: what happened, and how to move on. */
export function StateMessage({ title, description, action, icon, tone = "neutral", compact = false }: Props) {
  return (
    <div
      className={`${styles.state} ${compact ? styles.compact : ""} ${tone === "error" ? styles.error : ""}`}
      role={tone === "error" ? "alert" : "status"}
    >
      <span className={styles.icon} aria-hidden="true">
        {icon ?? (tone === "error" ? <WarningCircle /> : null)}
      </span>
      <p className={styles.title}>{title}</p>
      {description && <p className={styles.description}>{description}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
