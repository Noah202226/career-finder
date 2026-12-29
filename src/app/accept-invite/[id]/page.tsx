"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { CheckCircle2, Compass, Loader2, Users } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useCareerStore } from "@/components/providers/career-store-provider";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function AcceptInvitePage() {
  const params = useParams<{ id: string }>();
  const invitationId = params?.id ?? "";
  const router = useRouter();
  const { user, authLoading, backendMode } = useCareerStore();

  const [status, setStatus] = React.useState<
    "idle" | "accepting" | "accepted" | "error"
  >("idle");
  const [error, setError] = React.useState<string | null>(null);

  async function handleAccept() {
    if (!invitationId) return;
    setStatus("accepting");
    setError(null);
    try {
      const result = await authClient.organization.acceptInvitation({
        invitationId,
      });
      if (result.error) {
        setStatus("error");
        setError(
          result.error.message ||
            "This invitation may have expired or belongs to another email address.",
        );
        return;
      }

      if (result.data?.invitation?.organizationId) {
        await authClient.organization.setActive({
          organizationId: result.data.invitation.organizationId,
        });
      }

      setStatus("accepted");
      window.setTimeout(() => {
        router.replace("/");
      }, 900);
    } catch (err) {
      setStatus("error");
      setError(
        err instanceof Error ? err.message : "Could not accept invitation.",
      );
    }
  }

  const nextUrl = `/accept-invite/${encodeURIComponent(invitationId)}`;

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <Card className="w-full max-w-md space-y-5 p-6 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Compass className="h-5 w-5" aria-hidden="true" />
        </div>

        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Workspace Invitation
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Join a shared Career Finder workspace to collaborate on tailored
            resumes, job listings, and application pipelines.
          </p>
        </div>

        {backendMode === "local" ? (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Team invitations require Convex cloud mode. Configure{" "}
              <code>NEXT_PUBLIC_CONVEX_URL</code> to accept invitations.
            </p>
            <Link href="/">
              <Button variant="primary" className="w-full">
                Return to Local Workspace
              </Button>
            </Link>
          </div>
        ) : authLoading ? (
          <div className="flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Checking session...
          </div>
        ) : !user ? (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Sign in or create an account with the invited email address to
              accept this invitation.
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <Link href={`/sign-in?next=${encodeURIComponent(nextUrl)}`}>
                <Button variant="primary" className="w-full">
                  Sign In
                </Button>
              </Link>
              <Link href={`/sign-up?next=${encodeURIComponent(nextUrl)}`}>
                <Button variant="outline" className="w-full">
                  Create Account
                </Button>
              </Link>
            </div>
          </div>
        ) : status === "accepted" ? (
          <div className="space-y-2 py-2 text-emerald-700 dark:text-emerald-300">
            <CheckCircle2
              className="mx-auto h-8 w-8"
              aria-hidden="true"
            />
            <p className="text-sm font-semibold">
              Invitation accepted! Opening workspace...
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Signed in as <strong className="text-foreground">{user.email}</strong>
            </p>
            {error ? (
              <div
                role="alert"
                className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
              >
                {error}
              </div>
            ) : null}
            <Button
              variant="primary"
              size="lg"
              disabled={status === "accepting"}
              onClick={handleAccept}
              className="w-full"
            >
              {status === "accepting" ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  Joining workspace...
                </>
              ) : (
                <>
                  <Users className="h-4 w-4" aria-hidden="true" />
                  Accept & Join Workspace
                </>
              )}
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
