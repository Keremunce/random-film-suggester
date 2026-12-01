"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CaretLeft } from "@phosphor-icons/react/dist/csr/CaretLeft";
import { CaretRight } from "@phosphor-icons/react/dist/csr/CaretRight";
import { ArrowRight } from "@phosphor-icons/react/dist/csr/ArrowRight";
import { Button } from "@/components/ui/button";
import { StateMessage } from "@/components/StateMessage";
import styles from "./style.module.css";

type ShelfProps = {
  title: string;
  description?: string;
  seeAllHref?: string;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  empty?: React.ReactNode;
  children?: React.ReactNode;
  itemCount: number;
};

/** A titled, horizontally scrolling row of posters with skeleton/error/empty states. */
export function Shelf({ title, description, seeAllHref, loading, error, onRetry, empty, children, itemCount }: ShelfProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  // Disable the arrows at either end of the row so they never do nothing.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const update = () =>
      setEdges({
        start: track.scrollLeft <= 4,
        end: track.scrollLeft + track.clientWidth >= track.scrollWidth - 4,
      });
    const observer = new ResizeObserver(update);
    observer.observe(track);
    track.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", update);
    };
  }, [itemCount, loading, error]);
  const headingId = `shelf-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  const scrollByPage = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: direction * track.clientWidth * 0.85, behavior: "smooth" });
  };

  return (
    <section className={styles.shelf} aria-labelledby={headingId}>
      <div className={styles.header}>
        <div className={styles.heading}>
          <h2 id={headingId} className={styles.title}>
            {title}
          </h2>
          {description && <p className={styles.description}>{description}</p>}
        </div>
        <div className={styles.controls}>
          {seeAllHref && (
            <Link href={seeAllHref} className={styles.seeAll}>
              See all <ArrowRight aria-hidden="true" />
            </Link>
          )}
          {itemCount > 0 && (
            <div className={styles.arrows}>
              <button type="button" className={styles.arrow} onClick={() => scrollByPage(-1)} disabled={edges.start} aria-label={`Scroll ${title} left`}>
                <CaretLeft weight="bold" aria-hidden="true" />
              </button>
              <button type="button" className={styles.arrow} onClick={() => scrollByPage(1)} disabled={edges.end} aria-label={`Scroll ${title} right`}>
                <CaretRight weight="bold" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>

      {error ? (
        <StateMessage
          compact
          tone="error"
          title={error}
          action={
            onRetry && (
              <Button variant="secondary" size="sm" onClick={onRetry}>
                Try again
              </Button>
            )
          }
        />
      ) : loading ? (
        <div className={styles.track} aria-busy="true" aria-label={`Loading ${title}`}>
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className={styles.item}>
              <div className={`${styles.skeletonPoster} skeleton`} />
              <div className={`${styles.skeletonLine} skeleton`} />
            </div>
          ))}
        </div>
      ) : itemCount === 0 ? (
        empty ?? null
      ) : (
        <div ref={trackRef} className={styles.track} tabIndex={0} role="list" aria-label={title}>
          {React.Children.map(children, (child) => (
            <div className={styles.item} role="listitem">
              {child}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
