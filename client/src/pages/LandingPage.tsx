import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bell,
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
import { ThemeToggle } from '../components/common/ThemeToggle';
import { useAuth } from '../context/AuthContext';

type PreviewTab = 'kanban' | 'ai' | 'analytics';

const FEATURES = [
  {
    icon: Kanban,
    title: 'Interactive Kanban & List Views',
    description:
      'Move initiatives seamlessly across To Do, In Progress, and Done with instant updates, task dependencies, smart filters, and structured list views.',
  },
  {
    icon: Sparkles,
    title: 'Executive AI Copilot',
    description:
      'Generate crisp status briefs, draft acceptance criteria, surface critical blockers, and turn meeting notes into structured action plans—always human-approved.',
  },
  {
    icon: ShieldCheck,
    title: 'Enterprise Role Governance',
    description:
      'Granular Admin, Project Manager, Contributor, and Viewer permissions keep sensitive roadmaps and workspace controls protected.',
  },
  {
    icon: Bell,
    title: 'Real-Time Team Alignment',
    description:
      'Instant alerts on task assignments, @mentions, status transitions, and approaching deadlines keep distributed teams synchronized.',
  },
  {
    icon: BarChart3,
    title: 'Delivery & Velocity Analytics',
    description:
      'Monitor completion rates, team workload distribution, priority mix, and multi-week delivery trends in clear executive dashboards.',
  },
  {
    icon: Activity,
    title: 'Complete Audit History',
    description:
      'Every status update, comment, and file attachment is automatically logged in a chronological timeline for full operational visibility.',
  },
];

