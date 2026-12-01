'use client';

import React, { createContext, useReducer, ReactNode, useEffect, useMemo, useState } from "react";
import { isMediaItem, normalizeMediaItem } from "@/utils/mediaItem";

// Local storage key
const STORAGE_KEY = "rfs_media_items";

// MediaItem model (local-first)
export type MediaItem = {
	id: string; // local unique id (uuid or similar)
	tmdbId: number;
	type: "movie" | "tv";
	title: string;
	posterPath: string | null;
	releaseDate: string | null;
	status: "watched" | "watchlist";
	rating: number | null;
	addedAt: string; // ISO date
	watchedAt: string | null; // ISO date
};

// State tipi
interface MovieState {
	items: MediaItem[];
}

// Action tipi
type MovieAction =
	| { type: "SET_ITEMS"; payload: MediaItem[] }
	| { type: "ADD_ITEM"; payload: Omit<MediaItem, "watchedAt"> & { watchedAt?: string | null } }
	| { type: "REMOVE_ITEM"; payload: { id: string } }
	| { type: "UPDATE_ITEM"; payload: MediaItem };

// Reducer
const movieReducer = (state: MovieState, action: MovieAction): MovieState => {
	switch (action.type) {
		case "SET_ITEMS":
			return {
				...state,
				items: action.payload.map((item) => ({
					...item,
					addedAt: item.addedAt ?? new Date().toISOString(),
					watchedAt: item.watchedAt ?? null,
				})),
			};
		case "ADD_ITEM":
			return {
				...state,
				items: [
					{
						...action.payload,
						watchedAt:
							action.payload.status === "watched"
								? action.payload.watchedAt ?? action.payload.addedAt
								: null,
					},
					...state.items,
				],
			};
		case "REMOVE_ITEM":
			return { ...state, items: state.items.filter((i) => i.id !== action.payload.id) };
		case "UPDATE_ITEM": {
			const existing = state.items.find((item) => item.id === action.payload.id);
			const watchedAt =
				action.payload.status === "watched"
					? existing?.status !== "watched"
						? new Date().toISOString()
						: action.payload.watchedAt ?? existing.watchedAt ?? null
					: null;

			return {
				...state,
				items: state.items.map((item) =>
					item.id === action.payload.id
						? { ...action.payload, watchedAt }
						: item,
				),
			};
		}
		default:
			return state;
	}
};

// Context oluşturma
const MovieContext = createContext<{
	state: MovieState;
	dispatch: React.Dispatch<MovieAction>;
} | null>(null);

// Provider
const MovieProvider = ({ children }: { children: ReactNode }) => {
	const initialState: MovieState = {
		items: [],
	};

	const [state, dispatch] = useReducer(movieReducer, initialState);
	const [isHydrated, setIsHydrated] = useState(false);
	const contextValue = useMemo(() => ({ state, dispatch }), [state, dispatch]);

	// Load from localStorage on mount
	useEffect(() => {
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (raw) {
				const parsed: unknown = JSON.parse(raw);
				if (!Array.isArray(parsed)) {
					throw new Error("Stored media items are not an array");
				}
				const valid = parsed.filter(isMediaItem);
				if (valid.length !== parsed.length) {
					// Keep a copy of the original data before invalid entries are dropped on save.
					localStorage.setItem(`${STORAGE_KEY}_backup`, raw);
					console.warn(`Skipped ${parsed.length - valid.length} invalid stored media items`);
				}
				dispatch({ type: "SET_ITEMS", payload: valid.map(normalizeMediaItem) });
			}
		} catch (err) {
			console.error("Failed to load media items from localStorage", err);
			// Unreadable data: preserve it instead of letting the next save overwrite it.
			try {
				const raw = localStorage.getItem(STORAGE_KEY);
				if (raw) localStorage.setItem(`${STORAGE_KEY}_backup`, raw);
			} catch {
				// Storage unavailable or full; nothing more we can do.
			}
		} finally {
			setIsHydrated(true);
		}
	}, []);

	// Persist items to localStorage whenever they change
	useEffect(() => {
		if (!isHydrated) return;
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
		} catch (err) {
			console.error("Failed to save media items to localStorage", err);
		}
	}, [isHydrated, state.items]);

	return <MovieContext.Provider value={contextValue}>{children}</MovieContext.Provider>;
};

export { MovieContext, MovieProvider };
