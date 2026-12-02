import { cookies } from "next/headers";

/**
 * VENHO FORK — remembers that a sign-up chose a passkey, across email
 * verification.
 *
 * Every sign-up verifies the address before it can enrol anything, so the
 * choice made on the register form has to outlive that detour. Without it
 * /verify sends the new account to "Choose authentication method" and asks the
 * same question a second time. It cannot ride in the verification link, which
 * ZITADEL caps at 200 runes (see url-template.ts).
 *
 * The cookie only picks which page comes after /verify; /passkey/set does its
 * own authorization.
 */
const COOKIE_NAME = "venhoPasskeySignup";

export async function rememberPasskeySignup(userId: string): Promise<void> {
  const cookiesList = await cookies();
  await cookiesList.set({
    name: COOKIE_NAME,
    value: userId,
    httpOnly: true,
    path: "/",
    maxAge: 60 * 60 * 24, // the mail may be read well after sign-up
  });
}

/** True once, for the user whose sign-up chose a passkey in this browser. */
export async function takePasskeySignup(userId: string): Promise<boolean> {
  const cookiesList = await cookies();
  if (cookiesList.get(COOKIE_NAME)?.value !== userId) {
    return false;
  }
  await cookiesList.delete(COOKIE_NAME);
  return true;
}
