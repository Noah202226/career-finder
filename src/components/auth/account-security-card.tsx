"use client";

import * as React from "react";
import { useMutation, useQuery } from "convex/react";
import { CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { authClient } from "@/lib/auth-client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AccountSecurityCard() {
  const status = useQuery(api.auth.getPasswordStatus);
  const setAccountPassword = useMutation(api.auth.setAccountPassword);

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const hasPassword = status?.hasPassword ?? false;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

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
      if (hasPassword) {
        const res = await authClient.changePassword({
          currentPassword,
          newPassword,
          revokeOtherSessions: false,
        });
        if (res.error) {
          setError(res.error.message || "Could not update password.");
          return;
        }
        setMessage("Password updated successfully.");
      } else {
        await setAccountPassword({ newPassword });
        setMessage(
          "Password set! You can now sign in anytime with Email & Password.",
        );
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save password.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card id="account-security" className="space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-primary" aria-hidden="true" />
          <h2 className="text-base font-semibold">Account Password</h2>
        </div>
        {status ? (
          <Badge variant={hasPassword ? "success" : "warning"}>
            {hasPassword ? (
              <>
                <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" />
                Password enabled
              </>
            ) : (
              "Magic Link only"
            )}
          </Badge>
        ) : null}
      </div>

      <p className="text-xs text-muted-foreground">
        {hasPassword
          ? "Update your password used for Email & Password sign-in."
          : "You registered via Magic Link. Set a password below so you can also sign in with Email & Password."}
      </p>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
        >
          {error}
        </div>
      ) : null}

      {message ? (
        <p
          role="status"
          className="text-xs font-medium text-emerald-700 dark:text-emerald-400"
        >
          {message}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="grid gap-3.5 sm:grid-cols-2">
        {hasPassword ? (
          <label className="block space-y-1 text-xs font-medium sm:col-span-2">
            <span>Current Password</span>
            <Input
              type="password"
              required
              autoComplete="current-password"
              placeholder="Enter current password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </label>
        ) : null}

        <label className="block space-y-1 text-xs font-medium">
          <span>New Password (min 8 chars)</span>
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
            placeholder="Re-enter password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </label>

        <div className="sm:col-span-2">
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Saving...
              </>
            ) : hasPassword ? (
              "Update Password"
            ) : (
              "Set Password"
            )}
          </Button>
        </div>
      </form>
    </Card>
  );
}
