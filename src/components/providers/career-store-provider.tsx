"use client";

import * as React from "react";
import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import {
  ConvexReactClient,
  useConvexAuth,
  useMutation,
  useQuery,
} from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { authClient } from "@/lib/auth-client";
import { INITIAL_CAREER_STATE } from "@/lib/seed-data";
import type {
  ApplicationRecord,
  ApplicationStage,
  CareerWorkspaceState,
  JobRecord,
  ResumeRecord,
} from "@/lib/types";
import { createId } from "@/lib/utils";

const LOCAL_ORGS_STORAGE_KEY = "career-finder-local-orgs-v2";
const LOCAL_WORKSPACE_PREFIX = "career-finder-workspace-v2:";

export type BackendMode = "convex" | "local";
export type WorkspaceRole = "owner" | "admin" | "member";

export interface WorkspaceSummary {
  id: string;
  name: string;
  slug: string;
  logo?: string | null;
}

export interface AuthUserSummary {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

interface CareerStoreContextValue {
  state: CareerWorkspaceState;
  activeResume: ResumeRecord | undefined;
  hydrated: boolean;
  backendMode: BackendMode;
  authLoading: boolean;
  user: AuthUserSummary | null;
  workspaces: WorkspaceSummary[];
  activeWorkspace: WorkspaceSummary | null;
  workspaceRole: WorkspaceRole;
  switchWorkspace: (organizationId: string) => Promise<void>;
  createWorkspace: (name: string, slug: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  setActiveResumeId: (id: string) => void;
  createResume: (
    partial?: Partial<Pick<ResumeRecord, "title" | "targetRole">>,
  ) => void;
  updateResume: (id: string, patch: Partial<ResumeRecord>) => void;
  duplicateResume: (id: string) => void;
  deleteResume: (id: string) => void;
  addSkillToActiveResume: (skill: string) => void;
  addJob: (
    job: Omit<JobRecord, "id" | "createdAt" | "postedLabel" | "isSaved">,
  ) => void;
  toggleSaveJob: (jobId: string) => void;
  deleteJob: (jobId: string) => void;
  trackApplication: (
    jobId: string,
    resumeId: string,
    stage?: ApplicationStage,
    notes?: string,
  ) => void;
  updateApplicationStage: (appId: string, stage: ApplicationStage) => void;
  updateApplicationNotes: (appId: string, notes: string) => void;
  updateApplicationResume: (appId: string, resumeId: string) => void;
  deleteApplication: (appId: string) => void;
  resetDemoData: () => void;
}

const CareerStoreContext = React.createContext<CareerStoreContextValue | null>(
  null,
);

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL?.trim() ?? "";
const convexSiteUrl = process.env.NEXT_PUBLIC_CONVEX_SITE_URL?.trim() ?? "";
const convexClient =
  convexUrl && convexSiteUrl ? new ConvexReactClient(convexUrl) : null;

const EMPTY_STATE: CareerWorkspaceState = {
  resumes: [],
  jobs: [],
  applications: [],
  activeResumeId: "",
};

const DEFAULT_LOCAL_ORG: WorkspaceSummary = {
  id: "local-personal",
  name: "Personal Workspace",
  slug: "personal",
};

const DEFAULT_LOCAL_ORGS: WorkspaceSummary[] = [DEFAULT_LOCAL_ORG];

const LOCAL_DEMO_USER: AuthUserSummary = {
  id: "local-user",
  name: "Jordan Rivera (Local)",
  email: "jordan.rivera@local.dev",
  image: null,
};

function readLocalOrgs(): {
  orgs: WorkspaceSummary[];
  activeOrgId: string;
} {
  if (typeof window === "undefined") {
    return { orgs: DEFAULT_LOCAL_ORGS, activeOrgId: DEFAULT_LOCAL_ORG.id };
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_ORGS_STORAGE_KEY);
    if (!raw) {
      return {
        orgs: DEFAULT_LOCAL_ORGS,
        activeOrgId: DEFAULT_LOCAL_ORG.id,
      };
    }
    const parsed = JSON.parse(raw) as {
      orgs?: WorkspaceSummary[];
      activeOrgId?: string;
    };
    const orgs =
      Array.isArray(parsed.orgs) && parsed.orgs.length > 0
        ? parsed.orgs
        : DEFAULT_LOCAL_ORGS;
    const firstOrgId = orgs[0]?.id ?? DEFAULT_LOCAL_ORG.id;
    const activeOrgId =
      parsed.activeOrgId && orgs.some((o) => o.id === parsed.activeOrgId)
        ? parsed.activeOrgId
        : firstOrgId;
    return { orgs, activeOrgId };
  } catch {
    return { orgs: DEFAULT_LOCAL_ORGS, activeOrgId: DEFAULT_LOCAL_ORG.id };
  }
}

function readLocalWorkspaceState(orgId: string): CareerWorkspaceState {
  if (typeof window === "undefined") return INITIAL_CAREER_STATE;
  try {
    const raw = window.localStorage.getItem(`${LOCAL_WORKSPACE_PREFIX}${orgId}`);
    if (!raw) return INITIAL_CAREER_STATE;
    const parsed = JSON.parse(raw) as Partial<CareerWorkspaceState>;
    if (
      !Array.isArray(parsed.resumes) ||
      !Array.isArray(parsed.jobs) ||
      !Array.isArray(parsed.applications)
    ) {
      return INITIAL_CAREER_STATE;
    }
    const activeResumeId =
      parsed.activeResumeId &&
      parsed.resumes.some((r) => r.id === parsed.activeResumeId)
        ? parsed.activeResumeId
        : (parsed.resumes[0]?.id ?? "");
    return {
      resumes: parsed.resumes,
      jobs: parsed.jobs,
      applications: parsed.applications,
      activeResumeId,
    };
  } catch {
    return INITIAL_CAREER_STATE;
  }
}

function LocalCareerStore({ children }: { children: React.ReactNode }) {
  const [orgs, setOrgs] = React.useState<WorkspaceSummary[]>(DEFAULT_LOCAL_ORGS);
  const [activeOrgId, setActiveOrgId] = React.useState<string>(
    DEFAULT_LOCAL_ORG.id,
  );
  const [state, setState] =
    React.useState<CareerWorkspaceState>(INITIAL_CAREER_STATE);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    const { orgs: loadedOrgs, activeOrgId: loadedOrgId } = readLocalOrgs();
    setOrgs(loadedOrgs);
    setActiveOrgId(loadedOrgId);
    setState(readLocalWorkspaceState(loadedOrgId));
    setHydrated(true);

    const onStorage = (event: StorageEvent) => {
      if (event.key === LOCAL_ORGS_STORAGE_KEY) {
        const next = readLocalOrgs();
        setOrgs(next.orgs);
        setActiveOrgId(next.activeOrgId);
        setState(readLocalWorkspaceState(next.activeOrgId));
      } else if (event.key === `${LOCAL_WORKSPACE_PREFIX}${loadedOrgId}`) {
        setState(readLocalWorkspaceState(loadedOrgId));
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const persistOrgs = React.useCallback(
    (nextOrgs: WorkspaceSummary[], nextActiveId: string) => {
      setOrgs(nextOrgs);
      setActiveOrgId(nextActiveId);
      setState(readLocalWorkspaceState(nextActiveId));
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          LOCAL_ORGS_STORAGE_KEY,
          JSON.stringify({ orgs: nextOrgs, activeOrgId: nextActiveId }),
        );
      }
    },
    [],
  );

  const commit = React.useCallback(
    (updater: (prev: CareerWorkspaceState) => CareerWorkspaceState) => {
      setState((prev) => {
        const next = updater(prev);
        if (typeof window !== "undefined") {
          window.localStorage.setItem(
            `${LOCAL_WORKSPACE_PREFIX}${activeOrgId}`,
            JSON.stringify(next),
          );
        }
        return next;
      });
    },
    [activeOrgId],
  );

  const switchWorkspace = React.useCallback(
    async (organizationId: string) => {
      persistOrgs(orgs, organizationId);
    },
    [orgs, persistOrgs],
  );

  const createWorkspace = React.useCallback(
    async (name: string, slug: string) => {
      const created: WorkspaceSummary = {
        id: createId("org"),
        name: name.trim(),
        slug: slug.trim(),
      };
      persistOrgs([...orgs, created], created.id);
    },
    [orgs, persistOrgs],
  );

  const signOutUser = React.useCallback(async () => {
    // Local Browser Mode has no remote session; reset to Personal Workspace
    persistOrgs(DEFAULT_LOCAL_ORGS, DEFAULT_LOCAL_ORG.id);
  }, [persistOrgs]);

  const setActiveResumeId = React.useCallback(
    (id: string) => {
      commit((prev) => ({ ...prev, activeResumeId: id }));
    },
    [commit],
  );

  const createResume = React.useCallback(
    (partial?: Partial<Pick<ResumeRecord, "title" | "targetRole">>) => {
      const created: ResumeRecord = {
        id: createId("res"),
        title: partial?.title?.trim() || "Untitled Tailored Resume",
        targetRole: partial?.targetRole?.trim() || "Product Engineer",
        template: "modern",
        fullName: "Jordan Rivera",
        headline: partial?.targetRole?.trim() || "Product Engineer",
        email: "jordan.rivera@example.com",
        phone: "+1 (415) 555-0194",
        location: "San Francisco, CA",
        website: "jordanrivera.dev",
        summary:
          "Impact-focused engineer combining strong technical fundamentals with clear product intuition.",
        skills: ["TypeScript", "React", "Next.js", "Tailwind CSS"],
        experience: [
          {
            id: createId("exp"),
            role: "Senior Software Engineer",
            company: "Northstar Cloud",
            period: "2023 – Present",
            location: "Remote",
            highlights: [
              "Shipped customer-facing features end-to-end with measurable latency and conversion gains.",
            ],
          },
        ],
        education: [
          {
            id: createId("edu"),
            degree: "B.S. in Computer Science",
            school: "University of Washington",
            period: "2015 – 2019",
          },
        ],
        updatedAt: Date.now(),
      };

      commit((prev) => ({
        ...prev,
        resumes: [created, ...prev.resumes],
        activeResumeId: created.id,
      }));
    },
    [commit],
  );

  const updateResume = React.useCallback(
    (id: string, patch: Partial<ResumeRecord>) => {
      commit((prev) => ({
        ...prev,
        resumes: prev.resumes.map((resume) =>
          resume.id === id
            ? { ...resume, ...patch, updatedAt: Date.now() }
            : resume,
        ),
      }));
    },
    [commit],
  );

  const duplicateResume = React.useCallback(
    (id: string) => {
      const source = state.resumes.find((r) => r.id === id);
      if (!source) return;
      const copy: ResumeRecord = {
        ...source,
        id: createId("res"),
        title: `${source.title} (Copy)`,
        experience: source.experience.map((e) => ({
          ...e,
          id: createId("exp"),
          highlights: [...e.highlights],
        })),
        education: source.education.map((ed) => ({
          ...ed,
          id: createId("edu"),
        })),
        skills: [...source.skills],
        updatedAt: Date.now(),
      };
      commit((prev) => ({
        ...prev,
        resumes: [copy, ...prev.resumes],
        activeResumeId: copy.id,
      }));
    },
    [commit, state.resumes],
  );

  const deleteResume = React.useCallback(
    (id: string) => {
      commit((prev) => {
        const remaining = prev.resumes.filter((r) => r.id !== id);
        const nextActive =
          prev.activeResumeId === id
            ? (remaining[0]?.id ?? "")
            : prev.activeResumeId;
        return {
          ...prev,
          resumes: remaining,
          activeResumeId: nextActive,
        };
      });
    },
    [commit],
  );

  const addSkillToActiveResume = React.useCallback(
    (skill: string) => {
      const cleaned = skill.trim();
      if (!cleaned) return;
      commit((prev) => ({
        ...prev,
        resumes: prev.resumes.map((resume) => {
          if (resume.id !== prev.activeResumeId) return resume;
          if (
            resume.skills.some((s) => s.toLowerCase() === cleaned.toLowerCase())
          ) {
            return resume;
          }
          return {
            ...resume,
            skills: [...resume.skills, cleaned],
            updatedAt: Date.now(),
          };
        }),
      }));
    },
    [commit],
  );

  const addJob = React.useCallback(
    (
      input: Omit<JobRecord, "id" | "createdAt" | "postedLabel" | "isSaved">,
    ) => {
      const created: JobRecord = {
        ...input,
        id: createId("job"),
        postedLabel: "Just now",
        isSaved: true,
        createdAt: Date.now(),
      };
      commit((prev) => ({
        ...prev,
        jobs: [created, ...prev.jobs],
      }));
    },
    [commit],
  );

  const toggleSaveJob = React.useCallback(
    (jobId: string) => {
      commit((prev) => ({
        ...prev,
        jobs: prev.jobs.map((job) =>
          job.id === jobId ? { ...job, isSaved: !job.isSaved } : job,
        ),
      }));
    },
    [commit],
  );

  const deleteJob = React.useCallback(
    (jobId: string) => {
      commit((prev) => ({
        ...prev,
        jobs: prev.jobs.filter((job) => job.id !== jobId),
        applications: prev.applications.filter((app) => app.jobId !== jobId),
      }));
    },
    [commit],
  );

  const trackApplication = React.useCallback(
    (
      jobId: string,
      resumeId: string,
      stage: ApplicationStage = "applied",
      notes = "",
    ) => {
      const existing = state.applications.find((a) => a.jobId === jobId);
      if (existing) {
        const updated: ApplicationRecord = {
          ...existing,
          resumeId: resumeId || existing.resumeId,
          stage,
          notes: notes || existing.notes,
          updatedAt: Date.now(),
        };
        commit((prev) => ({
          ...prev,
          applications: prev.applications.map((a) =>
            a.id === existing.id ? updated : a,
          ),
        }));
        return;
      }

      const created: ApplicationRecord = {
        id: createId("app"),
        jobId,
        resumeId,
        stage,
        notes,
        updatedAt: Date.now(),
      };
      commit((prev) => ({
        ...prev,
        jobs: prev.jobs.map((j) =>
          j.id === jobId ? { ...j, isSaved: true } : j,
        ),
        applications: [created, ...prev.applications],
      }));
    },
    [commit, state.applications],
  );

  const updateApplicationStage = React.useCallback(
    (appId: string, stage: ApplicationStage) => {
      commit((prev) => ({
        ...prev,
        applications: prev.applications.map((app) =>
          app.id === appId ? { ...app, stage, updatedAt: Date.now() } : app,
        ),
      }));
    },
    [commit],
  );

  const updateApplicationNotes = React.useCallback(
    (appId: string, notes: string) => {
      commit((prev) => ({
        ...prev,
        applications: prev.applications.map((app) =>
          app.id === appId ? { ...app, notes, updatedAt: Date.now() } : app,
        ),
      }));
    },
    [commit],
  );

  const updateApplicationResume = React.useCallback(
    (appId: string, resumeId: string) => {
      commit((prev) => ({
        ...prev,
        applications: prev.applications.map((app) =>
          app.id === appId ? { ...app, resumeId, updatedAt: Date.now() } : app,
        ),
      }));
    },
    [commit],
  );

  const deleteApplication = React.useCallback(
    (appId: string) => {
      commit((prev) => ({
        ...prev,
        applications: prev.applications.filter((app) => app.id !== appId),
      }));
    },
    [commit],
  );

  const resetDemoData = React.useCallback(() => {
    commit(() => INITIAL_CAREER_STATE);
  }, [commit]);

  const activeResume = React.useMemo(
    () =>
      state.resumes.find((r) => r.id === state.activeResumeId) ??
      state.resumes[0],
    [state.resumes, state.activeResumeId],
  );

  const activeWorkspace = React.useMemo(
    () => orgs.find((o) => o.id === activeOrgId) ?? orgs[0] ?? null,
    [orgs, activeOrgId],
  );

  return (
    <CareerStoreContext.Provider
      value={{
        state,
        activeResume,
        hydrated,
        backendMode: "local",
        authLoading: false,
        user: LOCAL_DEMO_USER,
        workspaces: orgs,
        activeWorkspace,
        workspaceRole: "owner",
        switchWorkspace,
        createWorkspace,
        signOutUser,
        setActiveResumeId,
        createResume,
        updateResume,
        duplicateResume,
        deleteResume,
        addSkillToActiveResume,
        addJob,
        toggleSaveJob,
        deleteJob,
        trackApplication,
        updateApplicationStage,
        updateApplicationNotes,
        updateApplicationResume,
        deleteApplication,
        resetDemoData,
      }}
    >
      {children}
    </CareerStoreContext.Provider>
  );
}

function UnauthenticatedConvexStore({
  children,
  authLoading,
}: {
  children: React.ReactNode;
  authLoading: boolean;
}) {
  const noopAsync = React.useCallback(async () => {}, []);
  const noop = React.useCallback(() => {}, []);

  return (
    <CareerStoreContext.Provider
      value={{
        state: EMPTY_STATE,
        activeResume: undefined,
        hydrated: false,
        backendMode: "convex",
        authLoading,
        user: null,
        workspaces: [],
        activeWorkspace: null,
        workspaceRole: "member",
        switchWorkspace: noopAsync,
        createWorkspace: noopAsync,
        signOutUser: noopAsync,
        setActiveResumeId: noop,
        createResume: noop,
        updateResume: noop,
        duplicateResume: noop,
        deleteResume: noop,
        addSkillToActiveResume: noop,
        addJob: noop,
        toggleSaveJob: noop,
        deleteJob: noop,
        trackApplication: noop,
        updateApplicationStage: noop,
        updateApplicationNotes: noop,
        updateApplicationResume: noop,
        deleteApplication: noop,
        resetDemoData: noop,
      }}
    >
      {children}
    </CareerStoreContext.Provider>
  );
}

function ConvexCareerStore({ children }: { children: React.ReactNode }) {
  const { data: sessionData, isPending: sessionPending } =
    authClient.useSession();
  const [signingOut, setSigningOut] = React.useState(false);

  const user: AuthUserSummary | null = React.useMemo(
    () =>
      sessionData?.user
        ? {
            id: sessionData.user.id,
            name: sessionData.user.name,
            email: sessionData.user.email,
            image: sessionData.user.image,
          }
        : null,
    [sessionData?.user],
  );

  React.useEffect(() => {
    if (!user && signingOut) {
      setSigningOut(false);
    }
  }, [user, signingOut]);

  if (sessionPending || !user || signingOut) {
    return (
      <UnauthenticatedConvexStore authLoading={sessionPending || signingOut}>
        {children}
      </UnauthenticatedConvexStore>
    );
  }

  return (
    <AuthenticatedConvexStore
      user={user}
      onBeginSignOut={() => setSigningOut(true)}
    >
      {children}
    </AuthenticatedConvexStore>
  );
}

function AuthenticatedConvexStore({
  children,
  user,
  onBeginSignOut,
}: {
  children: React.ReactNode;
  user: AuthUserSummary;
  onBeginSignOut: () => void;
}) {
  const { isAuthenticated: convexAuthenticated } = useConvexAuth();
  const sessionPending = false;
  const { data: activeOrgData, isPending: activeOrgPending } =
    authClient.useActiveOrganization();
  const {
    data: orgListData,
    isPending: orgListPending,
    refetch: refetchOrgs,
  } = authClient.useListOrganizations();

  const [provisioningOrg, setProvisioningOrg] = React.useState(false);
  const provisionedForUserRef = React.useRef<string | null>(null);
  const seededOrgsRef = React.useRef<Set<string>>(new Set());
  const [selectedResumeId, setSelectedResumeId] = React.useState<string>("");

  const workspaces: WorkspaceSummary[] = React.useMemo(
    () =>
      (orgListData ?? []).map((org) => ({
        id: org.id,
        name: org.name,
        slug: org.slug,
        logo: org.logo,
      })),
    [orgListData],
  );

  const activeWorkspace: WorkspaceSummary | null = activeOrgData
    ? {
        id: activeOrgData.id,
        name: activeOrgData.name,
        slug: activeOrgData.slug,
        logo: activeOrgData.logo,
      }
    : null;

  const activeOrgId = activeWorkspace?.id ?? "";

  const ensureSeededMutation = useMutation(api.workspace.ensureSeeded);
  const resetDemoMutation = useMutation(api.workspace.resetDemoData);
  const createResumeMutation = useMutation(api.resumes.create);
  const updateResumeMutation = useMutation(api.resumes.update);
  const duplicateResumeMutation = useMutation(api.resumes.duplicate);
  const removeResumeMutation = useMutation(api.resumes.remove);
  const addSkillMutation = useMutation(api.resumes.addSkill);
  const createJobMutation = useMutation(api.jobs.create);
  const toggleSaveJobMutation = useMutation(api.jobs.toggleSave);
  const removeJobMutation = useMutation(api.jobs.remove);
  const trackAppMutation = useMutation(api.applications.track);
  const updateAppStageMutation = useMutation(api.applications.updateStage);
  const updateAppNotesMutation = useMutation(api.applications.updateNotes);
  const updateAppResumeMutation = useMutation(api.applications.updateResume);
  const removeAppMutation = useMutation(api.applications.remove);

  // Auto-provision or activate a workspace after sign-in
  React.useEffect(() => {
    if (!user || sessionPending || orgListPending || activeOrgPending) return;
    if (activeOrgId) return;
    if (provisionedForUserRef.current === user.id) return;

    provisionedForUserRef.current = user.id;
    let cancelled = false;

    async function bootstrapWorkspace() {
      setProvisioningOrg(true);
      try {
        const firstWorkspace = workspaces[0];
        if (firstWorkspace) {
          await authClient.organization.setActive({
            organizationId: firstWorkspace.id,
          });
        } else {
          const slugBase =
            user?.name
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, "") || "personal";
          const uniqueSlug = `${slugBase}-${Math.random().toString(36).slice(2, 6)}`;
          const created = await authClient.organization.create({
            name: `${user?.name.split(" ")[0] || "Personal"}'s Workspace`,
            slug: uniqueSlug,
          });
          if (created.data?.id) {
            await authClient.organization.setActive({
              organizationId: created.data.id,
            });
          }
          await refetchOrgs();
        }
      } catch (err) {
        console.error("Failed to provision default workspace:", err);
      } finally {
        if (!cancelled) {
          setProvisioningOrg(false);
        }
      }
    }

    void bootstrapWorkspace();
    return () => {
      cancelled = true;
    };
  }, [
    user,
    sessionPending,
    orgListPending,
    activeOrgPending,
    activeOrgId,
    workspaces,
    refetchOrgs,
  ]);

