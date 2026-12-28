import { ConvexError, v } from "convex/values";
import { env, mutation, query } from "./_generated/server";
import type { QueryCtx, MutationCtx } from "./_generated/server";

// ─── Admin guard helper ───────────────────────────────────────────────────────
async function requireAdmin(ctx: QueryCtx | MutationCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });
  const user = await ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
    .unique();
  if (!user?.isAdmin) throw new ConvexError({ code: "FORBIDDEN", message: "Admin access required" });
  return user;
}

// ─── Stats ────────────────────────────────────────────────────────────────────
export const getStats = query({
  args: {},
  handler: async (ctx): Promise<{
    totalUsers: number;
    totalCommunities: number;
    totalMessages: number;
    totalGroupMessages: number;
    totalStatusUpdates: number;
    onlineUsers: number;
  }> => {
    await requireAdmin(ctx);
    const [users, communities, messages, groupMessages, statusUpdates] = await Promise.all([
      ctx.db.query("users").collect(),
      ctx.db.query("communities").collect(),
      ctx.db.query("messages").collect(),
      ctx.db.query("groupMessages").collect(),
      ctx.db.query("statusUpdates").collect(),
    ]);
    return {
      totalUsers: users.length,
      totalCommunities: communities.length,
      totalMessages: messages.length,
      totalGroupMessages: groupMessages.length,
      totalStatusUpdates: statusUpdates.length,
      onlineUsers: users.filter((u) => u.isOnline).length,
    };
  },
});

// ─── User management ──────────────────────────────────────────────────────────
export const listUsers = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const users = await ctx.db.query("users").collect();
    return users.map((u) => ({
      _id: u._id,
      _creationTime: u._creationTime,
      name: u.name,
      username: u.username,
      email: u.email,
      avatar: u.avatar,
      isOnline: u.isOnline,
      lastSeen: u.lastSeen,
      isAdmin: u.isAdmin,
      isProfileComplete: u.isProfileComplete,
      status: u.status,
    }));
  },
});

export const toggleAdmin = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const target = await ctx.db.get(args.userId);
    if (!target) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });
    await ctx.db.patch(args.userId, { isAdmin: !target.isAdmin });
  },
});

export const deleteUser = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const me = await requireAdmin(ctx);
    if (me._id === args.userId) throw new ConvexError({ code: "BAD_REQUEST", message: "Cannot delete yourself" });
    await ctx.db.delete(args.userId);
  },
});

// ─── Community management ─────────────────────────────────────────────────────
export const listCommunities = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const communities = await ctx.db.query("communities").collect();
    return communities;
  },
});

export const toggleVerifyCommunity = mutation({
  args: { communityId: v.id("communities") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const c = await ctx.db.get(args.communityId);
    if (!c) throw new ConvexError({ code: "NOT_FOUND", message: "Community not found" });
    await ctx.db.patch(args.communityId, { isVerified: !c.isVerified });
  },
});

export const deleteCommunity = mutation({
  args: { communityId: v.id("communities") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    // Delete community members
    const members = await ctx.db
      .query("communityMembers")
      .withIndex("by_community", (q) => q.eq("communityId", args.communityId))
      .collect();
    for (const m of members) await ctx.db.delete(m._id);
    await ctx.db.delete(args.communityId);
  },
});

// ─── Grant admin by password (no existing admin required) ─────────────────────
// Used on first access or to self-promote with the password
export const grantAdminByPassword = mutation({
  args: { password: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });

    // No fallback on purpose: a password written in code is readable by anyone with the source.
    if (!env.ADMIN_PASSWORD) {
      throw new ConvexError({ code: "FORBIDDEN", message: "Admin password is not set up yet" });
    }
    if (args.password !== env.ADMIN_PASSWORD) {
      throw new ConvexError({ code: "FORBIDDEN", message: "Incorrect password" });
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });

    await ctx.db.patch(user._id, { isAdmin: true });
    return { success: true };
  },
});
