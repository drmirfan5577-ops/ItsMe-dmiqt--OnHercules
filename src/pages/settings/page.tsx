import { Authenticated, Unauthenticated } from "convex/react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { SignInButton } from "@/components/ui/signin.tsx";
import { useAuth } from "@/hooks/use-auth.ts";
import { useNavigate } from "react-router-dom";
import {
  User, Bell, Lock, Palette, Shield, FileText, Info, ChevronRight, LogOut, Globe, ShieldCheck
} from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { useState } from "react";
import SettingsPanel, { type PanelKey } from "./_components/SettingsPanel.tsx";
import { LEGAL_CONTENT, type LegalKey } from "./_lib/legal.ts";
import { resolveSettings } from "@/lib/settings.ts";

type SettingsItem = {
  icon: typeof User; label: string; desc: string; color: string; path?: string; panel?: PanelKey;
};

const SETTINGS_ITEMS: SettingsItem[] = [
  { icon: User, label: "Profile", desc: "Name, photo, status", color: "bg-teal-500", path: "/profile" },
  { icon: Bell, label: "Notifications", desc: "Alerts and sounds", color: "bg-purple-500", panel: "notifications" },
  { icon: Lock, label: "Privacy", desc: "Who can see your info", color: "bg-blue-500", panel: "privacy" },
  { icon: Palette, label: "Appearance", desc: "Theme and colors", color: "bg-orange-500", panel: "appearance" },
  { icon: Globe, label: "Language", desc: "English, اردو, عربي", color: "bg-green-500" },
  { icon: Shield, label: "Security", desc: "Two-step verification", color: "bg-red-500" },
];

const LEGAL_ITEMS: { icon: typeof User; key: LegalKey; desc: string }[] = [
  { icon: FileText, key: "terms", desc: "Usage agreement" },
  { icon: Lock, key: "privacy", desc: "Data protection" },
  { icon: Shield, key: "content", desc: "Community guidelines & censorship" },
  { icon: Info, key: "about", desc: "Version, founder, credits" },
];

const PANEL_TITLES: Record<PanelKey, string> = {
  appearance: "Appearance",
  notifications: "Notifications",
  privacy: "Privacy",
};

