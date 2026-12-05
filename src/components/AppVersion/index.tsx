import styles from "./style.module.css";

const VERSION = `v${process.env.NEXT_PUBLIC_APP_VERSION} · ${process.env.NEXT_PUBLIC_GIT_COMMIT_SHA}`;
const LABEL = `Version ${process.env.NEXT_PUBLIC_APP_VERSION}, commit ${process.env.NEXT_PUBLIC_GIT_COMMIT_SHA}`;

/**
 * Build version. The default corner badge is desktop-only; `inline` renders it
 * in the page flow (Settings), where phones show it instead.
 */
export const AppVersion = ({ inline = false }: { inline?: boolean }) => (
	<div className={inline ? styles.inline : styles.version} aria-label={LABEL}>
		{VERSION}
	</div>
);
