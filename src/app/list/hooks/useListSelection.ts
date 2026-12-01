"use client";

import { useMemo, useState } from "react";
import type { MediaItem } from "@/app/context/MovieContext";

/** Multi-select state for My List. Ids of items no longer in the library are ignored. */
export function useListSelection(allItems: MediaItem[], visibleItems: MediaItem[]) {
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(() => new Set());

  const selectedItems = useMemo(
    () => allItems.filter((item) => selectedIds.has(item.id)),
    [allItems, selectedIds],
  );

  const allVisibleSelected =
    visibleItems.length > 0 && visibleItems.every((item) => selectedIds.has(item.id));

  const setSelected = (id: string, checked: boolean) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });

  const clear = () => setSelectedIds(new Set());

  const toggleAllVisible = () =>
    setSelectedIds(allVisibleSelected ? new Set() : new Set(visibleItems.map((item) => item.id)));

  return {
    isSelected: (id: string) => selectedIds.has(id),
    selectedItems,
    allVisibleSelected,
    setSelected,
    clear,
    toggleAllVisible,
  };
}
