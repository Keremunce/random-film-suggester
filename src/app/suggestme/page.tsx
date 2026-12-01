"use client";

import React, { useContext, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { MovieContext, MediaItem } from "@/app/context/MovieContext";
import { Shuffle } from "@phosphor-icons/react/dist/csr/Shuffle";
import { PageHeader } from "@/components/PageHeader";
import { StateMessage } from "@/components/StateMessage";
import { Button, buttonClassName } from "@/components/ui/button";
import styles from "./style.module.css";

const POSTER_BASE = "https://image.tmdb.org/t/p/w342";

export default function SuggestMePage() {
	const context = useContext(MovieContext);
	if (!context) throw new Error("MovieContext not found");

	const { state } = context;
	const watchedItems = useMemo(
		() => state.items.filter((item) => item.status === "watched"),
		[state.items],
	);
	// A random position in [0, 1) mapped onto the watched list; reshuffled on demand.
	const [pickPosition, setPickPosition] = useState(() => Math.random());
	const [spin, setSpin] = useState(false);
	const suggestion: MediaItem | null =
		watchedItems.length > 0 ? watchedItems[Math.floor(pickPosition * watchedItems.length)] : null;

	const pickRandom = () => setPickPosition(Math.random());

	return (
		<div className={styles.page}>
			<PageHeader
				eyebrow="Rewatch"
				title="Suggest a favourite"
				description="A random pick from the titles you've already watched — for nights when you want something familiar."
			/>

			{!suggestion ? (
				<StateMessage
					title="Nothing watched yet"
					description="Mark a few titles as watched and Matinee will bring them back around."
					action={
						<Link href="/explore" className={buttonClassName("primary")}>
							Explore films
						</Link>
					}
				/>
			) : (
				<article key={suggestion.id} className={styles.card}>
					<div className={styles.poster}>
						<Image
							src={suggestion.posterPath ? `${POSTER_BASE}${suggestion.posterPath}` : "/images/poster-placeholder.svg"}
							alt=""
							fill
							sizes="(max-width: 767px) 40vw, 240px"
							className={styles.posterImage}
						/>
					</div>
					<div className={styles.info}>
						<p className={styles.kicker}>{suggestion.type === "movie" ? "Film" : "Series"}</p>
						<h2 className={styles.title}>{suggestion.title}</h2>
						<p className={styles.meta}>
							{suggestion.releaseDate ? new Date(suggestion.releaseDate).getFullYear() : "Year unknown"}
							{suggestion.rating ? ` · you rated it ${suggestion.rating / 2}/5` : ""}
						</p>
						<div className={styles.actions}>
							<Link href={`/detail/${suggestion.type}/${suggestion.tmdbId}`} className={buttonClassName("primary")}>
								View details
							</Link>
							<Button
								variant="secondary"
								onClick={() => {
									setSpin(true);
									pickRandom();
									setTimeout(() => setSpin(false), 400);
								}}
								disabled={watchedItems.length < 2}
							>
								<Shuffle weight="bold" className={spin ? styles.rotate : ""} aria-hidden="true" />
								Another one
							</Button>
						</div>
					</div>
				</article>
			)}
		</div>
	);
}
