"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Briefcase,
  Building2,
  Check,
  Compass,
  FileText,
  HardDrive,
  Kanban,
  LayoutDashboard,
  Loader2,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  Settings,
  Sun,
  Wifi,
} from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";
import { useCareerStore } from "@/components/providers/career-store-provider";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  DialogContent,
  DialogRoot,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PasswordSetupBanner } from "@/components/auth/password-setup-banner";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/jobs", label: "Job Finder", icon: Briefcase },
  { href: "/resumes", label: "Resume Builder", icon: FileText },
  { href: "/tracker", label: "App Tracker", icon: Kanban },
  { href: "/settings/workspace", label: "Workspace", icon: Settings },
] as const;

const PUBLIC_AUTH_ROUTES = [
  "/sign-in",
  "/sign-up",
  "/accept-invite",
  "/magic-link/verify",
];

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const {
    state,
    activeResume,
    backendMode,
    authLoading,
    user,
    workspaces,
    activeWorkspace,
    workspaceRole,
    switchWorkspace,
    createWorkspace,
    signOutUser,
    setActiveResumeId,
    resetDemoData,
  } = useCareerStore();

  const [collapsed, setCollapsed] = React.useState(false);
  const [confirmReset, setConfirmReset] = React.useState(false);
  const [createOrgOpen, setCreateOrgOpen] = React.useState(false);
  const [newOrgName, setNewOrgName] = React.useState("");
  const [creatingOrg, setCreatingOrg] = React.useState(false);
  const [createOrgError, setCreateOrgError] = React.useState<string | null>(
    null,
  );

  const isAuthRoute = PUBLIC_AUTH_ROUTES.some((route) =>
    pathname.startsWith(route),
  );

  React.useEffect(() => {
    if (isAuthRoute || backendMode !== "convex") return;
    if (!authLoading && !user) {
      router.replace("/sign-in");
    }
  }, [isAuthRoute, backendMode, authLoading, user, router]);

  React.useEffect(() => {
    if (!confirmReset) return;
    const timer = window.setTimeout(() => setConfirmReset(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmReset]);

  if (isAuthRoute) {
    return <>{children}</>;
  }

  if (backendMode === "convex" && (authLoading || !user)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          <span>Loading your workspace...</span>
        </div>
      </div>
    );
  }

  function handleResetClick() {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    resetDemoData();
    setConfirmReset(false);
  }

  async function handleCreateOrgSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = newOrgName.trim();
    if (!cleaned) return;
    setCreateOrgError(null);
    setCreatingOrg(true);
    try {
      const slugBase =
        cleaned
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || "workspace";
      const slug = `${slugBase}-${Math.random().toString(36).slice(2, 6)}`;
      await createWorkspace(cleaned, slug);
      setNewOrgName("");
      setCreateOrgOpen(false);
    } catch (err) {
      setCreateOrgError(
        err instanceof Error ? err.message : "Could not create workspace.",
      );
    } finally {
      setCreatingOrg(false);
    }
  }

  async function handleSignOut() {
    await signOutUser();
    if (backendMode === "convex") {
      router.replace("/sign-in");
    }
  }

  const canAdminWorkspace =
    workspaceRole === "owner" || workspaceRole === "admin";
  const initials = (user?.name || "U")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3.5 focus:py-2 focus:text-xs focus:font-semibold focus:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-ring"
      >
        Skip to main content
      </a>

      {/* Collapsible Sidebar */}
      <aside
        aria-label="Workspace sidebar"
        className={cn(
          "no-print sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border bg-card transition-[width] duration-200 motion-reduce:transition-none md:flex",
          collapsed ? "w-[72px]" : "w-[264px]",
        )}
      >
        <div className="flex h-15 items-center justify-between border-b border-border px-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 overflow-hidden rounded-md font-semibold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Compass className="h-4 w-4" aria-hidden="true" />
            </span>
            {!collapsed ? (
              <span className="truncate text-sm font-semibold">
                Career Finder
              </span>
            ) : null}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Multi-Tenant Workspace Switcher */}
        {!collapsed ? (
          <div className="border-b border-border p-3">
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="sidebar-workspace-select"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground"
              >
                <Building2 className="h-3 w-3" aria-hidden="true" />
                Active Workspace
              </label>

              <DialogRoot open={createOrgOpen} onOpenChange={setCreateOrgOpen}>
                <DialogTrigger
                  render={
                    <button
                      type="button"
                      className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-medium text-primary hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                      New
                    </button>
                  }
                />
                <DialogContent
                  title="Create Workspace"
                  description="Spin up an isolated multi-tenant workspace for a team, client, or job search track."
                >
                  <form
                    onSubmit={handleCreateOrgSubmit}
                    className="space-y-3.5"
                  >
                    <label className="block space-y-1 text-xs font-medium">
                      <span>Workspace Name</span>
                      <Input
                        required
                        placeholder="e.g. Acme Recruiting, Q2 Staff Search"
                        value={newOrgName}
                        onChange={(e) => setNewOrgName(e.target.value)}
                      />
                    </label>
                    {createOrgError ? (
                      <p role="alert" className="text-xs text-destructive">
                        {createOrgError}
                      </p>
                    ) : null}
                    <div className="flex justify-end gap-2 pt-1">
                      <Button
                        variant="outline"
                        onClick={() => setCreateOrgOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        variant="primary"
                        disabled={creatingOrg}
                      >
                        {creatingOrg ? "Creating..." : "Create Workspace"}
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </DialogRoot>
            </div>

            <select
              id="sidebar-workspace-select"
              value={activeWorkspace?.id ?? ""}
              onChange={(e) => void switchWorkspace(e.target.value)}
              className="h-8 w-full rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors duration-150 hover:border-muted-foreground/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <nav aria-label="Primary navigation" className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            const count =
              item.href === "/jobs"
                ? state.jobs.length
                : item.href === "/resumes"
                  ? state.resumes.length
                  : item.href === "/tracker"
                    ? state.applications.length
                    : null;

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "relative flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                  collapsed && "justify-center px-0",
                )}
              >
                {isActive && !collapsed ? (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-primary"
                  />
                ) : null}
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!collapsed ? <span>{item.label}</span> : null}
                </span>
                {!collapsed && count !== null ? (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums",
                      isActive
                        ? "bg-primary/15 text-accent-foreground"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {count}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2.5 border-t border-border p-3">
          {!collapsed ? (
            <div className="rounded-lg border border-border bg-muted/40 p-2.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
                <span>Sync Engine</span>
                <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                  {backendMode === "convex" ? (
                    <>
                      <Wifi
                        className="h-3 w-3 text-emerald-500"
                        aria-hidden="true"
                      />
                      Convex Cloud
                    </>
                  ) : (
                    <>
                      <HardDrive
                        className="h-3 w-3 text-amber-500"
                        aria-hidden="true"
                      />
                      Local Mode
                    </>
                  )}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                {backendMode === "convex"
                  ? "Multi-tenant Better Auth + Convex realtime sync."
                  : "Persisted in browser storage. Add NEXT_PUBLIC_CONVEX_URL to sync."}
              </p>
            </div>
          ) : null}

          <div
            className={cn(
              "flex items-center gap-2",
              collapsed ? "flex-col" : "justify-between",
            )}
          >
            <Button
              variant="outline"
              size={collapsed ? "icon" : "sm"}
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
              }
              title={
                theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
              }
              className={collapsed ? "" : "flex-1"}
            >
              {theme === "dark" ? (
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {!collapsed ? (
                <span>{theme === "dark" ? "Light UI" : "Dark UI"}</span>
              ) : null}
            </Button>
            {canAdminWorkspace ? (
              <Button
                variant={confirmReset ? "destructive" : "ghost"}
                size={confirmReset && !collapsed ? "sm" : "icon"}
                onClick={handleResetClick}
                aria-label={
                  confirmReset
                    ? "Confirm reset demo workspace data"
                    : "Reset demo workspace data"
                }
                title={
                  confirmReset
                    ? "Click again to confirm reset"
                    : "Reset demo workspace data"
                }
              >
                {confirmReset ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    {!collapsed ? <span>Reset?</span> : null}
                  </>
                ) : (
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </Button>
            ) : null}
          </div>

          {/* User Account Footer */}
          {user ? (
            <div
              className={cn(
                "flex items-center gap-2 border-t border-border pt-2.5",
                collapsed ? "flex-col justify-center" : "justify-between",
              )}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                  {initials}
                </span>
                {!collapsed ? (
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">
                      {user.name}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                ) : null}
              </div>
              {backendMode === "convex" ? (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => void handleSignOut()}
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="no-print sticky top-0 z-30 flex h-15 items-center justify-between gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-md md:px-6">
          <div className="flex items-center gap-2 md:hidden">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Compass className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold tracking-tight">
              Career Finder
            </span>
          </div>

          <div className="hidden items-center gap-2.5 md:flex">
            <label
              htmlFor="desktop-active-resume"
              className="text-xs font-medium text-muted-foreground"
            >
              Match Scoring Resume
            </label>
            <select
              id="desktop-active-resume"
              value={activeResume?.id ?? ""}
              onChange={(e) => setActiveResumeId(e.target.value)}
              className="h-8 max-w-[280px] rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors duration-150 hover:border-muted-foreground/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {state.resumes.map((resume) => (
                <option key={resume.id} value={resume.id}>
                  {resume.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            {activeWorkspace ? (
              <Badge variant="outline" className="hidden lg:inline-flex">
                <Building2 className="mr-1 h-3 w-3" aria-hidden="true" />
                {activeWorkspace.name}
              </Badge>
            ) : null}
            <Badge
              variant={backendMode === "convex" ? "success" : "warning"}
              className="hidden sm:inline-flex"
            >
              {backendMode === "convex"
                ? "Convex Realtime"
                : "Local Browser Mode"}
            </Badge>
            <Button
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
              }
              className="md:hidden"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
          </div>
        </header>

        {/* Mobile Nav & Workspace/Resume Bar */}
        <div className="no-print border-b border-border bg-card md:hidden">
          <nav
            aria-label="Mobile navigation"
            className="flex items-center gap-1 overflow-x-auto px-3 py-2"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isActive
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="grid grid-cols-2 gap-2 border-t border-border/70 px-3 py-2">
            <select
              aria-label="Active workspace"
              value={activeWorkspace?.id ?? ""}
              onChange={(e) => void switchWorkspace(e.target.value)}
              className="h-8 min-w-0 rounded-md border border-border bg-background px-2 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Active resume"
              value={activeResume?.id ?? ""}
              onChange={(e) => setActiveResumeId(e.target.value)}
              className="h-8 min-w-0 rounded-md border border-border bg-background px-2 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {state.resumes.map((resume) => (
                <option key={resume.id} value={resume.id}>
                  {resume.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <main
          id="main-content"
          className="mx-auto w-full max-w-[1440px] flex-1 p-4 md:p-6"
        >
          {backendMode === "convex" && user ? <PasswordSetupBanner /> : null}
          {children}
        </main>
      </div>
    </div>
  );
}
