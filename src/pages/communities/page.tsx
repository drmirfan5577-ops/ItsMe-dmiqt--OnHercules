import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Authenticated, Unauthenticated, AuthLoading } from "convex/react";
import { SignInButton } from "@/components/ui/signin.tsx";
import { motion } from "motion/react";
import {
  Search, Plus, Users, ChevronRight, Shield, X, Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet.tsx";
import { toast } from "sonner";
import { useDebounce } from "@/hooks/use-debounce.ts";
import { cn } from "@/lib/utils.ts";

const ICON_COLORS = [
  "#0d9488", "#059669", "#2563eb", "#7c3aed",
  "#db2777", "#ea580c", "#dc2626", "#0891b2",
] as const;

// ─── Loading skeleton ─────────────────────────────────────────────────────────
function CommunitiesSkeleton() {
  return (
    <div className="p-4 space-y-3">
      <Skeleton className="h-10 rounded-full" />
      <Skeleton className="h-16 rounded-2xl" />
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex gap-3 items-center p-3 bg-card border border-border rounded-2xl">
          <Skeleton className="w-14 h-14 rounded-2xl flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-48" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Authenticated inner ──────────────────────────────────────────────────────
function CommunitiesInner() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [iconColor, setIconColor] = useState<string>(ICON_COLORS[0]);
  const [creating, setCreating] = useState(false);

  const [debouncedSearch] = useDebounce(search, 300);

  const allCommunities = useQuery(api.communities.index.list, {
    search: debouncedSearch.trim() || undefined,
  });
  const myCommunities = useQuery(api.communities.index.myList, {});
  const createCommunity = useMutation(api.communities.index.create);
  const joinCommunity = useMutation(api.communities.index.join);

  const handleCreate = async () => {
    if (!name.trim()) return;
    setCreating(true);
    try {
      const cId = await createCommunity({ name: name.trim(), description: desc.trim() || undefined, iconColor });
      toast.success("Community created!");
      setCreateOpen(false);
      setName(""); setDesc("");
      navigate(`/communities/${cId}`);
    } catch (e) {
      const err = e as { data?: { message?: string } };
      toast.error(err?.data?.message ?? "Failed to create");
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = async (cId: string) => {
    try {
      await joinCommunity({ communityId: cId as Parameters<typeof joinCommunity>[0]["communityId"] });
      toast.success("Joined!");
    } catch { toast.error("Failed to join"); }
  };

  const isLoading = allCommunities === undefined;

  // Sections: my communities at top when not searching
  const myCommunityIds = new Set((myCommunities ?? []).map((c) => c?._id));
  const myList = allCommunities?.filter((c) => myCommunityIds.has(c._id)) ?? [];
  const discoverList = allCommunities?.filter((c) => !myCommunityIds.has(c._id)) ?? [];

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-4 space-y-4">
        {/* Search */}
        <div className="flex items-center gap-2 bg-muted rounded-full px-4 py-2.5">
          <Search size={16} className="text-muted-foreground flex-shrink-0" />
          <input
            className="bg-transparent flex-1 text-sm outline-none placeholder:text-muted-foreground"
            placeholder="Search communities…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch("")} className="text-muted-foreground cursor-pointer">
              <X size={14} />
            </button>
          )}
        </div>

        {/* Create CTA */}
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => setCreateOpen(true)}
          className="w-full flex items-center gap-3 p-4 rounded-2xl text-white cursor-pointer"
          style={{ background: "linear-gradient(135deg, #0d9488, #059669)" }}
        >
          <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
            <Plus size={20} />
          </div>
          <div className="flex-1 text-left">
            <p className="font-bold text-sm">New Community</p>
            <p className="text-xs text-teal-100 opacity-90">Create and manage groups</p>
          </div>
          <ChevronRight size={18} />
        </motion.button>

        {isLoading ? (
          <CommunitiesSkeleton />
        ) : (
          <>
            {/* My communities */}
            {!search && myList.length > 0 && (
              <section>
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  My Communities · {myList.length}
                </p>
                <div className="space-y-2">
                  {myList.map((c, i) => (
                    <CommunityCard
                      key={c._id}
                      community={c}
                      delay={i * 0.05}
                      onOpen={() => navigate(`/communities/${c._id}`)}
                      onJoin={() => handleJoin(c._id)}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Discover */}
            {(discoverList.length > 0 || search) && (
              <section>
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  {search ? `Results · ${discoverList.length}` : "Discover"}
                </p>
                {discoverList.length === 0 ? (
                  <div className="text-center py-10">
                    <Users size={40} className="mx-auto text-primary/25 mb-2" />
                    <p className="text-sm text-muted-foreground">
                      {search ? "No communities found" : "No other communities yet"}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {discoverList.map((c, i) => (
                      <CommunityCard
                        key={c._id}
                        community={c}
                        delay={i * 0.05}
                        onOpen={() => navigate(`/communities/${c._id}`)}
                        onJoin={() => handleJoin(c._id)}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Empty state */}
            {!search && myList.length === 0 && discoverList.length === 0 && (
              <div className="flex flex-col items-center justify-center py-14 gap-3 text-center">
                <Users size={52} className="text-primary/25" />
                <h3 className="font-semibold text-foreground">No communities yet</h3>
                <p className="text-sm text-muted-foreground max-w-xs">
                  Be the first to create a community and bring people together
                </p>
                <Button onClick={() => setCreateOpen(true)} className="mt-1 rounded-full">
                  <Plus size={14} className="mr-1.5" /> Create Community
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Create community sheet */}
      <Sheet open={createOpen} onOpenChange={setCreateOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl px-4 pb-8">
          <SheetHeader className="pb-2">
            <SheetTitle>Create Community</SheetTitle>
          </SheetHeader>
          <div className="space-y-4">
            {/* Color picker */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Color
              </p>
              <div className="flex gap-2.5">
                {ICON_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setIconColor(c)}
                    className="w-9 h-9 rounded-full cursor-pointer transition-transform hover:scale-110"
                    style={{
                      backgroundColor: c,
                      boxShadow: iconColor === c
                        ? `0 0 0 3px white, 0 0 0 5px ${c}`
                        : "0 1px 3px rgba(0,0,0,0.2)",
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Preview */}
            <div className="flex items-center gap-3 p-3 bg-muted rounded-2xl">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
                style={{ backgroundColor: iconColor }}
              >
                <Users size={22} className="text-white" />
              </div>
              <div>
                <p className="font-semibold text-sm">{name || "Community Name"}</p>
                <p className="text-xs text-muted-foreground">{desc || "Description goes here"}</p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Name</p>
              <Input
                placeholder="e.g. Islamic Study Circle"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-xl"
                maxLength={80}
              />
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Description <span className="font-normal normal-case">(optional)</span>
              </p>
              <Textarea
                placeholder="What is this community about?"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                className="rounded-xl resize-none"
                rows={3}
                maxLength={300}
              />
            </div>
            <Button
              onClick={() => void handleCreate()}
              disabled={!name.trim() || creating}
              className="w-full h-12 rounded-xl font-semibold"
            >
              {creating
                ? <><Loader2 size={16} className="mr-2 animate-spin" />Creating…</>
                : <><Plus size={16} className="mr-2" />Create Community</>}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

// ─── Community card ───────────────────────────────────────────────────────────
function CommunityCard({
  community,
  delay,
  onOpen,
  onJoin,
}: {
  community: {
    _id: string;
    name: string;
    description?: string;
    iconColor?: string;
    memberCount: number;
    isVerified?: boolean;
    isMember: boolean;
  };
  delay: number;
  onOpen: () => void;
  onJoin: () => void;
}) {
  const bg = community.iconColor ?? "#0d9488";
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      onClick={onOpen}
      className="flex items-center gap-3 bg-card rounded-2xl p-3 shadow-sm border border-border cursor-pointer hover:shadow-md active:scale-[0.98] transition-all"
    >
      <div
        className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: bg }}
      >
        <Users size={24} className="text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1">
          <p className="font-semibold text-sm text-foreground truncate">{community.name}</p>
          {community.isVerified && <Shield size={12} className="text-primary flex-shrink-0" />}
        </div>
        {community.description && (
          <p className="text-xs text-muted-foreground truncate">{community.description}</p>
        )}
        <div className="flex items-center gap-1 mt-0.5">
          <Users size={11} className="text-muted-foreground" />
          <span className="text-xs text-muted-foreground">
            {community.memberCount.toLocaleString()} members
          </span>
        </div>
      </div>
      <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
        {!community.isMember && (
          <button
            onClick={(e) => { e.stopPropagation(); onJoin(); }}
            className="text-xs bg-primary/10 text-primary px-2.5 py-1 rounded-full hover:bg-primary/20 cursor-pointer"
          >
            Join
          </button>
        )}
        <ChevronRight size={15} className="text-muted-foreground" />
      </div>
    </motion.div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function CommunitiesPage() {
  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div
        className="text-white px-4 pt-10 pb-4 flex-shrink-0"
        style={{ background: "linear-gradient(135deg, #0d9488, #059669)" }}
      >
        <h1 className="text-xl font-bold">Communities</h1>
        <p className="text-sm text-teal-100 opacity-80">Connect with groups & communities</p>
      </div>

      <AuthLoading>
        <CommunitiesSkeleton />
      </AuthLoading>

      <Unauthenticated>
        <div className="flex flex-col items-center justify-center flex-1 gap-4 px-6 text-center py-20">
          <Users size={52} className="text-primary/30" />
          <p className="text-muted-foreground">Sign in to join communities</p>
          <SignInButton />
        </div>
      </Unauthenticated>

      <Authenticated>
        <CommunitiesInner />
      </Authenticated>
    </div>
  );
}
