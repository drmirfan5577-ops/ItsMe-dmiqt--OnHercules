import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { paginationOptsValidator } from "convex/server";

// ── list all communities (search optional) ────────────────────────────────────
export const list = query({
  args: { search: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const me = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();

    let communities;
    if (args.search && args.search.trim()) {
      communities = await ctx.db
        .query("communities")
        .withSearchIndex("search_name", (q) => q.search("name", args.search!))
        .take(30);
    } else {
      communities = await ctx.db.query("communities").order("desc").take(50);
    }

    // For each community, attach whether me is a member
    return await Promise.all(
      communities.map(async (c) => {
        const membership = me
          ? await ctx.db
              .query("communityMembers")
              .withIndex("by_community_user", (q) =>
                q.eq("communityId", c._id).eq("userId", me._id)
              )
              .unique()
          : null;
        return { ...c, isMember: !!membership, myRole: membership?.role ?? null };
      })
    );
  },
});

// ── get one community with its groups ─────────────────────────────────────────
export const getCommunity = query({
  args: { communityId: v.id("communities") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const me = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();

    const community = await ctx.db.get(args.communityId);
    if (!community) return null;

    const groups = await ctx.db
      .query("groups")
      .withIndex("by_community", (q) => q.eq("communityId", args.communityId))
      .order("desc")
      .collect();

    const membership = me
      ? await ctx.db
          .query("communityMembers")
          .withIndex("by_community_user", (q) =>
            q.eq("communityId", args.communityId).eq("userId", me!._id)
          )
          .unique()
      : null;

    // For each group, check membership
    const groupsWithMembership = me
      ? await Promise.all(
          groups.map(async (g) => {
            const gm = await ctx.db
              .query("groupMembers")
              .withIndex("by_group_user", (q) =>
                q.eq("groupId", g._id).eq("userId", me!._id)
              )
              .unique();
            return { ...g, isMember: !!gm };
          })
        )
      : groups.map((g) => ({ ...g, isMember: false }));

    return {
      ...community,
      isMember: !!membership,
      myRole: membership?.role ?? null,
      groups: groupsWithMembership,
    };
  },
});

// ── create community ──────────────────────────────────────────────────────────
export const create = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    iconColor: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });

    const me = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!me) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });

    if (!args.name.trim()) throw new ConvexError({ code: "BAD_REQUEST", message: "Name required" });

    const communityId = await ctx.db.insert("communities", {
      name: args.name.trim(),
      description: args.description?.trim(),
      iconColor: args.iconColor ?? "#0d9488",
      createdBy: me._id,
      memberCount: 1,
    });

    // Creator is admin
    await ctx.db.insert("communityMembers", {
      communityId,
      userId: me._id,
      role: "admin",
    });

    return communityId;
  },
});

// ── join community ─────────────────────────────────────────────────────────────
export const join = mutation({
  args: { communityId: v.id("communities") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });

    const me = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!me) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });

    const existing = await ctx.db
      .query("communityMembers")
      .withIndex("by_community_user", (q) =>
        q.eq("communityId", args.communityId).eq("userId", me._id)
      )
      .unique();
    if (existing) return; // already a member

    await ctx.db.insert("communityMembers", {
      communityId: args.communityId,
      userId: me._id,
      role: "member",
    });

    const community = await ctx.db.get(args.communityId);
    if (community) {
      await ctx.db.patch(args.communityId, { memberCount: community.memberCount + 1 });
    }
  },
});

// ── leave community ────────────────────────────────────────────────────────────
export const leave = mutation({
  args: { communityId: v.id("communities") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });

    const me = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!me) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });

    const existing = await ctx.db
      .query("communityMembers")
      .withIndex("by_community_user", (q) =>
        q.eq("communityId", args.communityId).eq("userId", me._id)
      )
      .unique();
    if (!existing) return;

    await ctx.db.delete(existing._id);
    const community = await ctx.db.get(args.communityId);
    if (community && community.memberCount > 0) {
      await ctx.db.patch(args.communityId, { memberCount: community.memberCount - 1 });
    }
  },
});

