// Palette catégorielle validée (contrôle daltonisme / contraste) – ordre fixe, jamais cyclé.
export const CATEGORY_COLORS: Record<string, string> = {
  Crédit: "#2a78d6",
  Liquidité: "#eb6834",
  Opérationnel: "#a855f7",
  Conformité: "#6250d6",
  Stratégique: "#e87ba4",
};
export const CATEGORIES = Object.keys(CATEGORY_COLORS);
export const SERIES = { primary: "#c0407a", secondary: "#2a78d6" };
