import Image from "next/image";
import type { MediaItem } from "@/app/context/MovieContext";
import styles from "../style.module.css";

const POSTER_BASE = "https://image.tmdb.org/t/p/w342";

export function SuggestedPick({ item }: { item: MediaItem }) {
  return (
    <div className={styles.suggestedSection}>
      <div className={styles.suggestedCard}>
        <div className={styles.suggestedPoster}>
          <Image
            src={item.posterPath ? `${POSTER_BASE}${item.posterPath}` : "/images/poster-placeholder.svg"}
            alt={item.title}
            fill
            sizes="(max-width: 640px) 70vw, 280px"
            className={styles.suggestedPosterImage}
          />
        </div>
        <div className={styles.suggestedContent}>
          <p className={styles.suggestedEyebrow}>Today&apos;s Pick</p>
          <h2 className={styles.suggestedTitle}>{item.title}</h2>
          <p className={styles.suggestedMeta}>
            {item.type === "movie" ? "Movie" : "Series"}
            <span>•</span>
            {item.releaseDate ? new Date(item.releaseDate).getFullYear() : "N/A"}
          </p>
        </div>
      </div>
    </div>
  );
}
