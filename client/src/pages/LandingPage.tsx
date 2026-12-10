import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  GitBranch,
  Globe,
  Kanban,
  Lock,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

type PreviewTab = 'kanban' | 'ai' | 'analytics';

const RBAC_MATRIX = [
  {
    role: 'Admin',
    dotColor: 'bg-[var(--accent-ai)]',
    permissions:
      'Full organization control, member provisioning, role governance, and workspace configuration',
  },
  {
    role: 'Project Manager',
    dotColor: 'bg-[var(--status-done)]',
    permissions:
      'Launch projects, orchestrate sprints, assign owners, approve AI-drafted tasks, and review analytics',
  },
  {
    role: 'Developer',
    dotColor: 'bg-[var(--status-progress)]',
    permissions:
      'Execute assigned deliverables, collaborate in threads, attach assets, and leverage AI insights',
  },
  {
    role: 'Viewer',
    dotColor: 'bg-app-muted',
    permissions:
      'Stakeholder read-only access to boards, progress metrics, timelines, and activity history',
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const [previewTab, setPreviewTab] = useState<PreviewTab>('kanban');

  return (
    <div className="min-h-screen bg-app-base text-app-primary transition-colors">
      {/* Sticky Glassmorphic Navbar */}
      <header className="sticky top-0 z-40 border-b border-app-subtle bg-app-base/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-app-accent text-app-accent-fg shadow-sm">
              <Kanban className="h-4 w-4" />
            </div>
            <span className="text-lg font-bold tracking-tight text-app-primary">Kanbrix</span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-app-muted">
            <a href="#features" className="hover:text-app-primary transition-colors">
              Features
            </a>
            <a href="#ai-workflow" className="hover:text-app-primary transition-colors">
              AI Intelligence
            </a>
            <a href="#security" className="hover:text-app-primary transition-colors">
              Security &amp; Roles
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="group inline-flex items-center gap-1.5 rounded-lg bg-app-accent px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-app-accent-fg shadow-sm hover:opacity-90 transition-all whitespace-nowrap"
              >
                Open Workspace
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-medium text-app-secondary hover:bg-app-elevated hover:text-app-primary transition-colors whitespace-nowrap"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="group inline-flex items-center gap-1.5 rounded-lg bg-app-accent px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-app-accent-fg shadow-sm hover:opacity-90 transition-all whitespace-nowrap"
                >
                  Start Free
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="pointer-events-none absolute inset-0 bg-dot-grid-masked" />

        <div
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-[26rem] w-[50rem] rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, var(--spotlight-color) 0%, transparent 70%)' }}
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="animate-fade-in-up inline-flex items-center gap-2 rounded-full surface-card border border-app-subtle px-3.5 py-1.5 text-xs font-semibold text-app-secondary">
              <Zap className="h-3.5 w-3.5 text-[var(--accent-ai)]" />
              The Intelligent Operating System for Modern Teams
            </div>

            <h1 className="animate-fade-in-up-delay-1 mt-6 text-4xl font-extrabold tracking-tight text-app-primary sm:text-6xl leading-[1.08]">
              Plan, align, and deliver{' '}
              <br className="hidden sm:inline" />
              with{' '}
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-500 dark:from-indigo-400 dark:via-violet-300 dark:to-sky-300 bg-clip-text text-transparent">
                clarity at scale
              </span>
            </h1>

            <p className="animate-fade-in-up-delay-2 mx-auto mt-6 max-w-2xl text-base sm:text-lg text-app-secondary leading-relaxed">
              Kanbrix brings together visual Kanban execution, real-time team collaboration,
              enterprise access governance, and human-in-the-loop AI insights inside one unified
              workspace.
            </p>

            <div className="animate-fade-in-up-delay-2 mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link
                to={user ? '/dashboard' : '/register'}
                className="group inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-app-accent px-6 py-3.5 text-sm font-semibold text-app-accent-fg shadow-lg shadow-indigo-600/20 hover:-translate-y-0.5 hover:opacity-95 transition-all"
              >
                {user ? 'Go to Workspace' : 'Get Started Free'}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/login"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl surface-card border border-app-subtle px-6 py-3.5 text-sm font-semibold text-app-primary hover:bg-app-elevated hover:-translate-y-0.5 transition-all"
              >
                Sign In to Workspace
              </Link>
            </div>
          </div>

          {/* Interactive Product Preview Window (tonal layering, minimal borders) */}
          <div className="mt-14 mx-auto max-w-5xl animate-float-slow">
            <div className="rounded-2xl surface-card border border-app-subtle overflow-hidden">
              {/* Window Chrome */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-app-sidebar px-4 sm:px-5 py-3.5 border-b border-app-subtle">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-400/70" />
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400/70" />
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400/70" />
                  <span className="ml-1.5 truncate text-xs font-medium text-app-muted">
                    Northstar Cloud / Q4 Platform Launch
                  </span>
                </div>

                <div className="flex w-full sm:w-auto overflow-x-auto no-scrollbar rounded-lg bg-app-base p-1 text-xs font-medium">
                  {[
                    { id: 'kanban', label: 'Kanban Board' },
                    { id: 'ai', label: 'AI Copilot' },
                    { id: 'analytics', label: 'Analytics' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPreviewTab(tab.id as PreviewTab)}
                      className={`flex-1 sm:flex-initial whitespace-nowrap rounded-md px-3 py-1.5 sm:py-1 transition-all ${
                        previewTab === tab.id
                          ? 'bg-app-accent text-app-accent-fg shadow-sm'
                          : 'text-app-muted hover:text-app-primary'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tab Content */}
              <div className="p-5 sm:p-6 bg-app-surface">
                {previewTab === 'kanban' && (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {[
                      {
                        col: 'To Do',
                        dotStyle: { backgroundColor: 'var(--text-muted)' },
                        cards: [
                          {
                            title: 'Finalize SOC 2 compliance checklist',
                            pill: 'MEDIUM',
                            pillClass: 'bg-sky-500/12 text-sky-600 dark:text-sky-300',
                            owner: 'Elena Vance',
                          },
                          {
                            title: 'Publish Q4 customer release notes',
                            pill: 'MEDIUM',
                            pillClass: 'bg-sky-500/12 text-sky-600 dark:text-sky-300',
                            owner: 'Marcus Chen',
                          },
                        ],
                      },
                      {
                        col: 'In Progress',
                        dotStyle: { backgroundColor: 'var(--status-progress)' },
                        cards: [
                          {
                            title: 'Enterprise SSO & workspace provisioning',
                            pill: 'HIGH',
                            pillClass: 'bg-rose-500/12 text-rose-600 dark:text-rose-300',
                            owner: 'Alex Morgan',
                            blocked: 'Blocked by: Identity Gateway',
                          },
                          {
                            title: 'Global executive reporting dashboard',
                            pill: 'MEDIUM',
                            pillClass: 'bg-amber-500/12 text-amber-600 dark:text-amber-300',
                            owner: 'Maya Lin',
                          },
                        ],
                      },
                      {
                        col: 'Done',
                        dotStyle: { backgroundColor: 'var(--status-done)' },
                        cards: [
                          {
                            title: 'Multi-region failover verification',
                            pill: 'DONE',
                            pillClass: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300',
                            owner: 'David Ross',
                          },
                          {
                            title: 'Identity gateway & role policy rollout',
                            pill: 'DONE',
                            pillClass: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300',
                            owner: 'Alex Morgan',
                          },
                        ],
                      },
                    ].map((column) => (
                      <div key={column.col} className="rounded-xl bg-app-base p-3.5">
                        <div className="flex items-center gap-2 mb-3">
                          <span className="h-2.5 w-2.5 rounded-full" style={column.dotStyle} />
                          <span className="text-xs font-semibold text-app-primary">
                            {column.col}
                          </span>
                          <span className="ml-auto rounded-full bg-app-elevated px-2 py-0.5 text-[10px] font-bold text-app-muted">
                            {column.cards.length}
                          </span>
                        </div>
                        <div className="space-y-2.5">
                          {column.cards.map((card) => (
                            <div
                              key={card.title}
                              className="rounded-lg bg-app-surface p-3 shadow-sm hover:-translate-y-0.5 transition-transform"
                            >
                              <span
                                className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${card.pillClass}`}
                              >
                                {card.pill}
                              </span>
                              <p className="mt-2 text-xs font-semibold text-app-primary leading-snug">
                                {card.title}
                              </p>
                              {'blocked' in card && card.blocked && (
                                <p className="mt-1.5 rounded bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-300">
                                  {card.blocked}
                                </p>
                              )}
                              <div className="mt-2.5 flex items-center justify-between text-[11px] text-app-muted">
                                <span>{card.owner}</span>
                                <span className="inline-flex items-center gap-1">
                                  <MessageSquare className="h-3 w-3" />3
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {previewTab === 'ai' && (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-xl bg-violet-500/10 p-5">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-app-primary">
                          <Sparkles className="h-4 w-4 text-[var(--accent-ai)]" />
                          Executive Summary (68% Complete)
                        </span>
                        <span className="rounded-full bg-[var(--accent-ai)]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[var(--accent-ai)]">
                          Advisory Only
                        </span>
                      </div>
                      <p className="mt-3 text-xs text-app-secondary leading-relaxed">
                        Core infrastructure milestones and gateway rollouts are on track.
                        Prioritize finalizing enterprise SSO provisioning and resolving 1 overdue
                        reporting deliverable before Friday&apos;s launch window.
                      </p>
                    </div>

                    <div className="rounded-xl bg-app-base p-5 space-y-2.5">
                      <p className="text-xs font-semibold text-app-primary">
                        Suggested Action Items from Leadership Sync
                      </p>
                      {[
                        'Approve enterprise SSO rollout checklist (Alex Morgan • HIGH)',
                        'Publish Q4 executive metrics brief (Maya Lin • MEDIUM)',
                      ].map((item) => (
                        <div
                          key={item}
                          className="flex items-center justify-between gap-2 rounded-lg bg-app-surface px-3 py-2 text-xs shadow-sm"
                        >
                          <span className="text-app-secondary">{item}</span>
                          <span className="shrink-0 rounded-md bg-app-accent px-2.5 py-1 text-[10px] font-semibold text-app-accent-fg">
                            Approve
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {previewTab === 'analytics' && (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {[
                      { label: 'Active Deliverables', value: '48', accent: 'var(--text-primary)' },
                      { label: 'Shipped On Time', value: '34', accent: 'var(--status-done)' },
                      { label: 'In Progress', value: '11', accent: 'var(--status-progress)' },
                      { label: 'Sprint Velocity', value: '71%', accent: 'var(--accent-ai)' },
                    ].map((stat) => (
                      <div key={stat.label} className="rounded-xl bg-app-base p-5 text-center">
                        <p className="text-xs font-medium text-app-muted">{stat.label}</p>
                        <p className="mt-1.5 text-2xl font-bold" style={{ color: stat.accent }}>
                          {stat.value}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Enterprise Trust Strip */}
      <section className="border-y border-app-subtle bg-app-surface/40 py-9">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-center text-xs font-semibold uppercase tracking-[0.14em] text-app-muted mb-5">
            Built for High-Velocity Product, Engineering &amp; Operations Teams
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3 text-sm font-semibold text-app-secondary">
            <span className="inline-flex items-center gap-2">
              <Globe className="h-4 w-4 text-app-muted" />
              Real-Time Collaboration
            </span>
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-app-muted" />
              Strict Role Governance
            </span>
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--accent-ai)]" />
              Human-Approved AI
            </span>
            <span className="inline-flex items-center gap-2">
              <Activity className="h-4 w-4 text-app-muted" />
              Full Audit Visibility
            </span>
          </div>
        </div>
      </section>

      {/* Bento Grid Feature Section */}
      <section id="features" className="py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400">
              Platform Capabilities
            </p>
            <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-app-primary sm:text-4xl">
              Everything modern teams need to move from plan to launch
            </h2>
            <p className="mt-3 text-base text-app-muted leading-relaxed">
              Designed for clarity, accountability, and effortless coordination across every
              department.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-3">
            {/* Bento Card 1 */}
            <div className="md:col-span-2 rounded-2xl surface-card border border-app-subtle p-6 flex flex-col justify-between gap-6">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-app-elevated text-app-primary">
                  <Kanban className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-app-primary">
                  Visual Kanban Execution
                </h3>
                <p className="mt-1.5 text-sm text-app-muted max-w-xl leading-relaxed">
                  Drag-and-drop priorities across stages, track dependencies, filter by owner or
                  urgency, and switch seamlessly between board and structured list views.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl bg-app-base p-3.5 text-xs">
                {[
                  { label: 'To Do', count: 4, color: 'var(--text-muted)' },
                  { label: 'In Progress', count: 3, color: 'var(--status-progress)' },
                  { label: 'Done', count: 12, color: 'var(--status-done)' },
                ].map((col) => (
                  <div key={col.label} className="rounded-lg bg-app-surface p-3 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-app-secondary">{col.label}</span>
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: col.color }}
                      />
                    </div>
                    <p className="mt-2 text-lg font-bold text-app-primary">{col.count}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Bento Card 2 */}
            <div className="rounded-2xl surface-card border border-app-subtle p-6 flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-[var(--accent-ai)]">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-violet-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-ai)]">
                    AI Copilot
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-app-primary">
                  Human-in-the-Loop AI
                </h3>
                <p className="mt-1.5 text-sm text-app-muted leading-relaxed">
                  Summarize project health, draft acceptance criteria, and convert meeting notes
                  into tasks with explicit approval.
                </p>
              </div>
              <div className="rounded-xl bg-app-base p-3.5 text-xs">
                <div className="flex items-center justify-between text-app-secondary">
                  <span>3 action items drafted</span>
                  <span className="rounded-md bg-app-accent px-2.5 py-1 text-[10px] font-semibold text-app-accent-fg">
                    Review
                  </span>
                </div>
              </div>
            </div>

            {/* Bento Card 3 */}
            <div className="rounded-2xl surface-card border border-app-subtle p-6 flex flex-col justify-between gap-5">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-app-elevated text-app-primary">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-app-primary">
                  Enterprise RBAC &amp; Audit
                </h3>
                <p className="mt-1.5 text-sm text-app-muted leading-relaxed">
                  Strict workspace permissions, protected file attachments, and immutable activity
                  history on every action.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-[11px] font-medium">
                {['Admin', 'PM', 'Developer', 'Viewer'].map((role) => (
                  <span
                    key={role}
                    className="rounded-md bg-app-elevated px-2.5 py-1 text-app-secondary"
                  >
                    {role}
                  </span>
                ))}
              </div>
            </div>

            {/* Bento Card 4 */}
            <div className="md:col-span-2 rounded-2xl surface-card border border-app-subtle p-6 flex flex-col justify-between gap-6">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-app-elevated text-app-primary">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-app-primary">
                  Real-Time Delivery Analytics
                </h3>
                <p className="mt-1.5 text-sm text-app-muted max-w-xl leading-relaxed">
                  Track weekly completion trends, per-member capacity, overdue alerts, and live
                  workspace notifications without manual spreadsheets.
                </p>
              </div>
              <div className="flex items-end gap-2.5 h-24 rounded-xl bg-app-base px-4 py-3">
                {[35, 52, 46, 68, 74, 88, 95].map((height, idx) => (
                  <div
                    key={idx}
                    className="flex-1 flex flex-col items-center gap-1 h-full justify-end"
                  >
                    <div
                      className="w-full rounded-t-md transition-all"
                      style={{
                        height: `${height}%`,
                        backgroundColor:
                          idx === 6 ? 'var(--status-done)' : 'var(--accent-primary)',
                        opacity: idx === 6 ? 1 : 0.35 + idx * 0.08,
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AI Workflow Visualization */}
      <section id="ai-workflow" className="border-t border-app-subtle bg-app-surface/40 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center mb-12">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/12 px-3 py-1 text-xs font-semibold text-[var(--accent-ai)]">
              <Lock className="h-3.5 w-3.5" />
              Enterprise AI Safety &amp; Privacy
            </span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-app-primary sm:text-4xl">
              Intelligence that assists your team—never overrides it
            </h2>
            <p className="mt-3 text-base text-app-muted leading-relaxed">
              Every insight runs through strict permission checks, minimal project context scoping,
              and explicit human approval before changing a single task.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            {[
              {
                step: '01',
                icon: ShieldCheck,
                title: 'Permission Verification',
                desc: 'Validates workspace membership, role policies, and usage quotas on every request.',
              },
              {
                step: '02',
                icon: GitBranch,
                title: 'Scoped Project Context',
                desc: 'Analyzes only the active project’s task titles, priorities, deadlines, and blockers.',
              },
              {
                step: '03',
                icon: Sparkles,
                title: 'Advisory AI Engine',
                desc: 'Produces executive summaries, dependency-aware priorities, and structured meeting tasks.',
              },
              {
                step: '04',
                icon: CheckCircle2,
                title: 'Human Approval Gate',
                desc: 'Every recommendation remains advisory until a team lead explicitly approves creation.',
              },
            ].map((node) => {
              const Icon = node.icon;
              return (
                <div
                  key={node.step}
                  className="rounded-2xl surface-card border border-app-subtle p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-app-muted">STEP {node.step}</span>
                    <Icon
                      className={`h-5 w-5 ${
                        node.step === '03' ? 'text-[var(--accent-ai)]' : 'text-app-primary'
                      }`}
                    />
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-app-primary">{node.title}</h3>
                  <p className="mt-1.5 text-xs text-app-muted leading-relaxed">{node.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* RBAC Matrix */}
      <section id="security" className="py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center mb-10">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400">
              <Users className="h-4 w-4" />
              Enterprise-Grade Access Control
            </div>
            <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-app-primary sm:text-4xl">
              Structured permissions for every team function
            </h2>
            <p className="mt-3 text-base text-app-muted leading-relaxed">
              Enforce clear role boundaries across leadership, project managers, engineers, and
              read-only stakeholders.
            </p>
          </div>

          <div className="overflow-hidden rounded-2xl surface-card border border-app-subtle">
            <div className="divide-y divide-app-subtle">
              {RBAC_MATRIX.map((row) => (
                <div
                  key={row.role}
                  className="flex flex-col gap-2 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="inline-flex w-fit items-center gap-2 rounded-full bg-app-elevated px-3 py-1 text-xs font-semibold text-app-primary">
                    <span className={`h-2 w-2 rounded-full ${row.dotColor}`} />
                    {row.role}
                  </span>
                  <p className="text-sm text-app-secondary">{row.permissions}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA Banner */}
      <section className="pb-20 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl rounded-3xl surface-card border border-app-subtle px-6 py-14 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-app-primary">
            Ready to align your team?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm sm:text-base text-app-muted leading-relaxed">
            Launch your Kanbrix workspace in seconds and turn project complexity into predictable,
            high-velocity delivery.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              to={user ? '/dashboard' : '/register'}
              className="group inline-flex items-center gap-1.5 rounded-xl bg-app-accent px-6 py-3 text-sm font-semibold text-app-accent-fg shadow-md shadow-indigo-600/20 hover:opacity-90 transition-all"
            >
              {user ? 'Open Workspace' : 'Create Free Account'}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              to="/login"
              className="rounded-xl bg-app-elevated px-6 py-3 text-sm font-semibold text-app-primary hover:opacity-90 transition-opacity"
            >
              Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* Minimal 4-Column SaaS Footer */}
      <footer className="border-t border-app-subtle bg-app-sidebar py-12 text-xs text-app-muted">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            <div className="col-span-2 md:col-span-1 space-y-3">
              <div className="flex items-center gap-2 text-app-primary">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-app-accent text-app-accent-fg">
                  <Kanban className="h-3.5 w-3.5" />
                </div>
                <span className="text-sm font-bold tracking-tight">Kanbrix</span>
              </div>
              <p className="text-xs text-app-muted leading-relaxed">
                Intelligent project execution and real-time team alignment for modern organizations.
              </p>
            </div>

            <div className="space-y-2.5">
              <p className="font-semibold text-app-primary">Product</p>
              <ul className="space-y-2">
                <li>
                  <a href="#features" className="hover:text-app-primary transition-colors">
                    Kanban Boards
                  </a>
                </li>
                <li>
                  <a href="#ai-workflow" className="hover:text-app-primary transition-colors">
                    AI Copilot
                  </a>
                </li>
                <li>
                  <a href="#features" className="hover:text-app-primary transition-colors">
                    Delivery Analytics
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="font-semibold text-app-primary">Governance</p>
              <ul className="space-y-2">
                <li>
                  <a href="#security" className="hover:text-app-primary transition-colors">
                    Role Permissions
                  </a>
                </li>
                <li>
                  <a href="#ai-workflow" className="hover:text-app-primary transition-colors">
                    AI Safety Policy
                  </a>
                </li>
                <li>
                  <a href="#features" className="hover:text-app-primary transition-colors">
                    Audit History
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="font-semibold text-app-primary">Account</p>
              <ul className="space-y-2">
                <li>
                  <Link to="/login" className="hover:text-app-primary transition-colors">
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="hover:text-app-primary transition-colors">
                    Get Started
                  </Link>
                </li>
                <li>
                  <Link to="/forgot-password" className="hover:text-app-primary transition-colors">
                    Reset Password
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 border-t border-app-subtle pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <span>© {new Date().getFullYear()} Kanbrix. All rights reserved.</span>
            <span>Built for clarity, speed, and accountability.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
