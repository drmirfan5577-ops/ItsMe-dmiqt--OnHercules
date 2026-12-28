import { useState, useRef, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { usePaginatedQuery, useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { motion } from "motion/react";
import { ArrowLeft, Users, Send, UserPlus, UserMinus, Hash, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils.ts";
import type { Id } from "@/convex/_generated/dataModel.d.ts";

export default function GroupChatPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const gId = groupId as Id<"groups">;

  const { results, status, loadMore } = usePaginatedQuery(
    api.communities.index.listGroupMessages,
    { groupId: gId },
    { initialNumItems: 40 }
  );
  const currentUser = useQuery(api.users.getCurrentUser, {});
  const sendMsg = useMutation(api.communities.index.sendGroupMessage);
  const joinGroup = useMutation(api.communities.index.joinGroup);
  const leaveGroup = useMutation(api.communities.index.leaveGroup);

  // reverse because paginated desc
  const messages = [...(results ?? [])].reverse();

  // Auto-scroll on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  // Check if current user is a member
  const isMember = currentUser
    ? results?.some((m) => m.senderId === currentUser._id) ||
      results?.length === 0
    : false;

  const handleSend = async () => {
    if (!text.trim()) return;
    setSending(true);
    try {
      await sendMsg({ groupId: gId, text: text.trim() });
      setText("");
    } catch (e) {
      const err = e as { data?: { message?: string } };
      if (err?.data?.message === "Join group first") {
        toast.error("You need to join this group to send messages");
      } else {
        toast.error("Failed to send");
      }
    } finally {
      setSending(false);
    }
  };

  const handleJoin = async () => {
    try {
      await joinGroup({ groupId: gId });
      toast.success("Joined group!");
    } catch {
      toast.error("Failed to join");
    }
  };

  const handleLeave = async () => {
    try {
      await leaveGroup({ groupId: gId });
      toast.success("Left group");
    } catch {
      toast.error("Failed to leave");
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div
        className="flex items-center gap-3 px-3 pt-10 pb-3 text-white flex-shrink-0"
        style={{ background: "linear-gradient(135deg, #0d9488, #059669)" }}
      >
        <button onClick={() => navigate(-1)} className="p-1.5 hover:bg-white/20 rounded-full cursor-pointer">
          <ArrowLeft size={20} />
        </button>
        <div className="w-9 h-9 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
          <Hash size={16} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-sm leading-tight truncate">Group Chat</p>
          <p className="text-xs text-teal-100 opacity-80">{results?.length ?? 0} messages</p>
        </div>
        <button
          onClick={isMember ? handleLeave : handleJoin}
          className="flex items-center gap-1.5 text-xs bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-full cursor-pointer"
        >
          {isMember ? <UserMinus size={13} /> : <UserPlus size={13} />}
          {isMember ? "Leave" : "Join"}
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        {status === "LoadingFirstPage" ? (
          <div className="space-y-3 pt-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className={cn("flex gap-2", i % 2 === 0 ? "" : "justify-end")}>
                {i % 2 === 0 && <Skeleton className="w-8 h-8 rounded-full flex-shrink-0" />}
                <Skeleton className={cn("h-10 rounded-2xl", i % 2 === 0 ? "w-48" : "w-36")} />
              </div>
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-20 gap-2 text-center">
            <Hash size={40} className="text-primary/30" />
            <p className="font-semibold text-foreground">No messages yet</p>
            <p className="text-sm text-muted-foreground">
              {isMember ? "Be the first to say something!" : "Join to start chatting"}
            </p>
          </div>
        ) : (
          <>
            {status === "CanLoadMore" && (
              <div className="flex justify-center py-2">
                <button
                  onClick={() => loadMore(30)}
                  className="text-xs text-primary hover:underline cursor-pointer"
                >
                  Load older messages
                </button>
              </div>
            )}
            {messages.map((msg, i) => {
              const isMe = currentUser && msg.senderId === currentUser._id;
              const prevMsg = messages[i - 1];
              const showSender = !isMe && prevMsg?.senderId !== msg.senderId;

              return (
                <motion.div
                  key={msg._id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.15 }}
                  className={cn("flex gap-2 items-end", isMe ? "justify-end" : "justify-start")}
                >
                  {/* Avatar for others */}
                  {!isMe && (
                    <div className="w-7 h-7 flex-shrink-0 mb-0.5">
                      {showSender && (
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                          style={{ background: "linear-gradient(135deg,#0d9488,#059669)" }}
                        >
                          {msg.senderName?.charAt(0).toUpperCase() ?? "?"}
                        </div>
                      )}
                    </div>
                  )}

                  <div className={cn("flex flex-col max-w-[72%]", isMe ? "items-end" : "items-start")}>
                    {showSender && !isMe && (
                      <p className="text-[10px] text-primary font-semibold px-1 mb-0.5">{msg.senderName}</p>
                    )}
                    <div
                      className={cn(
                        "px-3 py-2 rounded-2xl text-sm leading-relaxed",
                        isMe
                          ? "bg-primary text-white rounded-br-sm"
                          : "bg-card border border-border text-foreground rounded-bl-sm"
                      )}
                    >
                      {msg.text}
                    </div>
                    <p className="text-[10px] text-muted-foreground px-1 mt-0.5">
                      {formatDistanceToNow(new Date(msg._creationTime), { addSuffix: true })}
                    </p>
                  </div>
                </motion.div>
              );
            })}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      {/* Input */}
      <div className="flex items-end gap-2 px-3 py-3 border-t border-border bg-background flex-shrink-0">
        <div className="flex-1 bg-muted rounded-2xl px-4 py-2.5 min-h-[44px] flex items-center">
          <textarea
            rows={1}
            className="w-full bg-transparent text-sm outline-none resize-none placeholder:text-muted-foreground leading-relaxed"
            placeholder="Type a message…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
          />
        </div>
        <button
          onClick={() => void handleSend()}
          disabled={!text.trim() || sending}
          className={cn(
            "w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 cursor-pointer transition-all",
            text.trim()
              ? "bg-primary text-white shadow-md hover:shadow-lg active:scale-95"
              : "bg-muted text-muted-foreground"
          )}
        >
          {sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
        </button>
      </div>
    </div>
  );
}
