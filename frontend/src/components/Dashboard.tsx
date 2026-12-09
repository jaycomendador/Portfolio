import { useEffect, useMemo, useState } from 'react';
import type { ChangeEvent } from 'react';
import { ArrowUpRight, Award, BriefcaseBusiness, Check, ChevronRight, CircleAlert, Code2, FolderKanban, LayoutDashboard, LoaderCircle, LogOut, Mail, Plus, RotateCcw, Save, Settings2, Trash2, UserRound } from 'lucide-react';
import LoginModal from './LoginModal/LoginModal';
import { getProjectStatusCategory, PORTFOLIO_ADMIN_EMAIL, PROJECT_STATUS_CATEGORIES, fetchPortfolioContent, savePortfolioContent } from '../lib/portfolio';
import type { PortfolioContent, PortfolioProject, PortfolioService, PortfolioCertificate, PortfolioSocial } from '../lib/portfolio';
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

function StringListField({
  id,
  label,
  values,
  onChange,
}: {
  id: string;
  label: string;
  values: string[];
  onChange: (values: string[]) => void; // eslint-disable-line no-unused-vars
}) {
  return (
    <Field
      id={id}
      label={label}
      value={values.join('\n')}
      multiline
      help="One item per line."
      onChange={(value) => onChange(value.split('\n').map((item) => item.trim()).filter(Boolean))}
    />
  );
}

function NumberRecordField({
  id,
  label,
  values,
  onChange,
}: {
  id: string;
  label: string;
  values: Record<string, number>;
  onChange: (values: Record<string, number>) => void; // eslint-disable-line no-unused-vars
}) {
  return (
    <Field
      id={id}
      label={label}
      value={Object.entries(values).map(([name, value]) => `${name}: ${value}`).join('\n')}
      multiline
      help="One entry per line in the format Name: 75."
      onChange={(value) => {
        const nextValues: Record<string, number> = {};
        value.split('\n').forEach((line) => {
          const separator = line.lastIndexOf(':');
          if (separator < 1) return;
          const name = line.slice(0, separator).trim();
          const score = Number(line.slice(separator + 1).trim());
          if (name && Number.isFinite(score)) nextValues[name] = Math.min(100, Math.max(0, score));
        });
        onChange(nextValues);
      }}
    />
  );
}

function ItemActions({ onRemove }: { onRemove: () => void }) {
  return (
    <button className="dashboard-remove" type="button" onClick={onRemove} aria-label="Remove item">
      <Trash2 size={15} /> Remove
    </button>
  );
}

function ProjectField({
  id,
  label,
  value,
  onChange,
  multiline = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
}) {
  return (
    <label className="dashboard-project-field" htmlFor={id}>
      <span className="dashboard-project-field-label">{label}</span>
      {multiline ? (
        <textarea id={id} className="dashboard-project-input" rows={3} value={value} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input id={id} className="dashboard-project-input" value={value} onChange={(event) => onChange(event.target.value)} />
      )}
    </label>
  );
}

