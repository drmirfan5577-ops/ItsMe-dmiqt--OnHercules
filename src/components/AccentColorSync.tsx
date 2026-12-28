import { useEffect } from "react";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";

const VARS = ["--primary", "--ring", "--sidebar-primary", "--chart-1"];

// Applies the user's chosen accent color to the theme variables app-wide.
export default function AccentColorSync() {
  const { isAuthenticated } = useConvexAuth();
  const user = useQuery(api.users.getCurrentUser, isAuthenticated ? {} : "skip");
  const color = user?.settings?.accentColor;

  useEffect(() => {
    const root = document.documentElement;
    if (color) VARS.forEach((v) => root.style.setProperty(v, color));
    return () => VARS.forEach((v) => root.style.removeProperty(v));
  }, [color]);

  return null;
}
