import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { paginationOptsValidator } from "convex/server";

export const listMessages = query({
  args: {
    conversationId: v.id("conversations"),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });

    return await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q) => q.eq("conversationId", args.conversationId))
      .order("desc")
      .paginate(args.paginationOpts);
  },
});

export const sendMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    text: v.string(),
  },
  handler: async (ctx, args): Promise<void> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });
    const me = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!me) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });

    const conv = await ctx.db.get(args.conversationId);
    if (!conv) throw new ConvexError({ code: "NOT_FOUND", message: "Conversation not found" });
    if (!conv.participantIds.includes(me._id))
      throw new ConvexError({ code: "FORBIDDEN", message: "Not a participant" });

    const msgId = await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      senderId: me._id,
      text: args.text,
      type: "text",
      readBy: [me._id],
    });

    // Update conversation last message & unread counts
    const otherIds = conv.participantIds.filter((id) => id !== me._id);
    const newUnread: Record<string, number> = {
      ...((conv.unreadCount as Record<string, number> | undefined) ?? {}),
    };
    for (const otherId of otherIds) {
      newUnread[otherId] = (newUnread[otherId] ?? 0) + 1;
    }

    await ctx.db.patch(args.conversationId, {
      lastMessageId: msgId,
      lastMessageText: args.text,
      lastMessageTime: new Date().toISOString(),
      lastMessageSenderId: me._id,
      unreadCount: newUnread,
    });
  },
});

export const markAsRead = mutation({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args): Promise<void> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return;
    const me = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!me) return;

    const conv = await ctx.db.get(args.conversationId);
    if (!conv) return;

    const newUnread: Record<string, number> = {
      ...((conv.unreadCount as Record<string, number> | undefined) ?? {}),
    };
    newUnread[me._id] = 0;
    await ctx.db.patch(args.conversationId, { unreadCount: newUnread });
  },
});

export const searchUsers = query({
  args: { query: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const me = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!me) return [];

    const searchTerm = args.query.toLowerCase();
    if (!searchTerm) return [];

    const all = await ctx.db.query("users").collect();
    return all
      .filter(
        (u) =>
          u._id !== me._id &&
          (u.name?.toLowerCase().includes(searchTerm) ||
            u.username?.toLowerCase().includes(searchTerm) ||
            u.email?.toLowerCase().includes(searchTerm))
      )
      .slice(0, 10)
      .map((u) => ({
        _id: u._id,
        name: u.name,
        username: u.username,
        avatar: u.avatar,
        isOnline: u.isOnline,
      }));
  },
});
