import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, FileText, Plus, Sparkles } from 'lucide-react';
import { AiMeetingActionItem, AiMeetingSummaryResponse, summarizeMeetingNotesApi } from '../../api/ai.api';
import { getErrorMessage } from '../../api/client';
import { createTaskApi } from '../../api/tasks.api';
import { useToast } from '../../context/ToastContext';
import { WorkspaceMember, WorkspaceRole } from '../../types';
import { Modal } from '../common/Modal';

interface MeetingNotesModalProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  members: WorkspaceMember[];
  userRole: WorkspaceRole;
}

export function MeetingNotesModal({
  open,
  onClose,
  projectId,
  members,
  userRole,
}: MeetingNotesModalProps) {
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [notes, setNotes] = useState('');
  const [result, setResult] = useState<AiMeetingSummaryResponse | null>(null);
  const [createdIndices, setCreatedIndices] = useState<number[]>([]);

  const canCreateTasks = userRole === 'ADMIN' || userRole === 'PROJECT_MANAGER';

  const summarizeMutation = useMutation({
    mutationFn: () => summarizeMeetingNotesApi({ projectId, notes: notes.trim() }),
    onSuccess: (data) => {
      setResult(data);
      setCreatedIndices([]);
      showToast('success', 'Meeting notes summarized');
    },
    onError: (err) => {
      showToast('error', getErrorMessage(err, 'Failed to summarize meeting notes'));
    },
  });

  const createTaskMutation = useMutation({
    mutationFn: async ({ item }: { item: AiMeetingActionItem; index: number }) => {
      const matchedMember = item.suggestedAssigneeName
        ? members.find((m) =>
            m.user.name.toLowerCase().includes(item.suggestedAssigneeName!.toLowerCase())
          )
        : undefined;

      return createTaskApi({
        projectId,
        title: item.title,
        description: item.description || null,
        priority: item.suggestedPriority || 'MEDIUM',
        assigneeId: matchedMember?.userId ?? null,
        dueDate: item.suggestedDueDate || null,
      });
    },
    onSuccess: (_task, variables) => {
      setCreatedIndices((prev) => [...prev, variables.index]);
      queryClient.invalidateQueries({ queryKey: ['project-tasks', projectId] });
      queryClient.invalidateQueries({ queryKey: ['project-analytics', projectId] });
      queryClient.invalidateQueries({ queryKey: ['workspace-projects'] });
      showToast('success', `Task "${variables.item.title}" created`);
    },
    onError: (err) => {
      showToast('error', getErrorMessage(err, 'Failed to create task from action item'));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    summarizeMutation.mutate();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="AI Meeting Notes Assistant"
      subtitle="Advisory only — review AI suggestions before approving any new tasks."
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-5">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex items-center justify-between">
            <label
              htmlFor="meeting-notes"
              className="text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Paste raw meeting notes
            </label>
            <button
              type="button"
              onClick={() =>
                setNotes(
                  'Sprint sync: Priya confirmed the campus notice board UI must wrap up by Friday. Amit will fix overdue layout bugs and add mobile breakpoints. Sneha is finalizing the Gemini chatbot prompt guardrails by next Tuesday. Team decided to freeze schema changes until demo day.'
                )
              }
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
            >
              Insert sample notes
            </button>
          </div>

          <textarea
            id="meeting-notes"
            rows={5}
            required
            minLength={10}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Paste standup or sprint planning notes here..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={summarizeMutation.isPending || notes.trim().length < 10}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {summarizeMutation.isPending ? 'Analyzing notes...' : 'Extract Decisions & Tasks'}
            </button>
          </div>
        </form>

        {result && (
          <div className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                <FileText className="h-4 w-4" />
                Summary ({result.provider})
              </div>
              <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {result.summary}
              </p>
            </div>

            {result.decisions.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
                  Key Decisions
                </h4>
                <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700 dark:text-slate-300">
                  {result.decisions.map((decision, i) => (
                    <li key={i}>{decision}</li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Suggested Action Items ({result.actionItems.length})
                </h4>
                {!canCreateTasks && (
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Only Admins / Project Managers can approve &amp; create tasks.
                  </span>
                )}
              </div>

              {result.actionItems.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No action items detected.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {result.actionItems.map((item, idx) => {
                    const isCreated = createdIndices.includes(idx);
                    return (
                      <li
                        key={idx}
                        className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700 dark:bg-slate-800"
                      >
                        <div className="space-y-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">
                            {item.title}
                          </p>
                          {item.description && (
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                              {item.description}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-2 text-[11px] text-slate-500 dark:text-slate-300">
                            <span className="rounded bg-slate-100 px-2 py-0.5 font-medium dark:bg-slate-700">
                              Priority: {item.suggestedPriority}
                            </span>
                            {item.suggestedAssigneeName && (
                              <span className="rounded bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                                Suggested: {item.suggestedAssigneeName}
                              </span>
                            )}
                            {item.suggestedDueDate && (
                              <span className="rounded bg-amber-50 px-2 py-0.5 font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                Due: {item.suggestedDueDate}
                              </span>
                            )}
                          </div>
                        </div>

                        {canCreateTasks && (
                          <button
                            type="button"
                            disabled={isCreated || createTaskMutation.isPending}
                            onClick={() => createTaskMutation.mutate({ item, index: idx })}
                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                              isCreated
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60'
                            }`}
                          >
                            {isCreated ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                Created
                              </>
                            ) : (
                              <>
                                <Plus className="h-3.5 w-3.5" />
                                Approve &amp; Create Task
                              </>
                            )}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
