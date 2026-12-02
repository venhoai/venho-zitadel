import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { UsernameForm } from "./username-form";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock("@/lib/server/loginname", () => ({
  sendLoginname: vi.fn(),
}));

describe("UsernameForm", () => {
  afterEach(cleanup);

  test("should autofocus the loginName input on mount", () => {
    const { getByTestId } = render(
      <UsernameForm loginName="" requestId={undefined} loginSettings={undefined} submit={false} allowRegister={false} />,
    );
    expect(getByTestId("username-text-input")).toHaveFocus();
  });

  // VENHO FORK: the marker is what lets "Continue with email" open the form in
  // a browser that already holds sessions.
  test("Sign up asks Get started for a new account", () => {
    const { getByTestId } = render(
      <UsernameForm loginName="" requestId="device_abc" loginSettings={undefined} submit={false} allowRegister />,
    );

    getByTestId("register-button").click();

    expect(push).toHaveBeenCalledWith("/signup?requestId=device_abc&newAccount=true");
  });
});
