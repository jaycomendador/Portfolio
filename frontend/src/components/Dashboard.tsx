import { useEffect, useMemo, useState } from 'react';
import type { ChangeEvent } from 'react';
import { ArrowLeft, Award, BriefcaseBusiness, Check, ChevronRight, CircleAlert, Code2, FolderKanban, LayoutDashboard, LoaderCircle, LogOut, Mail, Menu, Moon, Plus, RotateCcw, Save, Sun, Trash2, UserRound, Pencil, X } from 'lucide-react';
import Swal from 'sweetalert2';
import LoginModal from './LoginModal/LoginModal';
import { getProjectStatusCategory, PORTFOLIO_ADMIN_EMAIL, PROJECT_STATUS_CATEGORIES, fetchPortfolioContent, savePortfolioContent } from '../lib/portfolio';
import { fetchPortfolioAnalytics } from '../lib/analytics';
import type { PortfolioContent, PortfolioProject, PortfolioService, PortfolioCertificate, PortfolioSocial } from '../lib/portfolio';
import type { PortfolioAnalyticsRow } from '../lib/analytics';
import DashboardAnalytics from './DashboardAnalytics';
import { supabase } from '../lib/supabase';

const sections = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard, group: 'WORKSPACE' },
  { id: 'projects', label: 'Projects', icon: FolderKanban, group: 'PORTFOLIO' },
  { id: 'profile', label: 'Profile', icon: UserRound, group: 'PORTFOLIO' },
  { id: 'skills', label: 'Skills', icon: Code2, group: 'PORTFOLIO' },
  { id: 'services', label: 'Services', icon: BriefcaseBusiness, group: 'PORTFOLIO' },
  { id: 'certificates', label: 'Certificates', icon: Award, group: 'PORTFOLIO' },
  { id: 'contact', label: 'Contact & links', icon: Mail, group: 'SETTINGS' },
] as const;

type SectionId = (typeof sections)[number]['id'];
type DashboardStatus = 'checking' | 'login' | 'denied' | 'ready' | 'error';
type SkillGroupKey = 'frontend' | 'backend' | 'programmingLanguages' | 'fullStack' | 'tools';
type SkillCategory = 'All' | SkillGroupKey;

const skillCategories: Array<{ id: SkillCategory; label: string }> = [
  { id: 'All', label: 'All skills' },
  { id: 'frontend', label: 'Frontend' },
  { id: 'backend', label: 'Backend' },
  { id: 'programmingLanguages', label: 'Languages' },
  { id: 'fullStack', label: 'Full stack' },
  { id: 'tools', label: 'Tools & design' },
];

const swalPopupClass = () => `dashboard-swal${document.documentElement.dataset.theme === 'light' ? ' is-light' : ''}`;
const dashboardToast = (title: string, icon: 'success' | 'error' | 'info' = 'success') => Swal.fire({ toast: true, position: 'top-end', showConfirmButton: false, timer: 2400, timerProgressBar: true, width: 310, icon, title, customClass: { popup: `${swalPopupClass()} dashboard-swal-toast` } });
const confirmDashboardAction = (options: { title: string; text: string; confirmButtonText: string; cancelButtonText: string }) => Swal.fire({ ...options, icon: 'warning', showCancelButton: true, width: 340, customClass: { popup: swalPopupClass(), confirmButton: 'dashboard-swal-confirm', cancelButton: 'dashboard-swal-cancel' }, buttonsStyling: false });

function Field({
  id,
  label,
  value,
  onChange,
  type = 'text',
  multiline = false,
  help,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void; // eslint-disable-line no-unused-vars
  type?: string;
  multiline?: boolean;
  help?: string;
}) {
  const sharedProps = {
    id,
    value,
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(event.target.value),
    className: 'dashboard-input',
  };
  return (
    <label className="dashboard-field" htmlFor={id}>
      <span>{label}</span>
      {multiline ? <textarea {...sharedProps} rows={4} /> : <input {...sharedProps} type={type} />}
      {help && <small>{help}</small>}
    </label>
  );
}

