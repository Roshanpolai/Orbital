import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/prisma';

const app = createApp();

describe('RBAC Permission Boundaries', () => {
  const stamp = Date.now();
  const emails = {
    admin: `rbac-admin-${stamp}@teamflow.dev`,
    pm: `rbac-pm-${stamp}@teamflow.dev`,
    dev: `rbac-dev-${stamp}@teamflow.dev`,
    viewer: `rbac-viewer-${stamp}@teamflow.dev`,
  };

  let adminToken = '';
  let pmToken = '';
  let devToken = '';
  let viewerToken = '';
  let devUserId = '';
  let workspaceId = '';

  beforeAll(async () => {
    const registerUser = async (name: string, email: string) => {
      const res = await request(app).post('/api/auth/register').send({
        name,
        email,
        password: 'Password123!',
      });
      return { token: res.body.accessToken as string, id: res.body.user.id as string };
    };

    const admin = await registerUser('RBAC Admin', emails.admin);
    const pm = await registerUser('RBAC PM', emails.pm);
    const dev = await registerUser('RBAC Dev', emails.dev);
    const viewer = await registerUser('RBAC Viewer', emails.viewer);

    adminToken = admin.token;
    pmToken = pm.token;
    devToken = dev.token;
    devUserId = dev.id;
    viewerToken = viewer.token;

    const wsRes = await request(app)
      .post('/api/workspaces')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `RBAC Test Workspace ${stamp}` });
    workspaceId = wsRes.body.workspace.id;

    await request(app)
      .post(`/api/workspaces/${workspaceId}/invite`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ email: emails.pm, role: 'PROJECT_MANAGER' });

    await request(app)
      .post(`/api/workspaces/${workspaceId}/invite`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ email: emails.dev, role: 'DEVELOPER' });

    await request(app)
      .post(`/api/workspaces/${workspaceId}/invite`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ email: emails.viewer, role: 'VIEWER' });
  });

  afterAll(async () => {
    if (workspaceId) {
      await prisma.workspace.deleteMany({ where: { id: workspaceId } });
    }
    await prisma.user.deleteMany({
      where: { email: { in: Object.values(emails) } },
    });
  });

  it('blocks DEVELOPER and VIEWER from ADMIN-only workspace mutations with 403', async () => {
    const devPatch = await request(app)
      .patch(`/api/workspaces/${workspaceId}`)
      .set('Authorization', `Bearer ${devToken}`)
      .send({ name: 'Hijacked' });
    expect(devPatch.status).toBe(403);

    const viewerPatch = await request(app)
      .patch(`/api/workspaces/${workspaceId}`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ name: 'Hijacked' });
    expect(viewerPatch.status).toBe(403);

    const pmInvite = await request(app)
      .post(`/api/workspaces/${workspaceId}/invite`)
      .set('Authorization', `Bearer ${pmToken}`)
      .send({ email: emails.dev, role: 'ADMIN' });
    expect(pmInvite.status).toBe(403);

    const devRoleChange = await request(app)
      .patch(`/api/workspaces/${workspaceId}/members/${devUserId}`)
      .set('Authorization', `Bearer ${devToken}`)
      .send({ role: 'ADMIN' });
    expect(devRoleChange.status).toBe(403);

    const viewerDelete = await request(app)
      .delete(`/api/workspaces/${workspaceId}`)
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(viewerDelete.status).toBe(403);
  });

  it('allows ADMIN and PROJECT_MANAGER to create projects, while blocking DEVELOPER and VIEWER', async () => {
    const devProj = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${devToken}`)
      .send({ workspaceId, name: 'Dev Unauthorized Project' });
    expect(devProj.status).toBe(403);

    const viewerProj = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ workspaceId, name: 'Viewer Unauthorized Project' });
    expect(viewerProj.status).toBe(403);

    const pmProj = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${pmToken}`)
      .send({ workspaceId, name: 'PM Authorized Project' });
    expect(pmProj.status).toBe(201);
  });
});
