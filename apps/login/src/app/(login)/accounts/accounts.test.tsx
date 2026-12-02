import { getAllSessionCookieIds } from "@/lib/cookies";
import { listSessions } from "@/lib/zitadel";
import { redirect } from "next/navigation";
import { beforeEach, describe, expect, test, vi } from "vitest";
import Page from "./page";

/**
 * VENHO FORK — the account picker with nothing to pick goes on to log in.
 */

vi.mock("next/headers", () => ({ headers: vi.fn(async () => ({})) }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next-intl/server", () => ({ getTranslations: vi.fn(async () => (key: string) => key) }));
vi.mock("@/lib/cookies", () => ({ getAllSessionCookieIds: vi.fn() }));
vi.mock("@/lib/service-url", () => ({ getServiceConfig: () => ({ serviceConfig: {} }) }));
vi.mock("@/lib/zitadel", () => ({
  getBrandingSettings: vi.fn(),
  getDefaultOrg: vi.fn(async () => ({ id: "org-1" })),
  getUserByID: vi.fn(async () => ({})),
  listSessions: vi.fn(),
}));
vi.mock("@/components/dynamic-theme", () => ({ DynamicTheme: () => null }));
vi.mock("@/components/sessions-list", () => ({ SessionsList: () => null }));
vi.mock("@/components/translated", () => ({ Translated: () => null }));

const open = () => Page({ searchParams: Promise.resolve({ requestId: "device_abc" }) });

describe("account picker", () => {
  beforeEach(() => vi.clearAllMocks());

  test("goes to the login name screen when every session in the cookie has ended", async () => {
    vi.mocked(getAllSessionCookieIds).mockResolvedValue(["ended-session"]);
    vi.mocked(listSessions).mockResolvedValue({ sessions: [] } as any);

    await open();

    expect(redirect).toHaveBeenCalledWith("/loginname?requestId=device_abc");
  });

  test("stays when there is an account to pick", async () => {
    vi.mocked(getAllSessionCookieIds).mockResolvedValue(["session-1"]);
    vi.mocked(listSessions).mockResolvedValue({
      sessions: [{ id: "session-1", factors: { user: { loginName: "user@example.com" } } }],
    } as any);

    await open();

    expect(redirect).not.toHaveBeenCalled();
  });
});
