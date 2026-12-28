import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const updateCurrentUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "User not logged in" });
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();

    if (user !== null) {
      // Update last seen & online status on every login
      await ctx.db.patch(user._id, {
        isOnline: true,
        lastSeen: new Date().toISOString(),
        // Sync name/email from identity if not manually set
        name: user.name ?? identity.name,
        email: user.email ?? identity.email,
      });
      return user._id;
    }

    // New user — create record
    return await ctx.db.insert("users", {
      name: identity.name,
      email: identity.email,
      tokenIdentifier: identity.tokenIdentifier,
      isProfileComplete: false,
      isOnline: true,
      lastSeen: new Date().toISOString(),
    });
  },
});

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    return await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
  },
});

export const updateProfile = mutation({
  args: {
    name: v.optional(v.string()),
    username: v.optional(v.string()),
    bio: v.optional(v.string()),
    phone: v.optional(v.string()),
    status: v.optional(v.string()),
    avatar: v.optional(v.string()),
    coverPhoto: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });

    // Check username uniqueness if changing
    if (args.username && args.username !== user.username) {
      const existing = await ctx.db
        .query("users")
        .withIndex("by_username", (q) => q.eq("username", args.username))
        .unique();
      if (existing) {
        throw new ConvexError({ code: "CONFLICT", message: "Username already taken" });
      }
    }

    await ctx.db.patch(user._id, {
      ...args,
      isProfileComplete: true,
    });
    return user._id;
  },
});

const visibility = v.union(v.literal("everyone"), v.literal("contacts"), v.literal("nobody"));

export const updateSettings = mutation({
  args: {
    settings: v.object({
      accentColor: v.string(),
      notifyMessages: v.boolean(),
      notifyGroups: v.boolean(),
      notifyUpdates: v.boolean(),
      notifySound: v.boolean(),
      lastSeenVisibility: visibility,
      profilePhotoVisibility: visibility,
      readReceipts: v.boolean(),
    }),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });
    if (!/^#[0-9a-fA-F]{6}$/.test(args.settings.accentColor)) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Invalid color" });
    }
    await ctx.db.patch(user._id, { settings: args.settings });
    return null;
  },
});

export const getUserById = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.userId);
  },
});
