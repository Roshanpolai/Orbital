import { TaskStatus } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/appError';

const AI_TIMEOUT_MS = 20_000;

interface ScopedTask {
  id: string;
  title: string;
  status: TaskStatus;
  priority: string;
  dueDate: string | null;
  assigneeName: string | null;
  blockedByTaskId: string | null;
  blockedByTitle: string | null;
  blockedByStatus: TaskStatus | null;
}

async function getScopedProjectContext(projectId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: {
      id: true,
      name: true,
      description: true,
      status: true,
      workspaceId: true,
    },
  });

  if (!project) {
    throw new AppError(404, 'PROJECT_NOT_FOUND', 'Project not found');
  }

  const [tasks, members] = await Promise.all([
    prisma.task.findMany({
      where: { projectId },
      orderBy: [{ status: 'asc' }, { position: 'asc' }],
      take: 60,
      select: {
        id: true,
        title: true,
        status: true,
        priority: true,
        dueDate: true,
        blockedByTaskId: true,
        assignee: { select: { name: true } },
        blockedByTask: { select: { title: true, status: true } },
      },
    }),
    prisma.workspaceMember.findMany({
      where: { workspaceId: project.workspaceId },
      select: {
        user: { select: { name: true } },
        role: true,
      },
    }),
  ]);

  const scopedTasks: ScopedTask[] = tasks.map((t) => ({
    id: t.id,
    title: t.title,
    status: t.status,
    priority: t.priority,
    dueDate: t.dueDate ? t.dueDate.toISOString().slice(0, 10) : null,
    assigneeName: t.assignee?.name ?? null,
    blockedByTaskId: t.blockedByTaskId,
    blockedByTitle: t.blockedByTask?.title ?? null,
    blockedByStatus: t.blockedByTask?.status ?? null,
  }));

  return {
    project: {
      id: project.id,
      name: project.name,
      description: project.description,
      status: project.status,
    },
    tasks: scopedTasks,
    teamMembers: members.map((m) => ({ name: m.user.name, role: m.role })),
  };
}

async function callGemini(
  systemPrompt: string,
  userPrompt: string,
  expectJson: boolean,
  signal: AbortSignal
): Promise<string> {
  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AppError(
      503,
      'AI_NOT_CONFIGURED',
      'Google Gemini API key is not configured. Set GEMINI_API_KEY in server/.env.'
    );
  }

  const candidateModels = Array.from(
    new Set([
      env.GEMINI_MODEL,
      'gemini-flash-lite-latest',
      'gemini-3.1-flash-lite-preview',
      'gemini-flash-latest',
    ])
  );

  let lastStatus = 502;
  let lastMessage = 'AI provider returned an error.';

  for (const model of candidateModels) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(url, {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature: 0.3,
          responseMimeType: expectJson ? 'application/json' : 'text/plain',
        },
      }),
    });

    if (response.ok) {
      const data = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };

      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!text) {
        throw new AppError(502, 'AI_INVALID_RESPONSE', 'AI provider returned an empty response.');
      }

      return text;
    }

    lastStatus = response.status;
    try {
      const errBody = (await response.json()) as { error?: { message?: string } };
      if (errBody?.error?.message) {
        lastMessage = errBody.error.message;
      }
    } catch {
      // Ignore JSON parse errors on error bodies
    }

    console.warn(`Gemini API error (${model}): HTTP ${response.status} - ${lastMessage}`);

    // Retry next fallback model only on model-not-found (404) or temporary overload (503)
    if (response.status !== 404 && response.status !== 503) {
      break;
    }
  }

  if (lastStatus === 429) {
    throw new AppError(
      429,
      'AI_PROVIDER_RATE_LIMIT',
      'Gemini API quota/rate limit reached. Please wait a moment and try again.'
    );
  }

  throw new AppError(
    502,
    'AI_PROVIDER_ERROR',
    `Gemini API error (HTTP ${lastStatus}): ${lastMessage}`
  );
}

async function callOpenAI(
  systemPrompt: string,
  userPrompt: string,
  expectJson: boolean,
  signal: AbortSignal
): Promise<string> {
  const apiKey = env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new AppError(
      503,
      'AI_NOT_CONFIGURED',
      'OpenAI API key is not configured. Set OPENAI_API_KEY in server/.env.'
    );
  }

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: env.OPENAI_MODEL,
      temperature: 0.3,
      ...(expectJson ? { response_format: { type: 'json_object' } } : {}),
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!response.ok) {
    console.warn(`OpenAI API error: HTTP ${response.status}`);
    throw new AppError(
      502,
      'AI_PROVIDER_ERROR',
      'AI provider returned an error. Please verify your API key or try again later.'
    );
  }

  const data = (await response.json()) as {
    choices?: Array<{
      message?: { content?: string };
    }>;
  };

  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new AppError(502, 'AI_INVALID_RESPONSE', 'AI provider returned an empty response.');
  }

  return text;
}

async function callAiProvider(
  systemPrompt: string,
  userPrompt: string,
  expectJson = true
): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

  try {
    if (env.AI_PROVIDER === 'openai') {
      return await callOpenAI(systemPrompt, userPrompt, expectJson, controller.signal);
    }
    return await callGemini(systemPrompt, userPrompt, expectJson, controller.signal);
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new AppError(504, 'AI_TIMEOUT', 'AI request timed out. Please try again.');
    }
    console.warn('AI network failure:', err instanceof Error ? err.message : err);
    throw new AppError(
      502,
      'AI_PROVIDER_ERROR',
      'Could not connect to AI provider. Please try again.'
    );
  } finally {
    clearTimeout(timeout);
  }
}