const RBAC_MATRIX = [
  {
    role: 'Admin',
    badge: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300',
    permissions:
      'Full organization control, member provisioning, role governance, and workspace configuration',
  },
  {
    role: 'Project Manager',
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
    permissions:
      'Launch projects, orchestrate sprints, assign owners, approve AI-drafted tasks, and review analytics',
  },
  {
    role: 'Developer',
    badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    permissions:
      'Execute assigned deliverables, collaborate in threads, attach assets, and leverage AI insights',
  },
  {
    role: 'Viewer',
    badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    permissions:
      'Stakeholder read-only access to boards, progress metrics, timelines, and activity history',
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const [previewTab, setPreviewTab] = useState<PreviewTab>('kanban');

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      {/* Sticky Glass Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">
              TeamFlow <span className="text-indigo-600 dark:text-indigo-400">AI</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-indigo-600 dark:hover:text-indigo-400">
              Features
            </a>
            <a href="#ai-workflow" className="hover:text-indigo-600 dark:hover:text-indigo-400">
              AI Intelligence
            </a>
            <a href="#security" className="hover:text-indigo-600 dark:hover:text-indigo-400">
              Security &amp; Roles
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 shadow-sm transition-colors"
              >
                Open Workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 shadow-sm transition-colors"
                >
                  Start Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-dot-grid pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-96 w-[44rem] rounded-full bg-indigo-500/15 blur-3xl dark:bg-indigo-600/20" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="animate-fade-in-up inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300">
              <Zap className="h-3.5 w-3.5" />
              The Intelligent Operating System for Modern Teams
            </div>

            <h1 className="animate-fade-in-up-delay-1 mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl dark:text-white leading-[1.1]">
              Plan, align, and deliver with{' '}
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 bg-clip-text text-transparent">
                clarity at scale
              </span>
            </h1>

            <p className="animate-fade-in-up-delay-2 mt-6 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              TeamFlow AI brings together visual Kanban execution, real-time team collaboration,
              enterprise access governance, and human-in-the-loop AI insights inside one unified
              workspace.
            </p>

            <div className="animate-fade-in-up-delay-2 mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link
                to={user ? '/dashboard' : '/register'}
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-700 hover:-translate-y-0.5 transition-all"
              >
                {user ? 'Go to Workspace' : 'Get Started Free'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors"
              >
                Sign In to Workspace
              </Link>
            </div>
          </div>

          {/* Interactive Live Product Preview Mockup */}
          <div className="mt-14 mx-auto max-w-5xl animate-float-slow">
            <div className="rounded-2xl border border-slate-200/90 bg-white/95 shadow-2xl shadow-indigo-500/10 backdrop-blur overflow-hidden dark:border-slate-800 dark:bg-slate-900/95">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-rose-400" />
                  <span className="h-3 w-3 rounded-full bg-amber-400" />
                  <span className="h-3 w-3 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                    Northstar Cloud / Q4 Platform Launch
                  </span>
                </div>

                <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800">
                  {[
                    { id: 'kanban', label: 'Kanban Board' },
                    { id: 'ai', label: 'AI Copilot' },
                    { id: 'analytics', label: 'Analytics' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPreviewTab(tab.id as PreviewTab)}
                      className={`rounded-md px-3 py-1 transition-colors ${
                        previewTab === tab.id
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-5 sm:p-6">
                {previewTab === 'kanban' && (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {[
                      {
                        col: 'To Do',
                        dot: 'bg-slate-400',
                        cards: [
                          {
                            title: 'Finalize SOC 2 compliance checklist',
                            tag: 'MEDIUM',
                            owner: 'Elena Vance',
                          },
                          {
                            title: 'Publish Q4 customer release notes',
                            tag: 'LOW',
                            owner: 'Marcus Chen',
                          },
                        ],
                      },
                      {
                        col: 'In Progress',
                        dot: 'bg-amber-500',
                        cards: [
                          {
                            title: 'Enterprise SSO & workspace provisioning',
                            tag: 'HIGH',
                            owner: 'Alex Morgan',
                            blocked: 'Blocked by: Identity Gateway',
                          },
                          {
                            title: 'Global executive reporting dashboard',
                            tag: 'MEDIUM',
                            owner: 'Maya Lin',
                          },
                        ],
                      },
                      {
                        col: 'Done',
                        dot: 'bg-emerald-500',
                        cards: [
                          {
                            title: 'Multi-region failover verification',
                            tag: 'HIGH',
                            owner: 'David Ross',
                          },
                          {
                            title: 'Identity gateway & role policy rollout',
                            tag: 'URGENT',
                            owner: 'Alex Morgan',
                          },
                        ],
                      },
                    ].map((column) => (
                      <div
                        key={column.col}
                        className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/60"
                      >
                        <div className="flex items-center gap-2 mb-3">
                          <span className={`h-2.5 w-2.5 rounded-full ${column.dot}`} />
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            {column.col}
                          </span>
                          <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-500 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            {column.cards.length}
                          </span>
                        </div>
                        <div className="space-y-2.5">
                          {column.cards.map((card) => (
                            <div
                              key={card.title}
                              className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm hover:-translate-y-0.5 hover:border-indigo-400 transition-all dark:border-slate-800 dark:bg-slate-900"
                            >
                              <span className="inline-block rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                                {card.tag}
                              </span>
                              <p className="mt-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                                {card.title}
                              </p>
                              {'blocked' in card && card.blocked && (
                                <p className="mt-1.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                  {card.blocked}
                                </p>
                              )}
                              <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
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
                    <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-900 dark:bg-indigo-950/30">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                          <Sparkles className="h-4 w-4" />
                          Executive Summary (68% Complete)
                        </span>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:bg-slate-900 dark:text-indigo-300">
                          Advisory Only
                        </span>
                      </div>
                      <p className="mt-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        Core infrastructure milestones and gateway rollouts are on track.
                        Prioritize finalizing enterprise SSO provisioning and resolving 1 overdue
                        reporting deliverable before Friday&apos;s launch window.
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60 space-y-2.5">
                      <p className="text-xs font-semibold text-slate-800 dark:text-white">
                        Suggested Action Items from Leadership Sync
                      </p>
                      {[
                        'Approve enterprise SSO rollout checklist (Alex Morgan • HIGH)',
                        'Publish Q4 executive metrics brief (Maya Lin • MEDIUM)',
                      ].map((item) => (
                        <div
                          key={item}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900"
                        >
                          <span className="text-slate-700 dark:text-slate-200">{item}</span>
                          <span className="shrink-0 rounded bg-indigo-600 px-2 py-1 text-[10px] font-semibold text-white">
                            Approve
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {previewTab === 'analytics' && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                    {[
                      {
                        label: 'Active Deliverables',
                        value: '48',
                        color: 'text-indigo-600 dark:text-indigo-400',
                      },
                      {
                        label: 'Shipped On Time',
                        value: '34',
                        color: 'text-emerald-600 dark:text-emerald-400',
                      },
                      {
                        label: 'In Progress',
                        value: '11',
                        color: 'text-amber-600 dark:text-amber-400',
                      },
                      {
                        label: 'Sprint Velocity',
                        value: '71%',
                        color: 'text-cyan-600 dark:text-cyan-400',
                      },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center dark:border-slate-800 dark:bg-slate-950/60"
                      >
                        <p className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</p>
                        <p className={`mt-1 text-2xl font-bold ${stat.color}`}>{stat.value}</p>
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
      <section className="border-y border-slate-200 bg-slate-50/70 py-8 dark:border-slate-800 dark:bg-slate-900/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-center text-xs font-semibold uppercase tracking-widest text-slate-400 mb-5">
            Built for High-Velocity Product, Engineering &amp; Operations Teams
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3 text-sm font-semibold text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-2">
              <Globe className="h-4 w-4 text-indigo-500" />
              Real-Time Collaboration
            </span>
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-indigo-500" />
              Strict Role Governance
            </span>
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-500" />
              Human-Approved AI
            </span>
            <span className="inline-flex items-center gap-2">
              <Activity className="h-4 w-4 text-indigo-500" />
              Full Audit Visibility
            </span>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              Everything modern teams need to move from plan to launch
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
              Designed for clarity, accountability, and effortless coordination across every
              department.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:-translate-y-1 hover:border-indigo-300 hover:shadow-lg transition-all dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors dark:bg-indigo-950 dark:text-indigo-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {feat.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* AI Workflow Visualization */}
      <section
        id="ai-workflow"
        className="border-t border-slate-200 bg-slate-50/70 py-20 dark:border-slate-800 dark:bg-slate-900/40"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center mb-12">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              <Lock className="h-3.5 w-3.5" />
              Enterprise AI Safety &amp; Privacy
            </span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              Intelligence that assists your team—never overrides it
            </h2>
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
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      STEP {node.step}
                    </span>
                    <Icon className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                    {node.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {node.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* RBAC Matrix */}
      <section id="security" className="py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 dark:text-indigo-400">
              <Users className="h-4 w-4" />
              Enterprise-Grade Access Control
            </div>
            <h2 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
              Structured permissions for every team function
            </h2>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {RBAC_MATRIX.map((row) => (
                <div
                  key={row.role}
                  className="flex flex-col gap-2 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span
                    className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${row.badge}`}
                  >
                    {row.role}
                  </span>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{row.permissions}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="pb-20 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl rounded-3xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-12 text-center text-white shadow-xl">
          <h2 className="text-2xl sm:text-3xl font-bold">
            Bring clarity to your team&apos;s execution with TeamFlow AI
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-indigo-100">
            Launch your workspace in seconds and experience structured collaboration powered by
            context-aware intelligence.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={user ? '/dashboard' : '/register'}
              className="rounded-xl bg-white px-6 py-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 transition-colors"
            >
              {user ? 'Open Workspace' : 'Create Free Account'}
            </Link>
            <Link
              to="/login"
              className="rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <div className="mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>© {new Date().getFullYear()} TeamFlow AI. All rights reserved.</span>
          <div className="flex items-center gap-6">
            <a href="#features" className="hover:text-indigo-600 dark:hover:text-indigo-400">
              Features
            </a>
            <a href="#security" className="hover:text-indigo-600 dark:hover:text-indigo-400">
              Security
            </a>
            <Link to="/login" className="hover:text-indigo-600 dark:hover:text-indigo-400">
              Sign in
            </Link>
            <Link to="/register" className="hover:text-indigo-600 dark:hover:text-indigo-400">
              Get Started
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
