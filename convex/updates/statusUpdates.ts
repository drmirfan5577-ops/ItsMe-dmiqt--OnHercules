import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import type { Id, Doc } from "../_generated/dataModel.d.ts";

type StatusUpdate = Doc<"statusUpdates">;

type StatusWithUrl = StatusUpdate & { resolvedImageUrl: string | null };

type UserInfo = {
  _id: Id<"users">;
  name: string | undefined;
  username: string | undefined;
  avatar: string | undefined;
  isOnline: boolean | undefined;
};

type FeedGroup = {
  user: UserInfo;
  updates: StatusWithUrl[];
  hasUnviewed: boolean;
};

// ── generate upload URL ──────────────────────────────────────────────────────
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });
    return await ctx.storage.generateUploadUrl();
  },
});

// ── helpers ──────────────────────────────────────────────────────────────────
import type { QueryCtx } from "../_generated/server";

async function resolveImageUrl(
  ctx: QueryCtx,
  status: StatusUpdate
): Promise<string | null> {
  if (status.imageStorageId) {
    return await ctx.storage.getUrl(status.imageStorageId);
  }
  return status.imageUrl ?? null;
}

// ── post text status ─────────────────────────────────────────────────────────
export const postTextStatus = mutation({
  args: {
    text: v.string(),
    backgroundColor: v.optional(v.string()),
    textColor: v.optional(v.string()),
    caption: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    return await ctx.db.insert("statusUpdates", {
      userId: user._id,
      type: "text",
      text: args.text,
      backgroundColor: args.backgroundColor,
      textColor: args.textColor,
      caption: args.caption,
      viewedBy: [user._id],
      expiresAt,
    });
  },
});

// ── post image status (Convex storage) ───────────────────────────────────────
export const postImageStatus = mutation({
  args: {
    storageId: v.id("_storage"),
    caption: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    return await ctx.db.insert("statusUpdates", {
      userId: user._id,
      type: "image",
      imageStorageId: args.storageId,
      caption: args.caption,
      viewedBy: [user._id],
      expiresAt,
    });
  },
});

// ── getMyStatuses ─────────────────────────────────────────────────────────────
export const getMyStatuses = query({
  args: {},
  handler: async (ctx): Promise<StatusWithUrl[]> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) return [];

    const now = new Date().toISOString();
    const statuses = await ctx.db
      .query("statusUpdates")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .collect();

    const active = statuses.filter((s) => s.expiresAt > now);

    return await Promise.all(
      active.map(async (s) => ({
        ...s,
        resolvedImageUrl: await resolveImageUrl(ctx, s),
      }))
    );
  },
});

// ── getFeedStatuses ───────────────────────────────────────────────────────────
export const getFeedStatuses = query({
  args: {},
  handler: async (ctx): Promise<FeedGroup[]> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const me = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!me) return [];

    const now = new Date().toISOString();

    const allStatuses = await ctx.db.query("statusUpdates").collect();
    const activeStatuses = allStatuses.filter((s) => s.expiresAt > now);

    // Group by userId
    const grouped = new Map<string, StatusUpdate[]>();
    for (const status of activeStatuses) {
      const key = status.userId as string;
      const existing = grouped.get(key) ?? [];
      existing.push(status);
      grouped.set(key, existing);
    }

    const groups: FeedGroup[] = [];

    for (const [userId, updates] of grouped.entries()) {
      const userDoc = await ctx.db.get(userId as Id<"users">);
      if (!userDoc) continue;

      const sorted = [...updates].sort((a, b) => b._creationTime - a._creationTime);
      const hasUnviewed = sorted.some((s) => !s.viewedBy.includes(me._id));

      const withUrls: StatusWithUrl[] = await Promise.all(
        sorted.map(async (s) => ({
          ...s,
          resolvedImageUrl: await resolveImageUrl(ctx, s),
        }))
      );

      groups.push({
        user: {
          _id: userDoc._id,
          name: userDoc.name,
          username: userDoc.username,
          avatar: userDoc.avatar,
          isOnline: userDoc.isOnline,
        },
        updates: withUrls,
        hasUnviewed,
      });
    }

    // My statuses first, then by latest update desc
    groups.sort((a, b) => {
      const aIsMe = a.user._id === me._id ? 0 : 1;
      const bIsMe = b.user._id === me._id ? 0 : 1;
      if (aIsMe !== bIsMe) return aIsMe - bIsMe;
      const aLatest = a.updates[0]?._creationTime ?? 0;
      const bLatest = b.updates[0]?._creationTime ?? 0;
      return bLatest - aLatest;
    });

    return groups;
  },
});

// ── markViewed ────────────────────────────────────────────────────────────────
export const markViewed = mutation({
  args: { statusId: v.id("statusUpdates") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });

    const status = await ctx.db.get(args.statusId);
    if (!status) return;

    if (!status.viewedBy.includes(user._id)) {
      await ctx.db.patch(args.statusId, {
        viewedBy: [...status.viewedBy, user._id],
      });
    }
  },
});

// ── deleteStatus ──────────────────────────────────────────────────────────────
export const deleteStatus = mutation({
  args: { statusId: v.id("statusUpdates") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });

    const status = await ctx.db.get(args.statusId);
    if (!status) throw new ConvexError({ code: "NOT_FOUND", message: "Status not found" });
    if (status.userId !== user._id)
      throw new ConvexError({ code: "FORBIDDEN", message: "Not your status" });

    // Delete from storage too if uploaded
    if (status.imageStorageId) {
      await ctx.storage.delete(status.imageStorageId);
    }

    await ctx.db.delete(args.statusId);
  },
});
