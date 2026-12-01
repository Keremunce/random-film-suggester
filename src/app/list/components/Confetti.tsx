import type { CSSProperties } from "react";
import styles from "../style.module.css";

const PIECES = Array.from({ length: 12 }, (_, index) => index);

const pieceStyle = (piece: number) =>
  ({ "--i": piece, "--delay": `${piece * 0.06}s` }) as CSSProperties;

export function Confetti({ active }: { active: boolean }) {
  return (
    <div className={`${styles.confetti} ${active ? styles.confettiActive : ""}`} aria-hidden="true">
      <div className={styles.confettiLeft}>
        {PIECES.map((piece) => (
          <span key={`left-${piece}`} className={styles.confettiPiece} style={pieceStyle(piece)} />
        ))}
      </div>
      <div className={styles.confettiRight}>
        {PIECES.map((piece) => (
          <span key={`right-${piece}`} className={styles.confettiPiece} style={pieceStyle(piece)} />
        ))}
      </div>
    </div>
  );
}
