import { RefreshCw } from 'lucide-react';
import type { PortfolioAnalyticsRow } from '../lib/analytics';
import type { PortfolioContent, PortfolioProject } from '../lib/portfolio';

type Props = {
  rows: PortfolioAnalyticsRow[];
  skills: PortfolioContent['skills'];
  projects: PortfolioProject[];
  loading: boolean;
  error: string;
  onRetry: () => void;
};

const DAY_COUNT = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const DONUT_RADIUS = 42;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;
const viewSeries = [
  { type: 'portfolio_view', label: 'Portfolio', color: '#58a0ff' },
  { type: 'project_view', label: 'Project details', color: '#70d4a0' },
  { type: 'skills_view', label: 'Skills section', color: '#c4a0ff' },
] as const;

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const normalizeLanguage = (value: string) => value.toLowerCase().trim();

function getReadiness(skills: PortfolioContent['skills'], projects: PortfolioProject[]) {
  const listedSkills = [
    ...skills.frontend,
    ...skills.backend,
    ...skills.fullStack,
    ...skills.tools,
  ].map(normalize);
  const listedLanguages = Object.keys(skills.programmingLanguages).map(normalizeLanguage);
  const hasLanguage = (...aliases: string[]) => aliases.some((alias) => listedLanguages.includes(normalizeLanguage(alias)));
  const hasSkill = (...aliases: string[]) => aliases.some((alias) => listedSkills.includes(normalize(alias)));
  const frontendAliases = ['HTML', 'HTML5', 'CSS', 'CSS3', 'JavaScript', 'TypeScript', 'React', 'React.js', 'Vue.js', 'Angular', 'Svelte', 'SolidJS', 'Astro', 'Next.js', 'Tailwind CSS', 'Sass', 'Bootstrap', 'MERN Stack'];
  const backendAliases = ['Node.js', 'Express', 'NestJS', 'PHP', 'Laravel', 'Python', 'Django', 'Flask', 'FastAPI', 'Java', 'Spring Boot', 'Go', '.NET', 'MERN Stack'];
  const dataAliases = ['MySQL', 'PostgreSQL', 'SQLite', 'SQL Server', 'MongoDB', 'Firebase', 'Redis'];
  const backendLanguageMatches = [
    { languages: ['JavaScript', 'TypeScript'], runtimes: ['Node.js', 'Express', 'NestJS', 'MERN Stack'] },
    { languages: ['PHP'], runtimes: ['PHP', 'Laravel'] },
    { languages: ['Python'], runtimes: ['Python', 'Django', 'Flask', 'FastAPI'] },
    { languages: ['Java'], runtimes: ['Java', 'Spring Boot'] },
    { languages: ['C#'], runtimes: ['.NET', 'ASP.NET'] },
    { languages: ['Go'], runtimes: ['Go'] },
    { languages: ['Ruby'], runtimes: ['Ruby', 'Ruby on Rails'] },
    { languages: ['Rust'], runtimes: ['Rust'] },
    { languages: ['Kotlin'], runtimes: ['Ktor', 'Spring Boot'] },
    { languages: ['Swift'], runtimes: ['Vapor'] },
    { languages: ['Dart'], runtimes: ['Dart Frog', 'Serverpod'] },
    { languages: ['Scala'], runtimes: ['Play Framework', 'Akka HTTP'] },
    { languages: ['Perl'], runtimes: ['Mojolicious', 'Dancer'] },
    { languages: ['Elixir'], runtimes: ['Phoenix'] },
    { languages: ['Haskell'], runtimes: ['Yesod', 'Servant'] },
  ].some(({ languages, runtimes }) => languages.some((language) => hasLanguage(language)) && runtimes.some((runtime) => hasSkill(runtime)));
  const frontendLanguageListed = hasLanguage('JavaScript', 'TypeScript');
  const hasAny = (value: string, aliases: string[]) => {
    const normalized = normalize(value);
    return aliases.some((alias) => normalized.includes(normalize(alias)));
  };
  const fullStackProjects = projects.filter((project) => {
    const technologies = project.technologies;
    return hasAny(technologies, frontendAliases)
      && (hasAny(technologies, backendAliases) || hasAny(technologies, dataAliases));
  }).length;
  const dimensions = [
    {
      label: 'Frontend',
      completed: [
        hasSkill('HTML', 'HTML5'),
        hasSkill('CSS', 'CSS3'),
        frontendLanguageListed,
        hasSkill('React', 'React.js', 'Vue.js', 'Angular', 'Svelte', 'SolidJS', 'Astro', 'Next.js', 'Tailwind CSS', 'Sass', 'Bootstrap', 'MERN Stack'),
      ].filter(Boolean).length,
      total: 4,
      detail: frontendLanguageListed
        ? 'Markup, styles, language, and UI framework listed'
        : 'Add JavaScript or TypeScript to Programming Languages',
    },
    {
      label: 'Backend',
      completed: [
        hasSkill('Node.js', 'Express', 'NestJS', 'PHP', 'Laravel', 'Python', 'Django', 'Flask', 'FastAPI', 'Java', 'Spring Boot', 'Go', '.NET', 'MERN Stack'),
        hasSkill('REST APIs', 'GraphQL', 'Express', 'NestJS', 'Laravel', 'Django', 'Flask', 'FastAPI', 'Spring Boot', 'MERN Stack'),
        backendLanguageMatches,
      ].filter(Boolean).length,
      total: 3,
      detail: backendLanguageMatches
        ? 'Backend language is listed with a matching runtime'
        : 'List a backend language and matching runtime',
    },
    {
      label: 'Data layer',
      completed: [
        hasSkill('MySQL', 'PostgreSQL', 'SQLite', 'SQL Server'),
        hasSkill('MongoDB', 'Firebase', 'Redis'),
      ].filter(Boolean).length,
      total: 2,
      detail: 'Relational and non-relational storage',
    },
    {
      label: 'Project evidence',
      completed: Math.min(fullStackProjects, 2),
      total: 2,
      detail: `${fullStackProjects} project${fullStackProjects === 1 ? '' : 's'} list both UI and server/data technologies`,
    },
  ].map((dimension) => ({
    ...dimension,
    percent: Math.round((dimension.completed / dimension.total) * 100),
  }));
  const score = Math.round(dimensions.reduce((sum, dimension) => sum + dimension.percent, 0) / dimensions.length);
  const summary = score >= 80
    ? 'Strong portfolio coverage'
    : score >= 55
      ? 'Building portfolio coverage'
      : 'More evidence to add';

  return { dimensions, score, summary };
}