function parseAiJson<T>(rawText: string): T {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new AppError(
      502,
      'AI_INVALID_RESPONSE',
      'AI provider returned malformed structured data. Please try again.'
    );
  }
}

export async function generateProjectSummary(projectId: string) {
  const context = await getScopedProjectContext(projectId);
  const nowStr = new Date().toISOString().slice(0, 10);

  const totalTasks = context.tasks.length;
  const completedTasks = context.tasks.filter((t) => t.status === TaskStatus.DONE).length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const overdueTasks = context.tasks.filter(
    (t) => t.status !== TaskStatus.DONE && t.dueDate !== null && t.dueDate < nowStr
  );
  const blockedTasks = context.tasks.filter(
    (t) => t.status !== TaskStatus.DONE && t.blockedByTaskId !== null && t.blockedByStatus !== TaskStatus.DONE
  );

  const systemPrompt =
    'You are an advisory project management assistant for TeamFlow AI. Return valid JSON only with keys: "summary" (concise 2-4 sentence executive overview), "highlights" (array of up to 3 short strings), and "risks" (array of up to 3 short strings highlighting bottlenecks, overdue items, or blockers).';

  const userPrompt = JSON.stringify({
    today: nowStr,
    project: context.project,
    metrics: {
      totalTasks,
      completedTasks,
      completionRate,
      overdueCount: overdueTasks.length,
      blockedCount: blockedTasks.length,
    },
    tasks: context.tasks,
  });

  const raw = await callAiProvider(systemPrompt, userPrompt, true);
  const parsed = parseAiJson<{
    summary?: string;
    highlights?: string[];
    risks?: string[];
  }>(raw);

  return {
    advisoryOnly: true,
    provider: env.AI_PROVIDER,
    projectMetrics: {
      totalTasks,
      completedTasks,
      completionRate,
      overdueCount: overdueTasks.length,
      blockedCount: blockedTasks.length,
    },
    summary: parsed.summary || 'Project summary generated.',
    highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
    risks: Array.isArray(parsed.risks) ? parsed.risks : [],
  };
}

export async function generateTaskDescription(input: {
  projectId: string;
  title: string;
  context?: string;
}) {
  const projectContext = await getScopedProjectContext(input.projectId);

  const systemPrompt =
    'You are an advisory software project assistant. Expand the given task title into a clear, concise task description containing two short sections: "Acceptance Criteria" (bullet points) and "Implementation Steps" (numbered steps). Plain text/markdown only, under 220 words.';

  const userPrompt = JSON.stringify({
    projectName: projectContext.project.name,
    projectDescription: projectContext.project.description,
    taskTitle: input.title,
    additionalContext: input.context || '',
  });

  const description = await callAiProvider(systemPrompt, userPrompt, false);

  return {
    advisoryOnly: true,
    provider: env.AI_PROVIDER,
    description,
  };
}

export async function recommendPriorities(projectId: string) {
  const context = await getScopedProjectContext(projectId);
  const openTasks = context.tasks.filter((t) => t.status !== TaskStatus.DONE);

  if (openTasks.length === 0) {
    return {
      advisoryOnly: true,
      provider: env.AI_PROVIDER,
      overview: 'All tasks in this project are already completed!',
      recommendations: [],
    };
  }

  const nowStr = new Date().toISOString().slice(0, 10);

  const systemPrompt =
    'You are an advisory project scheduler. Analyze open tasks, deadlines, priorities, and blockedByTaskId dependencies. Recommend what the team should work on next (never recommend starting a task whose blocker is not DONE before unblocking it). Return valid JSON only with keys: "overview" (1-2 sentences) and "recommendations" (array of up to 5 objects with keys "taskId", "title", "reason", "suggestedOrder").';

  const userPrompt = JSON.stringify({
    today: nowStr,
    projectName: context.project.name,
    openTasks,
  });

  const raw = await callAiProvider(systemPrompt, userPrompt, true);
  const parsed = parseAiJson<{
    overview?: string;
    recommendations?: Array<{
      taskId: string;
      title: string;
      reason: string;
      suggestedOrder: number;
    }>;
  }>(raw);

  return {
    advisoryOnly: true,
    provider: env.AI_PROVIDER,
    overview: parsed.overview || 'Recommended execution order based on deadlines and blockers.',
    recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
  };
}

export async function summarizeMeetingNotes(input: { projectId: string; notes: string }) {
  const context = await getScopedProjectContext(input.projectId);
  const nowStr = new Date().toISOString().slice(0, 10);

  const systemPrompt =
    'You are an advisory meeting assistant. Convert raw meeting notes into structured JSON only with keys: "summary" (short paragraph), "decisions" (array of strings), and "actionItems" (array of objects with keys "title", "description", "suggestedPriority" [LOW|MEDIUM|HIGH|URGENT], "suggestedAssigneeName" [matching a team member name if mentioned, else null], "suggestedDueDate" [YYYY-MM-DD or null]).';

  const userPrompt = JSON.stringify({
    today: nowStr,
    projectName: context.project.name,
    teamMembers: context.teamMembers,
    meetingNotes: input.notes,
  });

  const raw = await callAiProvider(systemPrompt, userPrompt, true);
  const parsed = parseAiJson<{
    summary?: string;
    decisions?: string[];
    actionItems?: Array<{
      title: string;
      description: string;
      suggestedPriority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
      suggestedAssigneeName: string | null;
      suggestedDueDate: string | null;
    }>;
  }>(raw);

  return {
    advisoryOnly: true,
    provider: env.AI_PROVIDER,
    summary: parsed.summary || '',
    decisions: Array.isArray(parsed.decisions) ? parsed.decisions : [],
    actionItems: Array.isArray(parsed.actionItems) ? parsed.actionItems : [],
  };
}
