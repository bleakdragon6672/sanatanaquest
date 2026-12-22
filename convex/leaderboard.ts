import { getAuthUserId } from "@convex-dev/auth/server";
import { query } from "./_generated/server";

function hashSeekerId(rawId: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < rawId.length; i++) {
    const c = rawId.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 ^ c, 0x85ebca6b);
  }
  return `seeker-${(h1 >>> 0).toString(36)}-${(h2 >>> 0).toString(36)}`;
}

export const getLeaderboard = query({
  args: {},
  handler: async (ctx) => {
    const authUserId = await getAuthUserId(ctx);
    const users = await ctx.db
      .query("userProgress")
      .withIndex("by_totalXp")
      .order("desc")
      .take(100);

    return users.map((u, i) => {
      const readVerses = u.readVerses as Record<string, unknown> | null;
      const versesRead = readVerses ? Object.keys(readVerses).length : 0;

      return {
        rank: i + 1,
        userId: hashSeekerId(u.userId),
        isCurrentUser: authUserId ? u.userId === authUserId : false,
        userName: u.userName || "Seeker",
        totalXp: u.totalXp ?? 0,
        currentStreak: u.currentStreak ?? 0,
        longestStreak: u.longestStreak ?? 0,
        versesRead,
        joinedAt: u.joinedAt ?? null,
      };
    });
  },
});
