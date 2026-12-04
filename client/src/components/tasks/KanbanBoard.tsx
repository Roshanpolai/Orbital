import { useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Task, TaskStatus, WorkspaceRole } from '../../types';
import { KanbanColumn } from './KanbanColumn';
import { TaskCard } from './TaskCard';

interface KanbanBoardProps {
  tasks: Task[];
  userRole: WorkspaceRole;
  currentUserId: string;
  onMoveTask: (taskId: string, targetStatus: TaskStatus, targetPosition: number) => void;
  onSelectTask: (task: Task) => void;
  onAddTaskInColumn: (status: TaskStatus) => void;
}

const COLUMNS: { status: TaskStatus; title: string; accentClass: string }[] = [
  { status: 'TODO', title: 'To Do', accentClass: 'bg-slate-400' },
  { status: 'IN_PROGRESS', title: 'In Progress', accentClass: 'bg-amber-500' },
  { status: 'DONE', title: 'Done', accentClass: 'bg-emerald-500' },
];

export function KanbanBoard({
  tasks,
  userRole,
  currentUserId,
  onMoveTask,
  onSelectTask,
  onAddTaskInColumn,
}: KanbanBoardProps) {
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const tasksByStatus: Record<TaskStatus, Task[]> = {
    TODO: tasks
      .filter((t) => t.status === 'TODO')
      .sort((a, b) => a.position - b.position),
    IN_PROGRESS: tasks
      .filter((t) => t.status === 'IN_PROGRESS')
      .sort((a, b) => a.position - b.position),
    DONE: tasks
      .filter((t) => t.status === 'DONE')
      .sort((a, b) => a.position - b.position),
  };

  const handleDragStart = (event: DragStartEvent) => {
    const found = tasks.find((t) => t.id === event.active.id) ?? null;
    setActiveTask(found);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTask(null);

    const { active, over } = event;
    if (!over) return;

    const draggedTask = tasks.find((t) => t.id === active.id);
    if (!draggedTask) return;

    const overId = String(over.id);
    const isColumnDrop =
      overId === 'TODO' || overId === 'IN_PROGRESS' || overId === 'DONE';

    let targetStatus: TaskStatus;
    let targetPosition: number;

    if (isColumnDrop) {
      targetStatus = overId as TaskStatus;
      const columnTasks = tasksByStatus[targetStatus].filter((t) => t.id !== draggedTask.id);
      targetPosition = columnTasks.length;
    } else {
      const overTask = tasks.find((t) => t.id === overId);
      if (!overTask) return;

      targetStatus = overTask.status;
      const columnTasks = tasksByStatus[targetStatus].filter((t) => t.id !== draggedTask.id);
      const overIndex = columnTasks.findIndex((t) => t.id === overTask.id);
      targetPosition = overIndex >= 0 ? overIndex : columnTasks.length;

      // When moving down within the same column, drop after the target card
      if (draggedTask.status === targetStatus) {
        const originalList = tasksByStatus[targetStatus];
        const oldIdx = originalList.findIndex((t) => t.id === draggedTask.id);
        const newIdx = originalList.findIndex((t) => t.id === overTask.id);
        if (oldIdx !== -1 && newIdx !== -1) {
          targetPosition = newIdx;
        }
      }
    }

    const currentIndexInOldCol = tasksByStatus[draggedTask.status].findIndex(
      (t) => t.id === draggedTask.id
    );
    if (
      draggedTask.status === targetStatus &&
      currentIndexInOldCol === targetPosition
    ) {
      return;
    }

    onMoveTask(draggedTask.id, targetStatus, targetPosition);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {COLUMNS.map((col) => (
          <KanbanColumn
            key={col.status}
            status={col.status}
            title={col.title}
            accentClass={col.accentClass}
            tasks={tasksByStatus[col.status]}
            userRole={userRole}
            currentUserId={currentUserId}
            onSelectTask={onSelectTask}
            onAddTaskInColumn={onAddTaskInColumn}
          />
        ))}
      </div>

      <DragOverlay>
        {activeTask ? (
          <TaskCard task={activeTask} canDrag isOverlay onSelect={() => {}} />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
