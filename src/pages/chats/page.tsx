import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, Authenticated, Unauthenticated, AuthLoading } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { motion, AnimatePresence } from "motion/react";
import { Search, Plus, Phone, Video, MoreVertical, X, MessageCircle } from "lucide-react";
import { format, isToday, isYesterday, formatDistanceToNow } from "date-fns";
import { SignInButton } from "@/components/ui/signin.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar.tsx";
import { Input } from "@/components/ui/input.tsx";
import { toast } from "sonner";

function formatConvTime(isoString: string | undefined): string {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (isToday(d)) return format(d, "h:mm a");
  if (isYesterday(d)) return "Yesterday";
  return format(d, "MM/dd/yy");
}

function getInitials(name: string | undefined): string {
  if (!name) return "?";
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

// ─── Search Sheet ────────────────────────────────────────────────────────────

type SearchResult = {
  _id: Id<"users">;
  name: string | undefined;
  username: string | undefined;
  avatar: string | undefined;
  isOnline: boolean | undefined;
};

function NewChatSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const results = useQuery(api.chat.messages.searchUsers, query.length > 0 ? { query } : "skip") as
    | SearchResult[]
    | undefined;
  const getOrCreate = useMutation(api.chat.conversations.getOrCreateConversation);

  const handleSelect = async (userId: Id<"users">) => {
    try {
      const convId = await getOrCreate({ otherUserId: userId });
      onClose();
      navigate(`/chat/${convId}`);
    } catch {
      toast.error("Could not open conversation");
    }
  };

  // Reset on close
  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 bg-black/50 z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          {/* Sheet */}
          <motion.div
            className="fixed inset-x-0 bottom-0 z-50 bg-background rounded-t-2xl max-w-md mx-auto shadow-2xl"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
          >
            <div className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">New Chat</h2>
                <button onClick={onClose} className="cursor-pointer text-muted-foreground hover:text-foreground transition-colors">
                  <X size={20} />
                </button>
              </div>
              <div className="flex items-center gap-2 border rounded-full px-3 py-2 mb-4 bg-muted/40">
                <Search size={16} className="text-muted-foreground shrink-0" />
                <Input
                  className="border-0 bg-transparent p-0 h-auto focus-visible:ring-0 text-sm"
                  placeholder="Search by name or username..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  autoFocus
                />
              </div>
              <div className="space-y-1 max-h-72 overflow-y-auto">
                {results === undefined && query.length > 0 && (
                  <div className="space-y-2">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="flex items-center gap-3 px-2 py-2">
                        <Skeleton className="w-10 h-10 rounded-full" />
                        <Skeleton className="h-4 w-32" />
                      </div>
                    ))}
                  </div>
                )}
                {results?.length === 0 && query.length > 0 && (
                  <p className="text-center text-muted-foreground text-sm py-8">No users found</p>
                )}
                {results?.map((user) => (
                  <motion.button
                    key={user._id}
                    className="w-full flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-muted/60 transition-colors cursor-pointer text-left"
                    onClick={() => handleSelect(user._id)}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="relative">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={user.avatar} />
                        <AvatarFallback className="text-xs font-semibold bg-gradient-to-br from-teal-500 to-emerald-600 text-white">
                          {getInitials(user.name)}
                        </AvatarFallback>
                      </Avatar>
                      {user.isOnline && (
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-background" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{user.name ?? "Unknown"}</p>
                      {user.username && (
                        <p className="text-xs text-muted-foreground">@{user.username}</p>
                      )}
                    </div>
                  </motion.button>
                ))}
                {!query && (
                  <p className="text-center text-muted-foreground text-sm py-8">
                    Type a name or username to search
                  </p>
                )}
              </div>
            </div>
            {/* Safe area spacer */}
            <div className="h-4" />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Conversation List ────────────────────────────────────────────────────────

type ConversationItem = {
  _id: Id<"conversations">;
  _creationTime: number;
  participantIds: Id<"users">[];
  lastMessageText: string | undefined;
  lastMessageTime: string | undefined;
  lastMessageSenderId: Id<"users"> | undefined;
  unreadCount: Record<string, number> | undefined;
  otherUser: {
    _id: Id<"users">;
    name: string | undefined;
    username: string | undefined;
    avatar: string | undefined;
    isOnline: boolean | undefined;
    lastSeen: string | undefined;
    status: string | undefined;
  } | null;
  myUnread: number;
};

function ConversationRow({ conv }: { conv: ConversationItem }) {
  const navigate = useNavigate();
  const other = conv.otherUser;
  const displayName = other?.name ?? other?.username ?? "Unknown";

  return (
    <motion.button
      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/40 transition-colors cursor-pointer text-left"
      onClick={() => navigate(`/chat/${conv._id}`)}
      whileTap={{ scale: 0.99 }}
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="relative shrink-0">
        <Avatar className="w-12 h-12">
          <AvatarImage src={other?.avatar} />
          <AvatarFallback className="text-sm font-semibold bg-gradient-to-br from-teal-500 to-emerald-600 text-white">
            {getInitials(other?.name)}
          </AvatarFallback>
        </Avatar>
        {other?.isOnline && (
          <span className="absolute bottom-0.5 right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold truncate">{displayName}</p>
          <span className="text-xs text-muted-foreground shrink-0">
            {formatConvTime(conv.lastMessageTime)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 mt-0.5">
          <p className="text-xs text-muted-foreground truncate">
            {conv.lastMessageText ?? "No messages yet"}
          </p>
          {conv.myUnread > 0 && (
            <span className="shrink-0 min-w-[20px] h-5 px-1.5 rounded-full bg-teal-600 text-white text-[10px] font-bold flex items-center justify-center">
              {conv.myUnread > 99 ? "99+" : conv.myUnread}
            </span>
          )}
        </div>
      </div>
    </motion.button>
  );
}

function ChatsList() {
  const conversations = useQuery(api.chat.conversations.listMyConversations, {}) as
    | ConversationItem[]
    | undefined;

  if (conversations === undefined) {
    return (
      <div className="p-4 space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 px-2">
            <Skeleton className="w-12 h-12 rounded-full shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-48" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Sort by lastMessageTime desc
  const sorted = [...conversations].sort((a, b) => {
    const ta = a.lastMessageTime ? new Date(a.lastMessageTime).getTime() : a._creationTime;
    const tb = b.lastMessageTime ? new Date(b.lastMessageTime).getTime() : b._creationTime;
    return tb - ta;
  });

  if (sorted.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4 text-center px-6">
        <div className="w-20 h-20 rounded-full bg-teal-50 dark:bg-teal-950/30 flex items-center justify-center">
          <MessageCircle size={36} className="text-teal-500" />
        </div>
        <div>
          <h3 className="font-semibold text-foreground mb-1">No chats yet</h3>
          <p className="text-sm text-muted-foreground">
            Tap the{" "}
            <span className="text-teal-600 font-medium">+</span> button to start a new conversation
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {sorted.map((conv) => (
        <ConversationRow key={conv._id} conv={conv} />
      ))}
    </div>
  );
}

// ─── Header ───────────────────────────────────────────────────────────────────

function ChatsHeader() {
  return (
    <div
      className="text-white px-4 pt-10 pb-4"
      style={{ background: "linear-gradient(135deg, #0d9488, #059669)" }}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <img
            src="https://hercules-cdn.com/file_7sRr2jkDRpenYqw4Ct5miDlw"
            alt="It's Me"
            className="w-8 h-8 rounded-full"
          />
          <div>
            <h1 className="text-lg font-bold leading-none">It's Me</h1>
            <p className="text-xs text-teal-200">Ever Smart World Order</p>
          </div>
        </div>
        <div className="flex gap-3">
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
      <div className="flex items-center gap-2 bg-white/20 backdrop-blur rounded-full px-3 py-2">
        <Search size={16} className="text-white/80" />
        <span className="text-sm text-white/70">Search chats...</span>
      </div>
    </div>
  );
}

// ─── Unauth ───────────────────────────────────────────────────────────────────

function UnauthView() {
  return (
    <div className="flex flex-col items-center justify-center h-[60vh] gap-6 px-6 text-center">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <img
          src="https://hercules-cdn.com/file_7sRr2jkDRpenYqw4Ct5miDlw"
          alt="It's Me"
          className="w-24 h-24 rounded-3xl shadow-2xl mx-auto mb-4"
          style={{ boxShadow: "0 0 40px rgba(13,148,136,0.4)" }}
        />
        <h2 className="text-2xl font-bold text-foreground mb-1">It's Me</h2>
        <p className="text-sm text-muted-foreground mb-1">Ever Smart World Order</p>
        <p className="text-xs text-muted-foreground">Dr. M Irfan Qadir Thaheem</p>
      </motion.div>
      <p className="text-muted-foreground text-sm">Sign in to access your chats and messages</p>
      <SignInButton />
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ChatsPage() {
  const [showNewChat, setShowNewChat] = useState(false);

  return (
    <div className="relative">
      <ChatsHeader />

      <AuthLoading>
        <div className="p-4 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-2">
              <Skeleton className="w-12 h-12 rounded-full shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-48" />
              </div>
            </div>
          ))}
        </div>
      </AuthLoading>

      <Unauthenticated>
        <UnauthView />
      </Unauthenticated>

      <Authenticated>
        <ChatsList />

        {/* FAB */}
        <motion.button
          className="fixed bottom-20 right-6 w-14 h-14 text-white rounded-full shadow-lg flex items-center justify-center cursor-pointer z-30"
          style={{
            background: "linear-gradient(135deg, #0d9488, #059669)",
            boxShadow: "0 4px 20px rgba(13,148,136,0.5)",
          }}
          onClick={() => setShowNewChat(true)}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.95 }}
        >
          <Plus size={24} />
        </motion.button>

        <NewChatSheet open={showNewChat} onClose={() => setShowNewChat(false)} />
      </Authenticated>
    </div>
  );
}
