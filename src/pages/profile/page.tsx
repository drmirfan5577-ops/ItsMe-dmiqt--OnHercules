import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { toast } from "sonner";
import { motion } from "motion/react";
import { Camera, Check, ChevronRight, Pencil, User } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { cn } from "@/lib/utils.ts";

const STATUS_OPTIONS = [
  "Available",
  "Busy",
  "At school",
  "At the mosque",
  "In a meeting",
  "Do not disturb",
  "Sleeping",
  "Travelling",
];

type Field = "name" | "username" | "bio" | "phone" | "status";

interface EditRowProps {
  label: string;
  value: string;
  placeholder: string;
  field: Field;
  multiline?: boolean;
  onSave: (field: Field, value: string) => void;
}

function EditRow({ label, value, placeholder, field, multiline, onSave }: EditRowProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  const save = () => {
    onSave(field, draft);
    setEditing(false);
  };

  return (
    <div className="flex flex-col gap-1 py-3 border-b border-border last:border-0">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-primary uppercase tracking-wider">{label}</span>
        <button onClick={() => { setDraft(value); setEditing(!editing); }} className="cursor-pointer text-muted-foreground hover:text-primary transition-colors">
          <Pencil size={15} />
        </button>
      </div>
      {editing ? (
        <div className="flex gap-2 items-end mt-1">
          {multiline ? (
            <Textarea
              className="flex-1 text-sm resize-none"
              rows={3}
              value={draft}
              placeholder={placeholder}
              onChange={(e) => setDraft(e.target.value)}
            />
          ) : (
            <Input
              className="flex-1 text-sm"
              value={draft}
              placeholder={placeholder}
              onChange={(e) => setDraft(e.target.value)}
            />
          )}
          <Button size="sm" onClick={save} className="shrink-0">
            <Check size={14} />
          </Button>
        </div>
      ) : (
        <p className={cn("text-sm", value ? "text-foreground" : "text-muted-foreground")}>
          {value || placeholder}
        </p>
      )}
    </div>
  );
}

export default function ProfileEditPage() {
  const user = useQuery(api.users.getCurrentUser);
  const updateProfile = useMutation(api.users.updateProfile);
  const [savingStatus, setSavingStatus] = useState<string | null>(null);

  if (user === undefined) {
    return (
      <div className="flex items-center justify-center h-40">
        <Spinner />
      </div>
    );
  }

  if (!user) return null;

  const handleSave = async (field: Field, value: string) => {
    setSavingStatus(field);
    try {
      await updateProfile({ [field]: value });
      toast.success("Profile updated!");
    } catch (e) {
      const err = e as { data?: { message?: string } };
      toast.error(err?.data?.message ?? "Failed to update");
    } finally {
      setSavingStatus(null);
    }
  };

  return (
    <div>
      {/* Cover + Avatar */}
      <div className="relative">
        <div
          className="h-32 w-full"
          style={{ background: "linear-gradient(135deg, #0d9488, #059669, #0891b2)" }}
        />
        <div className="absolute left-1/2 -translate-x-1/2 -bottom-10">
          <div className="relative">
            <div className="w-20 h-20 rounded-full border-4 border-white dark:border-card bg-gradient-to-br from-teal-400 to-emerald-600 flex items-center justify-center text-white text-3xl font-bold shadow-lg">
              {user.avatar ? (
                <img src={user.avatar} alt="avatar" className="w-full h-full rounded-full object-cover" />
              ) : (
                (user.name?.[0] ?? <User size={32} />)
              )}
            </div>
            <button className="absolute -bottom-1 -right-1 w-7 h-7 bg-primary rounded-full flex items-center justify-center shadow cursor-pointer hover:bg-primary/90 transition-colors">
              <Camera size={14} className="text-white" />
            </button>
          </div>
        </div>
      </div>

      <div className="pt-14 px-4 space-y-4">
        {/* Online badge */}
        <div className="flex items-center justify-center gap-2">
          <span className="w-2 h-2 rounded-full bg-green-500" />
          <span className="text-xs text-muted-foreground">Online</span>
        </div>

        {/* Profile Fields */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-border rounded-2xl px-4"
        >
          <EditRow
            label="Name"
            field="name"
            value={user.name ?? ""}
            placeholder="Your full name"
            onSave={handleSave}
          />
          <EditRow
            label="Username"
            field="username"
            value={user.username ?? ""}
            placeholder="@username"
            onSave={handleSave}
          />
          <EditRow
            label="Bio"
            field="bio"
            value={user.bio ?? ""}
            placeholder="Tell something about yourself..."
            multiline
            onSave={handleSave}
          />
          <EditRow
            label="Phone"
            field="phone"
            value={user.phone ?? ""}
            placeholder="+92 300 0000000"
            onSave={handleSave}
          />
        </motion.div>

        {/* Status */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-card border border-border rounded-2xl px-4 py-3"
        >
          <p className="text-xs font-semibold text-primary uppercase tracking-wider mb-3">Status</p>
          <div className="flex flex-wrap gap-2">
            {STATUS_OPTIONS.map((s) => (
              <button
                key={s}
                onClick={() => handleSave("status", s)}
                disabled={savingStatus === "status"}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer transition-all",
                  user.status === s
                    ? "bg-primary text-white border-primary"
                    : "border-border text-foreground hover:border-primary hover:text-primary"
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Account Info */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-card border border-border rounded-2xl px-4"
        >
          <div className="py-3 border-b border-border">
            <p className="text-xs font-semibold text-primary uppercase tracking-wider mb-1">Email</p>
            <p className="text-sm text-muted-foreground">{user.email ?? "Not set"}</p>
          </div>
          <div className="py-3">
            <p className="text-xs font-semibold text-primary uppercase tracking-wider mb-1">Member Since</p>
            <p className="text-sm text-muted-foreground">
              {new Date(user._creationTime).toLocaleDateString("en-US", {
                year: "numeric", month: "long", day: "numeric",
              })}
            </p>
          </div>
        </motion.div>

        {savingStatus && (
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Spinner className="size-4" /> Saving...
          </div>
        )}
      </div>
    </div>
  );
}
