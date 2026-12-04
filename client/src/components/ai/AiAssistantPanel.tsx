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
    <div className="rounded-xl border border-indigo-200 bg-gradient-to-b from-indigo-50/70 to-white p-5 shadow-sm flex flex-col justify-between space-y-4 dark:border-indigo-900/60 dark:from-indigo-950/30 dark:to-slate-900">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-400">
            <Sparkles className="h-5 w-5" />
            <h3 className="text-base font-semibold">AI Project Assistant</h3>
          </div>
          <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            Advisory Only
          </span>
        </div>

        <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Context-aware insights scoped strictly to this project. Suggestions never modify tasks
          without your confirmation.
        </p>

        {!canUseAi ? (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>Viewers have read-only access and cannot run AI assistant actions.</span>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => summaryMutation.mutate()}
              className="flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {summaryMutation.isPending ? 'Generating summary...' : 'Executive Status Summary'}
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => prioritizeMutation.mutate()}
              className="flex items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-white px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-60 dark:border-indigo-800 dark:bg-slate-800 dark:text-indigo-300 dark:hover:bg-slate-700 transition-colors"
            >
              <ListOrdered className="h-3.5 w-3.5" />
              {prioritizeMutation.isPending ? 'Analyzing priorities...' : 'Recommend Next Priorities'}
            </button>

            <button
              type="button"
              onClick={() => setMeetingModalOpen(true)}
              className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <FileText className="h-3.5 w-3.5" />
              Summarize Meeting Notes
            </button>
          </div>
        )}
      </div>

      {/* Advisory Output Area */}
      {activeOutput === 'summary' && summaryData && (
        <div className="rounded-xl border border-indigo-100 bg-white p-3.5 text-xs space-y-2.5 dark:border-slate-800 dark:bg-slate-800/80">
          <div className="flex items-center justify-between font-semibold text-slate-800 dark:text-white">
            <span>Project Summary ({summaryData.projectMetrics.completionRate}% complete)</span>
            <span className="text-[10px] uppercase text-slate-400">{summaryData.provider}</span>
          </div>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
            {summaryData.summary}
          </p>
          {summaryData.risks.length > 0 && (
            <div>
              <p className="font-semibold text-rose-700 dark:text-rose-400">
                Risks &amp; Bottlenecks:
              </p>
              <ul className="mt-1 list-disc pl-4 space-y-0.5 text-slate-600 dark:text-slate-300">
                {summaryData.risks.map((risk, idx) => (
                  <li key={idx}>{risk}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {activeOutput === 'prioritize' && priorityData && (
        <div className="rounded-xl border border-indigo-100 bg-white p-3.5 text-xs space-y-2.5 dark:border-slate-800 dark:bg-slate-800/80">
          <p className="font-semibold text-slate-800 dark:text-white">Recommended Next Steps</p>
          <p className="text-slate-600 dark:text-slate-300">{priorityData.overview}</p>
          <ol className="space-y-2">
            {priorityData.recommendations.map((rec) => (
              <li
                key={rec.taskId}
                className="rounded-lg bg-slate-50 p-2 border border-slate-100 dark:border-slate-700 dark:bg-slate-900"
              >
                <p className="font-semibold text-slate-800 dark:text-slate-100">
                  {rec.suggestedOrder}. {rec.title}
                </p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5">{rec.reason}</p>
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
