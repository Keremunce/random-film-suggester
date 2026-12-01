import React from "react";
import styles from "./style.module.css";

type Props = {
  children?: React.ReactNode;
  loading?: boolean;
  skeletonCount?: number;
  label?: string;
  density?: "regular" | "compact";
};

/** Responsive poster grid; renders skeleton posters while loading. */
export function PosterGrid({ children, loading = false, skeletonCount = 12, label, density = "regular" }: Props) {
  if (loading) {
    return (
      <div className={`${styles.grid} ${styles[density]}`} aria-busy="true" aria-label={label ? `Loading ${label}` : "Loading"}>
        {Array.from({ length: skeletonCount }, (_, i) => (
          <div key={i} aria-hidden="true">
            <div className={`${styles.skeletonPoster} skeleton`} />
            <div className={`${styles.skeletonLine} skeleton`} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <ul className={`${styles.grid} ${styles[density]}`} aria-label={label}>
      {React.Children.map(children, (child) => (child ? <li className={styles.item}>{child}</li> : null))}
    </ul>
  );
}
