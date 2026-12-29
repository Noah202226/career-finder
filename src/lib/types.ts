export type ResumeTemplate = "executive" | "modern" | "minimal";

export type WorkMode = "remote" | "hybrid" | "onsite";

export type ExperienceLevel = "mid" | "senior" | "staff" | "lead";

export type ApplicationStage =
  | "saved"
  | "applied"
  | "interview"
  | "offer"
  | "rejected";

export interface ResumeExperience {
  id: string;
  role: string;
  company: string;
  period: string;
  location: string;
  highlights: string[];
}

export interface ResumeEducation {
  id: string;
  degree: string;
  school: string;
  period: string;
}

export interface ResumeRecord {
  id: string;
  title: string;
  targetRole: string;
  template: ResumeTemplate;
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  summary: string;
  skills: string[];
  experience: ResumeExperience[];
  education: ResumeEducation[];
  updatedAt: number;
}

export interface JobRecord {
  id: string;
  title: string;
  company: string;
  location: string;
  workMode: WorkMode;
  salaryRange: string;
  experienceLevel: ExperienceLevel;
  skills: string[];
  description: string;
  applyUrl: string;
  postedLabel: string;
  isSaved: boolean;
  createdAt: number;
}

export interface ApplicationRecord {
  id: string;
  jobId: string;
  resumeId: string;
  stage: ApplicationStage;
  notes: string;
  updatedAt: number;
}

export interface CareerWorkspaceState {
  resumes: ResumeRecord[];
  jobs: JobRecord[];
  applications: ApplicationRecord[];
  activeResumeId: string;
}
