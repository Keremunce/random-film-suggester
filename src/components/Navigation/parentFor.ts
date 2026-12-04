/**
 * Nested pages get a Back control on phones. Returns where Back leads when
 * there is no history (e.g. the installed app launched onto a detail page),
 * or null for top-level tabs.
 */
export const parentFor = (path: string): string | null => {
  if (path.startsWith("/detail") || path.startsWith("/movies")) return "/";
  if (path.startsWith("/suggestme")) return "/list";
  return null;
};