  const workspaceData = useQuery(
    api.workspace.getWorkspaceData,
    convexAuthenticated && user && activeOrgId
      ? { organizationId: activeOrgId }
      : "skip",
  );

  // Idempotently seed newly created workspaces when empty
  React.useEffect(() => {
    if (!user || !activeOrgId || !workspaceData) return;
    if (
      workspaceData.resumes.length === 0 &&
      workspaceData.jobs.length === 0 &&
      !seededOrgsRef.current.has(activeOrgId)
    ) {
      seededOrgsRef.current.add(activeOrgId);
      void ensureSeededMutation({ organizationId: activeOrgId });
    }
  }, [user, activeOrgId, workspaceData, ensureSeededMutation]);

  const state: CareerWorkspaceState = React.useMemo(() => {
    if (!workspaceData) return EMPTY_STATE;

    const resumes: ResumeRecord[] = workspaceData.resumes.map((r) => ({
      id: r._id,
      title: r.title,
      targetRole: r.targetRole,
      template: r.template,
      fullName: r.fullName,
      headline: r.headline,
      email: r.email,
      phone: r.phone,
      location: r.location,
      website: r.website,
      summary: r.summary,
      skills: r.skills,
      experience: r.experience,
      education: r.education,
      updatedAt: r.updatedAt,
    }));

    const jobs: JobRecord[] = workspaceData.jobs.map((j) => ({
      id: j._id,
      title: j.title,
      company: j.company,
      location: j.location,
      workMode: j.workMode,
      salaryRange: j.salaryRange,
      experienceLevel: j.experienceLevel,
      skills: j.skills,
      description: j.description,
      applyUrl: j.applyUrl,
      postedLabel: j.postedLabel,
      isSaved: j.isSaved,
      createdAt: j.createdAt,
    }));

    const applications: ApplicationRecord[] = workspaceData.applications.map(
      (a) => ({
        id: a._id,
        jobId: a.jobId,
        resumeId: a.resumeId ?? resumes[0]?.id ?? "",
        stage: a.stage,
        notes: a.notes,
        updatedAt: a.updatedAt,
      }),
    );

    const activeResumeId =
      selectedResumeId && resumes.some((r) => r.id === selectedResumeId)
        ? selectedResumeId
        : (resumes[0]?.id ?? "");

    return {
      resumes,
      jobs,
      applications,
      activeResumeId,
    };
  }, [workspaceData, selectedResumeId]);

