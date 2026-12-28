import type { Doc } from "@/convex/_generated/dataModel.d.ts";

export type UserSettings = NonNullable<Doc<"users">["settings"]>;
export type Visibility = UserSettings["lastSeenVisibility"];

export const ACCENT_COLORS = [
  { name: "Teal", hex: "#0d9488" },
  { name: "Emerald", hex: "#059669" },
  { name: "Blue", hex: "#2563eb" },
  { name: "Indigo", hex: "#4f46e5" },
  { name: "Purple", hex: "#9333ea" },
  { name: "Pink", hex: "#db2777" },
  { name: "Red", hex: "#dc2626" },
  { name: "Orange", hex: "#ea580c" },
  { name: "Amber", hex: "#d97706" },
  { name: "Slate", hex: "#475569" },
] as const;

export const DEFAULT_SETTINGS: UserSettings = {
  accentColor: "#0d9488",
  notifyMessages: true,
  notifyGroups: true,
  notifyUpdates: true,
  notifySound: true,
  lastSeenVisibility: "everyone",
  profilePhotoVisibility: "everyone",
  readReceipts: true,
};

export function resolveSettings(settings: UserSettings | undefined): UserSettings {
  return { ...DEFAULT_SETTINGS, ...settings };
}
