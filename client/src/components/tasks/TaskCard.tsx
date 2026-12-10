import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { AlertCircle, Calendar, GripVertical, Link2, MessageSquare } from 'lucide-react';
import { Task } from '../../types';

interface TaskCardProps {
  task: Task;
  canDrag: boolean;
  onSelect: (task: Task) => void;
  isOverlay?: boolean;
}

const PRIORITY_STYLES: Record<string, string> = {
  LOW: 'bg-app-elevated text-app-muted',
  MEDIUM: 'bg-sky-500/12 text-sky-600 dark:text-sky-300',
  HIGH: 'bg-amber-500/12 text-amber-600 dark:text-amber-300',
  URGENT: 'bg-rose-500/12 text-rose-600 dark:text-rose-300',
};

export function TaskCard({ task, canDrag, onSelect, isOverlay = false }: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    disabled: !canDrag || isOverlay,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const [renderTimeMs] = useState(() => Date.now());
  const isOverdue =
    task.status !== 'DONE' &&
    Boolean(task.dueDate) &&
    new Date(task.dueDate!).getTime() < renderTimeMs;

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={() => onSelect(task)}
      className={`group rounded-xl surface-card p-3.5 transition-all cursor-pointer ${
        isDragging
          ? 'opacity-40 ring-2 ring-indigo-500/40'
          : 'hover:-translate-y-0.5'
      } ${isOverlay ? 'shadow-xl ring-2 ring-indigo-500/50 rotate-1' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            PRIORITY_STYLES[task.priority] ?? 'bg-app-elevated text-app-muted'
          }`}
        >
          {task.priority}
        </span>

        {canDrag && (
          <button
            type="button"
            {...attributes}
            {...listeners}
            onClick={(e) => e.stopPropagation()}
            className="touch-none rounded p-1.5 text-app-muted hover:bg-app-elevated hover:text-app-primary cursor-grab active:cursor-grabbing"
            aria-label="Drag task"
            title="Drag to move or reorder"
          >
            <GripVertical className="h-4 w-4" />
          </button>
        )}
      </div>

      <h4 className="mt-2 text-sm font-semibold text-app-primary leading-snug line-clamp-2">
        {task.title}
      </h4>

      {task.description && (
        <p className="mt-1 text-xs text-app-muted line-clamp-2">
          {task.description}
        </p>
      )}

      {task.blockedByTask && (
        <div className="mt-2.5 inline-flex max-w-full items-center gap-1 rounded-md bg-amber-500/10 px-2 py-1 text-[11px] font-medium text-amber-600 dark:text-amber-300">
          <Link2 className="h-3 w-3 shrink-0" />
          <span className="truncate">Blocked by: {task.blockedByTask.title}</span>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between pt-2 border-t border-app-subtle text-xs text-app-muted">
        <div className="flex items-center gap-2 min-w-0">
          {task.assignee ? (
            <div className="flex items-center gap-1.5 min-w-0" title={task.assignee.name}>
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-app-elevated text-[10px] font-bold text-app-primary">
                {task.assignee.name.slice(0, 2).toUpperCase()}
              </div>
              <span className="truncate max-w-[90px]">{task.assignee.name}</span>
            </div>
          ) : (
            <span className="text-app-muted">Unassigned</span>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {task._count.comments > 0 && (
            <span className="inline-flex items-center gap-1 text-app-muted">
              <MessageSquare className="h-3.5 w-3.5" />
              {task._count.comments}
            </span>
          )}
          {task.dueDate && (
            <span
              className={`inline-flex items-center gap-1 ${
                isOverdue ? 'font-semibold text-rose-500' : 'text-app-muted'
              }`}
            >
              {isOverdue ? (
                <AlertCircle className="h-3.5 w-3.5" />
              ) : (
                <Calendar className="h-3.5 w-3.5" />
              )}
              {new Date(task.dueDate).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              })}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
