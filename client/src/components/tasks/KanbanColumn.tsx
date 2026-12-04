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
      className={`flex flex-col rounded-2xl border bg-slate-100/70 p-3.5 min-h-[420px] transition-colors dark:bg-slate-900/70 ${
        isOver
          ? 'border-indigo-400 bg-indigo-50/40 dark:border-indigo-500 dark:bg-indigo-950/30'
          : 'border-slate-200 dark:border-slate-800'
      }`}
    >
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${accentClass}`} />
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">{title}</h3>
          <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {tasks.length}
          </span>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => onAddTaskInColumn(status)}
            className="rounded-md p-1 text-slate-500 hover:bg-white hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-indigo-400 transition-colors"
            title={`Add task to ${title}`}
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
      </div>

      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div className="flex-1 space-y-2.5">
          {tasks.length === 0 ? (
            <div className="flex h-28 items-center justify-center rounded-xl border border-dashed border-slate-300 text-xs text-slate-400 dark:border-slate-700">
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
