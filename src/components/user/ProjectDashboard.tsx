import { useState, type FormEvent } from 'react';
import {
  Plus,
  ExternalLink,
  CheckCircle2,
  Circle,
  Trash2,
  ArrowLeft,
  Download,
  Award,
} from 'lucide-react';
import type { Project, ProjectMilestone, ProjectStatus } from '../../types/database';
import { formatShortDate, safeHref } from '../../lib/supabase';
import { exportProjectsCalendarPdf } from '../../lib/export';
import { ConfirmModal } from '../ConfirmModal';
import { useToast } from '../Toast';

const STATUSES: ProjectStatus[] = [
  'Not Started',
  'Planning',
  'In Progress',
  'Testing',
  'Shipped',
  'Delayed',
];

interface ProjectDashboardProps {
  projects: Project[];
  milestones: ProjectMilestone[];
  onCreateProject: (
    p: Omit<Project, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'shipped_at'>
  ) => Promise<void>;
  onUpdateProject: (id: string, patch: Partial<Project>) => Promise<void>;
  onDeleteProject: (id: string) => Promise<void>;
  onCreateMilestone: (projectId: string, title: string, dueDate: string | null) => Promise<void>;
  onToggleMilestone: (m: ProjectMilestone) => Promise<void>;
  onDeleteMilestone: (id: string) => Promise<void>;
}

