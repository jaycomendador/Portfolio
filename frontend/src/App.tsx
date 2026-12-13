import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Atom, Award, Braces, ChevronRight, Code2, Coffee, Database, ExternalLink, FileText, GitBranch, Globe2, Layers, Leaf, Loader2, LogIn, Menu, Palette, PanelsTopLeft, Phone, Server, X, Monitor, Smartphone, PenTool } from 'lucide-react';
import LoginModal from './components/LoginModal/LoginModal';
import { resolvePortfolioAsset } from './portfolioData';
import { fetchPortfolioContent, isPortfolioContent } from './lib/portfolio';
import { recordPortfolioAnalyticsEvent } from './lib/analytics';
import type { PortfolioContent } from './lib/portfolio';
import { supabase } from './lib/supabase';

const trackedAnalyticsEvents = new Set<string>();

function trackAnalyticsOnce(key: string, eventType: 'portfolio_view' | 'skills_view') {
  if (!supabase || trackedAnalyticsEvents.has(key)) return;
  trackedAnalyticsEvents.add(key);
  void recordPortfolioAnalyticsEvent(eventType).catch((error: unknown) => {
    trackedAnalyticsEvents.delete(key);
    console.error('Unable to record portfolio analytics event.', error);
  });
}

function trackProjectView(projectId: string) {
  if (!supabase || !projectId.trim()) return;
  void recordPortfolioAnalyticsEvent('project_view', projectId).catch((error: unknown) => {
    console.error('Unable to record project analytics event.', error);
  });
}

const GitHubIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.5a10.5 10.5 0 0 0-3.32 20.46c.52.1.72-.22.72-.5v-1.96c-2.93.64-3.55-1.24-3.55-1.24-.48-1.22-1.17-1.55-1.17-1.55-.96-.65.07-.64.07-.64 1.06.08 1.62 1.09 1.62 1.09.94 1.61 2.47 1.14 3.07.87.1-.68.37-1.14.67-1.4-2.34-.27-4.8-1.17-4.8-5.2 0-1.15.41-2.09 1.08-2.83-.11-.27-.47-1.34.1-2.8 0 0 .88-.28 2.89 1.08A10 10 0 0 1 12 8.14c.9 0 1.8.12 2.64.36 2.01-1.36 2.89-1.08 2.89-1.08.57 1.46.21 2.53.1 2.8.67.74 1.08 1.68 1.08 2.83 0 4.04-2.47 4.92-4.82 5.18.38.33.72.97.72 1.96v2.9c0 .28.19.61.73.5A10.5 10.5 0 0 0 12 1.5Z" /></svg>;
const FacebookIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.87.24-1.46 1.5-1.46h1.6V3.96c-.28-.04-1.22-.12-2.32-.12-2.3 0-3.88 1.4-3.88 3.98V10H7.8v3h2.6v8h3.1Z" /></svg>;
const InstagramIcon = () => <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" /><circle cx="17.3" cy="6.8" r="1.1" fill="currentColor" /></svg>;
const LinkedInIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5.2 3.5a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4ZM3.3 9.5h3.8v11H3.3v-11Zm6.1 0H13v1.5h.1c.5-.9 1.7-1.8 3.5-1.8 3.8 0 4.5 2.5 4.5 5.7v5.6h-3.8v-5c0-1.2 0-2.8-1.8-2.8s-2.1 1.3-2.1 2.7v5.1H9.4v-11Z" /></svg>;
const GmailIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M3 6.6A1.6 1.6 0 0 1 5.6 5.3L7 6.4v12.1H3z" /><path fill="#34A853" d="M17 6.4l1.4-1.1A1.6 1.6 0 0 1 21 6.6v11.9h-4z" /><path fill="#EA4335" d="M3 6.6a1.6 1.6 0 0 1 2.6-1.3L12 10.2l6.4-4.9A1.6 1.6 0 0 1 21 6.6v2L12 15.5 3 8.6z" /><path fill="#FBBC04" d="M17 9.3l4-3v12.2h-4z" /></svg>;

function SocialIcon({ name }: { name: string }) {
  if (name === 'github') return <GitHubIcon />;
  if (name === 'email') return <GmailIcon />;
  if (name === 'phone') return <Phone size={21} />;
  if (name === 'facebook') return <FacebookIcon />;
  if (name === 'linkedin') return <LinkedInIcon />;
  if (name === 'instagram') return <InstagramIcon />;
  return <ExternalLink size={16} />;
}