function SelectField({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void; // eslint-disable-line no-unused-vars
}) {
  return (
    <label className="dashboard-field" htmlFor={id}>
      <span>{label}</span>
      <select id={id} className="dashboard-input" value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}

function SkillCards({
  label,
  category,
  values,
  allSkills,
  onChange,
  onAdd,
}: {
  label: string;
  category: SkillGroupKey;
  values: string[];
  allSkills: PortfolioContent['skills'];
  onChange: (values: string[]) => void; // eslint-disable-line no-unused-vars
  onAdd: (category: SkillGroupKey, value: string) => void; // eslint-disable-line no-unused-vars
}) {
  const addSkill = async () => {
    const result = await Swal.fire({
      title: 'Add a skill',
      html: `<div class="dashboard-swal-form"><label><span>Category</span><select id="dashboard-skill-category" class="dashboard-swal-select">${skillCategories.filter(({ id }) => id !== 'All').map(({ id, label: categoryLabel }) => `<option value="${id}"${id === category ? ' selected' : ''}>${categoryLabel}</option>`).join('')}</select></label><label><span>Skill or technology</span><select id="dashboard-skill-choice" class="dashboard-swal-select"></select></label><label id="dashboard-custom-skill-row" class="dashboard-swal-custom-row" hidden><span>Custom skill</span><input id="dashboard-custom-skill" class="dashboard-swal-input" type="text" maxlength="60" placeholder="Enter a skill name" /></label></div>`,
      showCancelButton: true,
      confirmButtonText: 'Add skill',
      cancelButtonText: 'Cancel',
      focusConfirm: false,
      customClass: { popup: swalPopupClass(), confirmButton: 'dashboard-swal-confirm', cancelButton: 'dashboard-swal-cancel' },
      buttonsStyling: false,
      didOpen: (popup) => {
        const categorySelect = popup.querySelector<HTMLSelectElement>('#dashboard-skill-category');
        const skillSelect = popup.querySelector<HTMLSelectElement>('#dashboard-skill-choice');
        const customRow = popup.querySelector<HTMLLabelElement>('#dashboard-custom-skill-row');
        if (!categorySelect || !skillSelect || !customRow) return;
        const refreshOptions = () => {
          const options = skillOptionsByCategory[categorySelect.value as SkillGroupKey];
          skillSelect.innerHTML = `${options.map((skill) => `<option value="${skill}">${skill}</option>`).join('')}<option value="__custom__">Enter a custom skill…</option>`;
          customRow.hidden = skillSelect.value !== '__custom__';
        };
        categorySelect.addEventListener('change', refreshOptions);
        skillSelect.addEventListener('change', () => { customRow.hidden = skillSelect.value !== '__custom__'; });
        refreshOptions();
      },
      preConfirm: () => {
        const popup = Swal.getPopup();
        const targetCategory = popup?.querySelector<HTMLSelectElement>('#dashboard-skill-category')?.value as SkillGroupKey | undefined;
        const selectedSkill = popup?.querySelector<HTMLSelectElement>('#dashboard-skill-choice')?.value;
        const customSkill = popup?.querySelector<HTMLInputElement>('#dashboard-custom-skill')?.value.trim();
        const name = selectedSkill === '__custom__' ? customSkill : selectedSkill;
        if (!targetCategory || !name) {
          Swal.showValidationMessage('Choose a skill or enter a custom one.');
          return undefined;
        }
        const existing = targetCategory === 'programmingLanguages' ? Object.keys(allSkills.programmingLanguages) : allSkills[targetCategory];
        if (existing.some((value) => value.toLowerCase() === name.toLowerCase())) {
          Swal.showValidationMessage('That skill is already in this category.');
          return undefined;
        }
        return { category: targetCategory, name };
      },
    });
    if (result.isConfirmed && result.value) onAdd(result.value.category, result.value.name);
  };
  return (
    <section className="dashboard-skill-group">
      <header><div><h3>{label}</h3><p>{values.length} {values.length === 1 ? 'skill' : 'skills'}</p></div><button type="button" className="dashboard-add-button" onClick={() => void addSkill()}><Plus size={14} /> Add skill</button></header>
      <div className="dashboard-skill-card-grid">{values.map((skill, index) => <article className="dashboard-skill-card" key={`${skill}-${index}`}><Code2 size={16} /><span title={skill}>{skill}</span><button type="button" aria-label={`Remove ${skill}`} title={`Remove ${skill}`} onClick={() => onChange(values.filter((_, itemIndex) => itemIndex !== index))}><X size={14} /></button></article>)}</div>
      {!values.length && <p className="dashboard-skill-empty">No skills added yet.</p>}
    </section>
  );
}

const skillOptionsByCategory: Record<SkillGroupKey, string[]> = {
  frontend: ['HTML', 'HTML5', 'CSS', 'CSS3', 'JavaScript', 'TypeScript', 'React', 'React.js', 'React Native', 'Next.js', 'Vue.js', 'Angular', 'Svelte', 'SolidJS', 'Astro', 'Tailwind CSS', 'Bootstrap', 'Sass', 'Vite', 'Webpack', 'Redux'],
  backend: ['Node.js', 'Express', 'NestJS', 'PHP', 'Laravel', 'Python', 'Django', 'Flask', 'FastAPI', 'Java', 'Spring Boot', 'C#', '.NET', 'Go', 'Ruby', 'Ruby on Rails', 'Rust', 'PostgreSQL', 'MySQL', 'SQLite', 'MongoDB', 'Redis', 'Supabase', 'Firebase', 'REST APIs', 'GraphQL'],
  programmingLanguages: ['JavaScript', 'TypeScript', 'Python', 'Java', 'PHP', 'C', 'C++', 'C#', 'Go', 'Ruby', 'Rust', 'Kotlin', 'Swift', 'Dart', 'SQL', 'HTML', 'CSS', 'R', 'Bash', 'Scala', 'Perl', 'Elixir', 'Haskell'],
  fullStack: ['MERN Stack', 'MEAN Stack', 'PERN Stack', 'T3 Stack', 'Next.js', 'Laravel', 'Django', 'Ruby on Rails', '.NET Full Stack', 'Spring Boot Full Stack'],
  tools: ['Figma', 'Git', 'GitHub', 'GitLab', 'Docker', 'Kubernetes', 'Postman', 'VS Code', 'Linux', 'Jira', 'Adobe XD', 'Canva', 'Webpack', 'Vite', 'npm', 'Yarn', 'pnpm'],
};
const technologyCatalog = [...new Set(Object.values(skillOptionsByCategory).flat())];

function TechnologySuggestions({ project, onApply }: { project: PortfolioProject; onApply: (technologies: string[]) => void }) { // eslint-disable-line no-unused-vars
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [scanned, setScanned] = useState(false);
  const detect = () => {
    const text = `${project.name} ${project.detail} ${project.url} ${project.technologies}`.toLowerCase();
    const alreadyListed = project.technologies.split(',').map((item) => item.trim().toLowerCase()).filter(Boolean);
    setSuggestions(technologyCatalog.filter((technology) => {
      const name = technology.toLowerCase();
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i').test(text) && !alreadyListed.includes(name);
    }));
    setScanned(true);
  };
  const apply = () => {
    const existing = project.technologies.split(',').map((item) => item.trim()).filter(Boolean);
    onApply([...existing, ...suggestions]);
    setSuggestions([]);
  };
  return <div className="dashboard-tech-suggestions"><div><button type="button" className="dashboard-inline-link" onClick={detect}><Code2 size={14} /> Suggest from project details</button><small>Scans the name, description, link, and technologies you entered.</small></div>{scanned && <div className="dashboard-tech-suggestion-results">{suggestions.length ? <><span>Review suggestions</span><div>{suggestions.map((technology) => <span key={technology}>{technology}</span>)}</div><button type="button" className="dashboard-secondary-button" onClick={apply}>Add suggestions</button></> : <span>No technologies detected. You can enter them above.</span>}</div>}</div>;
}

function ItemActions({ onRemove }: { onRemove: () => void }) {
  const confirmRemove = async () => {
    const result = await confirmDashboardAction({ title: 'Delete this item?', text: 'This will be included the next time you save changes.', confirmButtonText: 'Delete', cancelButtonText: 'Cancel' });
    if (result.isConfirmed) onRemove();
  };
  return (
    <button className="dashboard-remove" type="button" onClick={() => void confirmRemove()} aria-label="Remove item">
      <Trash2 size={15} /> Remove
    </button>
  );
}

function Dashboard() {
  const [status, setStatus] = useState<DashboardStatus>('checking');
  const sectionFromPath = (): SectionId => sections.find(({ id }) => window.location.pathname.replace(/\/$/, '').endsWith(`/${id}`))?.id || 'overview';
  const [activeSection, setActiveSection] = useState<SectionId>(sectionFromPath);
  const [content, setContent] = useState<PortfolioContent | null>(null);
  const [draft, setDraft] = useState<PortfolioContent | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => window.localStorage.getItem('portfolio-theme') === 'light' ? 'light' : 'dark');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [retry, setRetry] = useState(0);
  const [editingProjectIndex, setEditingProjectIndex] = useState<number | null>(null);
  const [projectStep, setProjectStep] = useState(0);
  const [skillCategory, setSkillCategory] = useState<SkillCategory>('All');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [analyticsRows, setAnalyticsRows] = useState<PortfolioAnalyticsRow[]>([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState('');
  const [analyticsRetry, setAnalyticsRetry] = useState(0);

  useEffect(() => {
    const syncRoute = () => setActiveSection(sectionFromPath());
    window.addEventListener('popstate', syncRoute);
    return () => window.removeEventListener('popstate', syncRoute);
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [sidebarOpen]);

  useEffect(() => {
    const closeDrawerAtDesktop = () => {
      if (window.innerWidth > 680) setSidebarOpen(false);
    };
    window.addEventListener('resize', closeDrawerAtDesktop);
    return () => window.removeEventListener('resize', closeDrawerAtDesktop);
  }, []);

  const navigateSection = (section: SectionId) => {
    setEditingProjectIndex(null);
    setProjectStep(0);
    const destination = section === 'overview' ? '/dashboard' : `/dashboard/${section}`;
    if (window.location.pathname !== destination) window.history.pushState({}, '', destination);
    setActiveSection(section);
    setSidebarOpen(false);
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!supabase) {
        setErrorMessage('Supabase is not configured. Add the VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY environment variables.');
        setStatus('error');
        return;
      }
      try {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        const user = sessionData.session?.user;
        if (!user) {
          if (active) setStatus('login');
          return;
        }
        if (user.email?.toLowerCase() !== PORTFOLIO_ADMIN_EMAIL) {
          if (active) setStatus('denied');
          return;
        }
        const result = await fetchPortfolioContent();
        if (active) {
          setContent(result);
          setDraft(structuredClone(result));
          setErrorMessage('');
          setStatus('ready');
        }
      } catch (error) {
        if (active) {
          setErrorMessage(error instanceof Error ? error.message : 'Unable to load the dashboard.');
          setStatus('error');
        }
      }
    };
    void load();
    return () => { active = false; };
  }, [retry]);

  useEffect(() => {
    if (status !== 'ready') return undefined;
    let active = true;
    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - 29);
    void fetchPortfolioAnalytics(since.toISOString())
      .then((rows) => {
        if (active) setAnalyticsRows(rows);
      })
      .catch((error: unknown) => {
        if (active) {
          setAnalyticsRows([]);
          setAnalyticsError(error instanceof Error ? error.message : 'Unable to load analytics.');
        }
      })
      .finally(() => {
        if (active) setAnalyticsLoading(false);
      });
    return () => { active = false; };
  }, [status, analyticsRetry]);

  const hasChanges = useMemo(
    () => Boolean(content && draft && JSON.stringify(content) !== JSON.stringify(draft)),
    [content, draft],
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem('portfolio-theme', theme);
  }, [theme]);
  useEffect(() => {
    const syncTheme = (event: StorageEvent) => {
      if (event.key === 'portfolio-theme') setTheme(event.newValue === 'light' ? 'light' : 'dark');
    };
    window.addEventListener('storage', syncTheme);
    return () => window.removeEventListener('storage', syncTheme);
  }, []);

  const updateContent = (updater: (current: PortfolioContent) => PortfolioContent) => { // eslint-disable-line no-unused-vars
    setDraft((current) => current ? updater(current) : current);
    setSaveError('');
  };

  const save = async () => {
    if (!draft || !hasChanges || isSaving) return;
    const snapshot = JSON.stringify(draft);
    setIsSaving(true);
    setSaveError('');
    try {
      const saved = await savePortfolioContent(structuredClone(draft));
      setContent(saved);
      setDraft((current) => current && JSON.stringify(current) === snapshot ? structuredClone(saved) : current);
      void dashboardToast('Changes saved and published');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to save changes.';
      setSaveError(message);
      void dashboardToast('Could not save changes', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const signOut = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      void dashboardToast(`Unable to sign out: ${error.message}`, 'error');
      return;
    }
    setStatus('login');
  };

  if (status === 'checking') {
    return <main className="dashboard-gate"><LoaderCircle className="dashboard-spinner" size={22} />Checking your session…</main>;
  }
  if (status === 'login') {
    return (
      <main className="dashboard-login-page">
        <a className="dashboard-back-link" href="/">← Back to portfolio</a>
        <LoginModal isOpen onClose={() => window.location.assign('/')} />
      </main>
    );
  }
  if (status === 'denied') {
    return (
      <main className="dashboard-gate">
        <div className="dashboard-gate-card">
          <CircleAlert size={25} />
          <h1>Admin access only</h1>
          <p>This signed-in account is not authorized to manage the portfolio.</p>
          {errorMessage && <p role="alert">{errorMessage}</p>}
          <button type="button" className="dashboard-secondary-button" onClick={() => void signOut()}><LogOut size={15} /> Sign out</button>
        </div>
      </main>
    );
  }
  if (status === 'error') {
    return (
      <main className="dashboard-gate">
        <div className="dashboard-gate-card">
          <CircleAlert size={25} />
          <h1>Dashboard unavailable</h1>
          <p role="alert">{errorMessage}</p>
          <button type="button" className="dashboard-secondary-button" onClick={() => { setStatus('checking'); setRetry((count) => count + 1); }}><RotateCcw size={15} /> Try again</button>
          <a className="dashboard-back-link" href="/">Back to portfolio</a>
        </div>
      </main>
    );
  }
  if (!draft) return null;

  const setProfile = (key: keyof PortfolioContent['profile'], value: string) => updateContent((current) => ({
    ...current,
    profile: { ...current.profile, [key]: key === 'clients' ? Number(value) || 0 : value },
  }));
  const setProject = (index: number, key: keyof PortfolioProject, value: string) => updateContent((current) => ({
    ...current,
    projects: current.projects.map((project, itemIndex) => itemIndex === index ? { ...project, [key]: value } : project),
  }));
  const setService = (index: number, key: keyof PortfolioService, value: string | string[]) => updateContent((current) => ({
    ...current,
    services: current.services.map((service, itemIndex) => itemIndex === index ? { ...service, [key]: value } : service),
  }));
  const setCertificate = (index: number, key: keyof PortfolioCertificate, value: string) => updateContent((current) => ({
    ...current,
    certificates: current.certificates.map((certificate, itemIndex) => itemIndex === index ? { ...certificate, [key]: value } : certificate),
  }));
  const setSocial = (index: number, key: keyof PortfolioSocial, value: string) => updateContent((current) => ({
    ...current,
    socials: current.socials.map((social, itemIndex) => itemIndex === index ? { ...social, [key]: value } : social),
  }));

  const sectionContent = () => {
    if (activeSection === 'overview') {
      return (
        <div className="dashboard-overview">
          <div className="dashboard-welcome"><p className="dashboard-eyebrow">PORTFOLIO CONTROL ROOM</p><h2>Welcome back, {draft.profile.name}.</h2><p>Update your public site here. Select Save changes when you are ready to publish to Supabase.</p></div>
          <div className="dashboard-stat-grid">
            <div><span>Projects</span><strong>{draft.projects.length}</strong><small>Displayed on your portfolio</small></div>
            <div><span>Services</span><strong>{draft.services.length}</strong><small>Listed on your portfolio</small></div>
            <div><span>Certificates</span><strong>{draft.certificates.length}</strong><small>Published achievements</small></div>
            <div><span>Skills</span><strong>{draft.skills.frontend.length + draft.skills.backend.length + Object.keys(draft.skills.programmingLanguages).length + draft.skills.fullStack.length + draft.skills.tools.length}</strong><small>Across five categories</small></div>
          </div>
          <DashboardAnalytics
            rows={analyticsRows}
            skills={draft.skills}
            projects={draft.projects}
            loading={analyticsLoading}
            error={analyticsError}
            onRetry={() => {
              setAnalyticsError('');
              setAnalyticsLoading(true);
              setAnalyticsRetry((count) => count + 1);
            }}
          />
          <button type="button" className="dashboard-inline-link" onClick={() => navigateSection('profile')}>Edit profile <ChevronRight size={15} /></button>
        </div>
      );
    }
    if (activeSection === 'profile') {
      return (
        <div className="dashboard-form-grid">
          <Field id="profile-name" label="Short name" value={draft.profile.name} onChange={(value) => setProfile('name', value)} />
          <Field id="profile-full-name" label="Full name" value={draft.profile.fullName} onChange={(value) => setProfile('fullName', value)} />
          <Field id="profile-role" label="Role / headline" value={draft.profile.role} onChange={(value) => setProfile('role', value)} />
          <Field id="profile-experience" label="Experience" value={draft.profile.experience} onChange={(value) => setProfile('experience', value)} />
          <Field id="profile-clients" label="Client count" type="number" value={String(draft.profile.clients)} onChange={(value) => setProfile('clients', value)} />
          <Field id="profile-location" label="Location" value={draft.profile.location} onChange={(value) => setProfile('location', value)} />
          <Field id="profile-email" label="Public email" type="email" value={draft.profile.email} onChange={(value) => setProfile('email', value)} />
          <Field id="profile-phone" label="Public phone" value={draft.profile.phone} onChange={(value) => setProfile('phone', value)} />
          <Field id="profile-portrait" label="Portrait path" value={draft.profile.portrait} help="Use an existing public asset path; uploads are not enabled." onChange={(value) => setProfile('portrait', value)} />
          <Field id="profile-resume" label="Resume path" value={draft.profile.resume} onChange={(value) => setProfile('resume', value)} />
          <Field id="profile-intro" label="Intro" value={draft.profile.intro} multiline onChange={(value) => setProfile('intro', value)} />
          <Field id="profile-about" label="About" value={draft.profile.about} multiline onChange={(value) => setProfile('about', value)} />
          <Field id="profile-languages" label="Languages / stack summary" value={draft.profile.languages} multiline onChange={(value) => setProfile('languages', value)} />
        </div>
      );
    }
    if (activeSection === 'skills') {
      const skillGroups: Array<{ key: SkillGroupKey; label: string; values: string[] }> = [
        { key: 'frontend', label: 'Frontend', values: draft.skills.frontend },
        { key: 'backend', label: 'Backend', values: draft.skills.backend },
        { key: 'programmingLanguages', label: 'Programming languages', values: Object.keys(draft.skills.programmingLanguages) },
        { key: 'fullStack', label: 'Full stack', values: draft.skills.fullStack },
        { key: 'tools', label: 'Tools & design', values: draft.skills.tools },
      ];
      const visibleSkillGroups = skillCategory === 'All' ? skillGroups : skillGroups.filter(({ key }) => key === skillCategory);
      const updateSkillGroup = (key: SkillGroupKey, values: string[]) => updateContent((current) => ({
        ...current,
        skills: {
          ...current.skills,
          ...(key === 'programmingLanguages'
            ? { programmingLanguages: Object.fromEntries(values.map((name) => [name, current.skills.programmingLanguages[name] ?? 50])) }
            : { [key]: values }),
        },
      }));
      return (
        <div className="dashboard-skills-manager">
          <nav className="dashboard-skill-filters" aria-label="Filter skills by category">
            {skillCategories.map(({ id, label }) => <button key={id} type="button" className={skillCategory === id ? 'is-active' : ''} aria-pressed={skillCategory === id} onClick={() => setSkillCategory(id)}>{label}<span>{id === 'All' ? skillGroups.reduce((total, group) => total + group.values.length, 0) : skillGroups.find((group) => group.key === id)?.values.length}</span></button>)}
          </nav>
          <div className="dashboard-skill-groups">
            {visibleSkillGroups.map(({ key, label, values }) => <SkillCards key={key} label={label} category={key} values={values} allSkills={draft.skills} onChange={(nextValues) => updateSkillGroup(key, nextValues)} onAdd={(targetCategory, name) => {
              const targetValues = targetCategory === 'programmingLanguages' ? Object.keys(draft.skills.programmingLanguages) : draft.skills[targetCategory];
              updateSkillGroup(targetCategory, [...targetValues, name]);
              setSkillCategory(targetCategory);
            }} />)}
          </div>
        </div>
      );
    }
    if (activeSection === 'projects') {
      const projectSteps = ['Project basics', 'Links & image', 'Details & status'];
      const selectedProject = editingProjectIndex === null ? null : draft.projects[editingProjectIndex];
      const removeProject = async (index: number) => {
        const projectName = draft.projects[index]?.name || `Project ${index + 1}`;
        const confirmation = await confirmDashboardAction({ title: `Delete ${projectName}?`, text: 'This will be included the next time you save changes.', confirmButtonText: 'Delete', cancelButtonText: 'Keep project' });
        if (!confirmation.isConfirmed) return;
        updateContent((current) => ({ ...current, projects: current.projects.filter((_, itemIndex) => itemIndex !== index) }));
        if (editingProjectIndex === index) setEditingProjectIndex(null);
        else if (editingProjectIndex !== null && editingProjectIndex > index) setEditingProjectIndex(editingProjectIndex - 1);
      };
      const addProject = () => {
        const index = draft.projects.length;
        updateContent((current) => ({ ...current, projects: [...current.projects, { id: `project-${Date.now()}`, name: '', detail: '', url: '', image: '', status: 'Planning', technologies: '' }] }));
        setEditingProjectIndex(index);
        setProjectStep(0);
      };

      if (selectedProject) {
        return (
          <section className="dashboard-project-editor" aria-label="Edit project">
            <button type="button" className="dashboard-inline-link dashboard-project-back" onClick={() => setEditingProjectIndex(null)}><ArrowLeft size={15} /> All projects</button>
            <div className="dashboard-project-editor-heading"><div><h2>{selectedProject.name || 'New project'}</h2><p>Update one part at a time. Save changes when you are ready to publish.</p></div><span>{projectStep + 1} of {projectSteps.length}</span></div>
            <ol className="dashboard-project-steps" aria-label="Project editing steps">
              {projectSteps.map((step, index) => <li className={index === projectStep ? 'is-current' : index < projectStep ? 'is-complete' : ''} key={step}><span>{index < projectStep ? <Check size={13} /> : index + 1}</span>{step}</li>)}
            </ol>
            <div className="dashboard-project-step-content">
              {projectStep === 0 && <div className="dashboard-form-grid"><Field id={`project-${editingProjectIndex}-name`} label="Project name" value={selectedProject.name} onChange={(value) => setProject(editingProjectIndex, 'name', value)} /><Field id={`project-${editingProjectIndex}-id`} label="Project ID" value={selectedProject.id} onChange={(value) => setProject(editingProjectIndex, 'id', value)} help="Used as the project’s public identifier." /></div>}
              {projectStep === 1 && <div className="dashboard-form-grid"><Field id={`project-${editingProjectIndex}-url`} label="Project URL" value={selectedProject.url} onChange={(value) => setProject(editingProjectIndex, 'url', value)} help="Add the live project link, if available." /><Field id={`project-${editingProjectIndex}-image`} label="Image path" value={selectedProject.image} onChange={(value) => setProject(editingProjectIndex, 'image', value)} help="Use an existing public path or asset key such as asset:crms." /></div>}
              {projectStep === 2 && <div className="dashboard-form-grid"><div className="dashboard-tech-editor"><Field id={`project-${editingProjectIndex}-technologies`} label="Technologies" value={selectedProject.technologies} onChange={(value) => setProject(editingProjectIndex, 'technologies', value)} help="Separate technologies with commas." /><TechnologySuggestions project={selectedProject} onApply={(technologies) => setProject(editingProjectIndex, 'technologies', technologies.join(', '))} /></div><SelectField id={`project-${editingProjectIndex}-status`} label="Status category" value={getProjectStatusCategory(selectedProject.status)} options={[{ value: 'Uncategorized', label: 'Uncategorized' }, ...PROJECT_STATUS_CATEGORIES.map((category) => ({ value: category, label: category })), ...(selectedProject.status && !PROJECT_STATUS_CATEGORIES.some((category) => category.toLowerCase() === selectedProject.status.toLowerCase()) ? [{ value: selectedProject.status, label: `Other: ${selectedProject.status}` }] : [])]} onChange={(value) => setProject(editingProjectIndex, 'status', value === 'Uncategorized' ? '' : value)} /><Field id={`project-${editingProjectIndex}-detail`} label="Description" value={selectedProject.detail} multiline onChange={(value) => setProject(editingProjectIndex, 'detail', value)} /></div>}
            </div>
            <footer className="dashboard-project-step-actions"><button type="button" className="dashboard-secondary-button" onClick={() => projectStep === 0 ? setEditingProjectIndex(null) : setProjectStep((step) => step - 1)}>{projectStep === 0 ? 'Cancel' : <><ArrowLeft size={14} /> Back</>}</button>{projectStep < projectSteps.length - 1 ? <button type="button" className="dashboard-save-button" onClick={() => setProjectStep((step) => step + 1)}>Next step <ChevronRight size={15} /></button> : <button type="button" className="dashboard-save-button" onClick={() => setEditingProjectIndex(null)}><Check size={15} /> Done editing</button>}</footer>
          </section>
        );
      }

      return (
        <div className="dashboard-projects">
          <div className="dashboard-projects-heading"><div><h2>Projects</h2><p>{draft.projects.length} {draft.projects.length === 1 ? 'project' : 'projects'} in your portfolio</p></div><button type="button" className="dashboard-add-button" onClick={addProject}><Plus size={16} /> Add project</button></div>
          {draft.projects.length ? <div className="dashboard-project-card-grid">{draft.projects.map((project, index) => <article className="dashboard-project-summary" key={`${project.id}-${index}`}><div className="dashboard-project-summary-top"><span className="dashboard-project-icon"><FolderKanban size={17} /></span><span className="dashboard-project-status">{getProjectStatusCategory(project.status) || 'Uncategorized'}</span></div><h3 title={project.name || `Project ${index + 1}`}>{project.name || `Project ${index + 1}`}</h3><p>{project.detail || 'No description added yet.'}</p><div className="dashboard-project-summary-meta">{project.technologies ? project.technologies.split(',').map((technology) => technology.trim()).filter(Boolean).slice(0, 3).map((technology) => <span key={technology}>{technology}</span>) : <span>No technologies listed</span>}</div><footer><button type="button" className="dashboard-project-edit" onClick={() => { setEditingProjectIndex(index); setProjectStep(0); }}><Pencil size={14} /> Edit</button><button type="button" className="dashboard-remove" onClick={() => removeProject(index)} aria-label={`Delete ${project.name || `project ${index + 1}`}`}><Trash2 size={14} /> Delete</button></footer></article>)}</div> : <div className="dashboard-project-empty"><FolderKanban size={21} /><strong>No projects yet</strong><span>Add your first project to get started.</span><button type="button" className="dashboard-add-button" onClick={addProject}><Plus size={16} /> Add project</button></div>}
        </div>
      );
    }
    if (activeSection === 'services') {
      return (
        <div className="dashboard-item-list">
          {draft.services.map((service, index) => (
            <article className="dashboard-edit-card" key={`${service.id}-${index}`}>
              <div className="dashboard-edit-card-heading"><strong>{service.title || `Service ${index + 1}`}</strong><ItemActions onRemove={() => updateContent((current) => ({ ...current, services: current.services.filter((_, itemIndex) => itemIndex !== index) }))} /></div>
              <div className="dashboard-form-grid">
                <Field id={`service-${index}-id`} label="ID" value={service.id} onChange={(value) => setService(index, 'id', value)} />
                <Field id={`service-${index}-title`} label="Title" value={service.title} onChange={(value) => setService(index, 'title', value)} />
                <Field id={`service-${index}-icon`} label="Icon key" value={service.icon} help="Use monitor, smartphone, penTool, or layers." onChange={(value) => setService(index, 'icon', value)} />
                <Field id={`service-${index}-tags`} label="Tags" value={service.tags.join(', ')} onChange={(value) => setService(index, 'tags', value.split(',').map((tag) => tag.trim()).filter(Boolean))} />
                <Field id={`service-${index}-description`} label="Description" value={service.description} multiline onChange={(value) => setService(index, 'description', value)} />
              </div>
            </article>
          ))}
          <button type="button" className="dashboard-add-button" onClick={() => updateContent((current) => ({ ...current, services: [...current.services, { id: `service-${Date.now()}`, title: '', description: '', icon: 'layers', tags: [] }] }))}><Plus size={16} /> Add service</button>
        </div>
      );
    }
    if (activeSection === 'certificates') {
      return (
        <div className="dashboard-item-list">
          {draft.certificates.map((certificate, index) => (
            <article className="dashboard-edit-card" key={`${certificate.id}-${index}`}>
              <div className="dashboard-edit-card-heading"><strong>{certificate.title || `Certificate ${index + 1}`}</strong><ItemActions onRemove={() => updateContent((current) => ({ ...current, certificates: current.certificates.filter((_, itemIndex) => itemIndex !== index) }))} /></div>
              <div className="dashboard-form-grid">
                {(['id', 'title', 'issuer', 'issued', 'credentialUrl', 'fileName', 'fileType', 'fileData'] as const).map((key) => <Field key={key} id={`certificate-${index}-${key}`} label={key} value={certificate[key]} help={key === 'fileData' ? 'Use an existing public asset path. Uploads are not enabled.' : undefined} onChange={(value) => setCertificate(index, key, value)} />)}
              </div>
            </article>
          ))}
          <button type="button" className="dashboard-add-button" onClick={() => updateContent((current) => ({ ...current, certificates: [...current.certificates, { id: `certificate-${Date.now()}`, title: '', issuer: '', issued: '', credentialUrl: '', fileName: '', fileType: 'image/jpeg', fileData: '' }] }))}><Plus size={16} /> Add certificate</button>
        </div>
      );
    }
    return (
      <div className="dashboard-item-list">
        <p className="dashboard-section-note">Public contact details are edited in Profile. Manage the social cards below.</p>
        {draft.socials.map((social, index) => (
          <article className="dashboard-edit-card" key={`${social.id}-${index}`}>
            <div className="dashboard-edit-card-heading"><strong>{social.label || `Link ${index + 1}`}</strong><ItemActions onRemove={() => updateContent((current) => ({ ...current, socials: current.socials.filter((_, itemIndex) => itemIndex !== index) }))} /></div>
            <div className="dashboard-form-grid">
              {(['id', 'label', 'detail', 'url', 'icon'] as const).map((key) => <Field key={key} id={`social-${index}-${key}`} label={key} value={social[key]} onChange={(value) => setSocial(index, key, value)} />)}
            </div>
          </article>
        ))}
        <button type="button" className="dashboard-add-button" onClick={() => updateContent((current) => ({ ...current, socials: [...current.socials, { id: `link-${Date.now()}`, label: '', detail: '', url: '', icon: 'github' }] }))}><Plus size={16} /> Add link</button>
      </div>
    );
  };

  const activeSectionTitle = activeSection === 'overview' ? 'Dashboard' : sections.find((section) => section.id === activeSection)?.label || 'Dashboard';

  return (
    <main className={`portfolio-dashboard${theme === 'light' ? ' theme-light' : ''}`}>
      {sidebarOpen && <div className="dashboard-drawer-backdrop" onClick={() => setSidebarOpen(false)} aria-hidden="true" />}
      <aside id="dashboard-sidebar" className={`dashboard-sidebar${sidebarOpen ? ' is-open' : ''}`} aria-label="Dashboard navigation">
        <a href="/" className="dashboard-brand"><span className="dashboard-brand-mark">JC</span><span>Portfolio<span>CONTROL ROOM</span></span></a>
        <nav className="dashboard-nav" aria-label="Dashboard sections">
          {['WORKSPACE', 'PORTFOLIO', 'SETTINGS'].map((group) => <div className="dashboard-nav-group" key={group}><div className="dashboard-sidebar-label">{group}</div>{sections.filter((section) => section.group === group).map((section) => { const Icon = section.icon; return <a key={section.id} href={section.id === 'overview' ? '/dashboard' : `/dashboard/${section.id}`} className={activeSection === section.id ? 'is-active' : ''} onClick={(event) => { event.preventDefault(); navigateSection(section.id); }} aria-current={activeSection === section.id ? 'page' : undefined}><Icon size={15} /><span>{section.label}</span>{activeSection === section.id && <ChevronRight size={14} />}</a>; })}</div>)}
        </nav>
        <div className="dashboard-sidebar-controls">
          <button type="button" className="dashboard-sidebar-control" onClick={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
          </button>
          <button type="button" className="dashboard-sidebar-control" onClick={() => void signOut()}>
            <LogOut size={15} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
      <section className={`dashboard-main${sidebarOpen ? ' is-drawer-open' : ''}`}>
        <header className="dashboard-topbar">
          <div><p className="dashboard-eyebrow">ADMIN / {activeSectionTitle.toUpperCase()}</p><h1>{activeSectionTitle}</h1></div>
          <button type="button" className="dashboard-hamburger" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label={sidebarOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={sidebarOpen} aria-controls="dashboard-sidebar">
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </header>
        <div className="dashboard-content">
          <div className="dashboard-savebar">
            <div className={`dashboard-save-state${hasChanges ? ' is-dirty' : ''}`}>
              <span className="dashboard-online-dot" />
              {isSaving ? 'Saving changes…' : saveError ? 'Save failed' : hasChanges ? 'Unsaved changes' : 'All changes saved'}
            </div>
            <div className="dashboard-save-actions">
              {hasChanges && <button type="button" className="dashboard-secondary-button" disabled={isSaving} onClick={() => { setDraft(structuredClone(content!)); setSaveError(''); }}><RotateCcw size={14} /> Discard</button>}
              {saveError && <span className="dashboard-save-error" role="alert" title={saveError}>Save failed. Try again.</span>}
              <button type="button" className="dashboard-save-button" disabled={!hasChanges || isSaving} onClick={() => void save()}><Save size={14} /> {isSaving ? 'Saving…' : saveError ? 'Retry save' : 'Save changes'}</button>
            </div>
          </div>
          {sectionContent()}
        </div>
      </section>
    </main>
  );
}

export default Dashboard;
