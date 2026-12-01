"use client";

import React from "react";
import { Star } from "@phosphor-icons/react/dist/csr/Star";
import styles from "./style.module.css";

interface StarRatingProps {
  /** Stored on a 1–10 scale; shown as 5 stars with half steps. */
  value: number | null;
  onChange: (rating: number | null) => void;
  size?: "sm" | "md" | "lg";
  interactive?: boolean;
  label?: string;
}

const STARS = [1, 2, 3, 4, 5];
const formatStars = (value: number) => `${value / 2} star${value === 2 ? "" : "s"}`;

export const StarRating: React.FC<StarRatingProps> = ({
  value,
  onChange,
  size = "md",
  interactive = true,
  label = "Your rating",
}) => {
  const [hover, setHover] = React.useState<number | null>(null);
  const shown = hover ?? value ?? 0;

  const fillFor = (star: number) => (shown >= star * 2 ? 100 : shown === star * 2 - 1 ? 50 : 0);

  if (!interactive) {
    return (
      <span
        className={`${styles.rating} ${styles[size]}`}
        role="img"
        aria-label={value ? `Rated ${formatStars(value)} out of 5` : "Not rated"}
      >
        {STARS.map((star) => (
          <span key={star} className={styles.star}>
            <Star weight="regular" className={styles.empty} aria-hidden="true" />
            <span className={styles.fill} style={{ "--fill": fillFor(star) / 100 } as React.CSSProperties}>
              <Star weight="fill" aria-hidden="true" />
            </span>
          </span>
        ))}
      </span>
    );
  }

  const select = (next: number) => onChange(value === next ? null : next);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const current = value ?? 0;
    let next: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") next = Math.min(10, current + 1);
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = Math.max(1, current - 1);
    if (event.key === "Home") next = 1;
    if (event.key === "End") next = 10;
    if (next !== null) {
      event.preventDefault();
      onChange(next);
      const group = event.currentTarget as HTMLElement;
      requestAnimationFrame(() =>
        group.querySelector<HTMLElement>(`[data-value="${next}"]`)?.focus(),
      );
    }
  };

  // Roving tabindex: only the selected half-star (or the first) is tabbable.
  const tabStop = value ?? 1;

  return (
    <div
      className={`${styles.rating} ${styles[size]} ${styles.interactive}`}
      role="radiogroup"
      aria-label={label}
      onKeyDown={handleKeyDown}
      onMouseLeave={() => setHover(null)}
    >
      {STARS.map((star) => (
        <span key={star} className={styles.star}>
          <Star weight="regular" className={styles.empty} aria-hidden="true" />
          <span className={styles.fill} style={{ "--fill": fillFor(star) / 100 } as React.CSSProperties}>
            <Star weight="fill" aria-hidden="true" />
          </span>
          {[star * 2 - 1, star * 2].map((half) => (
            <button
              key={half}
              type="button"
              role="radio"
              data-value={half}
              aria-checked={value === half}
              aria-label={formatStars(half)}
              tabIndex={half === tabStop ? 0 : -1}
              className={half % 2 ? styles.leftHalf : styles.rightHalf}
              onClick={() => select(half)}
              onMouseEnter={() => setHover(half)}
              onFocus={() => setHover(null)}
            />
          ))}
        </span>
      ))}
      {value !== null && <span className={styles.value}>{value / 2}</span>}
    </div>
  );
};
