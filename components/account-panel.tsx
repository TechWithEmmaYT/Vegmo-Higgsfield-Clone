"use client";
import { startTransition, useActionState, useState } from "react";
import { DialogContent, DialogTitle, DialogDescription } from "./ui/dialog";
import { Button } from "./ui/button";
import type { Account } from "@/types/account";
import { billingPortalMutation } from "@/lib/api";
import { Spinner } from "./ui/spinner";
import { message } from "@/lib/utils";
import { authClient } from "@/lib/auth-client";
import { clearLocalDrafts } from "@/lib/draft-key";

type AccountAction = "logout" | "delete" | "billing";

export default function AccountPanel({ account }: { account: Account }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, dispatch, isPending] = useActionState(runAction, null);

  function act(action: AccountAction) {
    startTransition(() => dispatch(action));
  }

  async function runAction(_: string | null, action: AccountAction) {
    try {
      if (action === "billing") {
        await billingPortalMutation();
        return null;
      }
      const result =
        action === "logout"
          ? await authClient.signOut()
          : await authClient.deleteUser({});
      if (result.error) {
        return action === "delete"
          ? result.error.message ||
              "Sign in again before deleting your account."
          : "Could not sign out. Please try again.";
      }
      if (action === "delete") {
        try {
          await clearLocalDrafts(account.id);
        } finally {
          location.replace("/");
        }
      } else location.reload();
      return null;
    } catch (e) {
      return message(e);
    }
  }
  return (
    <DialogContent className="max-h-[90dvh] overflow-auto">
      <div>
        <DialogTitle className="mb-2 text-xl">{account.name}</DialogTitle>
        <DialogDescription>{account.email}</DialogDescription>
      </div>
      <div className="grid gap-2">
        {account.canManageBilling && (
          <Button
            disabled={isPending}
            variant="outline"
            onClick={() => act("billing")}
          >
            {isPending && <Spinner />} Manage billing
          </Button>
        )}
        <Button
          disabled={isPending}
          variant="outline"
          onClick={() => act("logout")}
        >
          Sign out
        </Button>
        {confirmDelete && (
          <>
            <p>
              Permanently delete your account, video history and saved drafts on
              this device? This cannot be undone.
            </p>
            <Button
              disabled={isPending}
              variant="ghost"
              onClick={() => setConfirmDelete(false)}
            >
              Cancel
            </Button>
          </>
        )}
        <Button
          disabled={isPending}
          variant="destructive"
          onClick={() =>
            confirmDelete ? act("delete") : setConfirmDelete(true)
          }
        >
          {confirmDelete ? "Delete permanently" : "Delete account"}
        </Button>
        {error && <p role="alert">{error}</p>}
      </div>
    </DialogContent>
  );
}