function ProjectStatus({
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
  onChange: (value: string) => void;
}) {
  return (
    <label className="dashboard-project-field" htmlFor={id}>
      <span className="dashboard-project-field-label">{label}</span>
      <select id={id} className="dashboard-project-select" value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}

function Dashboard() {
  const [status, setStatus] = useState<DashboardStatus>('checking');
  const sectionFromPath = (): SectionId => sections.find(({ id }) => window.location.pathname.replace(/\/$/, '').endsWith(`/${id}`))?.id || 'overview';
  const [activeSection, setActiveSection] = useState<SectionId>(sectionFromPath);
  const [content, setContent] = useState<PortfolioContent | null>(null);
  const [draft, setDraft] = useState<PortfolioContent | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const syncRoute = () => setActiveSection(sectionFromPath());
    window.addEventListener('popstate', syncRoute);
    return () => window.removeEventListener('popstate', syncRoute);
  }, []);

  const navigateSection = (section: SectionId) => {
    const destination = section === 'overview' ? '/dashboard' : `/dashboard/${section}`;
    if (window.location.pathname !== destination) window.history.pushState({}, '', destination);
    setActiveSection(section);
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

  const hasChanges = useMemo(
    () => Boolean(content && draft && JSON.stringify(content) !== JSON.stringify(draft)),
    [content, draft],
  );

  const updateContent = (updater: (current: PortfolioContent) => PortfolioContent) => { // eslint-disable-line no-unused-vars
    setDraft((current) => current ? updater(current) : current);
    setSaveMessage('');
  };

  const save = async () => {
    if (!draft || isSaving || !hasChanges) return;
    setIsSaving(true);
    setSaveMessage('');
    setErrorMessage('');
    try {
      const saved = await savePortfolioContent(draft);
      setContent(saved);
      setDraft(structuredClone(saved));
      setSaveMessage('Changes saved and published.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save the portfolio.');
    } finally {
      setIsSaving(false);
    }
  };

  const signOut = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      setErrorMessage(`Unable to sign out: ${error.message}`);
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
          <div className="dashboard-welcome"><p className="dashboard-eyebrow">PORTFOLIO CONTROL ROOM</p><h2>Welcome back, {draft.profile.name}.</h2><p>Update your public site from one place. Changes are published to Supabase when you save.</p></div>
          <div className="dashboard-stat-grid">
            <div><span>Projects</span><strong>{draft.projects.length}</strong><small>Displayed on your portfolio</small></div>
            <div><span>Services</span><strong>{draft.services.length}</strong><small>Listed on your portfolio</small></div>
            <div><span>Certificates</span><strong>{draft.certificates.length}</strong><small>Published achievements</small></div>
            <div><span>Skills</span><strong>{draft.skills.frontend.length + draft.skills.backend.length + draft.skills.fullStack.length + draft.skills.tools.length}</strong><small>Across four groups</small></div>
          </div>
          <div className="dashboard-overview-note"><Check size={18} /><p><strong>Public site is connected.</strong> Saved edits are immediately available to visitors.</p></div>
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
      return (
        <div className="dashboard-form-grid">
          {(['frontend', 'backend', 'fullStack', 'tools'] as const).map((group) => (
            <StringListField key={group} id={`skills-${group}`} label={group === 'fullStack' ? 'Full stack' : group} values={draft.skills[group]} onChange={(values) => updateContent((current) => ({ ...current, skills: { ...current.skills, [group]: values } }))} />
          ))}
          <NumberRecordField id="skills-programming" label="Programming language proficiency" values={draft.skills.programmingLanguages} onChange={(values) => updateContent((current) => ({ ...current, skills: { ...current.skills, programmingLanguages: values } }))} />
          <NumberRecordField id="skills-levels" label="Skill levels" values={draft.skills.skillLevels} onChange={(values) => updateContent((current) => ({ ...current, skills: { ...current.skills, skillLevels: values } }))} />
          <NumberRecordField id="skills-arsenal" label="Displayed proficiency" values={draft.skills.arsenalLevels} onChange={(values) => updateContent((current) => ({ ...current, skills: { ...current.skills, arsenalLevels: values } }))} />
        </div>
      );
    }
    if (activeSection === 'projects') {
      return (
        <div className="dashboard-projects">
          {draft.projects.map((project, index) => (
            <article className="dashboard-project-card" key={`${project.id}-${index}`}>
              <header className="dashboard-project-card-header"><strong className="dashboard-project-card-name" title={project.name || `Project ${index + 1}`}>{project.name || `Project ${index + 1}`}</strong><ItemActions onRemove={() => updateContent((current) => ({ ...current, projects: current.projects.filter((_, itemIndex) => itemIndex !== index) }))} /></header>
              <div className="dashboard-project-card-body">
                {(['id', 'name', 'url', 'image', 'technologies'] as const).map((key) => <Field key={key} id={`project-${index}-${key}`} label={key} value={project[key]} help={key === 'image' ? 'Existing public path or asset key such as asset:crms.' : undefined} onChange={(value) => setProject(index, key, value)} />)}
                <SelectField id={`project-${index}-status`} label="Status category" value={getProjectStatusCategory(project.status)} options={[{ value: 'Uncategorized', label: 'Uncategorized' }, ...PROJECT_STATUS_CATEGORIES.map((category) => ({ value: category, label: category })), ...(project.status && !PROJECT_STATUS_CATEGORIES.some((category) => category.toLowerCase() === project.status.toLowerCase()) ? [{ value: project.status, label: `Other: ${project.status}` }] : [])]} onChange={(value) => setProject(index, 'status', value === 'Uncategorized' ? '' : value)} />
                <Field id={`project-${index}-detail`} label="Description" value={project.detail} multiline onChange={(value) => setProject(index, 'detail', value)} />
              </div>
            </article>
          ))}
          <button type="button" className="dashboard-add-button" onClick={() => updateContent((current) => ({ ...current, projects: [...current.projects, { id: `project-${Date.now()}`, name: '', detail: '', url: '', image: '', status: 'Planning', technologies: '' }] }))}><Plus size={16} /> Add project</button>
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
    <main className="portfolio-dashboard">
      <aside className="dashboard-sidebar">
        <a href="/" className="dashboard-brand"><span className="dashboard-brand-mark">JC</span><span>Portfolio<span>CONTROL ROOM</span></span></a>
        <nav className="dashboard-nav" aria-label="Dashboard sections">
          {['WORKSPACE', 'PORTFOLIO', 'SETTINGS'].map((group) => <div className="dashboard-nav-group" key={group}><div className="dashboard-sidebar-label">{group}</div>{sections.filter((section) => section.group === group).map((section) => { const Icon = section.icon; return <a key={section.id} href={section.id === 'overview' ? '/dashboard' : `/dashboard/${section.id}`} className={activeSection === section.id ? 'is-active' : ''} onClick={(event) => { event.preventDefault(); navigateSection(section.id); }} aria-current={activeSection === section.id ? 'page' : undefined}><Icon size={15} /><span>{section.label}</span>{activeSection === section.id && <ChevronRight size={14} />}</a>; })}</div>)}
        </nav>
        <div className="dashboard-sidebar-tools"><Settings2 size={15} /><span>Content management</span><small>Jay Comendador</small></div><div className="dashboard-sidebar-footer"><span className="dashboard-online-dot" /> Supabase connected</div>
      </aside>
      <section className="dashboard-main">
        <header className="dashboard-topbar">
          <div><p className="dashboard-eyebrow">ADMIN / {activeSectionTitle.toUpperCase()}</p><h1>{activeSectionTitle}</h1></div>
          <div className="dashboard-top-actions">
            <a className="dashboard-visit-link" href="/" target="_blank" rel="noreferrer">View site <ArrowUpRight size={14} /></a>
            <button type="button" className="dashboard-secondary-button" onClick={() => void signOut()}><LogOut size={15} /> Sign out</button>
          </div>
        </header>
        <div className="dashboard-content">
          <div className="dashboard-savebar">
            <div className={`dashboard-save-state${hasChanges ? ' is-dirty' : ''}`}>
              <span className="dashboard-online-dot" />
              {isSaving ? 'Saving changes…' : hasChanges ? 'Unsaved changes' : 'All changes saved'}
            </div>
            <div className="dashboard-save-actions">
              {hasChanges && <button type="button" className="dashboard-secondary-button" onClick={() => { setDraft(structuredClone(content!)); setSaveMessage(''); setErrorMessage(''); }}><RotateCcw size={14} /> Discard</button>}
              <button type="button" className="dashboard-save-button" disabled={!hasChanges || isSaving} onClick={() => void save()}>{isSaving ? <LoaderCircle className="dashboard-spinner" size={15} /> : <Save size={15} />}{isSaving ? 'Saving' : 'Save changes'}</button>
            </div>
          </div>
          {saveMessage && <p className="dashboard-feedback is-success" role="status"><Check size={15} />{saveMessage}</p>}
          {errorMessage && <p className="dashboard-feedback is-error" role="alert"><CircleAlert size={15} />{errorMessage}</p>}
          {sectionContent()}
        </div>
      </section>
    </main>
  );
}

export default Dashboard;
