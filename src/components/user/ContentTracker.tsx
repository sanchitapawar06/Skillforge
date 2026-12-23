import { useState, type FormEvent } from 'react';
import { Plus, ExternalLink, Trash2 } from 'lucide-react';
import type { ContentPlatform, ContentPost, ContentStatus, Project } from '../../types/database';
import { formatShortDate, getWeekStart, safeHref } from '../../lib/supabase';
import { useToast } from '../Toast';

const PLATFORMS: ContentPlatform[] = ['LinkedIn', 'Instagram', 'Twitter / X', 'GitHub'];
const STATUSES: ContentStatus[] = ['Idea', 'Drafting', 'Scheduled', 'Published'];

interface ContentTrackerProps {
  posts: ContentPost[];
  projects: Project[];
  onCreatePost: (p: Omit<ContentPost, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => Promise<void>;
  onUpdatePost: (id: string, patch: Partial<ContentPost>) => Promise<void>;
  onDeletePost: (id: string) => Promise<void>;
}

export function ContentTracker({
  posts,
  projects,
  onCreatePost,
  onUpdatePost,
  onDeletePost,
}: ContentTrackerProps) {
  const { notify } = useToast();
  const [view, setView] = useState<'list' | 'weekly' | 'monthly'>('list');
  const [platform, setPlatform] = useState<ContentPlatform>('LinkedIn');
  const [title, setTitle] = useState('');
  const [publishDate, setPublishDate] = useState('');
  const [status, setStatus] = useState<ContentStatus>('Idea');
  const [postUrl, setPostUrl] = useState('');
  const [projectId, setProjectId] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      notify('error', 'Enter a content title or idea.');
      return;
    }
    await onCreatePost({
      platform,
      title: title.trim(),
      notes: '',
      publish_date: publishDate || null,
      status,
      post_url: postUrl.trim(),
      project_id: projectId || null,
    });
    setTitle('');
    setPublishDate('');
    setPostUrl('');
    setProjectId('');
    notify('success', 'Content entry added.');
  };

  const weekStart = getWeekStart();
  const publishedThisWeek = posts.filter(
    (p) => p.status === 'Published' && p.publish_date && p.publish_date >= weekStart
  ).length;
  const totalPublished = posts.filter((p) => p.status === 'Published').length;

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOffset = (new Date(year, month, 1).getDay() + 6) % 7;

  return (
    <div className="space-y-8 animate-settle">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b hairline-gold">
        <div>
          <p className="text-xs text-[#D4AF37]">Public Proof</p>
          <h1 className="text-4xl font-medium mt-1">Content Tracker</h1>
        </div>
        <div className="flex items-center gap-1 border hairline-gold p-1 bg-[#151515]">
          {(['list', 'weekly', 'monthly'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`px-3 py-1.5 text-xs capitalize transition-colors ${
                view === v ? 'bg-[#D4AF37] text-[#0B0B0B] font-medium' : 'text-[#A5A5A5] hover:text-[#F5F3ED]'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </header>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-5 pb-6 border-b hairline-gold">
        <div>
          <p className="text-xs text-[#A5A5A5]">Total Entries</p>
          <p className="mt-1 font-mono tabular-nums text-2xl">{posts.length}</p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Published This Week</p>
          <p className="mt-1 font-mono tabular-nums text-2xl text-[#F0D98A]">{publishedThisWeek}</p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Total Published</p>
          <p className="mt-1 font-mono tabular-nums text-2xl">{totalPublished}</p>
        </div>
        <div>
          <p className="text-xs text-[#A5A5A5]">Scheduled</p>
          <p className="mt-1 font-mono tabular-nums text-2xl">
            {posts.filter((p) => p.status === 'Scheduled').length}
          </p>
        </div>
      </section>

      <form onSubmit={handleSubmit} className="bg-[#151515] border hairline-gold p-5 grid grid-cols-1 sm:grid-cols-12 gap-3">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Content idea or post title..."
          className="sm:col-span-4 bg-[#0B0B0B] border border-[#2C2C2C] focus:border-[#D4AF37] px-3 py-2 text-sm text-[#F5F3ED] outline-none"
        />
        <select
          value={platform}
          onChange={(e) => setPlatform(e.target.value as ContentPlatform)}
          className="sm:col-span-2 bg-[#0B0B0B] border border-[#2C2C2C] px-2.5 py-2 text-xs text-[#F5F3ED] outline-none"
        >
          {PLATFORMS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as ContentStatus)}
          className="sm:col-span-2 bg-[#0B0B0B] border border-[#2C2C2C] px-2.5 py-2 text-xs text-[#F5F3ED] outline-none"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={publishDate}
          onChange={(e) => setPublishDate(e.target.value)}
          className="sm:col-span-2 bg-[#0B0B0B] border border-[#2C2C2C] px-2.5 py-2 text-xs text-[#F5F3ED] outline-none"
        />
        <button
          type="submit"
          className="sm:col-span-2 px-4 py-2 text-xs font-semibold bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A] inline-flex items-center justify-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Post
        </button>
        <select
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          className="sm:col-span-5 bg-[#0B0B0B] border border-[#2C2C2C] px-2.5 py-2 text-xs text-[#F5F3ED] outline-none"
        >
          <option value="">Link to project (optional)</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
        <input
          type="url"
          value={postUrl}
          onChange={(e) => setPostUrl(e.target.value)}
          placeholder="Published post URL (https://...)"
          className="sm:col-span-7 bg-[#0B0B0B] border border-[#2C2C2C] px-3 py-2 text-xs text-[#F5F3ED] outline-none"
        />
      </form>

      {view === 'list' && (
        <div className="bg-[#151515] border hairline-gold overflow-x-auto">
          {posts.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#A5A5A5]">
              No content ideas tracked yet. Share what you build across LinkedIn, Instagram, Twitter / X, or GitHub.
            </p>
          ) : (
            <table className="w-full min-w-[700px] border-collapse text-left text-sm">
              <thead className="bg-[#1D1D1D] border-b border-[#2A2A2A] text-xs text-[#F0D98A]">
                <tr>
                  <th className="px-4 py-3 font-medium">Title</th>
                  <th className="px-4 py-3 font-medium">Platform</th>
                  <th className="px-4 py-3 font-medium">Project</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Link</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222222]">
                {posts.map((post) => {
                  const linked = projects.find((p) => p.id === post.project_id);
                  const href = safeHref(post.post_url);
                  return (
                    <tr key={post.id} className="hover:bg-[#1A1A1A]">
                      <td className="px-4 py-3 text-[#F5F3ED]">{post.title}</td>
                      <td className="px-4 py-3 text-xs text-[#A5A5A5]">{post.platform}</td>
                      <td className="px-4 py-3 text-xs text-[#A5A5A5]">{linked?.title || '—'}</td>
                      <td className="px-4 py-3 text-xs font-mono text-[#A5A5A5]">
                        {formatShortDate(post.publish_date)}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={post.status}
                          onChange={(e) =>
                            void onUpdatePost(post.id, { status: e.target.value as ContentStatus })
                          }
                          className="bg-[#0B0B0B] border border-[#2C2C2C] px-2 py-1 text-xs text-[#F5F3ED] outline-none"
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        {href ? (
                          <a
                            href={href}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-[#D4AF37] inline-flex items-center gap-1"
                          >
                            View <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-xs text-[#555555]">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void onDeletePost(post.id)}
                          className="text-[#666666] hover:text-[#FCA5A5]"
                          aria-label="Delete content post"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {view === 'weekly' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {Array.from({ length: 7 }, (_, i) => {
            const d = new Date(`${weekStart}T00:00:00`);
            d.setDate(d.getDate() + i);
            const key = d.toISOString().slice(0, 10);
            const items = posts.filter((p) => p.publish_date === key);
            return (
              <div key={key} className="bg-[#151515] border hairline-gold min-h-[160px] p-3 space-y-2">
                <p className="text-xs font-mono text-[#F0D98A]">{key.slice(5)}</p>
                {items.length === 0 ? (
                  <p className="text-[11px] text-[#555555]">—</p>
                ) : (
                  items.map((item) => (
                    <div key={item.id} className="bg-[#0B0B0B] border border-[#2A2A2A] p-2 space-y-1">
                      <p className="text-xs text-[#F5F3ED]">{item.title}</p>
                      <p className="text-[10px] text-[#A5A5A5]">
                        {item.platform} · {item.status}
                      </p>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}

      {view === 'monthly' && (
        <div className="bg-[#151515] border hairline-gold p-4">
          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] text-[#A5A5A5] mb-2">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: firstDayOffset }, (_, i) => (
              <div key={`pad-${i}`} className="min-h-[72px]" />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const dayNum = i + 1;
              const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
              const items = posts.filter((p) => p.publish_date === key);
              return (
                <div key={key} className="bg-[#0B0B0B] border border-[#232323] min-h-[72px] p-1.5 space-y-1">
                  <p className="font-mono text-[10px] text-[#7A7A7A]">{dayNum}</p>
                  {items.map((it) => (
                    <div key={it.id} className="text-[10px] text-[#F0D98A] truncate" title={it.title}>
                      {it.platform}: {it.title}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
