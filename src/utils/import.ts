import type { MediaItem } from "@/app/context/MovieContext";
import { isMediaItem, normalizeMediaItem } from "@/utils/mediaItem";

export const importUtils = {
  /**
   * Import JSON file and merge with existing items
   * Identifies media by its type and TMDB ID
   */
  fromJSON: async (file: File): Promise<MediaItem[]> => {
    return new Promise((resolve, reject) => {
      try {
        const reader = new FileReader();

        reader.onload = (e) => {
          try {
            const content = e.target?.result as string;
            const data: unknown = JSON.parse(content);

            // Validate structure
            if (!Array.isArray(data)) {
              throw new Error("Invalid file format: expected array");
            }

            if (!data.every(isMediaItem)) {
              throw new Error("Invalid file structure: missing required fields");
            }

            resolve(data.map(normalizeMediaItem));
          } catch (err) {
            const msg = err instanceof Error ? err.message : "Failed to parse JSON";
            reject(new Error(msg));
          }
        };

        reader.onerror = () => {
          reject(new Error("Failed to read file"));
        };

        reader.readAsText(file);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Unknown error";
        reject(new Error(msg));
      }
    });
  },
};
