import React from 'react';
import { FolderOpen } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-app-strong bg-app-surface px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-app-elevated border border-app-subtle text-app-primary mb-4">
        <FolderOpen className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-app-primary">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-app-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