  const activeResume = React.useMemo(
    () =>
      state.resumes.find((r) => r.id === state.activeResumeId) ??
      state.resumes[0],
    [state.resumes, state.activeResumeId],
  );

  const switchWorkspace = React.useCallback(async (organizationId: string) => {
    setSelectedResumeId("");
    await authClient.organization.setActive({ organizationId });
  }, []);

  const createWorkspace = React.useCallback(
    async (name: string, slug: string) => {
      const created = await authClient.organization.create({
        name: name.trim(),
        slug: slug.trim(),
      });
      if (created.error) {
        throw new Error(created.error.message || "Could not create workspace");
      }
      if (created.data?.id) {
        setSelectedResumeId("");
        await authClient.organization.setActive({
          organizationId: created.data.id,
        });
      }
      await refetchOrgs();
    },
    [refetchOrgs],
  );

  const signOutUser = React.useCallback(async () => {
    provisionedForUserRef.current = null;
    onBeginSignOut();
    await authClient.signOut();
  }, [onBeginSignOut]);

  const createResume = React.useCallback(
    (partial?: Partial<Pick<ResumeRecord, "title" | "targetRole">>) => {
      if (!activeOrgId) return;
      void createResumeMutation({
        organizationId: activeOrgId,
        title: partial?.title,
        targetRole: partial?.targetRole,
      }).then((newId) => {
        if (newId) setSelectedResumeId(newId);
      });
    },
    [activeOrgId, createResumeMutation],
  );

