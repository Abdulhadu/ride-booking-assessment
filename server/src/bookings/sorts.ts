export const SORTS = {
  created_at: { orderBy: "b.created_at DESC, b.id DESC", nextPage: "<" },
} as const;

export type SortName = keyof typeof SORTS;

export const SORT_NAMES = Object.keys(SORTS) as [SortName, ...SortName[]];
export const DEFAULT_SORT: SortName = "created_at";
