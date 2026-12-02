import { getAllSessionCookieIds } from "@/lib/cookies";
import { cleanup, render } from "@testing-library/react";
import { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import Page from "./page";

/**
 * VENHO FORK — where Get started leads. "Continue with email" used to open the
 * sign-up form even for someone who had just logged out of an account this
 * browser still knew.
 */

vi.mock("next/headers", () => ({ headers: vi.fn(async () => ({})) }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next-intl/server", () => ({ getTranslations: vi.fn(async () => (key: string) => key) }));
vi.mock("@/lib/cookies", () => ({ getAllSessionCookieIds: vi.fn() }));
vi.mock("@/lib/service-url", () => ({ getServiceConfig: () => ({ serviceConfig: {} }) }));
vi.mock("@/lib/zitadel", () => ({
  getActiveIdentityProviders: vi.fn(),
  getBrandingSettings: vi.fn(),
  getDefaultOrg: vi.fn(async () => ({ id: "org-1" })),
  getLoginSettings: vi.fn(async () => ({ allowRegister: true, allowLocalAuthentication: true })),
}));
vi.mock("@/components/dynamic-theme", () => ({ DynamicTheme: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("@/components/sign-in-with-idp", () => ({ SignInWithIdp: () => null }));
vi.mock("@/components/translated", () => ({ Translated: ({ i18nKey }: { i18nKey: string }) => <>{i18nKey}</> }));
vi.mock("@/components/venho/login-prompt", () => ({
  LoginPrompt: ({ href }: { href: string }) => <a data-testid="signup-login" href={href} />,
}));

async function hrefs(searchParams: Record<string, string>) {
  const { getByTestId } = render(await Page({ searchParams: Promise.resolve(searchParams) }));
  return {
    email: getByTestId("signup-email").getAttribute("href"),
    login: getByTestId("signup-login").getAttribute("href"),
  };
}

describe("Get started", () => {
  beforeEach(() => vi.mocked(getAllSessionCookieIds).mockResolvedValue([]));
  afterEach(cleanup);

  test("a browser with no sessions signs up by email", async () => {
    expect(await hrefs({ requestId: "device_abc" })).toEqual({
      email: "/register?requestId=device_abc",
      login: "/loginname?requestId=device_abc",
    });
  });

  test("a browser that holds sessions continues to the account picker", async () => {
    vi.mocked(getAllSessionCookieIds).mockResolvedValue(["session-1"]);

    expect(await hrefs({ requestId: "device_abc" })).toEqual({
      email: "/accounts?requestId=device_abc",
      login: "/accounts?requestId=device_abc",
    });
  });

  test("asking for a new account opens the email form even then", async () => {
    vi.mocked(getAllSessionCookieIds).mockResolvedValue(["session-1"]);

    expect(await hrefs({ requestId: "device_abc", newAccount: "true" })).toEqual({
      email: "/register?requestId=device_abc",
      login: "/accounts?requestId=device_abc",
    });
  });
});
