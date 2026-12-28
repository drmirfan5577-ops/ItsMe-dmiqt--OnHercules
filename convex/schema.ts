import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    tokenIdentifier: v.string(),
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    username: v.optional(v.string()),
    bio: v.optional(v.string()),
    phone: v.optional(v.string()),
    avatar: v.optional(v.string()),
    coverPhoto: v.optional(v.string()),
    status: v.optional(v.string()),
    isProfileComplete: v.optional(v.boolean()),
    isOnline: v.optional(v.boolean()),
    lastSeen: v.optional(v.string()),
    isAdmin: v.optional(v.boolean()),
    settings: v.optional(
      v.object({
        accentColor: v.string(),
        notifyMessages: v.boolean(),
        notifyGroups: v.boolean(),
        notifyUpdates: v.boolean(),
        notifySound: v.boolean(),
        lastSeenVisibility: v.union(v.literal("everyone"), v.literal("contacts"), v.literal("nobody")),
        profilePhotoVisibility: v.union(v.literal("everyone"), v.literal("contacts"), v.literal("nobody")),
        readReceipts: v.boolean(),
      }),
    ),
  })
    .index("by_token", ["tokenIdentifier"])
    .index("by_username", ["username"]),

  conversations: defineTable({
    participantIds: v.array(v.id("users")),
    lastMessageId: v.optional(v.id("messages")),
    lastMessageText: v.optional(v.string()),
    lastMessageTime: v.optional(v.string()),
    lastMessageSenderId: v.optional(v.id("users")),
    unreadCount: v.optional(v.record(v.string(), v.number())),
  }).index("by_participant_0", ["participantIds"]),

  messages: defineTable({
    conversationId: v.id("conversations"),
    senderId: v.id("users"),
    text: v.optional(v.string()),
    type: v.union(v.literal("text"), v.literal("image"), v.literal("system")),
    readBy: v.array(v.id("users")),
    deletedAt: v.optional(v.string()),
  }).index("by_conversation", ["conversationId"]),

  statusUpdates: defineTable({
    userId: v.id("users"),
    type: v.union(v.literal("text"), v.literal("image")),
    text: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    imageStorageId: v.optional(v.id("_storage")),
    backgroundColor: v.optional(v.string()),
    textColor: v.optional(v.string()),
    caption: v.optional(v.string()),
    viewedBy: v.array(v.id("users")),
    expiresAt: v.string(),
  })
    .index("by_user", ["userId"])
    .index("by_expires", ["expiresAt"]),

  // ── Communities ────────────────────────────────────────────────────────────
  communities: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    iconUrl: v.optional(v.string()),
    iconColor: v.optional(v.string()), // hex fallback when no icon
    createdBy: v.id("users"),
    memberCount: v.number(), // denormalised counter
    isVerified: v.optional(v.boolean()),
  })
    .index("by_name", ["name"])
    .searchIndex("search_name", { searchField: "name" }),

  communityMembers: defineTable({
    communityId: v.id("communities"),
    userId: v.id("users"),
    role: v.union(v.literal("admin"), v.literal("member")),
  })
    .index("by_community", ["communityId"])
    .index("by_user", ["userId"])
    .index("by_community_user", ["communityId", "userId"]),

  // ── Groups (inside a community) ────────────────────────────────────────────
  groups: defineTable({
    communityId: v.id("communities"),
    name: v.string(),
    description: v.optional(v.string()),
    createdBy: v.id("users"),
    memberCount: v.number(),
    lastMessageText: v.optional(v.string()),
    lastMessageTime: v.optional(v.string()),
  }).index("by_community", ["communityId"]),

  groupMembers: defineTable({
    groupId: v.id("groups"),
    userId: v.id("users"),
    role: v.union(v.literal("admin"), v.literal("member")),
  })
    .index("by_group", ["groupId"])
    .index("by_user", ["userId"])
    .index("by_group_user", ["groupId", "userId"]),

  groupMessages: defineTable({
    groupId: v.id("groups"),
    senderId: v.id("users"),
    text: v.string(),
    deletedAt: v.optional(v.string()),
  }).index("by_group", ["groupId"]),
});
