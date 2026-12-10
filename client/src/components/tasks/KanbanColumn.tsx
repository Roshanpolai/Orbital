import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { Task, TaskStatus, WorkspaceRole } from '../../types';
import { TaskCard } from './TaskCard';

interface KanbanColumnProps {
  status: TaskStatus;
  title: string;
  accentClass: string;
  tasks: Task[];
  userRole: WorkspaceRole;
  currentUserId: string;
  onSelectTask: (task: Task) => void;
  onAddTaskInColumn: (status: TaskStatus) => void;
}

export function KanbanColumn({
  status,
  title,
  accentClass,
  tasks,
  userRole,
  currentUserId,
  onSelectTask,
  onAddTaskInColumn,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  const canCreate = userRole === 'ADMIN' || userRole === 'PROJECT_MANAGER';

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-2xl p-3.5 min-h-[220px] lg:min-h-[420px] transition-colors ${
        isOver
          ? 'bg-app-elevated ring-2 ring-indigo-500/40'
          : 'bg-app-sidebar shadow-sm'
      }`}
    >
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${accentClass}`} />
          <h3 className="text-sm font-semibold text-app-primary">{title}</h3>
          <span className="rounded-full bg-app-elevated px-2 py-0.5 text-xs font-semibold text-app-secondary">
            {tasks.length}
          </span>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => onAddTaskInColumn(status)}
            className="rounded-md p-1 text-app-muted hover:bg-app-elevated hover:text-app-primary transition-colors"
            title={`Add task to ${title}`}
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
      </div>

      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div className="flex-1 space-y-2.5">
          {tasks.length === 0 ? (
            <div className="flex h-24 items-center justify-center rounded-xl bg-app-base/60 text-xs text-app-muted">
              Drop tasks here
            </div>
          ) : (
            tasks.map((task) => {
              const canDrag =
                userRole === 'ADMIN' ||
                userRole === 'PROJECT_MANAGER' ||
                (userRole === 'DEVELOPER' && task.assigneeId === currentUserId);

              return (
                <TaskCard
                  key={task.id}
                  task={task}
                  canDrag={canDrag}
                  onSelect={onSelectTask}
                />
              );
            })
          )}
        </div>
      </SortableContext>
    </div>
  );
}
