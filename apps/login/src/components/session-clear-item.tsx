"use client";

import { clearSession } from "@/lib/server/session";
import { Session } from "@zitadel/proto/zitadel/session/v2/session_pb";
import { useState } from "react";
import { Alert } from "./alert";
import { AccountAvatar } from "./session-item";
import { Spinner } from "./spinner";
import { Translated } from "./translated";
import { ACCOUNT_TILE_CLASSES } from "./venho/account-tile";

/**
 * One account on the log-out list.
 *
 * VENHO FORK: drawn as the account picker's tile, saying what a click does.
 * Upstream's validity dot and "last active" line are gone with the picker's.
 */
export function SessionClearItem({ session, reload }: { session: Session; reload: () => void }) {
  const [loading, setLoading] = useState<boolean>(false);
  const [failed, setFailed] = useState<boolean>(false);

  const loginName = session.factors?.user?.loginName ?? "";
  const displayName = session.factors?.user?.displayName ?? "";

  async function logOut() {
    setFailed(false);
    setLoading(true);
    try {
      await clearSession({ sessionId: session.id });
      reload();
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex w-full flex-col gap-2">
      <button type="button" onClick={logOut} disabled={loading} data-testid="logout-tile" className={ACCOUNT_TILE_CLASSES}>
        <AccountAvatar name={displayName} loginName={loginName} />

        <span className="flex min-w-0 flex-1 flex-col text-sm leading-5">
          {displayName && <span className="text-text-light-500 dark:text-text-dark-500 truncate">{displayName}</span>}
          <span className="text-venho-light-muted dark:text-venho-dark-muted truncate">{loginName}</span>
        </span>

        {loading ? (
          <Spinner className="size-4 shrink-0" />
        ) : (
          <span className="text-venho-light-muted dark:text-venho-dark-muted group-hover:text-text-light-500 group-hover:dark:text-text-dark-500 shrink-0 text-sm leading-5 transition-colors">
            <Translated i18nKey="clear" namespace="logout" />
          </span>
        )}
      </button>
      {failed && (
        <Alert>
          <Translated i18nKey="failed" namespace="logout" />
        </Alert>
      )}
    </div>
  );
}
