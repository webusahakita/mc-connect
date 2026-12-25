import React, { useEffect, useState, useCallback } from 'react';
import {
  Users,
  Plus,
  Trash2,
  Link2,
  Copy,
  ShieldCheck,
  CheckCircle2,
  Circle,
  Sparkles,
  MessageCircle,
  Ban,
} from 'lucide-react';
import { toast } from 'sonner';
import { useTenant } from '../context/TenantContext';
import { Button } from './ui/button';

interface SaasWorkspacePanelProps {
  selectedEventId?: number;
  selectedEventName?: string;
  eventsCount?: number;
  onJumpToSettings?: () => void;
  onJumpToCalendar?: () => void;
}

interface ResourceItem {
  id: number;
  name: string;
  role: string | null;
  resource_type: 'person' | 'equipment' | 'set';
  is_active: boolean;
}

export default function SaasWorkspacePanel({
  selectedEventId,
  selectedEventName,
  eventsCount = 0,
  onJumpToSettings,
  onJumpToCalendar,
}: SaasWorkspacePanelProps) {
  const { data: tenantData, hasFeature, buildWhatsappUrl, refresh } = useTenant();

  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [quota, setQuota] = useState<{ used: number; limit: number | null }>({ used: 0, limit: null });
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newType, setNewType] = useState<'person' | 'equipment' | 'set'>('person');
  const [savingResource, setSavingResource] = useState(false);
  const [assignedIds, setAssignedIds] = useState<number[]>([]);
  const [assignSaving, setAssignSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState('');

  const [shareState, setShareState] = useState<{ stage_url?: string; vendor_url?: string } | null>(null);
  const [shareLoading, setShareLoading] = useState(false);
  const [supportEnabled, setSupportEnabled] = useState(false);
  const [supportSaving, setSupportSaving] = useState(false);

  useEffect(() => {
    setSupportEnabled(Boolean(tenantData?.allow_support_access));
  }, [tenantData?.allow_support_access]);

  const getCsrf = async () => {
    try {
      const r = await fetch('/api/csrf-token', { credentials: 'same-origin' });
      const d = await r.json();
      return d.token || '';
    } catch {
      return '';
    }
  };

  const loadResources = useCallback(async () => {
    try {
      const res = await fetch('/api/resources', { credentials: 'same-origin' });
      if (res.ok) {
        const d = await res.json();
        setResources(d.data || []);
        if (d.quota) setQuota(d.quota);
      }
    } catch {}
  }, []);

  useEffect(() => {
    loadResources();
  }, [loadResources]);

  const handleAddResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setSavingResource(true);
    try {
      const token = await getCsrf();
      const res = await fetch('/api/resources', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(token ? { 'X-CSRF-TOKEN': token } : {}),
        },
        credentials: 'same-origin',
        body: JSON.stringify({ name: newName.trim(), role: newRole.trim() || null, resource_type: newType }),
      });
      const d = await res.json();
      if (res.ok && d.success) {
        setNewName('');
        setNewRole('');
        toast.success('Kru/aset berhasil ditambahkan.');
        await loadResources();
        await refresh();
      } else {
        toast.error(d.message || 'Gagal menambah kru/aset.');
      }
    } finally {
      setSavingResource(false);
    }
  };

  const handleDeleteResource = async (id: number) => {
    const token = await getCsrf();
    const res = await fetch(`/api/resources/${id}`, {
      method: 'DELETE',
      headers: { Accept: 'application/json', ...(token ? { 'X-CSRF-TOKEN': token } : {}) },
      credentials: 'same-origin',
    });
    if (res.ok) {
      toast.success('Kru/aset dihapus.');
      setAssignedIds((prev) => prev.filter((x) => x !== id));
      await loadResources();
      await refresh();
    }
  };

  const handleSaveResourceEdit = async (id: number) => {
    if (!editName.trim()) return;
    const token = await getCsrf();
    const res = await fetch(`/api/resources/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(token ? { 'X-CSRF-TOKEN': token } : {}),
      },
      credentials: 'same-origin',
      body: JSON.stringify({ name: editName.trim(), role: editRole.trim() || null }),
    });
    if (res.ok) {
      toast.success('Data kru/aset diperbarui.');
      setEditingId(null);
      await loadResources();
    } else {
      toast.error('Gagal memperbarui kru/aset.');
    }
  };

  const handleAssignToEvent = async () => {
    if (!selectedEventId) {
      toast.error('Pilih acara terlebih dahulu.');
      return;
    }
    setAssignSaving(true);
    try {
      const token = await getCsrf();
      const res = await fetch(`/api/events/${selectedEventId}/resources`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(token ? { 'X-CSRF-TOKEN': token } : {}),
        },
        credentials: 'same-origin',
        body: JSON.stringify({ resource_ids: assignedIds }),
      });
      const d = await res.json();
      if (res.ok && d.success) {
        toast.success('Kru bertugas berhasil disimpan untuk acara ini.');
      } else {
        toast.error(d.message || 'Gagal menyimpan penugasan kru.');
      }
    } finally {
      setAssignSaving(false);
    }
  };

  const handleGenerateShare = async () => {
    if (!selectedEventId) {
      toast.error('Pilih acara terlebih dahulu.');
      return;
    }
    setShareLoading(true);
    try {
      const token = await getCsrf();
      const res = await fetch(`/api/events/${selectedEventId}/stage-share/generate`, {
        method: 'POST',
        headers: { Accept: 'application/json', ...(token ? { 'X-CSRF-TOKEN': token } : {}) },
        credentials: 'same-origin',
      });
      const d = await res.json();
      if (res.ok && d.success) {
        setShareState({ stage_url: d.stage_url, vendor_url: d.vendor_url });
        toast.success('Tautan Live Stage & Vendor Cue publik aktif!');
      } else {
        toast.error(d.message || 'Fitur ini terkunci pada paket Anda.');
      }
    } finally {
      setShareLoading(false);
    }
  };

  const handleRevokeShare = async () => {
    if (!selectedEventId) return;
    const token = await getCsrf();
    const res = await fetch(`/api/events/${selectedEventId}/stage-share/revoke`, {
      method: 'POST',
      headers: { Accept: 'application/json', ...(token ? { 'X-CSRF-TOKEN': token } : {}) },
      credentials: 'same-origin',
    });
    if (res.ok) {
      setShareState(null);
      toast.info('Tautan berbagi panggung dinonaktifkan.');
    }
  };

  const handleToggleSupport = async (checked: boolean) => {
    setSupportSaving(true);
    try {
      const token = await getCsrf();
      const res = await fetch('/api/mc/support-access', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(token ? { 'X-CSRF-TOKEN': token } : {}),
        },
        credentials: 'same-origin',
        body: JSON.stringify({ allow_support_access: checked }),
      });
      const d = await res.json();
      if (res.ok && d.success) {
        setSupportEnabled(checked);
        toast.success(d.message);
        await refresh();
      }
    } finally {
      setSupportSaving(false);
    }
  };

  const copyText = (url: string) => {
    navigator.clipboard?.writeText(url);
    toast.success('Link disalin ke clipboard.');
  };

  const tenantName = tenantData?.tenant?.name || 'Workspace';
  const domain = tenantData?.tenant?.domain || window.location.host;
  const planName = tenantData?.plan?.plan_name || '-';
  const canLiveShare = hasFeature('live_share');

  const checklist = [
    { label: 'Domain & workspace aktif', done: Boolean(domain) },
    { label: 'Atur profil, logo & rekening/QRIS', done: false, action: onJumpToSettings },
    { label: 'Tambahkan kru / aset anti-bentrok', done: resources.length > 0 },
    { label: 'Buat atau kunci minimal 1 acara', done: eventsCount > 0, action: onJumpToCalendar },
  ];

  return (
    <div className="space-y-5 p-4 sm:p-6">
      {/* Plan & Quota Summary */}
      <div className="rounded-2xl border border-amber-500/30 bg-slate-900/90 p-5 text-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5 mb-1">
            <Sparkles className="h-3.5 w-3.5" /> Paket & Kuota Workspace
          </div>
          <h2 className="text-lg font-extrabold text-white">
            {planName}{' '}
            <span className="text-xs font-normal text-slate-400">
              • Profesi: {tenantData?.tenant?.vendor_label || 'MC & Event Host'}
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 font-mono">
            Domain: {domain} • Kru/Aset: {quota.used} / {quota.limit ?? '∞'} • Token AI: {tenantData?.usage?.ai_tokens_remaining ?? 0}
            {tenantData?.days_remaining !== null && tenantData?.days_remaining !== undefined
              ? ` • Sisa ${tenantData.days_remaining} hari`
              : ''}
          </p>
        </div>
        <a
          href={buildWhatsappUrl(`Halo Support, saya dari ${tenantName} (${domain}) paket ${planName} ingin konsultasi upgrade paket.`)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2.5 shrink-0"
        >
          <MessageCircle className="h-4 w-4" /> Upgrade via WhatsApp
        </a>
      </div>

      {/* 5-Minute Onboarding Checklist */}
      <div className="rounded-2xl border border-slate-700/60 bg-slate-900/70 p-5">
        <h3 className="text-sm font-bold text-white mb-3">Checklist Onboarding 5 Menit Pertama</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {checklist.map((item, idx) => (
            <div key={idx} className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-xs">
              <span className={`flex items-center gap-2 ${item.done ? 'text-emerald-400' : 'text-slate-200'}`}>
                {item.done ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <Circle className="h-4 w-4 shrink-0 text-slate-500" />}
                {item.label}
              </span>
              {!item.done && item.action && (
                <button type="button" onClick={item.action} className="text-amber-400 font-bold hover:underline">
                  Buka
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Crew / Asset Anti-Bentrok CRUD */}
        <div className="rounded-2xl border border-slate-700/60 bg-slate-900/70 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Users className="h-4 w-4 text-amber-400" /> Kru / Aset Anti-Bentrok
            </h3>
            <span className="text-xs font-mono text-slate-400">
              {quota.used} / {quota.limit ?? '∞'}
            </span>
          </div>

          <form onSubmit={handleAddResource} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              required
              placeholder="Nama kru / aset"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="sm:col-span-2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as any)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white"
            >
              <option value="person">Orang/Tim</option>
              <option value="equipment">Alat</option>
              <option value="set">Set/Properti</option>
            </select>
            <Button type="submit" disabled={savingResource} size="sm" className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400">
              <Plus className="h-3.5 w-3.5 mr-1" /> Tambah
            </Button>
            <input
              placeholder="Peran (opsional, misal Lead MUA / Tim B)"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              className="sm:col-span-4 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200"
            />
          </form>

          <div className="space-y-2 max-h-60 overflow-y-auto">
            {resources.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">
                Belum ada kru/aset tambahan. Mode solo aktif (1 jadwal per slot waktu).
              </p>
            ) : (
              resources.map((r) => {
                const isEditing = editingId === r.id;
                const isAssigned = assignedIds.includes(r.id);
                return (
                  <div key={r.id} className="rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs space-y-2">
                    {isEditing ? (
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="flex-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-white"
                          placeholder="Nama kru"
                        />
                        <input
                          value={editRole}
                          onChange={(e) => setEditRole(e.target.value)}
                          className="flex-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200"
                          placeholder="Peran"
                        />
                        <Button type="button" size="sm" onClick={() => handleSaveResourceEdit(r.id)} className="h-7 bg-emerald-600 text-white">Simpan</Button>
                        <Button type="button" size="sm" variant="outline" onClick={() => setEditingId(null)} className="h-7 border-slate-700 text-slate-300">Batal</Button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <label className="flex items-center gap-2 cursor-pointer min-w-0 flex-1">
                          <input
                            type="checkbox"
                            checked={isAssigned}
                            onChange={(e) => {
                              setAssignedIds((prev) =>
                                e.target.checked ? [...prev, r.id] : prev.filter((x) => x !== r.id)
                              );
                            }}
                            className="accent-amber-500 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate">{r.name}</div>
                            <div className="text-slate-400 truncate">{r.role || r.resource_type}</div>
                          </div>
                        </label>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(r.id);
                              setEditName(r.name);
                              setEditRole(r.role || '');
                            }}
                            className="text-amber-400 hover:text-amber-300 text-[11px] font-bold"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteResource(r.id)}
                            className="text-rose-400 hover:text-rose-300 p-1"
                            title="Hapus kru/aset"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
          {resources.length > 0 && selectedEventId && (
            <Button
              type="button"
              size="sm"
              disabled={assignSaving}
              onClick={handleAssignToEvent}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold"
            >
              {assignSaving ? 'Menyimpan...' : `Simpan Penugasan Kru ke Acara #${selectedEventId}`}
            </Button>
          )}
        </div>

        {/* Public Live Share & Support Access */}
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-700/60 bg-slate-900/70 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Link2 className="h-4 w-4 text-amber-400" /> Share Link Live Panggung (Tanpa Login)
              </h3>
              {!canLiveShare && (
                <span className="rounded bg-amber-500/20 text-amber-300 px-2 py-0.5 text-[10px] font-bold">PRO</span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Acara terpilih: <strong className="text-white">{selectedEventName || (selectedEventId ? `Event #${selectedEventId}` : 'Belum dipilih')}</strong>
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={handleGenerateShare} disabled={shareLoading || !selectedEventId} className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400">
                <Link2 className="h-3.5 w-3.5 mr-1.5" /> {shareLoading ? 'Membuat...' : 'Generate Link Publik'}
              </Button>
              {shareState && (
                <Button size="sm" variant="outline" onClick={handleRevokeShare} className="border-rose-600/50 text-rose-300">
                  <Ban className="h-3.5 w-3.5 mr-1.5" /> Revoke
                </Button>
              )}
            </div>
            {shareState && (
              <div className="space-y-2 pt-2 text-xs">
                {shareState.stage_url && (
                  <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2">
                    <span className="truncate flex-1 font-mono text-emerald-300">{shareState.stage_url}</span>
                    <button type="button" onClick={() => copyText(shareState.stage_url!)} className="text-amber-400"><Copy className="h-3.5 w-3.5" /></button>
                  </div>
                )}
                {shareState.vendor_url && (
                  <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2">
                    <span className="truncate flex-1 font-mono text-sky-300">{shareState.vendor_url}</span>
                    <button type="button" onClick={() => copyText(shareState.vendor_url!)} className="text-amber-400"><Copy className="h-3.5 w-3.5" /></button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-700/60 bg-slate-900/70 p-5 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-indigo-400" /> Izinkan Bantuan Support SaaS
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Jika aktif, Super-Admin dapat membuka sesi bantuan maks. 30 menit (seluruh aksi tercatat di Audit Log).
              </p>
            </div>
            <label className="inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={supportEnabled}
                disabled={supportSaving}
                onChange={(e) => handleToggleSupport(e.target.checked)}
                className="h-5 w-5 accent-amber-500"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
