"use client";

import React, { useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { Icon } from "@phosphor-icons/react";
import { BookmarksSimple } from "@phosphor-icons/react/dist/csr/BookmarksSimple";
import { CaretLeft } from "@phosphor-icons/react/dist/csr/CaretLeft";
import { Compass } from "@phosphor-icons/react/dist/csr/Compass";
import { FilmSlate } from "@phosphor-icons/react/dist/csr/FilmSlate";
import { FilmStrip } from "@phosphor-icons/react/dist/csr/FilmStrip";
import { GearSix } from "@phosphor-icons/react/dist/csr/GearSix";
import { useEdgeSwipeBack } from "@/hooks/useEdgeSwipeBack";
import { parentFor } from "./parentFor";
import styles from "./style.module.css";

type NavItem = { href: string; label: string; icon: Icon; match: (path: string) => boolean };

const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Discover",
    icon: FilmSlate,
    match: (path) => path === "/" || path.startsWith("/movies") || path.startsWith("/detail"),
  },
  { href: "/explore", label: "Explore", icon: Compass, match: (path) => path.startsWith("/explore") },
  {
    href: "/list",
    label: "My List",
    icon: BookmarksSimple,
    match: (path) => path.startsWith("/list") || path.startsWith("/suggestme"),
  },
  { href: "/settings", label: "Settings", icon: GearSix, match: (path) => path.startsWith("/settings") },
];

export const Navigation: React.FC = () => {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const parent = parentFor(pathname);

  const goBack = useCallback(() => {
    if (window.history.length > 1) router.back();
    else router.push(parent ?? "/");
  }, [router, parent]);

  const swipeIndicatorRef = useEdgeSwipeBack(Boolean(parent), goBack);

  return (
    <header className={`${styles.bar} ${parent ? styles.nested : ""}`}>
      <div className={styles.inner}>
        {parent && (
          <button type="button" className={styles.back} onClick={goBack}>
            <CaretLeft weight="bold" aria-hidden="true" />
            Back
          </button>
        )}
        <Link href="/" className={styles.wordmark} aria-label="Media Tracker home">
          <FilmStrip className={styles.mark} weight="fill" aria-hidden="true" />
          Media Tracker
        </Link>

        <nav aria-label="Primary">
          <ul className={styles.links}>
            {NAV_ITEMS.map(({ href, label, icon: ItemIcon, match }) => {
              const active = match(pathname);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    className={`${styles.link} ${active ? styles.active : ""}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <ItemIcon className={styles.icon} weight={active ? "fill" : "regular"} aria-hidden="true" />
                    <span className={styles.label}>{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
      <div ref={swipeIndicatorRef} className={styles.swipeIndicator} aria-hidden="true">
        <CaretLeft weight="bold" />
      </div>
    </header>
  );
};