function SettingsInner() {
  const { signout } = useAuth();
  const user = useQuery(api.users.getCurrentUser);
  const navigate = useNavigate();
  const [panel, setPanel] = useState<PanelKey | null>(null);
  const [legal, setLegal] = useState<LegalKey | null>(null);

  if (user === undefined) {
    return (
      <div className="p-4 space-y-3">
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      {/* Profile Card */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        onClick={() => navigate("/profile")}
        className="flex items-center gap-4 bg-card border border-border rounded-2xl p-4 shadow-sm cursor-pointer hover:shadow-md transition-shadow"
      >
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-teal-400 to-emerald-600 flex items-center justify-center text-white text-2xl font-bold overflow-hidden flex-shrink-0">
          {user?.avatar ? (
            <img src={user.avatar} alt="avatar" className="w-full h-full object-cover" />
          ) : (
            (user?.name?.[0]?.toUpperCase() ?? "U")
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-foreground text-lg truncate">{user?.name ?? "User"}</p>
          <p className="text-sm text-muted-foreground truncate">
            {user?.username ? `@${user.username}` : user?.email ?? "No email"}
          </p>
          {user?.status && (
            <p className="text-xs text-primary mt-0.5">{user.status}</p>
          )}
        </div>
        <ChevronRight size={18} className="text-muted-foreground flex-shrink-0" />
      </motion.div>

      {/* Settings */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        {SETTINGS_ITEMS.map((item, i) => {
          const Icon = item.icon;
          return (
            <motion.button
              key={item.label}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => {
                if (item.path) navigate(item.path);
                else if (item.panel) setPanel(item.panel);
                else toast.info("Coming soon in a future milestone!");
              }}
              className="w-full flex items-center gap-3 p-4 cursor-pointer hover:bg-muted/50 transition-colors border-b border-border last:border-0"
            >
              <div className={`w-9 h-9 ${item.color} rounded-xl flex items-center justify-center`}>
                <Icon size={18} className="text-white" />
              </div>
              <div className="flex-1 text-left">
                <p className="font-medium text-foreground">{item.label}</p>
                <p className="text-xs text-muted-foreground">{item.desc}</p>
              </div>
              <ChevronRight size={16} className="text-muted-foreground" />
            </motion.button>
          );
        })}
      </div>

      {/* Legal */}
      <div>
        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 px-1">
          Legal & Information
        </p>
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          {LEGAL_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                onClick={() => setLegal(item.key)}
                className="w-full flex items-center gap-3 p-4 cursor-pointer hover:bg-muted/50 transition-colors border-b border-border last:border-0"
              >
                <Icon size={18} className="text-muted-foreground" />
                <div className="flex-1 text-left">
                  <p className="text-sm font-medium text-foreground">{LEGAL_CONTENT[item.key].title}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
                <ChevronRight size={14} className="text-muted-foreground" />
              </button>
            );
          })}
        </div>
      </div>

      {/* App Info */}
      <div className="text-center py-4 space-y-1">
        <div className="flex items-center justify-center gap-2">
          <img
            src="https://hercules-cdn.com/file_7sRr2jkDRpenYqw4Ct5miDlw"
            alt="ES World"
            className="w-10 h-10 rounded-xl"
          />
          <div className="text-left">
            <p className="font-bold text-foreground">ES World</p>
            <p className="text-xs text-muted-foreground">Ever Smart World Order</p>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">Dr. M Irfan Qadir Thaheem</p>
        <p className="text-xs text-muted-foreground">Cell: 0300-4737757</p>
        <p className="text-xs text-muted-foreground">Version 1.0.0</p>
      </div>

      {/* Admin Panel */}
      {user?.isAdmin && (
        <motion.button
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => navigate("/admin")}
          className="w-full flex items-center gap-3 bg-primary/10 border border-primary/20 rounded-2xl p-4 cursor-pointer hover:bg-primary/15 transition-colors"
        >
          <div className="w-9 h-9 bg-primary rounded-xl flex items-center justify-center">
            <ShieldCheck size={18} className="text-primary-foreground" />
          </div>
          <div className="flex-1 text-left">
            <p className="font-bold text-primary">Admin Panel</p>
            <p className="text-xs text-muted-foreground">Manage users & communities</p>
          </div>
          <ChevronRight size={16} className="text-primary" />
        </motion.button>
      )}

      {/* Sign Out */}
      <button
        onClick={() => signout()}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-destructive/10 text-destructive font-semibold cursor-pointer hover:bg-destructive/20 transition-colors"
      >
        <LogOut size={18} />
        Sign Out
      </button>

      <Dialog open={panel !== null} onOpenChange={(o) => !o && setPanel(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{panel ? PANEL_TITLES[panel] : ""}</DialogTitle></DialogHeader>
          {panel && <SettingsPanel panel={panel} settings={resolveSettings(user?.settings)} />}
        </DialogContent>
      </Dialog>

      <Dialog open={legal !== null} onOpenChange={(o) => !o && setLegal(null)}>
        <DialogContent className="max-w-sm max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{legal ? LEGAL_CONTENT[legal].title : ""}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            {legal && LEGAL_CONTENT[legal].sections.map((s) => (
              <div key={s.heading}>
                <p className="text-sm font-semibold text-foreground">{s.heading}</p>
                <p className="text-sm text-muted-foreground">{s.body}</p>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <div>
      <div
        className="text-white px-4 pt-10 pb-4"
        style={{ background: "linear-gradient(135deg, var(--primary), color-mix(in oklch, var(--primary), black 25%))" }}
      >
        <h1 className="text-xl font-bold">Settings</h1>
        <p className="text-sm text-white/75">Manage your account & preferences</p>
      </div>
      <Unauthenticated>
        <div className="flex flex-col items-center justify-center h-[60vh] gap-4 px-6 text-center">
          <p className="text-muted-foreground">Sign in to access settings</p>
          <SignInButton />
        </div>
      </Unauthenticated>
      <Authenticated>
        <SettingsInner />
      </Authenticated>
    </div>
  );
}
