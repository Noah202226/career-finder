"use client";

import * as React from "react";
import {
  Building2,
  Check,
  Copy,
  Loader2,
  MailPlus,
  Shield,
  Trash2,
  Users,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useCareerStore } from "@/components/providers/career-store-provider";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AccountSecurityCard } from "@/components/auth/account-security-card";

interface OrgMemberRow {
  id: string;
  userId: string;
  role: string;
  user?: {
    name?: string | null;
    email?: string | null;
  };
}

interface OrgInvitationRow {
  id: string;
  email: string;
  role?: string | null;
  status: string;
}

export default function WorkspaceSettingsPage() {
  const { backendMode, activeWorkspace, workspaceRole, user } =
    useCareerStore();

  const isAdmin = workspaceRole === "owner" || workspaceRole === "admin";

  const [orgName, setOrgName] = React.useState(activeWorkspace?.name ?? "");
  const [orgSlug, setOrgSlug] = React.useState(activeWorkspace?.slug ?? "");
  const [savingOrg, setSavingOrg] = React.useState(false);
  const [orgMessage, setOrgMessage] = React.useState<string | null>(null);

  const [members, setMembers] = React.useState<OrgMemberRow[]>([]);
  const [invitations, setInvitations] = React.useState<OrgInvitationRow[]>([]);
  const [loadingDetails, setLoadingDetails] = React.useState(false);

  const [inviteEmail, setInviteEmail] = React.useState("");
  const [inviteRole, setInviteRole] = React.useState<"member" | "admin">(
    "member",
  );
  const [inviting, setInviting] = React.useState(false);
  const [inviteFeedback, setInviteFeedback] = React.useState<string | null>(
    null,
  );
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setOrgName(activeWorkspace?.name ?? "");
    setOrgSlug(activeWorkspace?.slug ?? "");
  }, [activeWorkspace?.id, activeWorkspace?.name, activeWorkspace?.slug]);

  const loadFullOrg = React.useCallback(async () => {
    if (backendMode !== "convex" || !activeWorkspace?.id) return;
    setLoadingDetails(true);
    try {
      const result = await authClient.organization.getFullOrganization({
        query: { organizationId: activeWorkspace.id },
      });
      if (result.data) {
        setMembers((result.data.members as OrgMemberRow[]) ?? []);
        setInvitations(
          ((result.data.invitations as OrgInvitationRow[]) ?? []).filter(
            (inv) => inv.status === "pending",
          ),
        );
      }
    } catch (err) {
      console.error("Failed to load workspace details:", err);
    } finally {
      setLoadingDetails(false);
    }
  }, [backendMode, activeWorkspace?.id]);

  React.useEffect(() => {
    void loadFullOrg();
  }, [loadFullOrg]);

  async function handleUpdateWorkspace(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWorkspace || !isAdmin) return;
    setError(null);
    setOrgMessage(null);
    setSavingOrg(true);
    try {
      const result = await authClient.organization.update({
        organizationId: activeWorkspace.id,
        data: {
          name: orgName.trim(),
          slug: orgSlug.trim(),
        },
      });
      if (result.error) {
        setError(result.error.message || "Could not update workspace.");
        return;
      }
      setOrgMessage("Workspace settings saved.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update workspace.",
      );
    } finally {
      setSavingOrg(false);
    }
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWorkspace || !isAdmin) return;
    setError(null);
    setInviteFeedback(null);
    setInviting(true);
    try {
      const result = await authClient.organization.inviteMember({
        organizationId: activeWorkspace.id,
        email: inviteEmail.trim(),
        role: inviteRole,
      });
      if (result.error) {
        setError(result.error.message || "Could not send invitation.");
        return;
      }
      setInviteEmail("");
      setInviteFeedback(
        "Invitation created. Copy the invite link below or check Resend / Convex logs.",
      );
      await loadFullOrg();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not send invitation.",
      );
    } finally {
      setInviting(false);
    }
  }

  async function handleRoleChange(memberId: string, role: "admin" | "member") {
    if (!activeWorkspace || !isAdmin) return;
    setError(null);
    const result = await authClient.organization.updateMemberRole({
      organizationId: activeWorkspace.id,
      memberId,
      role,
    });
    if (result.error) {
      setError(result.error.message || "Could not update member role.");
      return;
    }
    await loadFullOrg();
  }

  async function handleRemoveMember(memberIdOrEmail: string) {
    if (!activeWorkspace || !isAdmin) return;
    setError(null);
    const result = await authClient.organization.removeMember({
      organizationId: activeWorkspace.id,
      memberIdOrEmail,
    });
    if (result.error) {
      setError(result.error.message || "Could not remove member.");
      return;
    }
    await loadFullOrg();
  }

  async function handleCancelInvitation(invitationId: string) {
    if (!isAdmin) return;
    setError(null);
    const result = await authClient.organization.cancelInvitation({
      invitationId,
    });
    if (result.error) {
      setError(result.error.message || "Could not revoke invitation.");
      return;
    }
    await loadFullOrg();
  }

  function handleCopyInviteLink(invitationId: string) {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/accept-invite/${invitationId}`;
    void navigator.clipboard.writeText(url);
    setCopiedId(invitationId);
    window.setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight">
              Workspace Settings
            </h1>
            <Badge variant="accent" className="capitalize">
              <Shield className="mr-1 h-3 w-3" aria-hidden="true" />
              {workspaceRole}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage tenant workspace profile, team members, and role-based access
            controls.
          </p>
        </div>
      </div>

      {backendMode === "local" ? (
        <Card className="p-6">
          <p className="text-sm font-semibold">Local Browser Mode Active</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            You can create and switch local workspaces from the sidebar. Add{" "}
            <code>NEXT_PUBLIC_CONVEX_URL</code> and{" "}
            <code>NEXT_PUBLIC_CONVEX_SITE_URL</code> to enable multi-user cloud
            workspaces, Better Auth invitations, and RBAC enforcement.
          </p>
        </Card>
      ) : (
        <>
          {error ? (
            <div
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
            >
              {error}
            </div>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Workspace Profile */}
            <Card className="space-y-4 p-5">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
                <h2 className="text-base font-semibold">Workspace Profile</h2>
              </div>

              <form onSubmit={handleUpdateWorkspace} className="space-y-3.5">
                <label className="block space-y-1 text-xs font-medium">
                  <span>Workspace Name</span>
                  <Input
                    required
                    disabled={!isAdmin}
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                  />
                </label>

                <label className="block space-y-1 text-xs font-medium">
                  <span>Workspace Slug</span>
                  <Input
                    required
                    disabled={!isAdmin}
                    value={orgSlug}
                    onChange={(e) => setOrgSlug(e.target.value)}
                  />
                </label>

                {orgMessage ? (
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {orgMessage}
                  </p>
                ) : null}

                {isAdmin ? (
                  <Button type="submit" variant="primary" disabled={savingOrg}>
                    {savingOrg ? (
                      <>
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                        Saving...
                      </>
                    ) : (
                      "Save Workspace"
                    )}
                  </Button>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Only workspace owners and admins can edit workspace settings.
                  </p>
                )}
              </form>
            </Card>

            {/* Invite Member */}
            <Card className="space-y-4 p-5">
              <div className="flex items-center gap-2">
                <MailPlus className="h-4 w-4 text-primary" aria-hidden="true" />
                <h2 className="text-base font-semibold">Invite Teammates</h2>
              </div>

              <form onSubmit={handleInvite} className="space-y-3.5">
                <label className="block space-y-1 text-xs font-medium">
                  <span>Teammate Email</span>
                  <Input
                    type="email"
                    required
                    disabled={!isAdmin}
                    placeholder="teammate@company.com"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                  />
                </label>

                <label className="block space-y-1 text-xs font-medium">
                  <span>Role</span>
                  <select
                    disabled={!isAdmin}
                    value={inviteRole}
                    onChange={(e) =>
                      setInviteRole(e.target.value as "member" | "admin")
                    }
                    className="flex h-9 w-full rounded-lg border border-border bg-card px-2.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                  >
                    <option value="member">
                      Member (view & edit resumes, jobs, apps)
                    </option>
                    <option value="admin">
                      Admin (manage members & workspace settings)
                    </option>
                  </select>
                </label>

                {inviteFeedback ? (
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {inviteFeedback}
                  </p>
                ) : null}

                <Button
                  type="submit"
                  variant="primary"
                  disabled={!isAdmin || inviting}
                >
                  {inviting ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      Sending invite...
                    </>
                  ) : (
                    "Send Invitation"
                  )}
                </Button>
              </form>
            </Card>
          </div>

          {/* Account Password Security */}
          <AccountSecurityCard />

          {/* Members List */}
          <Card className="space-y-4 p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" aria-hidden="true" />
                <h2 className="text-base font-semibold">
                  Workspace Members ({members.length})
                </h2>
              </div>
              {loadingDetails ? (
                <Loader2
                  className="h-4 w-4 animate-spin text-muted-foreground"
                  aria-hidden="true"
                />
              ) : null}
            </div>

            <div className="space-y-2.5">
              {members.map((member) => {
                const isSelf = member.userId === user?.id;
                const isOwner = member.role === "owner";
                return (
                  <div
                    key={member.id}
                    className="flex flex-col justify-between gap-3 rounded-lg border border-border px-3.5 py-2.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {member.user?.name || "Member"}{" "}
                        {isSelf ? (
                          <span className="text-xs text-muted-foreground">
                            (You)
                          </span>
                        ) : null}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {member.user?.email}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {isAdmin && !isOwner && !isSelf ? (
                        <select
                          aria-label={`Role for ${member.user?.email}`}
                          value={member.role === "admin" ? "admin" : "member"}
                          onChange={(e) =>
                            handleRoleChange(
                              member.id,
                              e.target.value as "admin" | "member",
                            )
                          }
                          className="h-8 rounded-md border border-border bg-card px-2 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <option value="member">Member</option>
                          <option value="admin">Admin</option>
                        </select>
                      ) : (
                        <Badge
                          variant={isOwner ? "accent" : "outline"}
                          className="capitalize"
                        >
                          {member.role}
                        </Badge>
                      )}

                      {isAdmin && !isOwner && !isSelf ? (
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Remove ${member.user?.email}`}
                          onClick={() => handleRemoveMember(member.id)}
                        >
                          <Trash2
                            className="h-4 w-4 text-muted-foreground hover:text-destructive"
                            aria-hidden="true"
                          />
                        </Button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Pending Invitations */}
          {invitations.length > 0 ? (
            <Card className="space-y-4 p-5">
              <h2 className="text-base font-semibold">
                Pending Invitations ({invitations.length})
              </h2>
              <div className="space-y-2.5">
                {invitations.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex flex-col justify-between gap-3 rounded-lg border border-border px-3.5 py-2.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {inv.email}
                      </p>
                      <p className="text-xs capitalize text-muted-foreground">
                        Role: {inv.role || "member"} • Status: {inv.status}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleCopyInviteLink(inv.id)}
                      >
                        {copiedId === inv.id ? (
                          <>
                            <Check
                              className="h-3.5 w-3.5 text-emerald-500"
                              aria-hidden="true"
                            />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            Copy Invite Link
                          </>
                        )}
                      </Button>
                      {isAdmin ? (
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Revoke invite for ${inv.email}`}
                          onClick={() => handleCancelInvitation(inv.id)}
                        >
                          <Trash2
                            className="h-4 w-4 text-muted-foreground hover:text-destructive"
                            aria-hidden="true"
                          />
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}
