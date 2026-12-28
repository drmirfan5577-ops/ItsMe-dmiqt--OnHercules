import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { MessageCircle, Radio, Users, BookOpen, Globe, Settings } from "lucide-react";
import { cn } from "@/lib/utils.ts";
import AccentColorSync from "@/components/AccentColorSync.tsx";

const NAV_ITEMS = [
  { label: "Chats", icon: MessageCircle, path: "/" },
  { label: "Updates", icon: Radio, path: "/updates" },
  { label: "Communities", icon: Users, path: "/communities" },
  { label: "I-Hub", icon: BookOpen, path: "/ihub" },
  { label: "ES Hub", icon: Globe, path: "/eshub" },
  { label: "Settings", icon: Settings, path: "/settings" },
];

export default function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <div className="flex flex-col h-screen max-w-md mx-auto relative bg-background">
      <AccentColorSync />
      <main className="flex-1 overflow-auto pb-16">
        <Outlet />
      </main>
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white dark:bg-card border-t border-border flex z-50">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={cn(
                "flex-1 flex flex-col items-center justify-center py-2 gap-0.5 cursor-pointer transition-colors",
                isActive ? "text-primary" : "text-muted-foreground hover:text-primary"
              )}
            >
              <div className={cn(
                "p-1 rounded-full transition-all",
                isActive && "bg-primary/10"
              )}>
                <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
              </div>
              <span className={cn(
                "text-[10px] font-medium",
                isActive && "text-primary font-semibold"
              )}>
                {item.label}
              </span>
              {isActive && (
                <span className="absolute bottom-0 w-8 h-0.5 bg-primary rounded-t-full" />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
