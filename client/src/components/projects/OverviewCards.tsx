import { AlertTriangle, CheckCircle2, Clock, ListTodo } from 'lucide-react';
import { Skeleton } from '../common/Skeleton';

interface OverviewCardsProps {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  overdueTasks: number;
  isLoading: boolean;
}

export function OverviewCards({
  totalTasks,
  completedTasks,
  inProgressTasks,
  overdueTasks,
  isLoading,
}: OverviewCardsProps) {
  const cards = [
    {
      label: 'Total Tasks',
      value: totalTasks,
      icon: ListTodo,
      iconColor: 'var(--text-primary)',
    },
    {
      label: 'Completed',
      value: completedTasks,
      icon: CheckCircle2,
      iconColor: 'var(--status-done)',
    },
    {
      label: 'In Progress',
      value: inProgressTasks,
      icon: Clock,
      iconColor: 'var(--status-progress)',
    },
    {
      label: 'Overdue',
      value: overdueTasks,
      icon: AlertTriangle,
      iconColor: 'var(--status-high)',
    },
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-app-subtle bg-app-surface p-5"
          >
            <Skeleton className="h-4 w-24 mb-3" />
            <Skeleton className="h-8 w-16" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-xl surface-card p-5 transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-app-muted">{card.label}</span>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-app-elevated">
                <Icon className="h-4 w-4" style={{ color: card.iconColor }} />
              </div>
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight text-app-primary">
              {card.value}
            </p>
          </div>
        );
      })}
    </div>
  );
}
