import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/prisma';

const app = createApp();

describe('Task CRUD, Filtering, Pagination & Audit Trail', () => {
  const stamp = Date.now();
  const email = `tasks-test-${stamp}@teamflow.dev`;
  let token = '';
  let workspaceId = '';
  let projectId = '';
  let taskId = '';

  beforeAll(async () => {
    const authRes = await request(app).post('/api/auth/register').send({
      name: 'Task Tester',
      email,
      password: 'Password123!',
    });
    token = authRes.body.accessToken;

    const wsRes = await request(app)
      .post('/api/workspaces')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: `Tasks Workspace ${stamp}` });
    workspaceId = wsRes.body.workspace.id;

    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({ workspaceId, name: 'Tasks Project' });
    projectId = projRes.body.project.id;
  });

  afterAll(async () => {
    if (workspaceId) {
      await prisma.workspace.deleteMany({ where: { id: workspaceId } });
    }
    await prisma.user.deleteMany({ where: { email } });
  });

  it('creates tasks, filters by search/priority/overdue, and paginates', async () => {
    const pastDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

    const t1 = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        projectId,
        title: 'Urgent Auth Fix',
        priority: 'URGENT',
        dueDate: pastDate,
      });
    expect(t1.status).toBe(201);
    taskId = t1.body.task.id;

    const t2 = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        projectId,
        title: 'Low Priority Docs',
        priority: 'LOW',
      });
    expect(t2.status).toBe(201);

    const searchRes = await request(app)
      .get(`/api/projects/${projectId}/tasks?search=Auth&overdue=true`)
      .set('Authorization', `Bearer ${token}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.tasks).toHaveLength(1);
    expect(searchRes.body.tasks[0].title).toBe('Urgent Auth Fix');

    const pageRes = await request(app)
      .get(`/api/projects/${projectId}/tasks?limit=1&page=1`)
      .set('Authorization', `Bearer ${token}`);
    expect(pageRes.status).toBe(200);
    expect(pageRes.body.tasks).toHaveLength(1);
    expect(pageRes.body.pagination.total).toBe(2);
    expect(pageRes.body.pagination.totalPages).toBe(2);
  });

  it('updates task status/position and writes activity_logs automatically', async () => {
    const patchRes = await request(app)
      .patch(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'IN_PROGRESS', position: 0 });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.task.status).toBe('IN_PROGRESS');

    const activityRes = await request(app)
      .get(`/api/projects/${projectId}/activity`)
      .set('Authorization', `Bearer ${token}`);
    expect(activityRes.status).toBe(200);
    expect(activityRes.body.activities.length).toBeGreaterThanOrEqual(2);
    expect(activityRes.body.activities[0].action).toBe('TASK_STATUS_UPDATED');
  });

  it('deletes a task while preserving the TASK_DELETED audit log', async () => {
    const delRes = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(200);

    const activityRes = await request(app)
      .get(`/api/projects/${projectId}/activity`)
      .set('Authorization', `Bearer ${token}`);
    expect(activityRes.body.activities[0].action).toBe('TASK_DELETED');
  });
});