// ── create group inside community ─────────────────────────────────────────────
export const createGroup = mutation({
  args: {
    communityId: v.id("communities"),
    name: v.string(),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });

    const me = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!me) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });

    // Must be community member
    const membership = await ctx.db
      .query("communityMembers")
      .withIndex("by_community_user", (q) =>
        q.eq("communityId", args.communityId).eq("userId", me._id)
      )
      .unique();
    if (!membership) throw new ConvexError({ code: "FORBIDDEN", message: "Join community first" });

    const groupId = await ctx.db.insert("groups", {
      communityId: args.communityId,
      name: args.name.trim(),
      description: args.description?.trim(),
      createdBy: me._id,
      memberCount: 1,
    });

    await ctx.db.insert("groupMembers", {
      groupId,
      userId: me._id,
      role: "admin",
    });

    return groupId;
  },
});

// ── join group ────────────────────────────────────────────────────────────────
export const joinGroup = mutation({
  args: { groupId: v.id("groups") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });

    const me = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!me) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });

    const existing = await ctx.db
      .query("groupMembers")
      .withIndex("by_group_user", (q) =>
        q.eq("groupId", args.groupId).eq("userId", me._id)
      )
      .unique();
    if (existing) return;

    await ctx.db.insert("groupMembers", { groupId: args.groupId, userId: me._id, role: "member" });
    const g = await ctx.db.get(args.groupId);
    if (g) await ctx.db.patch(args.groupId, { memberCount: g.memberCount + 1 });
  },
});

// ── leave group ───────────────────────────────────────────────────────────────
export const leaveGroup = mutation({
  args: { groupId: v.id("groups") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });

    const me = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!me) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });

    const existing = await ctx.db
      .query("groupMembers")
      .withIndex("by_group_user", (q) =>
        q.eq("groupId", args.groupId).eq("userId", me._id)
      )
      .unique();
    if (!existing) return;

    await ctx.db.delete(existing._id);
    const g = await ctx.db.get(args.groupId);
    if (g && g.memberCount > 0) await ctx.db.patch(args.groupId, { memberCount: g.memberCount - 1 });
  },
});

// ── group messages ─────────────────────────────────────────────────────────────
export const listGroupMessages = query({
  args: { groupId: v.id("groups"), paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return { page: [], isDone: true, continueCursor: "" };

    const result = await ctx.db
      .query("groupMessages")
      .withIndex("by_group", (q) => q.eq("groupId", args.groupId))
      .order("desc")
      .paginate(args.paginationOpts);

    const page = await Promise.all(
      result.page.map(async (msg) => {
        const sender = await ctx.db.get(msg.senderId);
        return {
          ...msg,
          senderName: sender?.name ?? sender?.username ?? "Unknown",
          senderAvatar: sender?.avatar ?? null,
        };
      })
    );

    return { ...result, page };
  },
});

export const sendGroupMessage = mutation({
  args: { groupId: v.id("groups"), text: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });

    const me = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!me) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });

    const membership = await ctx.db
      .query("groupMembers")
      .withIndex("by_group_user", (q) =>
        q.eq("groupId", args.groupId).eq("userId", me._id)
      )
      .unique();
    if (!membership) throw new ConvexError({ code: "FORBIDDEN", message: "Join group first" });

    const now = new Date().toISOString();
    const msgId = await ctx.db.insert("groupMessages", {
      groupId: args.groupId,
      senderId: me._id,
      text: args.text.trim(),
    });

    await ctx.db.patch(args.groupId, {
      lastMessageText: args.text.trim(),
      lastMessageTime: now,
    });

    return msgId;
  },
});

// ── my communities ─────────────────────────────────────────────────────────────
export const myList = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const me = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!me) return [];

    const memberships = await ctx.db
      .query("communityMembers")
      .withIndex("by_user", (q) => q.eq("userId", me._id))
      .collect();

    return await Promise.all(
      memberships.map(async (m) => {
        const community = await ctx.db.get(m.communityId);
        return community ? { ...community, myRole: m.role } : null;
      })
    ).then((r) => r.filter(Boolean));
  },
});
