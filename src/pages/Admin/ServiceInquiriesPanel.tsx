import { useCallback, useEffect, useState } from 'react';
import {
  ClipboardList,
  Download,
  History,
  Paperclip,
  RefreshCw,
  Save,
  Search,
} from 'lucide-react';
import { useContentStore } from '../../contexts/ContentStoreContext';
import { apiRequest, getAccessToken } from '../../services/apiClient';
import type { ServiceInquiry, ServiceInquiryStatus } from '../../types';

interface ServiceInquiriesPanelProps {
  isModerator: boolean;
  notifySuccess: (msg: string) => void;
  notifyError: (err: unknown) => void;
}

const ALL_STATUSES: ServiceInquiryStatus[] = [
  'NEW',
  'REVIEWING',
  'CONTACTED',
  'QUOTATION_SENT',
  'IN_PROGRESS',
  'COMPLETED',
  'REJECTED',
];

const STATUS_BADGE_CLASSES: Record<ServiceInquiryStatus, string> = {
  NEW: 'bg-amber-50 text-amber-900 border-amber-700/30',
  REVIEWING: 'bg-sky-50 text-sky-900 border-sky-700/30',
  CONTACTED: 'bg-indigo-50 text-indigo-900 border-indigo-700/30',
  QUOTATION_SENT: 'bg-[#F5F3EF] text-[#8C6A2B] border-[#B08B45]/45',
  IN_PROGRESS: 'bg-emerald-50 text-emerald-900 border-emerald-700/30',
  COMPLETED: 'bg-[#171717] text-[#F5F3EF] border-[#171717]',
  REJECTED: 'bg-red-50 text-red-900 border-red-700/30',
};

const INPUT_CLS =
  'min-h-[40px] px-3 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]';

function formatDetailLabel(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (c) => c.toUpperCase())
    .trim();
}

