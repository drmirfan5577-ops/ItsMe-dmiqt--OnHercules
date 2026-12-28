import { useState, useRef, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  usePaginatedQuery,
  useMutation,
  useQuery,
  Authenticated,
  AuthLoading,
} from "convex/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  Phone,
  Video,
  MoreVertical,
  Send,
  Check,
  CheckCheck,
} from "lucide-react";
import { format } from "date-fns";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { toast } from "sonner";

// ─── Types ───────────────────────────────────────────────────────────────────

type Message = {
  _id: Id<"messages">;
  _creationTime: number;
  conversationId: Id<"conversations">;
  senderId: Id<"users">;
  text: string | undefined;
  type: "text" | "image" | "system";
  readBy: Id<"users">[];
  deletedAt: string | undefined;
};

type OtherUser = {
  _id: Id<"users">;
  name: string | undefined;
  username: string | undefined;
  avatar: string | undefined;
  isOnline: boolean | undefined;
  lastSeen: string | undefined;
  status: string | undefined;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getInitials(name: string | undefined): string {
  if (!name) return "?";
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function formatMsgTime(ts: number): string {
  return format(new Date(ts), "h:mm a");
}

// ─── MessageBubble ───────────────────────────────────────────────────────────

function MessageBubble({
  msg,
  isMine,
  otherUser,
}: {
  msg: Message;
  isMine: boolean;
  otherUser: OtherUser | null;
}) {
  if (msg.type === "system") {
    return (
      <div className="flex justify-center my-2">
        <span className="text-xs text-muted-foreground bg-muted/60 px-3 py-1 rounded-full">
          {msg.text}
        </span>
      </div>
    );
  }

  const isRead = msg.readBy.length > 1;

  return (
    <motion.div
      className={`flex items-end gap-2 ${isMine ? "flex-row-reverse" : "flex-row"}`}
      initial={{ opacity: 0, y: 8, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.18, ease: "easeOut" as const }}
    >
      {/* Avatar for other user */}
      {!isMine && (
        <Avatar className="w-7 h-7 shrink-0 mb-1">
          <AvatarImage src={otherUser?.avatar} />
          <AvatarFallback className="text-[10px] font-bold bg-gradient-to-br from-teal-500 to-emerald-600 text-white">
            {getInitials(otherUser?.name)}
          </AvatarFallback>
        </Avatar>
      )}

      <div className={`max-w-[75%] flex flex-col ${isMine ? "items-end" : "items-start"}`}>
        <div
          className={`px-3 py-2 rounded-2xl text-sm leading-relaxed ${
            isMine
              ? "bg-teal-600 text-white rounded-br-sm"
              : "bg-card text-foreground border border-border rounded-bl-sm"
          }`}
        >
          {msg.deletedAt ? (
            <span className="italic opacity-60">Message deleted</span>
          ) : (
            msg.text
          )}
        </div>
        <div className={`flex items-center gap-1 mt-0.5 ${isMine ? "flex-row-reverse" : "flex-row"}`}>
          <span className="text-[10px] text-muted-foreground">{formatMsgTime(msg._creationTime)}</span>
          {isMine && (
            isRead ? (
              <CheckCheck size={12} className="text-teal-500" />
            ) : (
              <Check size={12} className="text-muted-foreground" />
            )
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Thread Header ────────────────────────────────────────────────────────────

function ThreadHeader({ otherUser }: { otherUser: OtherUser | null }) {
  const navigate = useNavigate();

  return (
    <div
      className="text-white px-4 pt-10 pb-3 flex items-center gap-3"
      style={{ background: "linear-gradient(135deg, #0d9488, #059669)" }}
    >
      <button
        className="cursor-pointer hover:opacity-80 transition-opacity shrink-0"
        onClick={() => navigate("/")}
      >
        <ArrowLeft size={22} />
      </button>

      <div className="relative shrink-0">
        <Avatar className="w-9 h-9">
          <AvatarImage src={otherUser?.avatar} />
          <AvatarFallback className="text-xs font-bold bg-white/30 text-white">
            {getInitials(otherUser?.name)}
          </AvatarFallback>
        </Avatar>
        {otherUser?.isOnline && (
          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-400 rounded-full border-2 border-teal-700" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm leading-none truncate">
          {otherUser?.name ?? otherUser?.username ?? "Chat"}
        </p>
        <p className="text-xs text-teal-200 mt-0.5">
          {otherUser?.isOnline ? "Online" : otherUser?.lastSeen ? `Last seen ${format(new Date(otherUser.lastSeen), "h:mm a")}` : "Offline"}
        </p>
      </div>

      <div className="flex gap-3 shrink-0">
        <button className="cursor-pointer hover:opacity-80 transition-opacity">
          <Phone size={20} />
        </button>
        <button className="cursor-pointer hover:opacity-80 transition-opacity">
          <Video size={20} />
        </button>
        <button className="cursor-pointer hover:opacity-80 transition-opacity">
          <MoreVertical size={20} />
        </button>
      </div>
    </div>
  );
}

// ─── Input Bar ────────────────────────────────────────────────────────────────

function MessageInput({
  conversationId,
  myId,
}: {
  conversationId: Id<"conversations">;
  myId: Id<"users"> | null;
}) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const sendMessage = useMutation(api.chat.messages.sendMessage);

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!trimmed || sending || !myId) return;
    setSending(true);
    setText("");
    try {
      await sendMessage({ conversationId, text: trimmed });
    } catch {
      toast.error("Failed to send message");
      setText(trimmed);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  return (
    <div className="border-t border-border bg-background px-3 py-3 flex items-center gap-2">
      <Input
        className="flex-1 rounded-full bg-muted/50 border-0 focus-visible:ring-1 focus-visible:ring-teal-500 text-sm"
        placeholder="Type a message..."
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={sending}
      />
      <motion.button
        className="w-10 h-10 rounded-full flex items-center justify-center cursor-pointer text-white shrink-0 disabled:opacity-50"
        style={{ background: text.trim() ? "linear-gradient(135deg, #0d9488, #059669)" : undefined }}
        disabled={!text.trim() || sending}
        onClick={() => void handleSend()}
        whileTap={{ scale: 0.92 }}
      >
        <Send size={18} className={text.trim() ? "text-white" : "text-muted-foreground"} />
      </motion.button>
    </div>
  );
}

// ─── Messages Area ────────────────────────────────────────────────────────────

function MessagesArea({
  conversationId,
  myId,
  otherUser,
}: {
  conversationId: Id<"conversations">;
  myId: Id<"users"> | null;
  otherUser: OtherUser | null;
}) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const markAsRead = useMutation(api.chat.messages.markAsRead);

  const { results, status, loadMore } = usePaginatedQuery(
    api.chat.messages.listMessages,
    { conversationId },
    { initialNumItems: 30 }
  );

  // Mark as read on mount & when new messages arrive
  useEffect(() => {
    void markAsRead({ conversationId });
  }, [conversationId, results?.length, markAsRead]);

  // Auto-scroll to bottom when new messages arrive
  const prevLengthRef = useRef(0);
  useEffect(() => {
    if (!results) return;
    const newLen = results.length;
    if (newLen > prevLengthRef.current) {
      // Only scroll if we were near the bottom already (or first load)
      bottomRef.current?.scrollIntoView({ behavior: prevLengthRef.current === 0 ? "auto" : "smooth" });
    }
    prevLengthRef.current = newLen;
  }, [results]);

  if (status === "LoadingFirstPage") {
    return (
      <div className="flex-1 p-4 space-y-4 overflow-y-auto">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className={`flex ${i % 2 === 0 ? "justify-end" : "justify-start"}`}>
            <Skeleton className={`h-10 rounded-2xl ${i % 2 === 0 ? "w-40" : "w-52"}`} />
          </div>
        ))}
      </div>
    );
  }

  // Results come desc from backend — reverse for display (oldest at top)
  const chronological = [...(results ?? [])].reverse() as Message[];

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-y-auto px-3 py-3 space-y-2"
      style={{ scrollbarWidth: "thin" }}
    >
      {/* Load More */}
      {status === "CanLoadMore" && (
        <div className="flex justify-center py-2">
          <button
            className="text-xs text-teal-600 hover:text-teal-700 font-medium cursor-pointer px-4 py-1.5 rounded-full bg-teal-50 dark:bg-teal-950/30 transition-colors"
            onClick={() => loadMore(20)}
          >
            Load earlier messages
          </button>
        </div>
      )}
      {status === "LoadingMore" && (
        <div className="flex justify-center py-2">
          <Skeleton className="h-6 w-36 rounded-full" />
        </div>
      )}

      <AnimatePresence initial={false}>
        {chronological.map((msg) => (
          <MessageBubble
            key={msg._id}
            msg={msg}
            isMine={msg.senderId === myId}
            otherUser={otherUser}
          />
        ))}
      </AnimatePresence>

      {chronological.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
          <div className="w-14 h-14 rounded-full bg-teal-50 dark:bg-teal-950/30 flex items-center justify-center">
            <Send size={22} className="text-teal-500" />
          </div>
          <p className="text-sm text-muted-foreground">
            Say hello to{" "}
            <span className="font-medium text-foreground">
              {otherUser?.name ?? "them"}
            </span>
            !
          </p>
        </div>
      )}

      {/* Scroll anchor */}
      <div ref={bottomRef} />
    </div>
  );
}

// ─── Inner (authenticated) ────────────────────────────────────────────────────

type CurrentUser = {
  _id: Id<"users">;
};

function ChatThreadInner({ conversationId }: { conversationId: Id<"conversations"> }) {
  const conversations = useQuery(api.chat.conversations.listMyConversations, {});
  const currentUser = useQuery(api.users.getCurrentUser, {}) as CurrentUser | null | undefined;

  const conv = conversations?.find((c) => c._id === conversationId);
  const otherUser = conv?.otherUser ?? null;
  const myId = currentUser?._id ?? null;

  return (
    <div className="flex flex-col h-screen max-w-md mx-auto">
      <ThreadHeader otherUser={otherUser} />
      <MessagesArea conversationId={conversationId} myId={myId} otherUser={otherUser} />
      <MessageInput conversationId={conversationId} myId={myId} />
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ChatThreadPage() {
  const { conversationId } = useParams<{ conversationId: string }>();
  const navigate = useNavigate();

  if (!conversationId) {
    navigate("/");
    return null;
  }

  const convId = conversationId as Id<"conversations">;

  return (
    <>
      <AuthLoading>
        <div className="flex flex-col h-screen max-w-md mx-auto">
          <div
            className="text-white px-4 pt-10 pb-3 flex items-center gap-3"
            style={{ background: "linear-gradient(135deg, #0d9488, #059669)" }}
          >
            <Skeleton className="w-6 h-6 rounded" />
            <Skeleton className="w-9 h-9 rounded-full" />
            <Skeleton className="h-4 w-32" />
          </div>
          <div className="flex-1 p-4 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className={`flex ${i % 2 === 0 ? "justify-end" : "justify-start"}`}>
                <Skeleton className="h-10 rounded-2xl w-40" />
              </div>
            ))}
          </div>
        </div>
      </AuthLoading>
      <Authenticated>
        <ChatThreadInner conversationId={convId} />
      </Authenticated>
    </>
  );
}