  const updateResume = React.useCallback(
    (id: string, patch: Partial<ResumeRecord>) => {
      if (!activeOrgId) return;
      const {
        title,
        targetRole,
        template,
        fullName,
        headline,
        email,
        phone,
        location,
        website,
        summary,
        skills,
        experience,
        education,
      } = patch;
      void updateResumeMutation({
        organizationId: activeOrgId,
        resumeId: id as Id<"resumes">,
        patch: {
          ...(title !== undefined ? { title } : {}),
          ...(targetRole !== undefined ? { targetRole } : {}),
          ...(template !== undefined ? { template } : {}),
          ...(fullName !== undefined ? { fullName } : {}),
          ...(headline !== undefined ? { headline } : {}),
          ...(email !== undefined ? { email } : {}),
          ...(phone !== undefined ? { phone } : {}),
          ...(location !== undefined ? { location } : {}),
          ...(website !== undefined ? { website } : {}),
          ...(summary !== undefined ? { summary } : {}),
          ...(skills !== undefined ? { skills } : {}),
          ...(experience !== undefined ? { experience } : {}),
          ...(education !== undefined ? { education } : {}),
        },
      });
    },
    [activeOrgId, updateResumeMutation],
  );

  const duplicateResume = React.useCallback(
    (id: string) => {
      if (!activeOrgId) return;
      void duplicateResumeMutation({
        organizationId: activeOrgId,
        resumeId: id as Id<"resumes">,
      }).then((newId) => {
        if (newId) setSelectedResumeId(newId);
      });
    },
    [activeOrgId, duplicateResumeMutation],
  );

