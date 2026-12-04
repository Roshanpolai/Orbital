import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { env } from '../src/config/env';
import { prisma } from '../src/config/prisma';

const app = createApp();

describe('AI Assistant Endpoints (Mocked Provider + RBAC)', () => {
  const stamp = Date.now();
  const adminEmail = `ai-admin-${stamp}@teamflow.dev`;
  const viewerEmail = `ai-viewer-${stamp}@teamflow.dev`;

  let adminToken = '';
  let viewerToken = '';
  let workspaceId = '';
  let projectId = '';
  const originalProvider = env.AI_PROVIDER;
  const originalGeminiKey = env.GEMINI_API_KEY;

  beforeAll(async () => {
    const adminRes = await request(app).post('/api/auth/register').send({
      name: 'AI Admin',
      email: adminEmail,
      password: 'Password123!',
    });
    adminToken = adminRes.body.accessToken;

    const viewerRes = await request(app).post('/api/auth/register').send({
      name: 'AI Viewer',
      email: viewerEmail,
      password: 'Password123!',
    });
    viewerToken = viewerRes.body.accessToken;

    const wsRes = await request(app)
      .post('/api/workspaces')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `AI Workspace ${stamp}` });
    workspaceId = wsRes.body.workspace.id;

    await request(app)
      .post(`/api/workspaces/${workspaceId}/invite`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ email: viewerEmail, role: 'VIEWER' });

    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ workspaceId, name: 'AI Test Project' });
    projectId = projRes.body.project.id;

    await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ projectId, title: 'Implement AI Guardrails', priority: 'HIGH' });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    env.AI_PROVIDER = originalProvider;
    env.GEMINI_API_KEY = originalGeminiKey;
  });

  afterAll(async () => {
    if (workspaceId) {
      await prisma.workspace.deleteMany({ where: { id: workspaceId } });
    }
    await prisma.user.deleteMany({ where: { email: { in: [adminEmail, viewerEmail] } } });
  });

  it('rejects VIEWER access on AI endpoints with 403', async () => {
    const res = await request(app)
      .post('/api/ai/summary')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ projectId });

    expect(res.status).toBe(403);
  });

  it('returns mocked Gemini executive summary and task description without mutating tasks', async () => {
    env.AI_PROVIDER = 'gemini';
    env.GEMINI_API_KEY = 'mock-gemini-key';

    const mockFetch = vi.spyOn(globalThis, 'fetch');

    mockFetch.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      summary: 'Project is progressing steadily with 1 active task.',
                      highlights: ['Guardrails task prioritized'],
                      risks: ['No due date set on active task'],
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const summaryRes = await request(app)
      .post('/api/ai/summary')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ projectId });

    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.advisoryOnly).toBe(true);
    expect(summaryRes.body.summary).toContain('progressing steadily');
    expect(summaryRes.body.projectMetrics.totalTasks).toBe(1);

    mockFetch.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: 'Acceptance Criteria:\n- Validate input\n\nImplementation Steps:\n1. Add Zod schema',
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const descRes = await request(app)
      .post('/api/ai/task-description')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ projectId, title: 'Add Zod Validation' });

    expect(descRes.status).toBe(200);
    expect(descRes.body.advisoryOnly).toBe(true);
    expect(descRes.body.description).toContain('Acceptance Criteria');
  });
});