function dateLabel(day: string) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export default function DashboardAnalytics({ rows, skills, projects, loading, error, onRetry }: Props) {
  const today = new Date();
  const days = Array.from({ length: DAY_COUNT }, (_, index) => {
    const date = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    date.setTime(date.getTime() - (DAY_COUNT - index - 1) * DAY_MS);
    return date.toISOString().slice(0, 10);
  });
  const countFor = (eventType: PortfolioAnalyticsRow['event_type']) => rows
    .filter((row) => row.event_type === eventType)
    .reduce((total, row) => total + row.view_count, 0);
  const dailyCounts = viewSeries.map((series) => ({
    ...series,
    values: days.map((day) => rows
      .filter((row) => row.view_date === day && row.event_type === series.type)
      .reduce((total, row) => total + row.view_count, 0)),
  }));
  const maxDailyViews = Math.max(1, ...dailyCounts.flatMap((series) => series.values));
  const projectCounts = new Map<string, number>();
  rows.forEach((row) => {
    if (row.event_type === 'project_view' && row.project_id) {
      projectCounts.set(row.project_id, (projectCounts.get(row.project_id) ?? 0) + row.view_count);
    }
  });
  const topProjects = [...projectCounts.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, 5)
    .map(([id, count]) => ({ id, name: projects.find((project) => project.id === id)?.name || id, count }));
  const readiness = getReadiness(skills, projects);
  const totalViews = rows.reduce((total, row) => total + row.view_count, 0);
  const hasViews = totalViews > 0;
  const trafficMix = viewSeries.map((series) => ({ ...series, count: countFor(series.type) }));
  let accumulatedTraffic = 0;
  const trafficArcs = trafficMix.map((series) => {
    const arcLength = totalViews ? (series.count / totalViews) * DONUT_CIRCUMFERENCE : 0;
    const dashOffset = -accumulatedTraffic;
    accumulatedTraffic += arcLength;
    return { ...series, arcLength, dashOffset };
  });
  const chartWidth = 560;
  const chartHeight = 178;
  const pointsFor = (values: number[]) => values
    .map((value, index) => {
      const x = 36 + (index / (DAY_COUNT - 1)) * chartWidth;
      const y = 150 - (value / maxDailyViews) * 116;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <section className="dashboard-analytics" aria-labelledby="dashboard-analytics-title">
      <header className="dashboard-analytics-heading">
        <div>
          <h2 id="dashboard-analytics-title">Portfolio analytics</h2>
          <p>View events · last 30 days · repeat visits count separately</p>
        </div>
        <button type="button" className="dashboard-analytics-refresh" onClick={onRetry} disabled={loading} aria-label="Refresh analytics">
          <RefreshCw size={14} /> Refresh
        </button>
      </header>

      {loading ? (
        <div className="dashboard-analytics-status" role="status">Loading analytics…</div>
      ) : error ? (
        <div className="dashboard-analytics-error" role="alert">
          <p>{error}</p>
          <small>Apply the portfolio analytics migration in Supabase, then refresh.</small>
        </div>
      ) : (
        <>
          <div className="dashboard-analytics-grid">
            <section className="dashboard-analytics-panel dashboard-views-panel">
              <div className="dashboard-analytics-panel-heading">
                <div><h3>Views over time</h3><p>Daily activity · UTC</p></div>
                <div className="dashboard-analytics-legend" role="group" aria-label="Chart legend">
                  {dailyCounts.map((series) => <span key={series.type}><i style={{ backgroundColor: series.color }} />{series.label}</span>)}
                </div>
              </div>
              <div className="dashboard-analytics-chart-scroll">
                <svg className="dashboard-views-chart" viewBox={`0 0 ${chartWidth + 42} ${chartHeight}`} role="img" aria-labelledby="dashboard-views-chart-title dashboard-views-chart-description">
                  <title id="dashboard-views-chart-title">Portfolio, project, and skills views over the last 30 days</title>
                  <desc id="dashboard-views-chart-description">{hasViews ? `${totalViews} total recorded views in the last 30 days.` : 'No views have been recorded in the last 30 days.'}</desc>
                  {[34, 92, 150].map((y) => <line key={y} x1="36" x2={chartWidth + 36} y1={y} y2={y} className="dashboard-chart-gridline" />)}
                  {hasViews
                    ? dailyCounts.map((series) => <polyline key={series.type} points={pointsFor(series.values)} fill="none" stroke={series.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />)
                    : <text x="316" y="101" textAnchor="middle" className="dashboard-chart-empty-label">Waiting for the first tracked views</text>}
                  {[0, 14, 29].map((index) => {
                    const x = 36 + (index / (DAY_COUNT - 1)) * chartWidth;
                    return <text key={days[index]} x={x} y="173" textAnchor={index === 0 ? 'start' : index === 29 ? 'end' : 'middle'} className="dashboard-chart-label">{dateLabel(days[index])}</text>;
                  })}
                </svg>
              </div>
            </section>

            <section className="dashboard-analytics-panel dashboard-project-views">
              <div className="dashboard-analytics-panel-heading"><div><h3>Most viewed projects</h3><p>Project detail opens</p></div></div>
              {topProjects.length ? (
                <ol>{topProjects.map(({ id, name, count }) => <li key={id}><span title={name}>{name}</span><strong>{count.toLocaleString()}</strong></li>)}</ol>
              ) : (
                <p className="dashboard-analytics-empty">Project views will show up after someone opens a project’s details.</p>
              )}
            </section>

            <section className="dashboard-analytics-panel dashboard-readiness">
              <div className="dashboard-readiness-heading">
                <div><h3>Full-stack role readiness</h3><p>{readiness.summary} · portfolio-evidence estimate</p></div>
              </div>
              <div className="dashboard-readiness-layout">
                <svg className="dashboard-readiness-gauge" viewBox="0 0 100 100" role="img" aria-label={`Portfolio coverage estimate: ${readiness.score}%`}>
                  <circle className="dashboard-gauge-track" cx="50" cy="50" r="40" />
                  <circle className="dashboard-gauge-value" cx="50" cy="50" r="40" strokeDasharray={`${2 * Math.PI * 40}`} strokeDashoffset={`${2 * Math.PI * 40 * (1 - readiness.score / 100)}`} />
                  <text x="50" y="48" textAnchor="middle" className="dashboard-gauge-score">{readiness.score}%</text>
                  <text x="50" y="61" textAnchor="middle" className="dashboard-gauge-caption">coverage</text>
                </svg>
                <div className="dashboard-readiness-bars" role="group" aria-label="Portfolio coverage by skill area">
                {readiness.dimensions.map((dimension) => <div className="dashboard-readiness-row" key={dimension.label}>
                  <div><span>{dimension.label}</span><strong>{dimension.percent}%</strong></div>
                  <div className="dashboard-readiness-track" role="img" aria-label={`${dimension.label}: ${dimension.percent}%`}><span style={{ width: `${dimension.percent}%` }} /></div>
                  <small>{dimension.detail}</small>
                </div>)}
                </div>
              </div>
              <p className="dashboard-readiness-note">Based on publicly listed skills and project tags—not a measure of practical proficiency.</p>
            </section>

            <section className="dashboard-analytics-panel dashboard-traffic-mix">
              <div className="dashboard-analytics-panel-heading"><div><h3>Traffic mix</h3><p>Share of recorded views</p></div></div>
              <div className="dashboard-traffic-mix-content">
                <svg className="dashboard-traffic-donut" viewBox="0 0 120 120" role="img" aria-label={totalViews ? `View mix across ${totalViews} recorded views` : 'No view mix recorded yet'}>
                  <circle className="dashboard-traffic-donut-track" cx="60" cy="60" r={DONUT_RADIUS} />
                  {totalViews > 0 && trafficArcs.map((segment) => segment.count > 0 && <circle
                    key={segment.type}
                    className="dashboard-traffic-donut-segment"
                    cx="60"
                    cy="60"
                    r={DONUT_RADIUS}
                    stroke={segment.color}
                    strokeDasharray={`${segment.arcLength} ${DONUT_CIRCUMFERENCE - segment.arcLength}`}
                    strokeDashoffset={segment.dashOffset}
                  />)}
                  <text x="60" y="57" textAnchor="middle" className="dashboard-donut-total">{totalViews.toLocaleString()}</text>
                  <text x="60" y="71" textAnchor="middle" className="dashboard-donut-caption">views</text>
                </svg>
                <ul className="dashboard-traffic-legend">
                  {trafficMix.map((segment) => <li key={segment.type}>
                    <span><i style={{ backgroundColor: segment.color }} />{segment.label}</span>
                    <strong>{segment.count.toLocaleString()}</strong>
                  </li>)}
                </ul>
              </div>
              {!hasViews && <p className="dashboard-analytics-empty">The circle fills as real portfolio, project, and skills views arrive.</p>}
            </section>
          </div>
        </>
      )}
    </section>
  );
}
