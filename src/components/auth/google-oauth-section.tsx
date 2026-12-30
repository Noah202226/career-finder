"use client";

import * as React from "react";
import { useQuery } from "convex/react";
import { Loader2, Sparkles } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { Button } from "@/components/ui/button";

export function GoogleOAuthSection({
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