  const deleteResume = React.useCallback(
    (id: string) => {
      if (!activeOrgId) return;
      void removeResumeMutation({
        organizationId: activeOrgId,
        resumeId: id as Id<"resumes">,
      });
    },
    [activeOrgId, removeResumeMutation],
  );

  const addSkillToActiveResume = React.useCallback(
    (skill: string) => {
      if (!activeOrgId || !activeResume?.id) return;
      void addSkillMutation({
        organizationId: activeOrgId,
        resumeId: activeResume.id as Id<"resumes">,
        skill,
      });
    },
    [activeOrgId, activeResume?.id, addSkillMutation],
  );

  const addJob = React.useCallback(
    (
      job: Omit<JobRecord, "id" | "createdAt" | "postedLabel" | "isSaved">,
    ) => {
      if (!activeOrgId) return;
      void createJobMutation({
        organizationId: activeOrgId,
        ...job,
      });
    },
    [activeOrgId, createJobMutation],
  );

  const toggleSaveJob = React.useCallback(
    (jobId: string) => {
      if (!activeOrgId) return;
      void toggleSaveJobMutation({
        organizationId: activeOrgId,
        jobId: jobId as Id<"jobs">,
      });
    },
    [activeOrgId, toggleSaveJobMutation],
  );

  const deleteJob = React.useCallback(
    (jobId: string) => {
      if (!activeOrgId) return;
      void removeJobMutation({
        organizationId: activeOrgId,
        jobId: jobId as Id<"jobs">,
      });
    },
    [activeOrgId, removeJobMutation],
  );

