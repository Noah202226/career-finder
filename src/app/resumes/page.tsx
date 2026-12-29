"use client";

import * as React from "react";
import {
  CheckCircle2,
  Copy,
  FilePlus2,
  Plus,
  Printer,
  Trash2,
  X,
} from "lucide-react";
import { useCareerStore } from "@/components/providers/career-store-provider";
import type { ResumeExperience, ResumeTemplate } from "@/lib/types";
import { createId, formatRelativeDate } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  TabsList,
  TabsPanel,
  TabsRoot,
  TabsTrigger,
} from "@/components/ui/tabs";

export default function ResumesPage() {
  const {
    state,
    activeResume,
    setActiveResumeId,
    createResume,
    updateResume,
    duplicateResume,
    deleteResume,
  } = useCareerStore();

  const [newSkill, setNewSkill] = React.useState("");

  if (!activeResume) {
    return (
      <Card className="p-10 text-center">
        <p className="text-sm font-medium">No resumes yet</p>
        <Button className="mt-4" onClick={() => createResume()}>
          <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          Create First Resume
        </Button>
      </Card>
    );
  }

  // ATS completeness score based on essential sections
  const checks = [
    Boolean(activeResume.fullName.trim() && activeResume.email.trim()),
    activeResume.summary.trim().length >= 40,
    activeResume.experience.length > 0,
    activeResume.skills.length >= 4,
    activeResume.education.length > 0,
  ];
  const completeness = Math.round(
    (checks.filter(Boolean).length / checks.length) * 100,
  );

  function handleAddSkill(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = newSkill.trim();
    if (!cleaned || !activeResume) return;
    if (
      activeResume.skills.some((s) => s.toLowerCase() === cleaned.toLowerCase())
    ) {
      setNewSkill("");
      return;
    }
    updateResume(activeResume.id, {
      skills: [...activeResume.skills, cleaned],
    });
    setNewSkill("");
  }

  function handleRemoveSkill(skill: string) {
    if (!activeResume) return;
    updateResume(activeResume.id, {
      skills: activeResume.skills.filter((s) => s !== skill),
    });
  }

  function handleAddExperience() {
    if (!activeResume) return;
    const item: ResumeExperience = {
      id: createId("exp"),
      role: "Software Engineer",
      company: "Company Name",
      period: "2024 – Present",
      location: "Remote",
      highlights: ["Delivered measurable product impact on core workflows."],
    };
    updateResume(activeResume.id, {
      experience: [item, ...activeResume.experience],
    });
  }

  function handleUpdateExperience(
    expId: string,
    patch: Partial<ResumeExperience>,
  ) {
    if (!activeResume) return;
    updateResume(activeResume.id, {
      experience: activeResume.experience.map((exp) =>
        exp.id === expId ? { ...exp, ...patch } : exp,
      ),
    });
  }

  function handleDeleteExperience(expId: string) {
    if (!activeResume) return;
    updateResume(activeResume.id, {
      experience: activeResume.experience.filter((exp) => exp.id !== expId),
    });
  }

  const templateAccent =
    activeResume.template === "modern"
      ? "border-t-4 border-t-sky-700"
      : activeResume.template === "executive"
        ? "border-t-4 border-t-slate-900"
        : "border-t border-t-slate-200";

  return (
    <div className="space-y-5">
      {/* Header & Resume Switcher */}
      <div className="no-print flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight">
              Resume Builder
            </h1>
            <Badge
              variant={completeness >= 80 ? "success" : "warning"}
              className="tabular-nums"
            >
              <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" />
              {completeness}% ATS ready
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Split editor with live preview • Saved{" "}
            {formatRelativeDate(activeResume.updatedAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select resume"
            value={activeResume.id}
            onChange={(e) => setActiveResumeId(e.target.value)}
            className="h-9 max-w-[260px] rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors duration-150 hover:border-muted-foreground/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {state.resumes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>

          <Button
            variant="outline"
            size="md"
            onClick={() =>
              createResume({
                title: `Tailored Resume ${state.resumes.length + 1}`,
                targetRole: "Senior Product Engineer",
              })
            }
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            New
          </Button>
          <Button
            variant="outline"
            size="md"
            onClick={() => duplicateResume(activeResume.id)}
          >
            <Copy className="h-4 w-4" aria-hidden="true" />
            Duplicate
          </Button>
          {state.resumes.length > 1 ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => deleteResume(activeResume.id)}
              aria-label="Delete current resume"
              title="Delete resume"
            >
              <Trash2
                className="h-4 w-4 text-muted-foreground hover:text-destructive"
                aria-hidden="true"
              />
            </Button>
          ) : null}
          <Button variant="primary" size="md" onClick={() => window.print()}>
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print / PDF
          </Button>
        </div>
      </div>

      {/* Split Editor + Live Preview */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left Editor Pane */}
        <Card className="no-print p-5 xl:col-span-5">
          <TabsRoot defaultValue="profile" className="space-y-4">
            <TabsList className="w-full justify-start overflow-x-auto">
              <TabsTrigger value="profile">Profile</TabsTrigger>
              <TabsTrigger value="experience">
                Experience ({activeResume.experience.length})
              </TabsTrigger>
              <TabsTrigger value="skills">
                Skills ({activeResume.skills.length})
              </TabsTrigger>
              <TabsTrigger value="template">Template</TabsTrigger>
            </TabsList>

            <TabsPanel value="profile" className="space-y-3.5">
              <label className="block space-y-1 text-xs font-medium">
                <span>Resume Workspace Title</span>
                <Input
                  value={activeResume.title}
                  onChange={(e) =>
                    updateResume(activeResume.id, { title: e.target.value })
                  }
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1 text-xs font-medium">
                  <span>Full Name</span>
                  <Input
                    value={activeResume.fullName}
                    onChange={(e) =>
                      updateResume(activeResume.id, {
                        fullName: e.target.value,
                      })
                    }
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium">
                  <span>Target Role</span>
                  <Input
                    value={activeResume.targetRole}
                    onChange={(e) =>
                      updateResume(activeResume.id, {
                        targetRole: e.target.value,
                      })
                    }
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs font-medium">
                <span>Headline</span>
                <Input
                  value={activeResume.headline}
                  onChange={(e) =>
                    updateResume(activeResume.id, { headline: e.target.value })
                  }
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1 text-xs font-medium">
                  <span>Email</span>
                  <Input
                    type="email"
                    value={activeResume.email}
                    onChange={(e) =>
                      updateResume(activeResume.id, { email: e.target.value })
                    }
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium">
                  <span>Phone</span>
                  <Input
                    type="tel"
                    value={activeResume.phone}
                    onChange={(e) =>
                      updateResume(activeResume.id, { phone: e.target.value })
                    }
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1 text-xs font-medium">
                  <span>Location</span>
                  <Input
                    value={activeResume.location}
                    onChange={(e) =>
                      updateResume(activeResume.id, {
                        location: e.target.value,
                      })
                    }
                  />
                </label>
                <label className="block space-y-1 text-xs font-medium">
                  <span>Portfolio / Website</span>
                  <Input
                    value={activeResume.website}
                    onChange={(e) =>
                      updateResume(activeResume.id, { website: e.target.value })
                    }
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs font-medium">
                <span>Professional Summary</span>
                <Textarea
                  rows={4}
                  value={activeResume.summary}
                  onChange={(e) =>
                    updateResume(activeResume.id, { summary: e.target.value })
                  }
                />
              </label>
            </TabsPanel>

            <TabsPanel value="experience" className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">
                  One impact bullet per line in Highlights.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleAddExperience}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Role
                </Button>
              </div>

              <div className="space-y-4">
                {activeResume.experience.map((exp) => (
                  <div
                    key={exp.id}
                    className="space-y-2.5 rounded-xl border border-border bg-background/50 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-muted-foreground">
                        {exp.role || "Role"} @ {exp.company || "Company"}
                      </span>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleDeleteExperience(exp.id)}
                        aria-label={`Delete ${exp.role || "experience"}`}
                      >
                        <Trash2
                          className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive"
                          aria-hidden="true"
                        />
                      </Button>
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <label className="space-y-1 text-[11px] font-medium text-muted-foreground">
                        <span>Role</span>
                        <Input
                          value={exp.role}
                          onChange={(e) =>
                            handleUpdateExperience(exp.id, {
                              role: e.target.value,
                            })
                          }
                        />
                      </label>
                      <label className="space-y-1 text-[11px] font-medium text-muted-foreground">
                        <span>Company</span>
                        <Input
                          value={exp.company}
                          onChange={(e) =>
                            handleUpdateExperience(exp.id, {
                              company: e.target.value,
                            })
                          }
                        />
                      </label>
                      <label className="space-y-1 text-[11px] font-medium text-muted-foreground">
                        <span>Period</span>
                        <Input
                          placeholder="2023 – Present"
                          value={exp.period}
                          onChange={(e) =>
                            handleUpdateExperience(exp.id, {
                              period: e.target.value,
                            })
                          }
                        />
                      </label>
                      <label className="space-y-1 text-[11px] font-medium text-muted-foreground">
                        <span>Location</span>
                        <Input
                          value={exp.location}
                          onChange={(e) =>
                            handleUpdateExperience(exp.id, {
                              location: e.target.value,
                            })
                          }
                        />
                      </label>
                    </div>
                    <label className="block space-y-1 text-[11px] font-medium text-muted-foreground">
                      <span>Highlights</span>
                      <Textarea
                        rows={3}
                        value={exp.highlights.join("\n")}
                        onChange={(e) =>
                          handleUpdateExperience(exp.id, {
                            highlights: e.target.value
                              .split("\n")
                              .map((line) => line.trim())
                              .filter(Boolean),
                          })
                        }
                      />
                    </label>
                  </div>
                ))}
              </div>
            </TabsPanel>

            <TabsPanel value="skills" className="space-y-4">
              <form onSubmit={handleAddSkill} className="space-y-1.5">
                <label
                  htmlFor="add-skill-input"
                  className="block text-xs font-medium"
                >
                  Add a core skill
                </label>
                <div className="flex gap-2">
                  <Input
                    id="add-skill-input"
                    placeholder="e.g. Kubernetes, GraphQL, Design Systems..."
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                  />
                  <Button type="submit" variant="primary">
                    Add
                  </Button>
                </div>
              </form>

              <div className="flex flex-wrap gap-2">
                {activeResume.skills.map((skill) => (
                  <Badge
                    key={skill}
                    variant="accent"
                    className="gap-1.5 py-1 pr-1.5"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      aria-label={`Remove ${skill}`}
                      className="rounded-full p-0.5 hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:hover:bg-white/15 cursor-pointer"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </Badge>
                ))}
              </div>

              <div className="space-y-2.5 border-t border-border pt-4">
                <p className="text-xs font-semibold">Education</p>
                {activeResume.education.map((edu) => (
                  <div
                    key={edu.id}
                    className="grid gap-2.5 rounded-lg border border-border p-3 sm:grid-cols-2"
                  >
                    <label className="space-y-1 text-[11px] font-medium text-muted-foreground">
                      <span>Degree</span>
                      <Input
                        value={edu.degree}
                        onChange={(e) =>
                          updateResume(activeResume.id, {
                            education: activeResume.education.map((item) =>
                              item.id === edu.id
                                ? { ...item, degree: e.target.value }
                                : item,
                            ),
                          })
                        }
                      />
                    </label>
                    <label className="space-y-1 text-[11px] font-medium text-muted-foreground">
                      <span>Institution</span>
                      <Input
                        value={edu.school}
                        onChange={(e) =>
                          updateResume(activeResume.id, {
                            education: activeResume.education.map((item) =>
                              item.id === edu.id
                                ? { ...item, school: e.target.value }
                                : item,
                            ),
                          })
                        }
                      />
                    </label>
                  </div>
                ))}
              </div>
            </TabsPanel>

            <TabsPanel value="template" className="space-y-3">
              <p className="text-xs text-muted-foreground">
                Choose a clean ATS-friendly visual layout for your live preview
                and PDF export.
              </p>
              <div className="grid gap-2.5">
                {(
                  [
                    {
                      id: "modern",
                      name: "Modern Product",
                      desc: "Crisp sky-blue accent header with scannable skill pills.",
                    },
                    {
                      id: "executive",
                      name: "Executive Classic",
                      desc: "High-contrast slate top bar with structured dividers.",
                    },
                    {
                      id: "minimal",
                      name: "Minimal ATS",
                      desc: "Ultra-clean monochrome hierarchy for maximum parser compatibility.",
                    },
                  ] as const
                ).map((tpl) => {
                  const selected = activeResume.template === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        updateResume(activeResume.id, {
                          template: tpl.id as ResumeTemplate,
                        })
                      }
                      className={`rounded-xl border p-3.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer ${
                        selected
                          ? "border-primary bg-accent/60"
                          : "border-border hover:bg-muted/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold">{tpl.name}</p>
                        {selected ? <Badge variant="accent">Active</Badge> : null}
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {tpl.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </TabsPanel>
          </TabsRoot>
        </Card>

        {/* Right Live Printable Preview Pane */}
        <div className="space-y-2.5 xl:sticky xl:top-20 xl:col-span-7 xl:self-start">
          <div className="no-print flex items-center justify-between px-1 text-xs text-muted-foreground">
            <span>
              Live ATS Preview •{" "}
              <strong className="capitalize text-foreground">
                {activeResume.template}
              </strong>{" "}
              template
            </span>
            <span className="tabular-nums">
              {activeResume.skills.length} skills •{" "}
              {activeResume.experience.length} roles
            </span>
          </div>

          <article
            className={`print-resume mx-auto min-h-[760px] rounded-2xl border border-border bg-white p-8 text-slate-900 shadow-sm sm:p-10 ${templateAccent}`}
          >
            <header className="border-b border-slate-200 pb-5">
              <h2 className="text-2xl font-bold tracking-tight text-slate-950">
                {activeResume.fullName}
              </h2>
              <p className="mt-1 text-sm font-medium text-sky-800">
                {activeResume.headline}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                <span>{activeResume.email}</span>
                <span>{activeResume.phone}</span>
                <span>{activeResume.location}</span>
                <span>{activeResume.website}</span>
              </div>
            </header>

            <section className="mt-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Summary
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                {activeResume.summary}
              </p>
            </section>

            <section className="mt-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Core Skills
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {activeResume.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </section>

            <section className="mt-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Experience
              </h3>
              <div className="mt-3 space-y-5">
                {activeResume.experience.map((exp) => (
                  <div key={exp.id}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <span className="text-sm font-semibold text-slate-950">
                          {exp.role}
                        </span>
                        <span className="text-sm text-slate-600">
                          {" "}
                          — {exp.company}
                        </span>
                      </div>
                      <span className="text-xs text-slate-500">
                        {exp.period} • {exp.location}
                      </span>
                    </div>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-700">
                      {exp.highlights.map((bullet, idx) => (
                        <li key={`${exp.id}-${idx}`}>{bullet}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            <section className="mt-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Education
              </h3>
              <div className="mt-2 space-y-2">
                {activeResume.education.map((edu) => (
                  <div
                    key={edu.id}
                    className="flex flex-wrap items-baseline justify-between gap-2 text-sm"
                  >
                    <div>
                      <span className="font-semibold text-slate-900">
                        {edu.degree}
                      </span>
                      <span className="text-slate-600"> — {edu.school}</span>
                    </div>
                    <span className="text-xs text-slate-500">{edu.period}</span>
                  </div>
                ))}
              </div>
            </section>
          </article>
        </div>
      </div>
    </div>
  );
}
