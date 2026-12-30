import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  FolderTree,
  Layers,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { MINI_PROJECTS, type MiniProject } from '../data/miniProjects';
import { getProjectGuideline } from '../data/projectGuidelines';
import { useApp } from '../state/AppContext';
import type { TrackId } from '../types/learning';
import { PageHeader, ProgressBar, SegmentedTabs } from '../components/ui';
import { CodeBlock } from '../components/CodeBlock';
import { InlineText } from '../components/InlineText';

const PROJECTS_STORAGE_KEY = 'robotjaol.projectChecklist.v1';

type ChecklistMap = Record<string, Record<number, boolean>>;

function loadChecklist(): ChecklistMap {
  try {
    const raw = window.localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as ChecklistMap;
  } catch {
    return {};
  }
}

export function ProjectsPage({ initialTrack }: { initialTrack?: TrackId }) {
  const { prefs, navigate } = useApp();
  const [track, setTrack] = useState<TrackId>(initialTrack || 'rust');
  const [difficulty, setDifficulty] = useState<'All' | MiniProject['difficulty']>('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [checklist, setChecklist] = useState<ChecklistMap>(() =>
    typeof window !== 'undefined' ? loadChecklist() : {}
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(checklist));
    } catch {
      // Ignore storage quota errors
    }
  }, [checklist]);

  const filtered = useMemo(() => {
    return MINI_PROJECTS.filter((p) => {
      if (p.track !== track) return false;
      if (difficulty !== 'All' && p.difficulty !== difficulty) return false;
      return true;
    });
  }, [track, difficulty]);

  const completedProjectsCount = useMemo(() => {
    return MINI_PROJECTS.filter((p) => {
      const state = checklist[p.id] || {};
      return p.steps.length > 0 && p.steps.every((_, i) => state[i]);
    }).length;
  }, [checklist]);

  const toggleStep = (projectId: string, stepIdx: number) => {
    setChecklist((prev) => {
      const current = prev[projectId] || {};
      return {
        ...prev,
        [projectId]: {
          ...current,
          [stepIdx]: !current[stepIdx],
        },
      };
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        meta={`${MINI_PROJECTS.length} guided builds · ${completedProjectsCount} completed`}
        title="Mini Projects"
        description="End-to-end engineering builds with exact setup commands, file architecture, implementation specs, verification gates, failure modes, and persistent checklists."
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SegmentedTabs<TrackId>
          ariaLabel="Filter mini projects by track"
          activeId={track}
          onChange={(t) => {
            setTrack(t);
            setExpandedId(null);
            navigate({ page: 'projects', track: t }, { replace: true });
          }}
          items={[
            {
              id: 'rust',
              label: 'Rust Systems',
              shortLabel: 'Rust',
              icon: <Terminal className="w-4 h-4" strokeWidth={1.75} />,
              count: MINI_PROJECTS.filter((p) => p.track === 'rust').length,
            },
            {
              id: 'ros2',
              label: 'ROS 2 Robotics',
              shortLabel: 'ROS 2',
              icon: <Cpu className="w-4 h-4" strokeWidth={1.75} />,
              count: MINI_PROJECTS.filter((p) => p.track === 'ros2').length,
            },
            {
              id: 'integrated',
              label: 'Integrated',
              shortLabel: 'Capstone',
              icon: <Layers className="w-4 h-4" strokeWidth={1.75} />,
              count: MINI_PROJECTS.filter((p) => p.track === 'integrated').length,
            },
          ]}
        />

        <div className="relative self-start sm:self-auto">
          <select
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as 'All' | MiniProject['difficulty'])}
            className="appearance-none h-9 pl-3 pr-8 rounded-[var(--radius-control)] border border-line hover:border-line-strong bg-elevated text-[13px] font-medium text-ink outline-none focus:border-accent cursor-pointer"
          >
            <option value="All">All levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-ink-muted pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" strokeWidth={2} />
        </div>
      </div>

      <div data-tour="projects-grid" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((project, idx) => {
          const state = checklist[project.id] || {};
          const doneSteps = project.steps.filter((_, i) => state[i]).length;
          const pct = Math.round((doneSteps / Math.max(1, project.steps.length)) * 100);
          const isDone = pct === 100;
          const isExpanded = expandedId === project.id;
          const guide = getProjectGuideline(project.id);

          return (
            <article
              key={project.id}
              className={`border rounded-[var(--radius-card)] bg-elevated transition-all duration-200 animate-stagger ${
                idx < 6 ? `stagger-${idx + 1}` : ''
              } ${
                isExpanded ? 'border-accent/50 md:col-span-2 liquid-glass-panel' : 'border-line apple-hover-lift liquid-sheen'
              }`}
            >
              <button
                type="button"
                onClick={() => setExpandedId((prev) => (prev === project.id ? null : project.id))}
                aria-expanded={isExpanded}
                className="w-full p-5 text-left flex flex-col gap-3 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[11.5px] text-ink-muted tabular-nums">
                      <span>{project.difficulty}</span>
                      <span>·</span>
                      <span>{project.estimatedMinutes} min</span>
                      <span>·</span>
                      <span className="truncate">{project.libraries.join(', ')}</span>
                    </div>
                    <h2 className="mt-1.5 text-[16px] font-semibold tracking-[-0.015em] text-ink flex items-center gap-2">
                      <span>{project.title}</span>
                      {isDone && (
                        <CheckCircle2 className="w-4 h-4 text-success shrink-0" strokeWidth={2} />
                      )}
                    </h2>
                  </div>
                  <span className="text-ink-muted shrink-0 mt-1">
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4" strokeWidth={1.75} />
                    ) : (
                      <ChevronDown className="w-4 h-4" strokeWidth={1.75} />
                    )}
                  </span>
                </div>

                <p className="text-[13.5px] leading-[1.55] text-ink-secondary">
                  <InlineText text={project.summary} />
                </p>

                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-[12px] text-ink-muted tabular-nums">
                    <span>
                      {doneSteps} / {project.steps.length} milestones{guide ? ' · Full end-to-end spec' : ''}
                    </span>
                    <span>{pct}%</span>
                  </div>
                  <ProgressBar value={pct} tone={isDone ? 'success' : 'accent'} />
                </div>
              </button>

              {isExpanded && (
                <div className="px-5 pb-6 pt-4 border-t border-line space-y-6 animate-reveal">
                  {guide && (
                    <>
                      {/* Objective */}
                      <div className="p-4 rounded-[var(--radius-card)] bg-accent-soft/45 border border-accent/20 space-y-1">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-accent">
                          End-to-end objective
                        </p>
                        <p className="text-[13.5px] leading-[1.6] text-ink">
                          <InlineText text={guide.objective} />
                        </p>
                      </div>

                      {/* 01 Scaffold + 02 Architecture */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-ink-muted flex items-center gap-1.5">
                            <Terminal className="w-3.5 h-3.5" strokeWidth={1.75} />
                            <span>01 · Scaffold &amp; dependencies</span>
                          </p>
                          <CodeBlock
                            title="setup.sh"
                            language="bash"
                            code={guide.setupCommands.join('\n')}
                            fontSize={prefs.editorFontSize}
                          />
                        </div>

                        <div className="space-y-2">
                          <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-ink-muted flex items-center gap-1.5">
                            <FolderTree className="w-3.5 h-3.5" strokeWidth={1.75} />
                            <span>02 · Architecture &amp; file layout</span>
                          </p>
                          <pre className="p-3.5 rounded-[var(--radius-card)] border border-line bg-subtle font-mono-code text-[12px] leading-[1.6] text-ink overflow-x-auto">
                            {guide.architectureTree}
                          </pre>
                        </div>
                      </div>

                      {/* 03 Implementation Phases */}
                      <div className="space-y-2.5">
                        <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                          03 · End-to-end implementation spec
                        </p>
                        <ol className="divide-y divide-line border border-line rounded-[var(--radius-card)] bg-subtle/30">
                          {guide.implementationSteps.map((phase, pIdx) => (
                            <li key={pIdx} className="p-3.5 sm:p-4 flex gap-3.5">
                              <span className="font-mono-code text-[11.5px] font-semibold text-accent tabular-nums shrink-0 mt-0.5">
                                {String(pIdx + 1).padStart(2, '0')}
                              </span>
                              <div className="space-y-1 min-w-0">
                                <p className="text-[13.5px] font-semibold text-ink">
                                  {phase.phase}
                                </p>
                                <p className="text-[13px] leading-[1.6] text-ink-secondary">
                                  <InlineText text={phase.detail} />
                                </p>
                              </div>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </>
                  )}

                  {/* 04 Starter Blueprint */}
                  <div className="space-y-2">
                    <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                      {guide ? '04 · Starter blueprint' : 'Starter blueprint'}
                    </p>
                    <CodeBlock
                      title={project.title}
                      language={project.language}
                      code={project.starterCode}
                      fontSize={prefs.editorFontSize}
                    />
                  </div>

                  {guide && (
                    <>
                      {/* 05 Verification Commands & Hard Acceptance Criteria */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-ink-muted flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-success" strokeWidth={1.75} />
                            <span>05 · Verification commands</span>
                          </p>
                          <CodeBlock
                            title="verify.sh"
                            language="bash"
                            code={guide.verificationCommands.join('\n')}
                            fontSize={prefs.editorFontSize}
                          />
                        </div>

                        <div className="space-y-2">
                          <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                            Acceptance criteria (pass/fail)
                          </p>
                          <ul className="divide-y divide-line border border-line rounded-[var(--radius-card)] bg-success-soft/25">
                            {guide.acceptanceCriteria.map((item, cIdx) => (
                              <li key={cIdx} className="px-3.5 py-2.5 flex items-start gap-2.5 text-[12.5px] leading-[1.5] text-ink">
                                <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0 mt-0.5" strokeWidth={2} />
                                <span>
                                  <InlineText text={item} />
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* 06 Failure Modes & Pitfalls */}
                      <div className="space-y-2">
                        <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-ink-muted flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-warning" strokeWidth={1.75} />
                          <span>06 · Failure modes &amp; pitfalls</span>
                        </p>
                        <ul className="space-y-1.5">
                          {guide.pitfalls.map((pit, pitIdx) => (
                            <li
                              key={pitIdx}
                              className="pl-3.5 py-2 border-l-2 border-warning/60 text-[12.5px] leading-[1.55] text-ink-secondary bg-subtle/30 rounded-r-[6px]"
                            >
                              <InlineText text={pit} />
                            </li>
                          ))}
                        </ul>
                      </div>
                    </>
                  )}

                  {/* 07 Persistent Interactive Build Checklist */}
                  <div className="space-y-2.5">
                    <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                      {guide ? '07 · Build checklist (saved locally)' : 'Implementation checklist'}
                    </p>
                    <div className="divide-y divide-line border border-line rounded-[var(--radius-card)] bg-subtle/35">
                      {project.steps.map((step, sIdx) => {
                        const checked = Boolean(state[sIdx]);
                        return (
                          <button
                            key={sIdx}
                            type="button"
                            onClick={() => toggleStep(project.id, sIdx)}
                            className="w-full p-3.5 flex items-start gap-3 text-left hover:bg-hover/50 transition-colors cursor-pointer"
                          >
                            <span
                              className={`mt-0.5 w-4.5 h-4.5 rounded-[5px] border flex items-center justify-center shrink-0 transition-colors ${
                                checked
                                  ? 'border-accent bg-accent text-accent-ink'
                                  : 'border-line-strong bg-elevated'
                              }`}
                            >
                              {checked && <Check className="w-3 h-3" strokeWidth={2.5} />}
                            </span>
                            <span
                              className={`text-[13.5px] leading-[1.5] ${
                                checked ? 'line-through text-ink-muted' : 'text-ink'
                              }`}
                            >
                              <InlineText text={step} />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
