import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AlertCircle, FileText, ListOrdered, Sparkles } from 'lucide-react';
import {
  AiPrioritizeResponse,
  AiProjectSummaryResponse,
  generateProjectSummaryApi,
  recommendPrioritiesApi,
} from '../../api/ai.api';
import { getErrorMessage } from '../../api/client';
import { fetchWorkspaceMembersApi } from '../../api/workspaces.api';
import { useToast } from '../../context/ToastContext';
import { WorkspaceRole } from '../../types';
import { MeetingNotesModal } from './MeetingNotesModal';

interface AiAssistantPanelProps {
  workspaceId: string;
  projectId: string;
  userRole: WorkspaceRole;
}

export function AiAssistantPanel({ workspaceId, projectId, userRole }: AiAssistantPanelProps) {
  const { showToast } = useToast();

  const [summaryData, setSummaryData] = useState<AiProjectSummaryResponse | null>(null);
  const [priorityData, setPriorityData] = useState<AiPrioritizeResponse | null>(null);
  const [activeOutput, setActiveOutput] = useState<'summary' | 'prioritize' | null>(null);
  const [meetingModalOpen, setMeetingModalOpen] = useState(false);

  const canUseAi = userRole !== 'VIEWER';

  const { data: members = [] } = useQuery({
    queryKey: ['workspace-members', workspaceId],
    queryFn: () => fetchWorkspaceMembersApi(workspaceId),
    enabled: Boolean(workspaceId),
  });

  const summaryMutation = useMutation({
    mutationFn: () => generateProjectSummaryApi(projectId),
    onSuccess: (data) => {
      setSummaryData(data);
      setActiveOutput('summary');
    },
    onError: (err) => {
      showToast('error', getErrorMessage(err, 'Could not generate AI project summary'));
    },
  });

  const prioritizeMutation = useMutation({
    mutationFn: () => recommendPrioritiesApi(projectId),
    onSuccess: (data) => {
      setPriorityData(data);
      setActiveOutput('prioritize');
    },
    onError: (err) => {
      showToast('error', getErrorMessage(err, 'Could not generate AI priority recommendations'));
    },
  });

  const isBusy = summaryMutation.isPending || prioritizeMutation.isPending;

  return (
    <div className="rounded-xl surface-card p-5 flex flex-col justify-between space-y-4">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-app-primary">
            <Sparkles className="h-5 w-5 text-[var(--accent-ai)]" />
            <h3 className="text-base font-semibold tracking-tight">AI Project Assistant</h3>
          </div>
          <span className="rounded-full bg-violet-500/12 px-2.5 py-0.5 text-[10px] font-semibold text-[var(--accent-ai)]">
            Advisory Only
          </span>
        </div>

        <p className="mt-2 text-xs text-app-muted leading-relaxed">
          Context-aware insights scoped strictly to this project. Suggestions never modify tasks
          without your confirmation.
        </p>

        {!canUseAi ? (
          <div className="mt-4 flex items-start gap-2 rounded-lg bg-amber-500/10 p-3 text-xs text-amber-600 dark:text-amber-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>Viewers have read-only access and cannot run AI assistant actions.</span>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => summaryMutation.mutate()}
              className="flex items-center justify-center gap-2 rounded-lg bg-app-accent px-3 py-2.5 text-xs font-semibold text-app-accent-fg shadow-sm hover:opacity-90 disabled:opacity-60 transition-opacity"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {summaryMutation.isPending ? 'Generating summary...' : 'Executive Status Summary'}
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => prioritizeMutation.mutate()}
              className="flex items-center justify-center gap-2 rounded-lg bg-app-elevated px-3 py-2.5 text-xs font-semibold text-app-primary hover:opacity-90 disabled:opacity-60 transition-opacity"
            >
              <ListOrdered className="h-3.5 w-3.5" />
              {prioritizeMutation.isPending ? 'Analyzing priorities...' : 'Recommend Next Priorities'}
            </button>

            <button
              type="button"
              onClick={() => setMeetingModalOpen(true)}
              className="flex items-center justify-center gap-2 rounded-lg bg-app-base px-3 py-2.5 text-xs font-semibold text-app-secondary hover:bg-app-elevated hover:text-app-primary transition-colors"
            >
              <FileText className="h-3.5 w-3.5" />
              Summarize Meeting Notes
            </button>
          </div>
        )}
      </div>

      {/* Advisory Output Area */}
      {activeOutput === 'summary' && summaryData && (
        <div className="rounded-xl bg-app-elevated p-3.5 text-xs space-y-2.5">
          <div className="flex items-center justify-between font-semibold text-app-primary">
            <span>Project Summary ({summaryData.projectMetrics.completionRate}% complete)</span>
            <span className="text-[10px] uppercase text-app-muted">{summaryData.provider}</span>
          </div>
          <p className="text-app-secondary leading-relaxed">{summaryData.summary}</p>
          {summaryData.risks.length > 0 && (
            <div>
              <p className="font-semibold text-rose-500">Risks &amp; Bottlenecks:</p>
              <ul className="mt-1 list-disc pl-4 space-y-0.5 text-app-secondary">
                {summaryData.risks.map((risk, idx) => (
                  <li key={idx}>{risk}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {activeOutput === 'prioritize' && priorityData && (
        <div className="rounded-xl bg-app-elevated p-3.5 text-xs space-y-2.5">
          <p className="font-semibold text-app-primary">Recommended Next Steps</p>
          <p className="text-app-secondary">{priorityData.overview}</p>
          <ol className="space-y-2">
            {priorityData.recommendations.map((rec) => (
              <li
                key={rec.taskId}
                className="rounded-lg bg-app-surface p-2.5 shadow-sm"
              >
                <p className="font-semibold text-app-primary">
                  {rec.suggestedOrder}. {rec.title}
                </p>
                <p className="text-app-muted mt-0.5">{rec.reason}</p>
              </li>
            ))}
          </ol>
        </div>
      )}

      <MeetingNotesModal
        open={meetingModalOpen}
        onClose={() => setMeetingModalOpen(false)}
        projectId={projectId}
        members={members}
        userRole={userRole}
      />
    </div>
  );
}
