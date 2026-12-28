import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import type { Id } from "../_generated/dataModel.d.ts";

type OtherUser = {
  _id: Id<"users">;
  name: string | undefined;
  username: string | undefined;
  avatar: string | undefined;
  isOnline: boolean | undefined;
  lastSeen: string | undefined;
  status: string | undefined;
};

type ConversationWithUser = {
  _id: Id<"conversations">;
  _creationTime: number;
  participantIds: Id<"users">[];
  lastMessageId?: Id<"messages">;
  lastMessageText?: string;
  lastMessageTime?: string;
  lastMessageSenderId?: Id<"users">;
  unreadCount?: Record<string, number>;
  otherUser: OtherUser | null;
  myUnread: number;
};

// Get all conversations for current user (with last message + other user info)
export const listMyConversations = query({
  args: {},
  handler: async (ctx): Promise<ConversationWithUser[]> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const me = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!me) return [];

    // Get all conversations — filter in JS (no compound index needed for MVP)
    const allConvs = await ctx.db.query("conversations").collect();
    const myConvs = allConvs.filter((c) => c.participantIds.includes(me._id));

    return await Promise.all(
      myConvs.map(async (conv) => {
        const otherId = conv.participantIds.find((id) => id !== me._id);
        const other = otherId ? await ctx.db.get(otherId) : null;
        return {
          ...conv,
          otherUser: other
            ? {
                _id: other._id,
                name: other.name,
                username: other.username,
                avatar: other.avatar,
                isOnline: other.isOnline,
                lastSeen: other.lastSeen,
                status: other.status,
              }
            : null,
          myUnread: (conv.unreadCount as Record<string, number> | undefined)?.[me._id] ?? 0,
        };
      })
    );
  },
});

// Get or create a 1-on-1 conversation with another user
export const getOrCreateConversation = mutation({
  args: { otherUserId: v.id("users") },
  handler: async (ctx, args): Promise<Id<"conversations">> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });
    const me = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!me) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });

    // Check if conversation already exists
    const allConvs = await ctx.db.query("conversations").collect();
    const existing = allConvs.find(
      (c) =>
        c.participantIds.length === 2 &&
        c.participantIds.includes(me._id) &&
        c.participantIds.includes(args.otherUserId)
    );
    if (existing) return existing._id;

    return await ctx.db.insert("conversations", {
      participantIds: [me._id, args.otherUserId],
      unreadCount: {},
    });
  },
});
