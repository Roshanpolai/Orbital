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
  LOW: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  MEDIUM: 'bg-blue-50 text-blue-700 border border-blue-200 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-300',
  HIGH: 'bg-orange-50 text-orange-700 border border-orange-200 dark:border-orange-900 dark:bg-orange-950/60 dark:text-orange-300',
  URGENT: 'bg-rose-50 text-rose-700 border border-rose-200 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300',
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
      className={`group rounded-xl border bg-white p-3.5 shadow-sm transition-all cursor-pointer dark:bg-slate-900 ${
        isDragging
          ? 'opacity-40 border-indigo-400'
          : 'border-slate-200 hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:hover:border-indigo-600'
      } ${isOverlay ? 'shadow-xl ring-2 ring-indigo-500/40 rotate-1' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            PRIORITY_STYLES[task.priority] ?? 'bg-slate-100 text-slate-600'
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
            className="rounded p-1 text-slate-300 hover:bg-slate-100 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-300 cursor-grab active:cursor-grabbing"
            aria-label="Drag task"
            title="Drag to move or reorder"
          >
            <GripVertical className="h-4 w-4" />
          </button>
        )}
      </div>

      <h4 className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2">
        {task.title}
      </h4>

      {task.description && (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
          {task.description}
        </p>
      )}

      {task.blockedByTask && (
        <div className="mt-2.5 inline-flex max-w-full items-center gap-1 rounded-md bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800 border border-amber-200 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
          <Link2 className="h-3 w-3 shrink-0" />
          <span className="truncate">Blocked by: {task.blockedByTask.title}</span>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2 min-w-0">
          {task.assignee ? (
            <div className="flex items-center gap-1.5 min-w-0" title={task.assignee.name}>
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                {task.assignee.name.slice(0, 2).toUpperCase()}
              </div>
              <span className="truncate max-w-[90px]">{task.assignee.name}</span>
            </div>
          ) : (
            <span className="text-slate-400">Unassigned</span>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {task._count.comments > 0 && (
            <span className="inline-flex items-center gap-1 text-slate-400">
              <MessageSquare className="h-3.5 w-3.5" />
              {task._count.comments}
            </span>
          )}
          {task.dueDate && (
            <span
              className={`inline-flex items-center gap-1 ${
                isOverdue ? 'font-semibold text-rose-600' : 'text-slate-400'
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
