import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { useTheme } from "next-themes";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Switch } from "@/components/ui/switch.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { cn } from "@/lib/utils.ts";
import { ACCENT_COLORS, type UserSettings, type Visibility } from "@/lib/settings.ts";

export type PanelKey = "appearance" | "notifications" | "privacy";

type Props = { panel: PanelKey; settings: UserSettings };

function useSaveSettings(settings: UserSettings) {
  const update = useMutation(api.users.updateSettings);
  return async (patch: Partial<UserSettings>) => {
    try {
      await update({ settings: { ...settings, ...patch } });
    } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Could not save settings");
    }
  };
}

function ToggleRow({ label, desc, checked, onChange }: { label: string; desc: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3 border-b border-border last:border-0">
      <div>
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} className="cursor-pointer" />
    </div>
  );
}

function VisibilityRow({ label, value, onChange }: { label: string; value: Visibility; onChange: (v: Visibility) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3 border-b border-border last:border-0">
      <p className="text-sm font-medium text-foreground">{label}</p>
      <Select value={value} onValueChange={(v) => onChange(v as Visibility)}>
        <SelectTrigger className="w-36 cursor-pointer"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="everyone">Everyone</SelectItem>
          <SelectItem value="contacts">My contacts</SelectItem>
          <SelectItem value="nobody">Nobody</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

function AppearancePanel({ settings }: { settings: UserSettings }) {
  const save = useSaveSettings(settings);
  const { theme, setTheme } = useTheme();
  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-semibold mb-2">Mode</p>
        <div className="grid grid-cols-3 gap-2">
          {THEMES.map((t) => (
            <button
              key={t.value}
              onClick={() => setTheme(t.value)}
              className={cn(
                "flex flex-col items-center gap-1 rounded-xl border p-3 text-xs cursor-pointer transition-colors",
                theme === t.value ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted",
              )}
            >
              <t.icon size={18} />
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="text-sm font-semibold mb-2">Theme color</p>
        <div className="grid grid-cols-5 gap-3">
          {ACCENT_COLORS.map((c) => (
            <button
              key={c.hex}
              title={c.name}
              onClick={() => save({ accentColor: c.hex })}
              className="aspect-square rounded-xl flex items-center justify-center cursor-pointer shadow-sm hover:scale-105 transition-transform"
              style={{ background: c.hex }}
            >
              {settings.accentColor === c.hex && <Check size={18} className="text-white" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function SettingsPanel({ panel, settings }: Props) {
  const save = useSaveSettings(settings);
  if (panel === "appearance") return <AppearancePanel settings={settings} />;
  if (panel === "notifications") {
    return (
      <div>
        <ToggleRow label="Messages" desc="New direct messages" checked={settings.notifyMessages} onChange={(v) => save({ notifyMessages: v })} />
        <ToggleRow label="Groups" desc="Community & group messages" checked={settings.notifyGroups} onChange={(v) => save({ notifyGroups: v })} />
        <ToggleRow label="Status updates" desc="When contacts post updates" checked={settings.notifyUpdates} onChange={(v) => save({ notifyUpdates: v })} />
        <ToggleRow label="Sounds" desc="Play sound for alerts" checked={settings.notifySound} onChange={(v) => save({ notifySound: v })} />
      </div>
    );
  }
  return (
    <div>
      <VisibilityRow label="Last seen & online" value={settings.lastSeenVisibility} onChange={(v) => save({ lastSeenVisibility: v })} />
      <VisibilityRow label="Profile photo" value={settings.profilePhotoVisibility} onChange={(v) => save({ profilePhotoVisibility: v })} />
      <ToggleRow label="Read receipts" desc="Let others see when you've read messages" checked={settings.readReceipts} onChange={(v) => save({ readReceipts: v })} />
    </div>
  );
}
