import styles from "../style.module.css";

type Props = {
  locked: boolean;
  note: string | null;
  allowReroll: boolean;
  diceAnimating: boolean;
  onSuggest: () => void;
  onReroll: () => void;
};

export function SuggestBanner({ locked, note, allowReroll, diceAnimating, onSuggest, onReroll }: Props) {
  return (
    <div className={styles.suggestBanner}>
      <button type="button" className={styles.suggestButton} onClick={onSuggest} disabled={locked}>
        <span className={styles.suggestText}>
          <span className={styles.suggestTitle}>Suggest Me</span>
          <span className={styles.suggestSubtitle}>
            {locked ? "Locked for 24h. Come back later." : "One pick per 24h. One reroll max."}
          </span>
        </span>
        <span className={styles.suggestOrnament} aria-hidden="true">
          <svg viewBox="0 0 200 90" role="presentation">
            <defs>
              <linearGradient id="spark" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#9ad1ff" stopOpacity="0.6" />
              </linearGradient>
            </defs>
            <circle cx="38" cy="45" r="24" fill="url(#spark)" />
            <circle cx="110" cy="22" r="10" fill="url(#spark)" />
            <circle cx="150" cy="58" r="18" fill="url(#spark)" />
            <path
              d="M20 70 C60 40, 90 80, 150 30"
              stroke="url(#spark)"
              strokeWidth="6"
              fill="none"
              strokeLinecap="round"
            />
          </svg>
        </span>
      </button>
      {note && (
        <div className={styles.suggestNote} role="status">
          <span>{note}</span>
          <button
            type="button"
            className={`${styles.diceButton} ${diceAnimating ? styles.diceAnimating : ""}`}
            onClick={onReroll}
            aria-label="Use your one-time reroll"
            title={allowReroll ? "Use a reroll" : "Reroll limit reached"}
            disabled={!allowReroll}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3.5" y="3.5" width="17" height="17" rx="3.5" />
              <circle cx="8" cy="8" r="1.6" />
              <circle cx="12" cy="12" r="1.6" />
              <circle cx="16" cy="16" r="1.6" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
