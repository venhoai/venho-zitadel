import { Code, ConnectError, create } from "@zitadel/client";
import { CredentialsCheckErrorSchema } from "@zitadel/proto/zitadel/message_pb";
import { RequestChallengesSchema } from "@zitadel/proto/zitadel/session/v2/challenge_pb";
import { beforeEach, describe, expect, test, vi } from "vitest";

vi.mock("next/headers", () => ({
  headers: vi.fn(),
}));

vi.mock("../service-url", () => ({
  getServiceConfig: vi.fn(),
}));

vi.mock("@/lib/zitadel", () => ({
  createSessionForUserIdAndIdpIntent: vi.fn(),
  createSessionFromChecksAndChallenges: vi.fn(),
  getSecuritySettings: vi.fn(),
  getSession: vi.fn(),
  setSession: vi.fn(),
}));

vi.mock("@/lib/cookies", () => ({
  addSessionToCookie: vi.fn(),
  updateSessionCookie: vi.fn(),
}));

import { addSessionToCookie, updateSessionCookie } from "@/lib/cookies";
import { createSessionFromChecksAndChallenges, getSecuritySettings, getSession, setSession } from "@/lib/zitadel";
import { headers } from "next/headers";
import { getServiceConfig } from "../service-url";
import { createSessionAndUpdateCookie, setSessionAndUpdateCookie } from "./cookie";

// A challenge request as an attacker-controlled browser could construct it: both OTP methods
// asking for the code to come back in the response instead of being sent to the user.
function returnCodeChallenges() {
  return create(RequestChallengesSchema, {
    otpSms: { returnCode: true },
    otpEmail: { deliveryType: { case: "returnCode", value: {} } },
  });
}

function expectSanitized(challenges: any) {
  expect(challenges.otpSms.returnCode).toBe(false);
  expect(challenges.otpEmail.deliveryType.case).toBe("sendCode");
}

describe("session challenge sanitization", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(headers).mockResolvedValue({} as any);
    vi.mocked(getServiceConfig).mockReturnValue({ serviceConfig: {} } as any);
    vi.mocked(getSecuritySettings).mockResolvedValue({ embeddedIframe: { enabled: false } } as any);
    vi.mocked(getSession).mockResolvedValue({
      session: {
        id: "sessionId",
        factors: { user: { loginName: "victim@example.com", organizationId: "orgId" } },
      },
    } as any);
    vi.mocked(addSessionToCookie).mockResolvedValue(undefined as any);
    vi.mocked(updateSessionCookie).mockResolvedValue(undefined as any);
  });

  test("createSessionAndUpdateCookie strips returnCode before calling the API", async () => {
    vi.mocked(createSessionFromChecksAndChallenges).mockResolvedValue({
      sessionId: "sessionId",
      sessionToken: "sessionToken",
    } as any);

    await createSessionAndUpdateCookie({
      checks: {} as any,
      requestId: undefined,
      challenges: returnCodeChallenges(),
    });

    expect(createSessionFromChecksAndChallenges).toHaveBeenCalledTimes(1);
    expectSanitized(vi.mocked(createSessionFromChecksAndChallenges).mock.calls[0][0].challenges);
  });

  test("setSessionAndUpdateCookie strips returnCode before calling the API", async () => {
    vi.mocked(setSession).mockResolvedValue({
      sessionToken: "sessionToken",
      details: {},
    } as any);

    await setSessionAndUpdateCookie({
      recentCookie: {
        id: "sessionId",
        token: "sessionToken",
        loginName: "victim@example.com",
        creationTs: "",
        expirationTs: "",
        changeTs: "",
      },
      challenges: returnCodeChallenges(),
      lifetime: {} as any,
    });

    expect(setSession).toHaveBeenCalledTimes(1);
    expectSanitized(vi.mocked(setSession).mock.calls[0][0].challenges);
  });
});

// VENHO FORK: /password showed "Could not create session for user" for a wrong
// password whenever the check ran while creating the session.
describe("createSessionAndUpdateCookie — a wrong password", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(headers).mockResolvedValue({} as any);
    vi.mocked(getServiceConfig).mockReturnValue({ serviceConfig: {} } as any);
  });

  const rejection = () =>
    new ConnectError("Errors.User.Password.Invalid", Code.InvalidArgument, undefined, [
      { desc: CredentialsCheckErrorSchema, value: { failedAttempts: 2 } },
    ]);

  test("reports the failed attempts, as setSession does", async () => {
    vi.mocked(createSessionFromChecksAndChallenges).mockRejectedValue(rejection());

    await expect(
      createSessionAndUpdateCookie({ checks: { password: { password: "wrong" } } as any, requestId: undefined }),
    ).rejects.toMatchObject({ failedAttempts: 2 });
  });

  test("passes every other failure on untouched", async () => {
    const error = new ConnectError("unavailable", Code.Unavailable);
    vi.mocked(createSessionFromChecksAndChallenges).mockRejectedValue(error);

    await expect(
      createSessionAndUpdateCookie({ checks: { password: { password: "wrong" } } as any, requestId: undefined }),
    ).rejects.toBe(error);
  });
});
