"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "convex/react";
import { Compass, Loader2, Mail, Sparkles } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import { authClient } from "@/lib/auth-client";
import { useCareerStore } from "@/components/providers/career-store-provider";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Badge } from "@/components/ui/badge";

function AuthCapabilitiesGate({
  onGoogleClick,
  googlePending,
}: {
  onGoogleClick: () => void;
  googlePending: boolean;
}) {
  const capabilities = useQuery(api.auth.getAuthCapabilities);
  if (!capabilities?.googleEnabled) return null;

  return (
    <>
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-[11px] uppercase">
          <span className="bg-card px-2 text-muted-foreground">
            Or continue with
          </span>
        </div>
      </div>

      <Button
        variant="outline"
        size="lg"
        disabled={googlePending}
        onClick={onGoogleClick}
        className="w-full"
      >
        {googlePending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
        )}
        Continue with Google
      </Button>
    </>
  );
}

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";
  const urlError = searchParams.get("error");
  const { backendMode, user } = useCareerStore();

  const [mode, setMode] = React.useState<"magic" | "password">("magic");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [googlePending, setGooglePending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(() => {
    if (urlError === "INVALID_TOKEN" || urlError === "EXPIRED_TOKEN") {
      return "That magic link expired or was already used. Request a fresh link below.";
    }
    return urlError ? `Sign-in error: ${urlError}` : null;
  });
  const [magicSent, setMagicSent] = React.useState(false);

  React.useEffect(() => {
    if (backendMode === "local" || user) {
      router.replace(nextPath);
    }
  }, [backendMode, user, nextPath, router]);

  async function handlePasswordSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const result = await authClient.signIn.email({
        email: email.trim(),
        password,
      });
      if (result.error) {
        setError(result.error.message || "Invalid email or password.");
        return;
      }
      router.replace(nextPath);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not sign in right now.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMagicSent(false);
    setSubmitting(true);
    try {
      const result = await authClient.signIn.magicLink({
        email: email.trim(),
        callbackURL: nextPath,
      });
      if (result.error) {
        setError(result.error.message || "Could not send magic link.");
        return;
      }
      setMagicSent(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not send magic link.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleSignIn() {
    setError(null);
    setGooglePending(true);
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: nextPath,
      });
      if (result.error) {
        setError(
          result.error.message ||
            "Google sign-in is not configured on this deployment yet.",
        );
        setGooglePending(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed.");
      setGooglePending(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight">
            Sign in to Career Finder
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Access your tailored resumes, live job match scores, and team
            workspaces.
          </p>
        </div>

        <Card className="space-y-5 p-6">
          <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-border bg-muted/60 p-1">
            <button
              type="button"
              aria-pressed={mode === "magic"}
              onClick={() => {
                setMode("magic");
                setError(null);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                mode === "magic"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Quick Magic Link
            </button>
            <button
              type="button"
              aria-pressed={mode === "password"}
              onClick={() => {
                setMode("password");
                setError(null);
                setMagicSent(false);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                mode === "password"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Email & Password
            </button>
          </div>

          {error ? (
            <div
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
            >
              {error}
            </div>
          ) : null}

          {magicSent ? (
            <div
              role="status"
              className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-800 dark:text-emerald-300"
            >
              <p className="font-semibold">Check your email</p>
              <p className="mt-1 leading-relaxed">
                We sent a one-click sign-in link to <strong>{email}</strong>.
                Click it to enter your workspace immediately.
              </p>
            </div>
          ) : null}

          {mode === "magic" ? (
            <form onSubmit={handleMagicLink} className="space-y-3.5">
              <label className="block space-y-1 text-xs font-medium">
                <span>Email Address</span>
                <Input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>

              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Works for both existing accounts and instant passwordless
                registration.
              </p>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={submitting}
                className="w-full"
              >
                {submitting ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    Sending link...
                  </>
                ) : (
                  <>
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    Send Magic Sign-In Link
                  </>
                )}
              </Button>
            </form>
          ) : (
            <form onSubmit={handlePasswordSignIn} className="space-y-3.5">
              <label className="block space-y-1 text-xs font-medium">
                <span>Email Address</span>
                <Input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>

              <label className="block space-y-1 text-xs font-medium">
                <span>Password</span>
                <PasswordInput
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={submitting}
                className="w-full"
              >
                {submitting ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    Signing in...
                  </>
                ) : (
                  "Sign In"
                )}
              </Button>
            </form>
          )}

          {backendMode === "convex" ? (
            <AuthCapabilitiesGate
              onGoogleClick={handleGoogleSignIn}
              googlePending={googlePending}
            />
          ) : null}
        </Card>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Want a password account?{" "}
            <Link
              href={
                nextPath !== "/"
                  ? `/sign-up?next=${encodeURIComponent(nextPath)}`
                  : "/sign-up"
              }
              className="font-semibold text-primary hover:underline"
            >
              Create an account
            </Link>
          </span>
          <Badge variant="outline">Better Auth</Badge>
        </div>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
          Loading sign-in...
        </div>
      }
    >
      <SignInForm />
    </React.Suspense>
  );
}