  const trackApplication = React.useCallback(
    (
      jobId: string,
      resumeId: string,
      stage: ApplicationStage = "applied",
      notes = "",
    ) => {
      if (!activeOrgId) return;
      void trackAppMutation({
        organizationId: activeOrgId,
        jobId: jobId as Id<"jobs">,
        resumeId: resumeId ? (resumeId as Id<"resumes">) : undefined,
        stage,
        notes,
      });
    },
    [activeOrgId, trackAppMutation],
  );

  const updateApplicationStage = React.useCallback(
    (appId: string, stage: ApplicationStage) => {
      if (!activeOrgId) return;
      void updateAppStageMutation({
        organizationId: activeOrgId,
        applicationId: appId as Id<"applications">,
        stage,
      });
    },
    [activeOrgId, updateAppStageMutation],
  );

  const updateApplicationNotes = React.useCallback(
    (appId: string, notes: string) => {
      if (!activeOrgId) return;
      void updateAppNotesMutation({
        organizationId: activeOrgId,
        applicationId: appId as Id<"applications">,
        notes,
      });
    },
    [activeOrgId, updateAppNotesMutation],
  );

  const updateApplicationResume = React.useCallback(
    (appId: string, resumeId: string) => {
      if (!activeOrgId || !resumeId) return;
      void updateAppResumeMutation({
        organizationId: activeOrgId,
        applicationId: appId as Id<"applications">,
        resumeId: resumeId as Id<"resumes">,
      });
    },
    [activeOrgId, updateAppResumeMutation],
  );

