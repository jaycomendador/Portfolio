import type { Json } from './database.types';
import { supabase } from './supabase';

export const PORTFOLIO_ADMIN_EMAIL = 'jcomendador120@gmail.com';
export const PROJECT_STATUS_CATEGORIES = ['Planning', 'In progress', 'Complete', 'Live'] as const;

export function getProjectStatusCategory(status: string): string {
  const value = status.trim();
  if (!value) return 'Uncategorized';
  return PROJECT_STATUS_CATEGORIES.find((category) => category.toLowerCase() === value.toLowerCase()) ?? value;
}

export type PortfolioProfile = {
  name: string;
  fullName: string;
  role: string;
  experience: string;
  clients: number;
  intro: string;
  about: string;
  languages: string;
  email: string;
  phone: string;
  location: string;
  portrait: string;
  resume: string;
};

export type PortfolioProject = {
  id: string;
  name: string;
  detail: string;
  url: string;
  image: string;
  status: string;
  technologies: string;
};

export type PortfolioService = {
  id: string;
  title: string;
  description: string;
  icon: string;
  tags: string[];
};

export type PortfolioCertificate = {
  id: string;
  title: string;
  issuer: string;
  issued: string;
  credentialUrl: string;
  fileName: string;
  fileType: string;
  fileData: string;
};

export type PortfolioSocial = {
  id: string;
  label: string;
  detail: string;
  url: string;
  icon: string;
};

export type PortfolioContent = {
  profile: PortfolioProfile;
  skills: {
    frontend: string[];
    backend: string[];
    fullStack: string[];
    tools: string[];
    programmingLanguages: Record<string, number>;
    skillLevels: Record<string, number>;
    arsenalLevels: Record<string, number>;
  };
  projects: PortfolioProject[];
  services: PortfolioService[];
  certificates: PortfolioCertificate[];
  socials: PortfolioSocial[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isNumberRecord(value: unknown): value is Record<string, number> {
  return isRecord(value) && Object.values(value).every((item) => typeof item === 'number');
}

function hasStringFields(value: unknown, fields: string[]): value is Record<string, string> {
  return isRecord(value) && fields.every((field) => typeof value[field] === 'string');
}

export function isPortfolioContent(value: Json | unknown): value is PortfolioContent {
  if (!isRecord(value) || !isRecord(value.profile) || !isRecord(value.skills)) return false;
  if (!hasStringFields(value.profile, [
    'name', 'fullName', 'role', 'experience', 'intro', 'about', 'languages',
    'email', 'phone', 'location', 'portrait', 'resume',
  ]) || typeof value.profile.clients !== 'number') return false;

  const skills = value.skills;
  if (
    !isStringArray(skills.frontend)
    || !isStringArray(skills.backend)
    || !isStringArray(skills.fullStack)
    || !isStringArray(skills.tools)
    || !isNumberRecord(skills.programmingLanguages)
    || !isNumberRecord(skills.skillLevels)
    || !isNumberRecord(skills.arsenalLevels)
  ) return false;

  const projectFields = ['id', 'name', 'detail', 'url', 'image', 'status', 'technologies'];
  const serviceFields = ['id', 'title', 'description', 'icon'];
  const certificateFields = ['id', 'title', 'issuer', 'issued', 'credentialUrl', 'fileName', 'fileType', 'fileData'];
  const socialFields = ['id', 'label', 'detail', 'url', 'icon'];

  return Array.isArray(value.projects)
    && value.projects.every((item) => hasStringFields(item, projectFields))
    && Array.isArray(value.services)
    && value.services.every((item) => hasStringFields(item, serviceFields) && isStringArray(item.tags))
    && Array.isArray(value.certificates)
    && value.certificates.every((item) => hasStringFields(item, certificateFields))
    && Array.isArray(value.socials)
    && value.socials.every((item) => hasStringFields(item, socialFields));
}

export async function fetchPortfolioContent(): Promise<PortfolioContent> {
  if (!supabase) {
    throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }

  const { data, error } = await supabase
    .from('portfolio_content')
    .select('content')
    .eq('id', 'main')
    .single();

  if (error) throw new Error(`Unable to load portfolio content: ${error.message}`);
  if (!isPortfolioContent(data.content)) {
    throw new Error('The saved portfolio content is missing required fields. Review the Supabase seed data.');
  }
  return data.content;
}

export async function savePortfolioContent(content: PortfolioContent): Promise<PortfolioContent> {
  if (!supabase) {
    throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }
  if (!isPortfolioContent(content)) {
    throw new Error('The portfolio draft is incomplete. Check required fields before saving.');
  }

  const { data, error } = await supabase
    .from('portfolio_content')
    .update({ content: content as Json, updated_at: new Date().toISOString() })
    .eq('id', 'main')
    .select('content')
    .single();

  if (error) throw new Error(`Unable to save portfolio content: ${error.message}`);
  if (!isPortfolioContent(data.content)) {
    throw new Error('Supabase saved content in an unexpected format.');
  }
  return data.content;
}
