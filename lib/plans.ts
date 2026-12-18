/** Product planning only. Do not trust a client-side value for authorization. */
export const plans = {
  free: ["library", "reader", "notes", "graph", "review", "analytics"],
  pro: [
    "sync",
    "files",
    "advancedResearch",
    "advancedAnalytics",
    "extraCourses",
    "appearance",
  ],
} as const;
export const features: Record<(typeof plans.pro)[number], boolean> = {
  sync: true,
  files: true,
  advancedResearch: true,
  advancedAnalytics: true,
  extraCourses: true,
  appearance: true,
};