async function downloadInquiryAttachment(storedName: string, originalName: string): Promise<void> {
  const token = getAccessToken();
  const res = await fetch(`/api/service-inquiries/files/${encodeURIComponent(storedName)}`, {
    credentials: 'include',
    headers: {
      'X-Requested-With': 'XMLHttpRequest',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) {
    throw new Error(`Unable to download attachment (${res.status})`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = originalName || storedName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function ServiceInquiriesPanel({
  isModerator,
  notifySuccess,
  notifyError,
}: ServiceInquiriesPanelProps) {
  const { services } = useContentStore();

  const [inquiries, setInquiries] = useState<ServiceInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [serviceFilter, setServiceFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ServiceInquiryStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [editStatus, setEditStatus] = useState<ServiceInquiryStatus>('NEW');
  const [editNotes, setEditNotes] = useState('');
  const [historyNote, setHistoryNote] = useState('');
  const [saving, setSaving] = useState(false);

  const loadInquiries = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (serviceFilter !== 'all') params.set('serviceSlug', serviceFilter);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      const qs = params.toString();
      const res = await apiRequest<ServiceInquiry[]>(`/api/service-inquiries${qs ? `?${qs}` : ''}`);
      setInquiries(res.data);
      if (res.data.length > 0 && (!selectedId || !res.data.some((i) => i.id === selectedId))) {
        setSelectedId(res.data[0].id);
      } else if (res.data.length === 0) {
        setSelectedId(null);
      }
    } catch (err) {
      notifyError(err);
    } finally {
      setLoading(false);
    }
  }, [serviceFilter, statusFilter, searchQuery, notifyError]);

  useEffect(() => {
    void loadInquiries();
  }, [loadInquiries]);

  const activeInquiry = inquiries.find((i) => i.id === selectedId) || null;

  useEffect(() => {
    if (!activeInquiry) return;
    setEditStatus(activeInquiry.status);
    setEditNotes(activeInquiry.internalNotes || '');
    setHistoryNote('');
  }, [activeInquiry?.id, activeInquiry?.status, activeInquiry?.internalNotes]);

  const handleSaveUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInquiry || !isModerator) return;
    setSaving(true);
    try {
      const res = await apiRequest<ServiceInquiry>(`/api/service-inquiries/${activeInquiry.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: editStatus,
          internalNotes: editNotes.trim() || null,
          historyNote: historyNote.trim() || undefined,
        }),
      });
      setInquiries((prev) => prev.map((item) => (item.id === res.data.id ? res.data : item)));
      setHistoryNote('');
      notifySuccess(`Updated inquiry ${res.data.referenceCode} (${res.data.status}).`);
    } catch (err) {
      notifyError(err);
    } finally {
      setSaving(false);
    }
  };

  const newCount = inquiries.filter((i) => i.status === 'NEW').length;
  const activeCount = inquiries.filter((i) =>
    ['REVIEWING', 'CONTACTED', 'QUOTATION_SENT', 'IN_PROGRESS'].includes(i.status)
  ).length;
  const completedCount = inquiries.filter((i) => i.status === 'COMPLETED').length;

  return (
    <div className="space-y-6">
      {/* Header & Metrics */}
      <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="editorial-kicker text-[#8C6A2B]">HIRE ISOKO TV · Production Pipeline</p>
            <h2 className="font-display text-2xl font-semibold text-[#171717] flex items-center gap-2 mt-0.5">
              <ClipboardList className="w-5 h-5 text-[#B08B45]" />
              <span>Service Inquiries ({inquiries.length})</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => void loadInquiries()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-[#F5F3EF] hover:bg-[#ECE8E1] border border-[#171717]/15 text-xs font-semibold text-[#171717] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/10">
            <p className="text-[#525252]">Matching Inquiries</p>
            <p className="font-display text-2xl font-semibold text-[#171717] mt-0.5 tabular-nums">
              {inquiries.length}
            </p>
          </div>
          <div className="p-3.5 rounded-sm bg-amber-50/70 border border-amber-700/20">
            <p className="text-amber-900">New Submissions</p>
            <p className="font-display text-2xl font-semibold text-amber-950 mt-0.5 tabular-nums">
              {newCount}
            </p>
          </div>
          <div className="p-3.5 rounded-sm bg-[#F5F3EF] border border-[#B08B45]/30">
            <p className="text-[#8C6A2B]">Active / Scoping</p>
            <p className="font-display text-2xl font-semibold text-[#171717] mt-0.5 tabular-nums">
              {activeCount}
            </p>
          </div>
          <div className="p-3.5 rounded-sm bg-emerald-50/60 border border-emerald-700/20">
            <p className="text-emerald-900">Completed</p>
            <p className="font-display text-2xl font-semibold text-emerald-950 mt-0.5 tabular-nums">
              {completedCount}
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#171717]/10">
          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            aria-label="Filter inquiries by service"
            className={INPUT_CLS}
          >
            <option value="all">All Services</option>
            {services.map((s) => (
              <option key={s.id} value={s.slug}>
                {s.title}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | ServiceInquiryStatus)}
            aria-label="Filter inquiries by status"
            className={INPUT_CLS}
          >
            <option value="ALL">All Statuses</option>
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="w-4 h-4 text-[#525252] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, org, ref code..."
              className={`${INPUT_CLS} w-full pl-9`}
            />
          </div>
        </div>
      </div>

      {/* Master-Detail View */}
      {inquiries.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-10 text-center text-sm text-[#525252]">
          {loading
            ? 'Loading service inquiries...'
            : 'No service inquiries match your current filters.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Inquiry List */}
          <div className="xl:col-span-5 bg-[#FFFFFF] border border-[#171717]/12 rounded-sm divide-y divide-[#171717]/10 max-h-[760px] overflow-y-auto">
            {inquiries.map((inq) => {
              const selected = inq.id === selectedId;
              return (
                <button
                  key={inq.id}
                  type="button"
                  onClick={() => setSelectedId(inq.id)}
                  className={`w-full text-left p-4 space-y-2 transition-colors cursor-pointer ${
                    selected ? 'bg-[#F5F3EF] border-l-4 border-l-[#B08B45]' : 'hover:bg-[#F5F3EF]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-[#8C6A2B]">
                      {inq.referenceCode}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-sm border font-mono text-[10px] font-semibold ${
                        STATUS_BADGE_CLASSES[inq.status]
                      }`}
                    >
                      {inq.status}
                    </span>
                  </div>
                  <p className="font-semibold text-sm text-[#171717] line-clamp-1">
                    {inq.projectTitle}
                  </p>
                  <p className="text-xs text-[#292929] line-clamp-1">
                    {inq.fullName}
                    {inq.organization ? ` · ${inq.organization}` : ''}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-[#525252]">
                    <span>{inq.serviceTitle}</span>
                    <span className="tabular-nums">
                      {new Date(inq.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Inquiry Inspector */}
          {activeInquiry && (
            <div className="xl:col-span-7 bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#171717]/10">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#8C6A2B]">
                      {activeInquiry.referenceCode}
                    </span>
                    <span className="text-xs text-[#525252]">· {activeInquiry.serviceTitle}</span>
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#171717]">
                    {activeInquiry.projectTitle}
                  </h3>
                  <p className="text-xs text-[#525252]">
                    Submitted {new Date(activeInquiry.createdAt).toLocaleString()} · Admin Email:{' '}
                    <span className="font-mono">{activeInquiry.emailDeliveryStatus}</span>
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-sm border font-mono text-xs font-semibold ${
                    STATUS_BADGE_CLASSES[activeInquiry.status]
                  }`}
                >
                  {activeInquiry.status}
                </span>
              </div>

              {/* Client Summary */}
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#F5F3EF] border border-[#171717]/10 rounded-sm p-4">
                <div>
                  <dt className="text-[#525252]">Client Name</dt>
                  <dd className="font-semibold text-[#171717] mt-0.5">{activeInquiry.fullName}</dd>
                </div>
                <div>
                  <dt className="text-[#525252]">Organisation</dt>
                  <dd className="font-semibold text-[#171717] mt-0.5">
                    {activeInquiry.organization || 'Individual / Not specified'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#525252]">Email</dt>
                  <dd className="mt-0.5">
                    <a
                      href={`mailto:${activeInquiry.email}`}
                      className="font-medium text-[#8C6A2B] hover:underline"
                    >
                      {activeInquiry.email}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="text-[#525252]">Phone</dt>
                  <dd className="font-mono text-[#171717] mt-0.5">{activeInquiry.phone}</dd>
                </div>
                {activeInquiry.estimatedBudget && (
                  <div>
                    <dt className="text-[#525252]">Estimated Budget</dt>
                    <dd className="font-semibold text-[#171717] mt-0.5">
                      {activeInquiry.estimatedBudget}
                    </dd>
                  </div>
                )}
                {activeInquiry.expectedDate && (
                  <div>
                    <dt className="text-[#525252]">Expected Timeline / Date</dt>
                    <dd className="font-semibold text-[#171717] mt-0.5">
                      {activeInquiry.expectedDate}
                    </dd>
                  </div>
                )}
              </dl>

              {/* Service-Specific Brief Details */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#525252]">
                  Structured Service Brief Details
                </h4>
                <div className="divide-y divide-[#171717]/10 border border-[#171717]/10 rounded-sm">
                  {Object.entries(activeInquiry.details).map(([key, value]) => (
                    <div key={key} className="p-3.5 text-xs space-y-1">
                      <p className="font-semibold text-[#8C6A2B]">{formatDetailLabel(key)}</p>
                      <p className="text-[#171717] whitespace-pre-wrap leading-relaxed">
                        {Array.isArray(value) ? value.join(', ') : String(value ?? '—')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Private Attachments */}
              {activeInquiry.attachments.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#525252] flex items-center gap-1.5">
                    <Paperclip className="w-3.5 h-3.5 text-[#8C6A2B]" />
                    <span>Uploaded Reference Attachments ({activeInquiry.attachments.length})</span>
                  </h4>
                  <div className="space-y-2">
                    {activeInquiry.attachments.map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-sm bg-[#F5F3EF] border border-[#171717]/10 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-[#171717] truncate">{att.originalName}</p>
                          <p className="font-mono text-[11px] text-[#525252]">
                            {att.mimeType} · {Math.max(1, Math.round(att.sizeBytes / 1024))} KB
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void downloadInquiryAttachment(att.storedName, att.originalName).catch(
                              notifyError
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-[#FFFFFF] hover:bg-[#ECE8E1] border border-[#171717]/20 text-xs font-semibold text-[#171717] cursor-pointer shrink-0"
                        >
                          <Download className="w-3.5 h-3.5 text-[#8C6A2B]" />
                          <span>Download</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Status & Internal Notes Management */}
              {isModerator && (
                <form
                  onSubmit={(e) => void handleSaveUpdate(e)}
                  className="p-4 rounded-sm bg-[#F5F3EF] border border-[#171717]/15 space-y-3"
                >
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#171717]">
                    Manage Inquiry Status &amp; Internal Notes
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-[#525252] mb-1">
                        Status
                      </label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as ServiceInquiryStatus)}
                        className={`${INPUT_CLS} w-full bg-[#FFFFFF]`}
                      >
                        {ALL_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#525252] mb-1">
                        Activity Log Note (optional)
                      </label>
                      <input
                        type="text"
                        value={historyNote}
                        onChange={(e) => setHistoryNote(e.target.value)}
                        placeholder="e.g., Called client, sending quote Friday"
                        className={`${INPUT_CLS} w-full bg-[#FFFFFF]`}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#525252] mb-1">
                      Internal Producer Notes (Private to Staff)
                    </label>
                    <textarea
                      rows={3}
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      placeholder="Add scoping notes, crew availability, pricing estimates, or follow-up dates..."
                      className="w-full px-3 py-2 rounded-sm bg-[#FFFFFF] border border-[#171717]/20 text-xs text-[#171717]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#171717] hover:bg-[#292929] disabled:opacity-60 text-xs font-semibold text-[#F5F3EF] cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5 text-[#D6B16A]" />
                    <span>{saving ? 'Saving...' : 'Save Status & Notes'}</span>
                  </button>
                </form>
              )}

              {/* History Timeline */}
              {activeInquiry.history.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-[#171717]/10">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#525252] flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-[#8C6A2B]" />
                    <span>Inquiry History</span>
                  </h4>
                  <ul className="space-y-2 text-xs">
                    {activeInquiry.history.map((h) => (
                      <li
                        key={h.id}
                        className="p-3 rounded-sm bg-[#F5F3EF]/70 border border-[#171717]/10 flex flex-wrap items-start justify-between gap-2"
                      >
                        <div className="space-y-0.5">
                          <p className="font-mono font-semibold text-[#171717]">
                            {h.action} · {h.previousStatus ? `${h.previousStatus} → ` : ''}
                            <span className="text-[#8C6A2B]">{h.newStatus}</span>
                          </p>
                          {h.note && <p className="text-[#292929]">{h.note}</p>}
                          {h.actorEmail && (
                            <p className="text-[11px] text-[#525252]">By: {h.actorEmail}</p>
                          )}
                        </div>
                        <span className="text-[11px] text-[#525252] tabular-nums">
                          {new Date(h.createdAt).toLocaleString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
