import type { MediaItem } from "@/app/context/MovieContext";

type ExportFilter = "all" | "movies" | "series";

const filterItems = (items: MediaItem[], filterType: ExportFilter) =>
  filterType === "all"
    ? items
    : items.filter((item) => (filterType === "movies" ? item.type === "movie" : item.type === "tv"));

const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Revoking synchronously can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 0);
};

/**
 * Quote a CSV cell and neutralise spreadsheet formulas (CSV injection):
 * cells starting with = + - @ or a control char are prefixed with '.
 */
export const csvCell = (value: string | number | null | undefined) => {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

export const buildJson = (items: MediaItem[], filterType: ExportFilter = "all"): string =>
  JSON.stringify(filterItems(items, filterType), null, 2);

export const buildCsv = (items: MediaItem[], filterType: ExportFilter = "all"): string => {
  const headers = ["title", "type", "status", "rating", "releaseDate", "addedAt", "watchedAt"];
  const rows = filterItems(items, filterType).map((item) =>
      [
        item.title,
        item.type,
        item.status,
        item.rating,
        item.releaseDate,
        item.addedAt,
        item.watchedAt,
      ]
        .map(csvCell)
        .join(","),
  );
  return [headers.join(","), ...rows].join("\n");
};

export const exportUtils = {
  /** Export media items as JSON */
  toJSON: (items: MediaItem[], filterType: ExportFilter = "all"): void => {
    downloadBlob(
      new Blob([buildJson(items, filterType)], { type: "application/json" }),
      `media-tracker-${filterType}.json`,
    );
  },

  /** Export media items as CSV */
  toCSV: (items: MediaItem[], filterType: ExportFilter = "all"): void => {
    downloadBlob(
      new Blob([buildCsv(items, filterType)], { type: "text/csv;charset=utf-8;" }),
      `media-tracker-${filterType}.csv`,
    );
  },
};
