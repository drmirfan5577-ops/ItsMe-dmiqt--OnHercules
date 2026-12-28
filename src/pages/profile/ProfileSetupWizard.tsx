import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import { ChevronRight, User, AtSign, FileText, Phone, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";

const STEPS = [
  { icon: User, title: "What's your name?", field: "name", placeholder: "John Smith", type: "text" },
  { icon: AtSign, title: "Choose a username", field: "username", placeholder: "@yourname", type: "text" },
  { icon: FileText, title: "Write a short bio", field: "bio", placeholder: "Tell the world about yourself...", type: "text" },
  { icon: Phone, title: "Your phone number", field: "phone", placeholder: "+92 300 0000000", type: "tel" },
];

interface ProfileSetupWizardProps {
  onComplete: () => void;
}

export default function ProfileSetupWizard({ onComplete }: ProfileSetupWizardProps) {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState({ name: "", username: "", bio: "", phone: "" });
  const [loading, setLoading] = useState(false);
  const updateProfile = useMutation(api.users.updateProfile);

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;
  const fieldKey = current.field as keyof typeof values;

  const next = async () => {
    if (!values[fieldKey] && step < 3) {
      // Bio and phone are optional — allow skip
    }
    if (isLast) {
      setLoading(true);
      try {
        await updateProfile({
          name: values.name || undefined,
          username: values.username.replace("@", "") || undefined,
          bio: values.bio || undefined,
          phone: values.phone || undefined,
        });
        toast.success("Profile created! Welcome to It's Me!");
        onComplete();
      } catch (e) {
        const err = e as { data?: { message?: string } };
        toast.error(err?.data?.message ?? "Error saving profile");
        setLoading(false);
      }
    } else {
      setStep((s) => s + 1);
    }
  };

  const skip = () => {
    if (isLast) { next(); return; }
    setStep((s) => s + 1);
  };

  const Icon = current.icon;

  return (
    <div className="fixed inset-0 bg-background flex flex-col items-center justify-center p-6 z-50">
      {/* Progress dots */}
      <div className="flex gap-2 mb-8">
        {STEPS.map((_, i) => (
          <div
            key={i}
            className={`h-2 rounded-full transition-all duration-300 ${
              i === step ? "w-6 bg-primary" : i < step ? "w-2 bg-primary/50" : "w-2 bg-border"
            }`}
          />
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.25 }}
          className="w-full max-w-sm space-y-6"
        >
          {/* Icon */}
          <div className="flex justify-center">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-teal-400 to-emerald-600 flex items-center justify-center shadow-xl"
              style={{ boxShadow: "0 8px 32px rgba(13,148,136,0.4)" }}>
              <Icon size={36} className="text-white" />
            </div>
          </div>

          {/* Title */}
          <div className="text-center">
            <h2 className="text-2xl font-bold text-foreground">{current.title}</h2>
            <p className="text-sm text-muted-foreground mt-1">
              {step === 2 || step === 3 ? "Optional — you can skip this" : "Required to continue"}
            </p>
          </div>

          {/* Input */}
          <Input
            type={current.type}
            placeholder={current.placeholder}
            value={values[fieldKey]}
            onChange={(e) => setValues((v) => ({ ...v, [fieldKey]: e.target.value }))}
            className="h-12 text-base rounded-xl"
            onKeyDown={(e) => e.key === "Enter" && next()}
            autoFocus
          />

          {/* Buttons */}
          <div className="flex gap-3">
            {(step === 2 || step === 3) && (
              <Button variant="ghost" onClick={skip} className="flex-1">
                Skip
              </Button>
            )}
            <Button
              onClick={next}
              disabled={loading || (!values[fieldKey] && step < 2)}
              className="flex-1 h-12 text-base rounded-xl"
            >
              {loading ? "Saving..." : isLast ? (
                <span className="flex items-center gap-2"><Sparkles size={16} /> Get Started</span>
              ) : (
                <span className="flex items-center gap-2">Continue <ChevronRight size={16} /></span>
              )}
            </Button>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Branding */}
      <div className="mt-12 text-center">
        <p className="text-xs text-muted-foreground">It's Me — Ever Smart World Order</p>
        <p className="text-xs text-muted-foreground">Dr. M Irfan Qadir Thaheem</p>
      </div>
    </div>
  );
}
