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

function GoogleSignUpGate({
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

function SignUpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";
  const { backendMode, user } = useCareerStore();

  const [mode, setMode] = React.useState<"magic" | "password">("magic");
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [googlePending, setGooglePending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [magicSent, setMagicSent] = React.useState(false);

  React.useEffect(() => {
    if (backendMode === "local" || user) {
      router.replace(nextPath);
    }
  }, [backendMode, user, nextPath, router]);

  async function handleQuickMagicSignUp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMagicSent(false);
    setSubmitting(true);
    try {
      const result = await authClient.signIn.magicLink({
        email: email.trim(),
        name: name.trim() || undefined,
        callbackURL: nextPath,
      });
      if (result.error) {
        setError(
          result.error.message || "Could not send registration email link.",
        );
        return;
      }
      setMagicSent(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not send registration email link.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePasswordSignUp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      if (result.error) {
        setError(result.error.message || "Could not create account.");
        return;
      }
      router.replace(nextPath);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create account.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleSignUp() {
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
            Create your Career Finder workspace
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Get a personal workspace instantly, and invite teammates or coaches
            anytime.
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
              Quick Email Link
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
              <p className="font-semibold">Verification link sent</p>
              <p className="mt-1 leading-relaxed">
                Check <strong>{email}</strong> and click the link to finish
                creating your account and personal workspace.
              </p>
            </div>
          ) : null}

          {mode === "magic" ? (
            <form onSubmit={handleQuickMagicSignUp} className="space-y-3.5">
              <label className="block space-y-1 text-xs font-medium">
                <span>Full Name</span>
                <Input
                  required
                  autoComplete="name"
                  placeholder="Jordan Rivera"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>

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
                    Sending registration link...
                  </>
                ) : (
                  <>
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    Continue with Email Link
                  </>
                )}
              </Button>
            </form>
          ) : (
            <form onSubmit={handlePasswordSignUp} className="space-y-3.5">
              <label className="block space-y-1 text-xs font-medium">
                <span>Full Name</span>
                <Input
                  required
                  autoComplete="name"
                  placeholder="Jordan Rivera"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>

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
                <span>Password (min 8 characters)</span>
                <PasswordInput
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="Create a strong password"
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
                    Creating workspace...
                  </>
                ) : (
                  "Create Account"
                )}
              </Button>
            </form>
          )}

          {backendMode === "convex" ? (
            <GoogleSignUpGate
              onGoogleClick={handleGoogleSignUp}
              googlePending={googlePending}
            />
          ) : null}
        </Card>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Already have an account?{" "}
            <Link
              href={
                nextPath !== "/"
                  ? `/sign-in?next=${encodeURIComponent(nextPath)}`
                  : "/sign-in"
              }
              className="font-semibold text-primary hover:underline"
            >
              Sign in
            </Link>
          </span>
          <Badge variant="outline">Multi-Tenant SaaS</Badge>
        </div>
      </div>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
          Loading sign-up...
        </div>
      }
    >
      <SignUpForm />
    </React.Suspense>
  );
}