  const deleteApplication = React.useCallback(
    (appId: string) => {
      if (!activeOrgId) return;
      void removeAppMutation({
        organizationId: activeOrgId,
        applicationId: appId as Id<"applications">,
      });
    },
    [activeOrgId, removeAppMutation],
  );

  const resetDemoData = React.useCallback(() => {
    if (!activeOrgId) return;
    void resetDemoMutation({ organizationId: activeOrgId });
  }, [activeOrgId, resetDemoMutation]);

  const authLoading =
    sessionPending ||
    (Boolean(user) && (orgListPending || activeOrgPending || provisioningOrg));

  return (
    <CareerStoreContext.Provider
      value={{
        state,
        activeResume,
        hydrated: Boolean(workspaceData),
        backendMode: "convex",
        authLoading,
        user,
        workspaces,
        activeWorkspace,
        workspaceRole: workspaceData?.role ?? "member",
        switchWorkspace,
        createWorkspace,
        signOutUser,
        setActiveResumeId: setSelectedResumeId,
        createResume,
        updateResume,
        duplicateResume,
        deleteResume,
        addSkillToActiveResume,
        addJob,
        toggleSaveJob,
        deleteJob,
        trackApplication,
        updateApplicationStage,
        updateApplicationNotes,
        updateApplicationResume,
        deleteApplication,
        resetDemoData,
      }}
    >
      {children}
    </CareerStoreContext.Provider>
  );
}

export function CareerStoreProvider({
  children,
  initialToken,
}: {
  children: React.ReactNode;
  initialToken?: string | null;
}) {
  if (convexClient) {
    return (
      <ConvexBetterAuthProvider
        client={convexClient}
        authClient={authClient}
        initialToken={initialToken}
      >
        <ConvexCareerStore>{children}</ConvexCareerStore>
      </ConvexBetterAuthProvider>
    );
  }
  return <LocalCareerStore>{children}</LocalCareerStore>;
}

export function useCareerStore(): CareerStoreContextValue {
  const ctx = React.useContext(CareerStoreContext);
  if (!ctx) {
    throw new Error("useCareerStore must be used within CareerStoreProvider");
  }
  return ctx;
}
