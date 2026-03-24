import { Applicant } from './types';

const APPLICANTS_KEY = 'ts_applicants';
const PROPERTIES_KEY = 'ts_properties';

export function getApplicants(): Applicant[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(APPLICANTS_KEY);
  return data ? JSON.parse(data) : [];
}

export function saveApplicant(app: Applicant): void {
  const all = getApplicants();
  const idx = all.findIndex(a => a.id === app.id);
  if (idx >= 0) all[idx] = app;
  else all.push(app);
  localStorage.setItem(APPLICANTS_KEY, JSON.stringify(all));
}

export function deleteApplicant(id: string): void {
  const all = getApplicants().filter(a => a.id !== id);
  localStorage.setItem(APPLICANTS_KEY, JSON.stringify(all));
}

export function getProperties(): string[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(PROPERTIES_KEY);
  return data ? JSON.parse(data) : [];
}

export function saveProperties(props: string[]): void {
  localStorage.setItem(PROPERTIES_KEY, JSON.stringify(props));
}

export function clearAllData(): void {
  localStorage.removeItem(APPLICANTS_KEY);
  localStorage.removeItem(PROPERTIES_KEY);
}
