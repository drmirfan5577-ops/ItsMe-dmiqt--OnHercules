import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft, Users, Plus, Hash, UserPlus, UserMinus,
  ChevronRight, Shield, Loader2, X, MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet.tsx";
import { toast } from "sonner";
import { cn } from "@/lib/utils.ts";
import type { Id } from "@/convex/_generated/dataModel.d.ts";

export default function CommunityDetailPage() {
  const { communityId } = useParams<{ communityId: string }>();
  const navigate = useNavigate();
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupDesc, setGroupDesc] = useState("");
  const [creating, setCreating] = useState(false);

  const cId = communityId as Id<"communities">;
  const community = useQuery(api.communities.index.getCommunity, { communityId: cId });
  const join = useMutation(api.communities.index.join);
  const leave = useMutation(api.communities.index.leave);
  const joinGroup = useMutation(api.communities.index.joinGroup);
  const leaveGroup = useMutation(api.communities.index.leaveGroup);
  const createGroup = useMutation(api.communities.index.createGroup);

  const handleJoinCommunity = async () => {
    try {
      await join({ communityId: cId });
      toast.success("Joined community!");
    } catch { toast.error("Failed to join"); }
  };
  const handleLeaveCommunity = async () => {
    try {
      await leave({ communityId: cId });
      toast.success("Left community");
    } catch { toast.error("Failed to leave"); }
  };

  const handleJoinGroup = async (gId: Id<"groups">) => {
    try {
      await joinGroup({ groupId: gId });
      toast.success("Joined group!");
    } catch { toast.error("Failed to join group"); }
  };
  const handleLeaveGroup = async (gId: Id<"groups">) => {
    try {
      await leaveGroup({ groupId: gId });
      toast.success("Left group");
    } catch { toast.error("Failed to leave group"); }
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim()) return;
    setCreating(true);
    try {
      const gId = await createGroup({
        communityId: cId,
        name: groupName.trim(),
        description: groupDesc.trim() || undefined,
      });
      toast.success("Group created!");
      setNewGroupOpen(false);
      setGroupName(""); setGroupDesc("");
      navigate(`/communities/${communityId}/group/${gId}`);
    } catch (e) {
      const err = e as { data?: { message?: string } };
      toast.error(err?.data?.message ?? "Failed to create group");
    } finally {
      setCreating(false);
    }
  };

  if (community === undefined) {
    return (
      <div className="flex flex-col h-full">
        <div className="h-48 bg-gradient-to-br from-teal-400 to-emerald-500 animate-pulse" />
        <div className="p-4 space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex gap-3 items-center">
              <Skeleton className="w-12 h-12 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!community) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 p-8 text-center">
        <Users size={48} className="text-muted-foreground/40" />
        <p className="font-semibold">Community not found</p>
        <Button onClick={() => navigate("/communities")}>Back to Communities</Button>
      </div>
    );
  }

  const iconBg = community.iconColor ?? "#0d9488";

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Hero */}
      <div
        className="relative text-white px-4 pt-10 pb-6"
        style={{ background: `linear-gradient(135deg, ${iconBg}cc, ${iconBg})` }}
      >
        <button
          onClick={() => navigate("/communities")}
          className="absolute top-10 left-3 p-1.5 hover:bg-white/20 rounded-full cursor-pointer"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="flex flex-col items-center text-center pt-4 gap-2">
          <div
            className="w-20 h-20 rounded-3xl flex items-center justify-center shadow-xl border-4 border-white/20"
            style={{ backgroundColor: `${iconBg}33` }}
          >
            <Users size={36} className="text-white" />
          </div>
          <h1 className="text-2xl font-extrabold mt-1">{community.name}</h1>
          {community.isVerified && (
            <span className="flex items-center gap-1 text-xs bg-white/20 px-2.5 py-1 rounded-full">
              <Shield size={11} /> Verified
            </span>
          )}
          {community.description && (
            <p className="text-sm text-white/80 max-w-xs leading-relaxed text-balance">
              {community.description}
            </p>
          )}
          <div className="flex items-center gap-1.5 text-sm text-white/70 mt-1">
            <Users size={14} />
            <span>{community.memberCount.toLocaleString()} members · {community.groups.length} groups</span>
          </div>

          {/* Join / Leave */}
          <Button
            onClick={community.isMember ? handleLeaveCommunity : handleJoinCommunity}
            className={cn(
              "mt-2 px-6 rounded-full",
              community.isMember
                ? "bg-white/20 hover:bg-white/30 text-white border border-white/30"
                : "bg-white text-teal-700 hover:bg-white/90"
            )}
          >
            {community.isMember
              ? <><UserMinus size={14} className="mr-1.5" />Leave</>
              : <><UserPlus size={14} className="mr-1.5" />Join Community</>}
          </Button>
        </div>
      </div>

      {/* Groups */}
      <div className="flex-1 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            Groups · {community.groups.length}
          </p>
          {community.isMember && (
            <button
              onClick={() => setNewGroupOpen(true)}
              className="flex items-center gap-1 text-xs text-primary font-semibold cursor-pointer hover:text-primary/80"
            >
              <Plus size={14} /> New Group
            </button>
          )}
        </div>

        {community.groups.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-2 text-center">
            <Hash size={40} className="text-primary/25" />
            <p className="font-semibold text-foreground">No groups yet</p>
            <p className="text-sm text-muted-foreground">
              {community.isMember ? "Create the first group!" : "Join the community to create groups"}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {community.groups.map((group, i) => (
              <motion.div
                key={group._id}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-card border border-border rounded-2xl p-3.5 flex items-center gap-3"
              >
                <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Hash size={18} className="text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-foreground truncate">{group.name}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {group.description
                      ? group.description
                      : group.lastMessageText
                        ? group.lastMessageText
                        : `${group.memberCount} members`}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {/* Join / leave group */}
                  <button
                    onClick={() => group.isMember ? handleLeaveGroup(group._id) : handleJoinGroup(group._id)}
                    className={cn(
                      "text-xs px-2.5 py-1 rounded-full cursor-pointer transition-colors",
                      group.isMember
                        ? "bg-muted text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        : "bg-primary/10 text-primary hover:bg-primary/20"
                    )}
                  >
                    {group.isMember ? "Leave" : "Join"}
                  </button>
                  {/* Open chat */}
                  <button
                    onClick={() => navigate(`/communities/${communityId}/group/${group._id}`)}
                    className="w-8 h-8 rounded-full bg-primary/10 hover:bg-primary/20 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <MessageSquare size={15} className="text-primary" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Create group sheet */}
      <Sheet open={newGroupOpen} onOpenChange={setNewGroupOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl px-4 pb-8">
          <SheetHeader className="pb-1">
            <SheetTitle>Create New Group</SheetTitle>
          </SheetHeader>
          <div className="space-y-3 mt-2">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Name</p>
              <Input
                placeholder="e.g. General Discussion"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                className="rounded-xl"
                maxLength={60}
              />
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Description <span className="font-normal normal-case">(optional)</span>
              </p>
              <Textarea
                placeholder="What is this group about?"
                value={groupDesc}
                onChange={(e) => setGroupDesc(e.target.value)}
                className="rounded-xl resize-none"
                rows={3}
                maxLength={200}
              />
            </div>
            <Button
              onClick={() => void handleCreateGroup()}
              disabled={!groupName.trim() || creating}
              className="w-full h-12 rounded-xl font-semibold"
            >
              {creating ? <Loader2 size={16} className="mr-2 animate-spin" /> : <Plus size={16} className="mr-2" />}
              {creating ? "Creating…" : "Create Group"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
