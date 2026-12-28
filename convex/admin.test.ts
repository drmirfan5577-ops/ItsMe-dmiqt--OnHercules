import { convexTest } from "convex-test";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { modules } from "./test.setup";

async function setupUser() {
  const t = convexTest(schema, modules);
  const asUser = t.withIdentity({ name: "Test User" });
  await asUser.mutation(api.users.updateCurrentUser, {});
  return asUser;
}

describe("grantAdminByPassword", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("refuses everyone when no admin password is set", async () => {
    vi.stubEnv("ADMIN_PASSWORD", "");
    const asUser = await setupUser();

    await expect(asUser.mutation(api.admin.grantAdminByPassword, { password: "" })).rejects.toThrow(
      "not set up",
    );
    const user = await asUser.query(api.users.getCurrentUser, {});
    expect(user?.isAdmin).toBeUndefined();
  });

  it("refuses a wrong password", async () => {
    vi.stubEnv("ADMIN_PASSWORD", "test-only-value");
    const asUser = await setupUser();

    await expect(
      asUser.mutation(api.admin.grantAdminByPassword, { password: "wrong" }),
    ).rejects.toThrow("Incorrect password");
  });

  it("grants admin for the right password", async () => {
    vi.stubEnv("ADMIN_PASSWORD", "test-only-value");
    const asUser = await setupUser();

    await asUser.mutation(api.admin.grantAdminByPassword, { password: "test-only-value" });
    const user = await asUser.query(api.users.getCurrentUser, {});
    expect(user?.isAdmin).toBe(true);
  });
});