function ServiceIcon({ name }: { name: string }) {
  const iconMap = { monitor: Monitor, smartphone: Smartphone, penTool: PenTool, layers: Layers };
  const Icon = iconMap[name] || Layers;
  return <Icon size={23} />;
}

const skillIconMap = {
  HTML5: [Code2, '#e34f26'], CSS3: [Code2, '#1572b6'], 'React.js': [Atom, '#61dafb'], 'React Native': [Atom, '#61dafb'],
  Java: [Coffee, '#ed8b00'], Python: [Code2, '#3776ab'], 'Node.js': [Code2, '#539e43'], 'REST APIs': [Globe2, '#8da4bd'],
  MySQL: [Database, '#00758f'], PHP: [Code2, '#777bb4'], MongoDB: [Leaf, '#47a248'], 'MERN Stack': [Layers, '#8b5cf6'],
  Figma: [Palette, '#f24e1e'], 'Git/GitHub': [GitBranch, '#f05032'],
};
function TechIcon({ name }) { const [Icon, color] = skillIconMap[name] || [Code2, '#9aa8bb']; return <span className="arsenal-item-icon" style={{ '--skill-icon-color': color } as CSSProperties} aria-hidden="true"><Icon size={15} strokeWidth={2.2} /></span>; }
function AnimatedName({ name }: { name: string }) { return <span className="interactive-name" tabIndex={0} aria-label={name}>{Array.from(name).map((letter, index) => <span className="interactive-name-letter" key={`${letter}-${index}`} style={{ '--glyph-index': index } as CSSProperties} aria-hidden="true">{letter === ' ' ? '\u00a0' : letter}</span>)}</span>; }

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [portfolioData, setPortfolioData] = useState<PortfolioContent | null>(null);
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [activeSection, setActiveSection] = useState('home');
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [selectedCertificate, setSelectedCertificate] = useState(null);
  const [certificateZoomed, setCertificateZoomed] = useState(false);
  const [certificateClosing, setCertificateClosing] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const projectsSliderRef = useRef<HTMLDivElement | null>(null);
  const certificateDialogRef = useRef<HTMLElement | null>(null);
  const certificateCloseButtonRef = useRef<HTMLButtonElement | null>(null);
  const certificateTriggerRef = useRef<HTMLButtonElement | null>(null);
  const certificateCloseTimerRef = useRef<number | undefined>(undefined);
  const closeCertificateRef = useRef<() => void>(() => {});
  const closeCertificate = () => {
    if (!selectedCertificate || certificateClosing) return;
    setCertificateClosing(true);
    certificateCloseTimerRef.current = window.setTimeout(() => {
      setSelectedCertificate(null);
      setCertificateClosing(false);
      setCertificateZoomed(false);
    }, 180);
  };
  const slideProjects = (direction: number) => {
    const slider = projectsSliderRef.current;
    if (!slider) return;
    const cardWidth = slider.querySelector<HTMLElement>('.project-card')?.getBoundingClientRect().width || slider.clientWidth;
    const gap = Number.parseFloat(getComputedStyle(slider).columnGap) || 0;
    slider.scrollBy({ left: direction * (cardWidth + gap), behavior: 'smooth' });
  };
  useEffect(() => { closeCertificateRef.current = closeCertificate; });
  useEffect(() => {
    let active = true;
    let revealTimer: number | undefined;
    const loadingStartedAt = performance.now();
    const minimumLoadingTime = 2300;

    const finish = (data: PortfolioContent | null, error: string) => {
      const remainingTime = Math.max(0, minimumLoadingTime - (performance.now() - loadingStartedAt));
      revealTimer = window.setTimeout(() => {
        if (!active) return;
        if (data) setPortfolioData(data);
        setLoadError(error);
        setIsLoading(false);
      }, remainingTime);
    };

    fetchPortfolioContent()
      .then((data) => finish(data, ''))
      .catch((error: unknown) => finish(null, error instanceof Error ? error.message : 'Unable to load portfolio content.'));

    return () => {
      active = false;
      window.clearTimeout(revealTimer);
    };
  }, [loadAttempt]);
  useEffect(() => {
    document.documentElement.dataset.theme = 'dark';
  }, []);
  useEffect(() => {
    if (portfolioData) trackAnalyticsOnce('portfolio-view', 'portfolio_view');
  }, [portfolioData]);
  useEffect(() => {
    if (!supabase) return undefined;
    const channel = supabase.channel('portfolio-content-live-updates')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'portfolio_content', filter: 'id=eq.main' }, (payload) => {
        const updatedContent = (payload.new as { content?: unknown }).content;
        if (isPortfolioContent(updatedContent)) setPortfolioData(updatedContent);
      })
      .subscribe();
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void fetchPortfolioContent().then(setPortfolioData).catch(() => {});
    };
    window.addEventListener('focus', refreshWhenVisible);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      window.removeEventListener('focus', refreshWhenVisible);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
      void supabase.removeChannel(channel);
    };
  }, []);
  useEffect(() => {
    const animatedItems = document.querySelectorAll<HTMLElement>('[data-scroll-animation], .portfolio-page > section[id], .github-activity-section');
    const motionBySection = { home: 'zoom', about: 'rise', skills: 'flip', works: 'slide', services: 'rise', certificates: 'zoom', connect: 'slide' };
    animatedItems.forEach((item) => {
      if (item.matches('.portfolio-page > section[id], .github-activity-section')) item.dataset.scrollMotion = motionBySection[item.id] || (item.classList.contains('github-activity-section') ? 'zoom' : 'rise');
    });
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle('is-visible', entry.isIntersecting);
      });
    }, { threshold: 0.08 });
    animatedItems.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [portfolioData]);
  useEffect(() => {
  const sections = ['home', 'about', 'services', 'works', 'skills', 'connect'].map((id) => document.getElementById(id)).filter(Boolean);
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.target.id === 'skills' && entry.isIntersecting)) {
        trackAnalyticsOnce('skills-view', 'skills_view');
      }
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActiveSection(visible.target.id);
    }, { rootMargin: '-20% 0px -55% 0px', threshold: [0.05, 0.2, 0.45] });
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [portfolioData]);
  useEffect(() => {
    if (!selectedProject) return undefined;
    trackProjectView(selectedProject.id);
    const closeOnEscape = (event) => { if (event.key === 'Escape') setSelectedProject(null); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [selectedProject]);
  useEffect(() => {
    if (!selectedCertificate) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    certificateCloseButtonRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeCertificateRef.current();
        return;
      }
      if (event.key === 'Tab') {
        const focusable = certificateDialogRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], iframe') || [];
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
      window.clearTimeout(certificateCloseTimerRef.current);
      certificateTriggerRef.current?.focus();
    };
  }, [selectedCertificate]);
  useEffect(() => {
    const scene = document.querySelector<HTMLElement>('.portfolio-world');
    if (!scene || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const move = (event) => {
      const bounds = scene.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      scene.style.setProperty('--world-tilt-x', `${(-y * 5).toFixed(2)}deg`);
      scene.style.setProperty('--world-tilt-y', `${(x * 7).toFixed(2)}deg`);
    };
    const reset = () => {
      scene.style.setProperty('--world-tilt-x', '0deg');
      scene.style.setProperty('--world-tilt-y', '0deg');
    };
    scene.addEventListener('pointermove', move);
    scene.addEventListener('pointerleave', reset);
    return () => {
      scene.removeEventListener('pointermove', move);
      scene.removeEventListener('pointerleave', reset);
    };
  }, [portfolioData]);
  if (isLoading) {
    return <main className="portfolio-page dark-mode"><div className="portfolio-loader" role="status" aria-label="Loading portfolio content"><div className="portfolio-loader-copy"><span className="portfolio-loader-label">WELCOME TO MY PORTFOLIO</span><h1>Loading portfolio</h1><p className="portfolio-loader-second-greeting">Hello there! Glad you&apos;re here.</p></div><div className="portfolio-loader-track" aria-hidden="true"><span /></div></div></main>;
  }
  if (!portfolioData) {
    return <main className="portfolio-page dark-mode portfolio-data-error"><div><p className="eyebrow">PORTFOLIO CONTENT</p><h1>Unable to load the portfolio</h1><p role="alert">{loadError || 'No portfolio content was returned from Supabase.'}</p><button type="button" className="button secondary" onClick={() => { setPortfolioData(null); setLoadError(''); setIsLoading(true); setLoadAttempt((attempt) => attempt + 1); }}>Try again <ArrowRight size={14} /></button></div></main>;
  }

  const portfolioContent = portfolioData.profile;
  const { projects, certificates } = portfolioData;
  const frontendSkills = portfolioData.skills.frontend;
  const professionalSkills = portfolioData.skills.tools;
  const fullStackSkills = portfolioData.skills.fullStack;
  const backendSkills = portfolioData.skills.backend;
  const links = [['Home', '#home'], ['About', '#about'], ['Projects', '#works'], ['Services', '#services'], ['Certificates', '#certificates'], ['Contact', '#connect']];
  const clientCount = Math.max(0, portfolioContent.clients || 0);
  const deployedWebsiteCount = projects.filter((project) => project.status.toLowerCase() === 'live' && /^https?:\/\//i.test(project.url)).length;
  const programmingLanguages = Object.entries(portfolioData.skills.programmingLanguages);
  const backendMarqueeSkills = [...backendSkills, ...programmingLanguages.map(([language]) => language), ...fullStackSkills];
  const programmingLanguagePercentages = portfolioData.skills.programmingLanguages;
  const arsenalLevels = portfolioData.skills.arsenalLevels;
  const marqueePercent = (skill: string) => programmingLanguagePercentages[skill] ?? arsenalLevels[skill] ?? 0;
  return (
    <main className="portfolio-page dark-mode" aria-busy={isLoading}>
      {isLoading && <div className="portfolio-loader" role="status" aria-label={`Welcome to ${portfolioContent.fullName || portfolioContent.name}'s portfolio`}><div className="portfolio-loader-copy"><span className="portfolio-loader-label">WELCOME TO MY PORTFOLIO</span><h1>Hi, I&apos;m <span>{portfolioContent.name}</span></h1><p className="portfolio-loader-second-greeting">Hello there! Glad you&apos;re here.</p></div><div className="portfolio-loader-track" aria-hidden="true"><span /></div></div>}
      <header className="site-header shell">
          <a className="brand" href="#home"><img src="/logo.png" alt="" /><span>{portfolioContent.fullName || portfolioContent.name}</span></a>
          <nav className={menuOpen ? 'nav-links open' : 'nav-links'} aria-label="Main navigation">{links.map(([label, href]) => <a onClick={() => setMenuOpen(false)} href={href} key={label} className={activeSection === href.slice(1) ? 'active' : ''} aria-current={activeSection === href.slice(1) ? 'location' : undefined}>{label}</a>)}</nav>
          <div className="social-links" aria-label="Social links">{portfolioData.socials.filter((social) => ['facebook', 'linkedin', 'instagram'].includes(social.icon)).map((social) => <a key={social.id} href={social.url} target="_blank" rel="noreferrer" aria-label={social.label}><SocialIcon name={social.icon} /></a>)}</div>
          <a className="header-cta" href="#connect">Let&apos;s Work Together <ArrowRight size={14} /></a>
          <button className="menu-button" aria-label="Toggle menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
        </header>
      <section className="hero-section" id="home">
        
        <div className="hero shell">
          <div className="hero-copy">
            <p className="eyebrow hero-badge"><span aria-hidden="true">✦</span> BUILDING DIGITAL PRODUCTS FOR A BETTER TOMORROW</p>
            <h1>Hi, I&apos;m<br /><AnimatedName name={portfolioContent.name} /></h1>
            <h2>{portfolioContent.role}</h2>
            <p className="intro">{portfolioContent.intro}</p>
            <div className="hero-actions"><a className="button primary" href="#works">View My Work <ArrowRight size={14} /></a><a className="button secondary" href={portfolioContent.resume} target="_blank" rel="noreferrer"><FileText size={14} /> Download Resume</a></div>
            <div className="hero-secondary-links"><a href="#services">Explore Services <ArrowRight size={12} /></a></div>
          </div>
          <div className="portfolio-world react-atom-scene" aria-label={`${portfolioContent.name} portrait`}>
            <div className="hero-scroll-object"><img className="hero-editorial-portrait" src={resolvePortfolioAsset(portfolioContent.portrait)} alt={`${portfolioContent.name} portrait`} /></div>
            <svg className="hero-orbit-label" viewBox="0 0 500 500" aria-hidden="true" focusable="false">
              <defs><path id="hero-orbit-circle" d="M250 250 m-220 0 a220 220 0 1 1 440 0 a220 220 0 1 1 -440 0" /></defs>
              <g className="hero-orbit-label-spin">
                <text><textPath href="#hero-orbit-circle">FRONTEND &#8226; BACKEND &#8226; FULL STACK &#8226; FRONTEND &#8226; BACKEND &#8226; FULL STACK &#8226;</textPath></text>
              </g>
            </svg>
            <span className="hero-float hero-float-react" aria-hidden="true">React.js</span>
            <span className="hero-float hero-float-design" aria-hidden="true">UI / UX</span>
          </div>
          <div className="hero-stats" aria-label="Portfolio statistics">
            <article><div><strong>{portfolioContent.experience || '4 Years'}</strong></div><span>Experience</span></article>
            <article><div><strong>{projects.length}</strong></div><span>Projects delivered</span></article>
            <article><div><strong>{clientCount}</strong></div><span>Happy clients</span></article>
            <article><div><strong>{deployedWebsiteCount}</strong></div><span>Live websites</span></article>
          </div>
        </div>      </section>
      <section className="about-section" id="about"><div className="shell about-grid"><div className="about-portrait" data-scroll-animation><img src={resolvePortfolioAsset(portfolioContent.portrait)} alt={`${portfolioContent.name} portrait`} loading="lazy" /></div><article className="about-card" data-scroll-animation><p className="eyebrow">GET TO KNOW ME</p><h2>About Me</h2><h3 className="about-profile-name">{portfolioContent.name}</h3><p className="about-profile-role">{portfolioContent.role}</p><p className="about-description">{portfolioContent.about}</p><a href="#certificates" className="button outline">View certificates <ChevronRight size={14} /></a></article></div></section>
      <section className="skills-section" id="skills"><div className="shell"><div className="arsenal-heading"><h2><span className="arsenal-heading-icon" aria-hidden="true"><Code2 size={18} /></span> Tools I Use to Build Great Products</h2><small>/ stack</small></div><div className="skills-marquee" role="img" aria-label={`Frontend: ${frontendSkills.map((skill) => `${skill} ${marqueePercent(skill)}%`).join(', ')}. Backend: ${backendMarqueeSkills.map((skill) => `${skill} ${marqueePercent(skill)}%`).join(', ')}`}><div className="skills-marquee-row"><span className="skills-marquee-label">FRONTEND</span><div className="skills-marquee-window"><div className="skills-marquee-track">{[...frontendSkills, ...frontendSkills].map((skill, index) => <span className="skills-marquee-chip" key={`frontend-${skill}-${index}`} aria-hidden="true">{skill}<small>{marqueePercent(skill)}%</small></span>)}</div></div></div><div className="skills-marquee-row"><span className="skills-marquee-label">BACKEND</span><div className="skills-marquee-window"><div className="skills-marquee-track reverse">{[...backendMarqueeSkills, ...backendMarqueeSkills].map((skill, index) => <span className="skills-marquee-chip" key={`backend-${skill}-${index}`} aria-hidden="true">{skill}<small>{marqueePercent(skill)}%</small></span>)}</div></div></div><div className="skills-marquee-row"><span className="skills-marquee-label">DESIGN</span><div className="skills-marquee-window"><div className="skills-marquee-track">{[...professionalSkills, ...professionalSkills].map((skill, index) => <span className="skills-marquee-chip" key={`design-${skill}-${index}`} aria-hidden="true">{skill}<small>{marqueePercent(skill)}%</small></span>)}</div></div></div></div><div className="arsenal-grid"><div className="arsenal-column"><h3><span className="arsenal-section-icon frontend-icon" aria-hidden="true"><PanelsTopLeft size={14} /></span> Frontend</h3><ul>{frontendSkills.map((skill) => <li key={skill}><span className="arsenal-skill-name"><TechIcon name={skill} />{skill}</span><small>{arsenalLevels[skill]}%</small></li>)}</ul><h3 className="arsenal-subheading"><span className="arsenal-section-icon languages-icon" aria-hidden="true"><Braces size={14} /></span> Programming Languages</h3><div className="language-proficiency-list">{programmingLanguages.map(([language, level]) => <div className="language-proficiency" key={String(language)}><span className="language-proficiency-name"><TechIcon name={String(language)} />{String(language)}</span><div className="proficiency-track"><span style={{ width: `${Math.min(100, Math.max(0, Number(level) || 0))}%` }} /></div><small>{String(level)}%</small></div>)}</div></div><div className="arsenal-column"><h3><span className="arsenal-section-icon backend-icon" aria-hidden="true"><Server size={14} /></span> Backend</h3><ul>{backendSkills.map((skill) => <li key={skill}><span className="arsenal-skill-name"><TechIcon name={skill} />{skill}</span><small>{arsenalLevels[skill]}%</small></li>)}</ul><h3 className="arsenal-subheading"><span className="arsenal-section-icon fullstack-icon" aria-hidden="true"><Layers size={14} /></span> Full Stack</h3><ul>{fullStackSkills.map((skill) => <li key={skill}><span className="arsenal-skill-name"><TechIcon name={skill} />{skill}</span><small>{arsenalLevels[skill]}%</small></li>)}</ul><h3 className="arsenal-subheading"><span className="arsenal-section-icon design-icon" aria-hidden="true"><Palette size={14} /></span> Design &amp; Tools</h3><ul>{professionalSkills.map((skill) => <li key={skill}><span className="arsenal-skill-name"><TechIcon name={skill} />{skill}</span><small>{arsenalLevels[skill]}%</small></li>)}</ul></div></div></div></section>

      <section className="content-section" id="works">
        <div className="shell projects-shell">
          <div className="projects-heading-row"><div className="arsenal-heading"><h2>Recent Projects</h2><small>/ work</small></div><div className="projects-slider-tools"><p className="project-count">{projects.length} projects</p><div className="project-slider-controls" aria-label="Project slides"><button type="button" onClick={() => slideProjects(-1)} aria-label="Show previous projects"><ArrowLeft size={16} /></button><button type="button" onClick={() => slideProjects(1)} aria-label="Show next projects"><ArrowRight size={16} /></button></div></div></div>
          <div className="project-grid" id="project-list" ref={projectsSliderRef} aria-label={`All ${projects.length} portfolio projects`}>
            {projects.map((project) => {
              const liveUrl = /^https?:\/\//i.test(project.url || '') ? project.url : '';
              const technologies = project.technologies.split(',').map((technology) => technology.trim()).filter(Boolean);
              return <article className="project-card" key={project.id || project.name}>
                <div className="project-card-media">{project.image.trim() ? <img src={resolvePortfolioAsset(project.image)} alt={`${project.name || 'Project'} preview`} loading="lazy" /> : <div className="project-card-placeholder" aria-hidden="true"><Code2 size={28} /></div>}</div>
                <div className="project-card-body">
                  <div className="project-card-heading"><span className="project-index">{String(projects.indexOf(project) + 1).padStart(2, '0')}</span><h3>{project.name || 'Untitled project'}</h3></div>
                  <p className="project-card-description">{project.detail || 'Project details coming soon.'}</p>
                  {technologies.length > 0 && <ul className="project-tech-list" aria-label="Technologies">{technologies.slice(0, 3).map((technology) => <li key={technology}>{technology}</li>)}{technologies.length > 3 && <li>+{technologies.length - 3}</li>}</ul>}
                  <div className="project-card-actions"><button className="project-details-link" type="button" onClick={() => setSelectedProject(project)}>Details <ChevronRight size={13} /></button>{liveUrl && <a className="project-visit-link" href={liveUrl} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${project.name || 'project'}`}>Visit <ExternalLink size={12} /></a>}</div>
                </div>
              </article>;
            })}
            {!projects.length && <p className="project-list-empty">No projects to show yet.</p>}
          </div>
        </div>
      </section>
      <section className="services-section" id="services"><div className="shell"><div className="section-title left"><p className="eyebrow">WHAT I CAN DO</p><h2>From Ideas to Impactful Products</h2><span>From the first sketch to a polished, working product.</span></div><div className="services-grid">{portfolioData.services.map((service, index) => <article className="service-card" data-scroll-animation key={service.id}><div className="service-icon"><ServiceIcon name={service.icon} /></div><span className="service-number">{String(index + 1).padStart(2, '0')}</span><h3>{service.title}</h3><p>{service.description}</p><div className="service-tags">{service.tags.map((tag) => <span key={tag}>{tag}</span>)}</div></article>)}</div><a className="services-cta" href="#connect">Have a project in mind? <span>Let&apos;s talk <ArrowRight size={14} /></span></a></div></section>
      <section className="certificates-section" id="certificates">
        <div className="shell">
          <div className="section-title certificate-section-heading"><p className="eyebrow">LEARNING &amp; ACHIEVEMENTS</p><h2>Achievements &amp; Certificates</h2><span>A selection of milestones, recognition, and learning.</span></div>
          {certificates.length ? <>
            <div className="certificate-gallery">
              {certificates.map((certificate, index) => <article className={`certificate-gallery-card${selectedCertificate?.id === certificate.id ? ' is-selected' : ''}`} key={certificate.id}>
                <button className="certificate-gallery-select" type="button" onClick={(event) => { certificateTriggerRef.current = event.currentTarget; setCertificateClosing(false); setCertificateZoomed(false); setSelectedCertificate(certificate); }} aria-label={`View ${certificate.title} certificate`} aria-pressed={selectedCertificate?.id === certificate.id}>
                  <span className="certificate-gallery-cover">
                    {certificate.fileType === 'application/pdf' ? <span className="certificate-gallery-pdf"><FileText size={30} /><small>PDF CERTIFICATE</small></span> : <img src={certificate.fileData} alt={`${certificate.title} certificate`} />}
                    <span className="certificate-gallery-index">{String(index + 1).padStart(2, '0')}</span>
                  </span>
                  <span className="certificate-gallery-info"><strong>{certificate.title}</strong><span>{certificate.issuer}</span>{certificate.issued && <small>{certificate.issued}</small>}</span>
                  <span className="certificate-gallery-action">View certificate <ChevronRight size={14} /></span>
                </button>
              </article>)}
            </div>
          </> : <div className="certificates-empty"><Award size={28} /><p>Certificates will be added here soon.</p></div>}
        </div>
      </section>
      {selectedCertificate && <div className={`certificate-modal-backdrop${certificateClosing ? ' is-closing' : ''}`} onClick={(event) => { if (event.target === event.currentTarget) closeCertificate(); }}>
        <section ref={certificateDialogRef} className={`certificate-modal${certificateClosing ? ' is-closing' : ''}`} role="dialog" aria-modal="true" aria-labelledby="certificate-modal-title" aria-describedby="certificate-modal-meta">
          <header><div><h2 id="certificate-modal-title">{selectedCertificate.title}</h2><p id="certificate-modal-meta">{selectedCertificate.issuer}{selectedCertificate.issued ? ` · ${selectedCertificate.issued}` : ''}</p></div><button ref={certificateCloseButtonRef} type="button" onClick={closeCertificate} aria-label="Close certificate"><X size={19} /></button></header>
          <div className={`certificate-modal-content${certificateZoomed ? ' is-zoomed' : ''}`}>
            {selectedCertificate.fileType === 'application/pdf'
              ? <iframe src={selectedCertificate.fileData} title={`${selectedCertificate.title} certificate`} />
              : <img src={selectedCertificate.fileData} alt={`${selectedCertificate.title} certificate`} style={certificateZoomed ? { width: '140%', maxWidth: 'none', maxHeight: 'none' } : undefined} />}
          </div>
          <footer>
            {selectedCertificate.credentialUrl && <a href={selectedCertificate.credentialUrl} target="_blank" rel="noreferrer">Verify credential <ExternalLink size={14} /></a>}
            {selectedCertificate.fileType === 'application/pdf' && <a href={selectedCertificate.fileData} target="_blank" rel="noreferrer">Open PDF <ExternalLink size={14} /></a>}
            {selectedCertificate.fileType !== 'application/pdf' && <button type="button" className="certificate-zoom-button" onClick={() => setCertificateZoomed((zoomed) => !zoomed)}>{certificateZoomed ? 'Fit to screen' : 'Zoom in'}</button>}
          </footer>
        </section>
      </div>}
      <section className="connect-section" id="connect"><div className="shell"><div className="connect-heading"><h2><span></span>Contact</h2><small>/contact</small></div><ContactForm email={portfolioContent.email} /><div className="connect-grid">{portfolioData.socials.map((social) => { const external = /^https?:\/\//i.test(social.url); return <a className={`connect-card connect-card-${social.icon}`} href={social.url} key={social.id} target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined}><span className={`connect-icon connect-icon-${social.icon}`}><SocialIcon name={social.icon} /></span><span><strong>{social.label}</strong><small>{social.detail}</small></span>{social.icon === 'phone' ? <ArrowRight size={14} /> : <ExternalLink size={14} />}</a>; })}</div></div></section>
      <footer className="site-footer shell">
        <div className="footer-main">
          <div className="footer-brand-column">
            <a className="footer-brand" href="#home"><img src="/logo.png" alt="" aria-hidden="true" /><span>{portfolioContent.fullName || portfolioContent.name}</span></a>

            <div className="footer-socials" aria-label="Social links">
              {portfolioData.socials.filter((social) => ['github', 'linkedin', 'instagram', 'facebook'].includes(social.icon)).map((social) => <a key={social.id} href={social.url} target="_blank" rel="noreferrer" aria-label={social.label}><SocialIcon name={social.icon} /></a>)}
            </div>
            <a href="#login" className="footer-login-button flex items-center gap-2 mt-4 px-4 py-2 rounded-lg border border-zinc-700 bg-zinc-900/50 text-zinc-200 text-xs font-medium hover:bg-zinc-800 hover:text-white transition-colors" onClick={(e) => { e.preventDefault(); setLoginModalOpen(true); }}>
              <LogIn size={14} strokeWidth={2} /> Login
            </a>
          </div>
          <nav className="footer-link-column" aria-label="Explore">
            <h3>Explore</h3>
            {links.map(([label, href]) => <a key={label} href={href}>{label}</a>)}
          </nav>
          <nav className="footer-link-column" aria-label="Connect">
            <h3>Connect</h3>
            <a href="#connect">Contact</a>
            <a href="#certificates">Certificates</a>
            <a href={`mailto:${portfolioContent.email}`}>Email</a>
            <a href={`tel:${portfolioContent.phone.replace(/[^\d+]/g, '')}`}>Phone</a>
          </nav>
          <nav className="footer-link-column" aria-label="Resources">
            <h3>Resources</h3>
            <a href={portfolioContent.resume} target="_blank" rel="noreferrer">Resume</a>
            <a href="#home">Back to top</a>
          </nav>
        </div>
        <div className="footer-bottom"><span>&copy; {new Date().getFullYear()} {portfolioContent.fullName || portfolioContent.name}</span></div>
      </footer>
      <LoginModal isOpen={loginModalOpen} onClose={() => setLoginModalOpen(false)} />
      <div className={`project-detail-scrim${selectedProject ? ' is-open' : ''}`} aria-hidden="true" onClick={() => setSelectedProject(null)} />
      <aside className={`project-detail-panel${selectedProject ? ' is-open' : ''}`} role="dialog" aria-modal="true" aria-label={selectedProject ? `${selectedProject.name} project details` : 'Project details'} aria-hidden={!selectedProject} inert={!selectedProject}>
        <button className="project-detail-close" type="button" onClick={() => setSelectedProject(null)} aria-label="Close project details"><X size={18} /></button>
        {selectedProject && <><p className="eyebrow">PROJECT DETAILS</p>{selectedProject.image && <div className="project-detail-image"><img src={resolvePortfolioAsset(selectedProject.image)} alt="" /></div>}<div className="project-text-heading"><h2>{selectedProject.name}</h2></div><p className="project-detail-description">{selectedProject.detail || 'Project details coming soon.'}</p>{selectedProject.technologies && <div className="project-detail-meta"><span>TECHNOLOGIES</span><p>{selectedProject.technologies}</p></div>}{selectedProject.url && /^https?:\/\//i.test(selectedProject.url) && <a className="button primary project-detail-link" href={selectedProject.url} target="_blank" rel="noopener noreferrer">Visit project <ExternalLink size={14} /></a>}</>}
      </aside>

    </main>
  );
}

function ContactForm({ email }: { email: string }) {
  const [isSending, setIsSending] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSending) return;

    const formElement = event.currentTarget;
    const formData = new FormData(formElement);
    const payload = {
      name: String(formData.get('name') || '').trim(),
      email: String(formData.get('email') || '').trim(),
      message: String(formData.get('message') || '').trim(),
    };

    setIsSending(true);
    setFeedback(null);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();

      if (!response.ok) {
        setFeedback({
          type: 'error',
          message: typeof result.message === 'string' ? result.message : 'Unable to send your message. Please try again.',
        });
        return;
      }

      formElement.reset();
      setFeedback({
        type: 'success',
        message: typeof result.message === 'string' ? result.message : 'Thanks — your message has been sent.',
      });
    } catch (error) {
      console.error('Contact form submission failed.', error);
      setFeedback({ type: 'error', message: 'Unable to reach the contact service. Please try again later.' });
    } finally {
      setIsSending(false);
    }
  };

  return <form className="reference-contact-form" aria-label={`Contact ${email}`} onSubmit={submit}>
    <div className="reference-contact-fields"><label>Your name<input name="name" autoComplete="name" maxLength={120} required placeholder="Name" /></label><label>Email address<input name="email" type="email" autoComplete="email" maxLength={254} required placeholder="you@example.com" /></label></div>
    <label>Tell me about your project<textarea name="message" rows={4} maxLength={10000} required placeholder="A few details about what you have in mind…" /></label>
    {feedback && <p className={`form-status ${feedback.type}`} role={feedback.type === 'error' ? 'alert' : 'status'}>{feedback.message}</p>}
    <button className="button primary" type="submit" disabled={isSending}>{isSending ? <><Loader2 size={15} className="spin" /> Sending message…</> : <>Send message <ArrowRight size={15} /></>}</button>
  </form>;
}





