"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Compass, Loader2, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

function MagicLinkVerifyContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const callbackURL = searchParams.get("callbackURL") || "/";
  const [verifying, setVerifying] = React.useState(false);

  function handleVerify() {
    if (!token) return;
    setVerifying(true);
    const verifyUrl = `/api/auth/magic-link/verify?token=${encodeURIComponent(token)}&callbackURL=${encodeURIComponent(callbackURL)}&errorCallbackURL=${encodeURIComponent("/sign-in")}`;
    window.location.assign(verifyUrl);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <Card className="w-full max-w-md space-y-5 p-6 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Compass className="h-5 w-5" aria-hidden="true" />
        </div>

        {token ? (
          <>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">
                Complete Your Sign-In
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Click the button below to verify your magic link and open your
                Career Finder workspace.
              </p>
            </div>

            <Button
              variant="primary"
              size="lg"
              disabled={verifying}
              onClick={handleVerify}
              className="w-full"
            >
              {verifying ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  Verifying link...
                </>
              ) : (
                <>
                  Continue to Career Finder
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </Button>

            <p className="inline-flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Protected against automated email link scanners
            </p>
          </>
        ) : (
          <>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">
                Missing Sign-In Token
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                This magic link is incomplete or has already been used. Request
                a fresh sign-in link to continue.
              </p>
            </div>
            <Link href="/sign-in">
              <Button variant="primary" size="lg" className="w-full">
                Back to Sign In
              </Button>
            </Link>
          </>
        )}
      </Card>
    </div>
  );
}

export default function MagicLinkVerifyPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
          Loading verification...
        </div>
      }
    >
      <MagicLinkVerifyContent />
    </React.Suspense>
  );
}
