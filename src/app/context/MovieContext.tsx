'use client';

import React, { createContext, useReducer, ReactNode, useEffect, useMemo } from "react";
import { loadMediaItems, saveMediaItems } from "@/utils/mediaStorage";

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
export interface MovieState {
	items: MediaItem[];
	/** True once items have been read from storage; persistence waits for it. */
	hydrated: boolean;
}

// Action tipi
export type MovieAction =
	| { type: "HYDRATE"; payload: MediaItem[] }
	| { type: "SET_ITEMS"; payload: MediaItem[] }
	| { type: "ADD_ITEM"; payload: Omit<MediaItem, "watchedAt"> & { watchedAt?: string | null } }
	| { type: "REMOVE_ITEM"; payload: { id: string } }
	| { type: "UPDATE_ITEM"; payload: MediaItem };

// Reducer
export const movieReducer = (state: MovieState, action: MovieAction): MovieState => {
	switch (action.type) {
		case "HYDRATE":
			return { ...state, items: action.payload, hydrated: true };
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
		hydrated: false,
	};

	const [state, dispatch] = useReducer(movieReducer, initialState);
	const contextValue = useMemo(() => ({ state, dispatch }), [state, dispatch]);

	// Load from localStorage on mount
	useEffect(() => {
		dispatch({ type: "HYDRATE", payload: loadMediaItems(localStorage) });
	}, []);

	// Persist items to localStorage whenever they change
	useEffect(() => {
		if (!state.hydrated) return;
		saveMediaItems(localStorage, state.items);
	}, [state.hydrated, state.items]);

	return <MovieContext.Provider value={contextValue}>{children}</MovieContext.Provider>;
};

export { MovieContext, MovieProvider };