export function ProjectDashboard({
  projects,
  milestones,
  onCreateProject,
  onUpdateProject,
  onDeleteProject,
  onCreateMilestone,
  onToggleMilestone,
  onDeleteMilestone,
}: ProjectDashboardProps) {
  const { notify } = useToast();
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [justShippedId, setJustShippedId] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newMonth, setNewMonth] = useState<string>('1');
  const [newProblem, setNewProblem] = useState('');
  const [newDeadline, setNewDeadline] = useState('');
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneDue, setNewMilestoneDue] = useState('');

  const selectedProject = projects.find((p) => p.id === selectedProjectId) || null;
  const filtered =
    statusFilter === 'All' ? projects : projects.filter((p) => p.status === statusFilter);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      notify('error', 'Enter a project title.');
      return;
    }
    try {
      await onCreateProject({
        month_index: newMonth ? Number(newMonth) : null,
        title: newTitle.trim(),
        problem_solved: newProblem.trim(),
        target_users: '',
        skills_demonstrated: '',
        monthly_deadline: newDeadline || null,
        status: 'Planning',
        github_url: '',
        live_url: '',
        docs_url: '',
        feedback_notes: '',
      });
      setNewTitle('');
      setNewProblem('');
      setNewDeadline('');
      setCreating(false);
      notify('success', 'Project created.');
    } catch (err: any) {
      notify('error', err?.message || 'Could not create project.');
    }
  };

  const handleStatusChange = async (project: Project, nextStatus: ProjectStatus) => {
    const isShippingNow = nextStatus === 'Shipped' && project.status !== 'Shipped';
    await onUpdateProject(project.id, {
      status: nextStatus,
      shipped_at:
        nextStatus === 'Shipped' ? project.shipped_at || new Date().toISOString() : null,
    });
    if (isShippingNow) {
      setJustShippedId(project.id);
      notify('success', `Project shipped: ${project.title}.`);
      window.setTimeout(() => setJustShippedId(null), 1800);
    }
  };

  // Detail View
  if (selectedProject) {
    const projMilestones = milestones.filter((m) => m.project_id === selectedProject.id);
    const doneMs = projMilestones.filter((m) => m.is_completed).length;
    const gh = safeHref(selectedProject.github_url);
    const live = safeHref(selectedProject.live_url);
    const docs = safeHref(selectedProject.docs_url);

    return (
      <div className="space-y-8 animate-settle">
        <button
          type="button"
          onClick={() => setSelectedProjectId(null)}
          className="inline-flex items-center gap-2 text-xs text-[#A5A5A5] hover:text-[#F5F3ED]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to all projects
        </button>

        <div
          className={`relative overflow-hidden bg-[#151515] border hairline-gold p-6 sm:p-8 space-y-6 ${
            justShippedId === selectedProject.id ? 'border-[#D4AF37]' : ''
          }`}
        >
          {justShippedId === selectedProject.id && (
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-[#D4AF37]/20 to-transparent animate-shipped-shine" />
          )}

          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#242424] pb-5">
            <div className="space-y-1 flex-1">
              <p className="text-xs font-mono text-[#D4AF37]">
                {selectedProject.month_index
                  ? `Month ${selectedProject.month_index}`
                  : 'Custom Project'}
                {selectedProject.status === 'Shipped' && ' · Shipped'}
              </p>
              <input
                type="text"
                defaultValue={selectedProject.title}
                onBlur={(e) => {
                  const val = e.target.value.trim();
                  if (val && val !== selectedProject.title) {
                    void onUpdateProject(selectedProject.id, { title: val });
                  }
                }}
                className="w-full bg-transparent font-editorial text-4xl font-medium text-[#F5F3ED] outline-none border-b border-transparent focus:border-[#D4AF37]"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <select
                value={selectedProject.status}
                onChange={(e) =>
                  void handleStatusChange(selectedProject, e.target.value as ProjectStatus)
                }
                className="bg-[#0B0B0B] border hairline-gold px-3 py-2 text-xs text-[#F0D98A] outline-none"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedProject)}
                className="p-2 border border-[#2C2C2C] text-[#A5A5A5] hover:text-[#FCA5A5] hover:border-[#DC2626]/60"
                aria-label="Delete project"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
            <label className="block space-y-1.5">
              <span className="text-xs text-[#A5A5A5]">Problem being solved</span>
              <textarea
                rows={3}
                defaultValue={selectedProject.problem_solved}
                onBlur={(e) =>
                  void onUpdateProject(selectedProject.id, {
                    problem_solved: e.target.value.trim(),
                  })
                }
                className="w-full bg-[#0B0B0B] border border-[#2B2B2B] focus:border-[#D4AF37] px-3 py-2 text-[#F5F3ED] outline-none"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs text-[#A5A5A5]">Target users</span>
              <textarea
                rows={3}
                defaultValue={selectedProject.target_users}
                onBlur={(e) =>
                  void onUpdateProject(selectedProject.id, {
                    target_users: e.target.value.trim(),
                  })
                }
                className="w-full bg-[#0B0B0B] border border-[#2B2B2B] focus:border-[#D4AF37] px-3 py-2 text-[#F5F3ED] outline-none"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs text-[#A5A5A5]">Skills demonstrated</span>
              <input
                type="text"
                defaultValue={selectedProject.skills_demonstrated}
                onBlur={(e) =>
                  void onUpdateProject(selectedProject.id, {
                    skills_demonstrated: e.target.value.trim(),
                  })
                }
                className="w-full bg-[#0B0B0B] border border-[#2B2B2B] focus:border-[#D4AF37] px-3 py-2 text-[#F5F3ED] outline-none"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs text-[#A5A5A5]">Monthly deadline</span>
              <input
                type="date"
                defaultValue={selectedProject.monthly_deadline || ''}
                onChange={(e) =>
                  void onUpdateProject(selectedProject.id, {
                    monthly_deadline: e.target.value || null,
                  })
                }
                className="w-full bg-[#0B0B0B] border border-[#2B2B2B] focus:border-[#D4AF37] px-3 py-2 text-[#F5F3ED] outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-[#242424] pt-5 text-xs">
            <label className="block space-y-1.5">
              <span className="text-[#A5A5A5] flex items-center justify-between">
                GitHub URL
                {gh && (
                  <a
                    href={gh}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#D4AF37] inline-flex items-center gap-1"
                  >
                    Open <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </span>
              <input
                type="url"
                placeholder="https://github.com/..."
                defaultValue={selectedProject.github_url}
                onBlur={(e) =>
                  void onUpdateProject(selectedProject.id, {
                    github_url: e.target.value.trim(),
                  })
                }
                className="w-full bg-[#0B0B0B] border border-[#2B2B2B] focus:border-[#D4AF37] px-3 py-2 text-[#F5F3ED] outline-none"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#A5A5A5] flex items-center justify-between">
                Live Deployment URL
                {live && (
                  <a
                    href={live}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#D4AF37] inline-flex items-center gap-1"
                  >
                    Open <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </span>
              <input
                type="url"
                placeholder="https://..."
                defaultValue={selectedProject.live_url}
                onBlur={(e) =>
                  void onUpdateProject(selectedProject.id, { live_url: e.target.value.trim() })
                }
                className="w-full bg-[#0B0B0B] border border-[#2B2B2B] focus:border-[#D4AF37] px-3 py-2 text-[#F5F3ED] outline-none"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[#A5A5A5] flex items-center justify-between">
                Documentation URL
                {docs && (
                  <a
                    href={docs}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#D4AF37] inline-flex items-center gap-1"
                  >
                    Open <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </span>
              <input
                type="url"
                placeholder="https://..."
                defaultValue={selectedProject.docs_url}
                onBlur={(e) =>
                  void onUpdateProject(selectedProject.id, { docs_url: e.target.value.trim() })
                }
                className="w-full bg-[#0B0B0B] border border-[#2B2B2B] focus:border-[#D4AF37] px-3 py-2 text-[#F5F3ED] outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1.5 border-t border-[#242424] pt-5">
            <span className="text-xs text-[#A5A5A5]">Feedback &amp; user-testing notes</span>
            <textarea
              rows={3}
              defaultValue={selectedProject.feedback_notes}
              onBlur={(e) =>
                void onUpdateProject(selectedProject.id, {
                  feedback_notes: e.target.value.trim(),
                })
              }
              className="w-full bg-[#0B0B0B] border border-[#2B2B2B] focus:border-[#D4AF37] px-3 py-2 text-sm text-[#F5F3ED] outline-none"
            />
          </label>
        </div>

        {/* Milestones */}
        <section className="bg-[#151515] border hairline-gold p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#242424] pb-3">
            <h2 className="text-2xl font-medium">Milestones</h2>
            <span className="font-mono tabular-nums text-xs text-[#D4AF37]">
              {doneMs} / {projMilestones.length} complete
            </span>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newMilestoneTitle.trim()) return;
              await onCreateMilestone(
                selectedProject.id,
                newMilestoneTitle.trim(),
                newMilestoneDue || null
              );
              setNewMilestoneTitle('');
              setNewMilestoneDue('');
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <input
              type="text"
              value={newMilestoneTitle}
              onChange={(e) => setNewMilestoneTitle(e.target.value)}
              placeholder="Add project milestone..."
              className="flex-1 bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-3 py-2 text-sm text-[#F5F3ED] outline-none"
            />
            <input
              type="date"
              value={newMilestoneDue}
              onChange={(e) => setNewMilestoneDue(e.target.value)}
              className="bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-3 py-2 text-xs text-[#F5F3ED] outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Milestone
            </button>
          </form>

          {projMilestones.length === 0 ? (
            <p className="text-sm text-[#A5A5A5] py-4">No milestones added yet.</p>
          ) : (
            <ul className="divide-y divide-[#222222]">
              {projMilestones.map((m) => (
                <li key={m.id} className="py-3 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => void onToggleMilestone(m)}
                    className="flex items-center gap-3 text-left flex-1 min-w-0"
                  >
                    {m.is_completed ? (
                      <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-[#666666] shrink-0" />
                    )}
                    <span
                      className={`text-sm truncate ${
                        m.is_completed ? 'line-through text-[#7A7A7A]' : 'text-[#F5F3ED]'
                      }`}
                    >
                      {m.title}
                    </span>
                  </button>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-xs text-[#888888]">
                      {formatShortDate(m.due_date)}
                    </span>
                    <button
                      type="button"
                      onClick={() => void onDeleteMilestone(m.id)}
                      className="text-[#666666] hover:text-[#FCA5A5]"
                      aria-label="Delete milestone"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <ConfirmModal
          open={Boolean(deleteTarget)}
          title="Delete project?"
          description="This removes the project and all associated milestones from your workspace."
          confirmLabel="Delete Project"
          destructive
          onConfirm={async () => {
            if (!deleteTarget) return;
            await onDeleteProject(deleteTarget.id);
            setDeleteTarget(null);
            setSelectedProjectId(null);
            notify('success', 'Project deleted.');
          }}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-settle">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b hairline-gold">
        <div>
          <p className="text-xs text-[#D4AF37]">12-Month Shipping System</p>
          <h1 className="text-4xl font-medium mt-1">Project Dashboard</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => exportProjectsCalendarPdf(projects)}
            className="px-3.5 py-2 text-xs border border-[#2C2C2C] text-[#F5F3ED] hover:border-[#D4AF37] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export Calendar PDF
          </button>
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            className="px-4 py-2 text-xs font-semibold bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            New Project
          </button>
        </div>
      </header>

      {creating && (
        <form onSubmit={handleCreate} className="bg-[#151515] border hairline-gold p-6 space-y-4">
          <h2 className="text-2xl font-medium">Create Project</h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Project title"
              className="sm:col-span-2 bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-3 py-2 text-sm text-[#F5F3ED] outline-none"
            />
            <select
              value={newMonth}
              onChange={(e) => setNewMonth(e.target.value)}
              className="bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-3 py-2 text-xs text-[#F5F3ED] outline-none"
            >
              <option value="">No fixed month</option>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={String(i + 1)}>
                  Month {i + 1}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={newDeadline}
              onChange={(e) => setNewDeadline(e.target.value)}
              className="bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-3 py-2 text-xs text-[#F5F3ED] outline-none"
            />
            <textarea
              rows={2}
              value={newProblem}
              onChange={(e) => setNewProblem(e.target.value)}
              placeholder="Problem being solved..."
              className="sm:col-span-4 bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-3 py-2 text-sm text-[#F5F3ED] outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="px-4 py-2 text-xs text-[#A5A5A5] hover:text-[#F5F3ED]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A]"
            >
              Save Project
            </button>
          </div>
        </form>
      )}

      {/* Status Filter */}
      <div className="flex flex-wrap gap-1.5">
        {['All', ...STATUSES].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 text-xs border transition-colors whitespace-nowrap shrink-0 ${
              statusFilter === st
                ? 'border-[#D4AF37] bg-[#D4AF37]/12 text-[#F0D98A]'
                : 'border-[#262626] bg-[#151515] text-[#A5A5A5] hover:text-[#F5F3ED]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#151515] border hairline-gold py-14 px-6 text-center space-y-3">
          <p className="text-sm text-[#A5A5A5]">
            {projects.length === 0
              ? 'No projects added yet. Begin your 12-month shipping calendar with your first real build.'
              : 'No projects match the selected status filter.'}
          </p>
          {projects.length === 0 && (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="px-4 py-2 text-xs font-medium border hairline-gold text-[#F0D98A] hover:border-[#D4AF37]"
            >
              Add First Project
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((p) => {
            const pMs = milestones.filter((m) => m.project_id === p.id);
            const pDone = pMs.filter((m) => m.is_completed).length;
            const shipped = p.status === 'Shipped';
            return (
              <article
                key={p.id}
                onClick={() => setSelectedProjectId(p.id)}
                className={`relative overflow-hidden cursor-pointer bg-[#151515] border p-5 space-y-4 transition-colors ${
                  shipped
                    ? 'border-[#D4AF37]/50 hover:border-[#F0D98A]'
                    : 'hairline-gold hover:border-[#D4AF37]/55'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-[#D4AF37]">
                    {p.month_index ? `Month ${p.month_index}` : 'Project'}
                  </span>
                  <span className={shipped ? 'text-[#F0D98A] inline-flex items-center gap-1' : 'text-[#A5A5A5]'}>
                    {shipped && <Award className="w-3.5 h-3.5" />}
                    {p.status}
                  </span>
                </div>
                <div>
                  <h3 className="text-2xl font-medium text-[#F5F3ED]">{p.title}</h3>
                  {p.problem_solved && (
                    <p className="mt-1.5 text-xs text-[#A5A5A5] line-clamp-2 leading-relaxed">
                      {p.problem_solved}
                    </p>
                  )}
                </div>
                <div className="pt-3 border-t border-[#242424] flex items-center justify-between text-[11px] font-mono tabular-nums text-[#888888]">
                  <span>{formatShortDate(p.monthly_deadline)}</span>
                  <span>
                    {pDone}/{pMs.length} milestones
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
