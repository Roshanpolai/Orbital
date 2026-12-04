import { PrismaClient, ProjectStatus, TaskPriority, TaskStatus, WorkspaceRole } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding TeamFlow AI database...');

  const defaultPassword = 'Password123!';
  const passwordHash = await bcrypt.hash(defaultPassword, 10);

  // 1. Upsert the 5 sample users
  const seedUsers = [
    { name: 'Rahul', email: 'rahul@teamflow.dev', role: WorkspaceRole.ADMIN },
    { name: 'Priya', email: 'priya@teamflow.dev', role: WorkspaceRole.PROJECT_MANAGER },
    { name: 'Amit', email: 'amit@teamflow.dev', role: WorkspaceRole.DEVELOPER },
    { name: 'Sneha', email: 'sneha@teamflow.dev', role: WorkspaceRole.DEVELOPER },
    { name: 'Karan', email: 'karan@teamflow.dev', role: WorkspaceRole.VIEWER },
  ];

  const usersByName: Record<string, { id: string; name: string; email: string }> = {};

  for (const u of seedUsers) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name },
      create: {
        name: u.name,
        email: u.email,
        passwordHash,
      },
      select: { id: true, name: true, email: true },
    });
    usersByName[u.name] = user;
  }

  const rahul = usersByName['Rahul']!;
  const priya = usersByName['Priya']!;
  const amit = usersByName['Amit']!;
  const sneha = usersByName['Sneha']!;

  // 2. Idempotently find or create the sample workspace
  const workspaceName = 'College Final Year Project';
  let workspace = await prisma.workspace.findFirst({
    where: {
      name: workspaceName,
      ownerId: rahul.id,
    },
  });

  if (!workspace) {
    workspace = await prisma.workspace.create({
      data: {
        name: workspaceName,
        description:
          'Collaborative workspace for designing, building, and presenting our final year engineering project.',
        ownerId: rahul.id,
      },
    });
  }

  // 3. Upsert workspace memberships for all 5 users with distinct roles
  for (const u of seedUsers) {
    const user = usersByName[u.name]!;
    await prisma.workspaceMember.upsert({
      where: {
        workspaceId_userId: {
          workspaceId: workspace.id,
          userId: user.id,
        },
      },
      update: { role: u.role },
      create: {
        workspaceId: workspace.id,
        userId: user.id,
        role: u.role,
      },
    });
  }

  // 4. Idempotently find or create the sample project
  const projectName = 'AI Smart Campus Assistant';
  let project = await prisma.project.findFirst({
    where: {
      workspaceId: workspace.id,
      name: projectName,
    },
  });

  if (!project) {
    project = await prisma.project.create({
      data: {
        workspaceId: workspace.id,
        name: projectName,
        description:
          'Web portal and AI chatbot helping students navigate campus timetables, labs, and notices.',
        status: ProjectStatus.ACTIVE,
        createdById: priya.id,
      },
    });
  }

  // 5. Seed realistic tasks if none exist yet in this project
  const existingTaskCount = await prisma.task.count({
    where: { projectId: project.id },
  });

  if (existingTaskCount === 0) {
    const now = new Date();
    const daysFromNow = (days: number) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

    const task1 = await prisma.task.create({
      data: {
        projectId: project.id,
        title: 'Design PostgreSQL database schema & ER diagram',
        description: 'Finalize tables for students, courses, timetables, and campus announcements.',
        assigneeId: rahul.id,
        priority: TaskPriority.HIGH,
        status: TaskStatus.DONE,
        position: 0,
        startDate: daysFromNow(-10),
        dueDate: daysFromNow(-4),
        createdById: priya.id,
      },
    });

    const task2 = await prisma.task.create({
      data: {
        projectId: project.id,
        title: 'Build JWT authentication & role middleware',
        description: 'Implement login, registration, and student/admin role guards for API routes.',
        assigneeId: amit.id,
        priority: TaskPriority.URGENT,
        status: TaskStatus.DONE,
        position: 1,
        startDate: daysFromNow(-7),
        dueDate: daysFromNow(-2),
        createdById: priya.id,
      },
    });

    const task3 = await prisma.task.create({
      data: {
        projectId: project.id,
        title: 'Integrate Gemini/OpenAI chatbot endpoint',
        description: 'Create backend AI service to answer timetable and syllabus questions safely.',
        assigneeId: sneha.id,
        priority: TaskPriority.HIGH,
        status: TaskStatus.IN_PROGRESS,
        position: 0,
        startDate: daysFromNow(-3),
        dueDate: daysFromNow(3),
        blockedByTaskId: task2.id,
        createdById: priya.id,
      },
    });

    const task4 = await prisma.task.create({
      data: {
        projectId: project.id,
        title: 'Create responsive campus notice board UI',
        description: 'Build React dashboard cards and filterable notice feed with Tailwind CSS.',
        assigneeId: amit.id,
        priority: TaskPriority.MEDIUM,
        status: TaskStatus.IN_PROGRESS,
        position: 1,
        startDate: daysFromNow(-5),
        dueDate: daysFromNow(-1), // Intentionally overdue for realistic dashboard metrics
        createdById: priya.id,
      },
    });

    await prisma.task.create({
      data: {
        projectId: project.id,
        title: 'Write unit & integration tests for task API',
        description: 'Add Vitest + Supertest coverage for RBAC permissions and task filters.',
        assigneeId: sneha.id,
        priority: TaskPriority.MEDIUM,
        status: TaskStatus.TODO,
        position: 0,
        startDate: daysFromNow(0),
        dueDate: daysFromNow(5),
        createdById: priya.id,
      },
    });

    await prisma.task.create({
      data: {
        projectId: project.id,
        title: 'Prepare final semester project demo deck',
        description: 'Summarize architecture, live screenshots, and evaluation metrics for faculty review.',
        assigneeId: priya.id,
        priority: TaskPriority.LOW,
        status: TaskStatus.TODO,
        position: 1,
        startDate: daysFromNow(2),
        dueDate: daysFromNow(10),
        createdById: rahul.id,
      },
    });

    // Seed sample comment & activity log
    await prisma.comment.create({
      data: {
        taskId: task3.id,
        authorId: priya.id,
        body: 'Great progress Sneha! Remember to add rate limiting before connecting the frontend.',
      },
    });

    await prisma.activityLog.create({
      data: {
        workspaceId: workspace.id,
        projectId: project.id,
        taskId: task1.id,
        actorId: rahul.id,
        action: 'TASK_STATUS_UPDATED',
        metadata: { from: 'IN_PROGRESS', to: 'DONE', title: task1.title },
      },
    });

    await prisma.notification.create({
      data: {
        userId: sneha.id,
        type: 'TASK_ASSIGNED',
        title: 'New task assigned',
        message: `Priya assigned you "${task3.title}"`,
        entityId: task3.id,
      },
    });
  }

  console.log('Seed completed successfully!');
  console.log('Demo accounts (password for all: Password123!):');
  console.log('  - Rahul (ADMIN):           rahul@teamflow.dev');
  console.log('  - Priya (PROJECT_MANAGER): priya@teamflow.dev');
  console.log('  - Amit  (DEVELOPER):       amit@teamflow.dev');
  console.log('  - Sneha (DEVELOPER):       sneha@teamflow.dev');
  console.log('  - Karan (VIEWER):          karan@teamflow.dev');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
