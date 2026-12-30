"use client";

import * as React from "react";
import { useMutation, useQuery } from "convex/react";
import { CheckCircle2, KeyRound, Loader2, X } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DialogContent, DialogRoot } from "@/components/ui/dialog";

export function PasswordSetupBanner() {
  const status = useQuery(api.auth.getPasswordStatus);
  const setAccountPassword = useMutation(api.auth.setAccountPassword);

  const [dismissed, setDismissed] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState(false);

  if (!status || status.hasPassword || dismissed) {
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSaving(true);
    try {
      await setAccountPassword({ newPassword });
      setSuccess(true);
      setNewPassword("");
      setConfirmPassword("");
      window.setTimeout(() => {
        setOpen(false);
        setSuccess(false);
      }, 900);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not set account password.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div
        role="region"
        aria-label="Set account password"
        className="no-print mb-5 flex flex-col justify-between gap-3 rounded-xl border border-primary/30 bg-accent/60 px-4 py-3 sm:flex-row sm:items-center"
      >
        <div className="flex items-start gap-2.5 sm:items-center">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <KeyRound className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-foreground">
              Set a password for faster sign-in
            </p>
            <p className="text-xs text-muted-foreground">
              You signed in with a Magic Link. Add a password now so you can log
              in anytime with Email & Password.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              setError(null);
              setOpen(true);
            }}
          >
            Set Password
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label="Dismiss password setup reminder"
            onClick={() => setDismissed(true)}
          >
            <X className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <DialogRoot open={open} onOpenChange={setOpen}>
        <DialogContent
          title="Set Account Password"
          description="Create a password to sign in with Email & Password in addition to Magic Link."
        >
          {success ? (
            <div className="flex items-center gap-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-medium text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Password saved! You can now sign in with Email & Password.</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {error ? (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
                >
                  {error}
                </div>
              ) : null}

              <label className="block space-y-1 text-xs font-medium">
                <span>New Password (min 8 characters)</span>
                <Input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="Create a strong password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </label>

              <label className="block space-y-1 text-xs font-medium">
                <span>Confirm Password</span>
                <Input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      Saving...
                    </>
                  ) : (
                    "Save Password"
                  )}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </DialogRoot>
    </>
  );
}
