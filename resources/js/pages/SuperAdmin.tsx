import React, { useEffect, useState, useCallback } from 'react';
import {
  Shield,
  Users,
  DollarSign,
  AlertTriangle,
  Plus,
  RefreshCw,
  LogOut,
  Search,
  Globe,
  CheckCircle2,
  XCircle,
  Download,
  CreditCard,
  HeadphonesIcon,
  Settings,
  RotateCcw,
  MessageCircle,
  Edit3,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';

interface TenantRow {
  id: number;
  slug: string;
  name: string;
  email: string;
  owner_whatsapp?: string;
  vendor_type: string;
  plan_code: string;
  plan_name: string;
  price_monthly: number;
  status: string;
  is_locked: boolean;
  lock_reason: string | null;
  trial_expires_at: string | null;
  days_remaining: number | null;
  subdomain: string | null;
  custom_domain: string | null;
  effective_domain: string | null;
  plan_overrides: Record<string, unknown>;
  is_demo: boolean;
  allow_support_access: boolean;
  last_active_at: string | null;
  notes: string | null;
  usage: { resources: number; ai_tokens_remaining: number };
  limits: { max_resources: number | null; max_ai_tokens: number | null };
}

interface PlanRow {
  id: number;
  code: string;
  name: string;
  tagline: string;
  price_monthly: number;
  price_annual: number | null;
  is_featured: boolean;
  is_active: boolean;
  features_json: Record<string, unknown>;
  display_bullets: string[];
}

const formatRupiah = (n: number) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');

export default function SuperAdmin() {
  const [auth, setAuth] = useState<boolean | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [tab, setTab] = useState<'tenants' | 'plans' | 'payments'>('tenants');
  const [summary, setSummary] = useState<any>(null);
  const [tenants, setTenants] = useState<TenantRow[]>([]);
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [vendorPresets, setVendorPresets] = useState<Record<string, any>>({});
  const [supportWa, setSupportWa] = useState('6287886136189');
  const [search, setSearch] = useState('');

  // Modals
  const [showCreate, setShowCreate] = useState(false);
  const [editTenant, setEditTenant] = useState<TenantRow | null>(null);
  const [paymentTenant, setPaymentTenant] = useState<TenantRow | null>(null);
  const [dnsResult, setDnsResult] = useState<any>(null);

  const [createForm, setCreateForm] = useState({
    business_name: '',
    email: '',
    password: '',
    owner_whatsapp: '',
    vendor_type: 'mc',
    plan_code: 'trial',
    subdomain: '',
    custom_domain: '',
    trial_days: 14,
    notes: '',
  });

  const [editForm, setEditForm] = useState({
    status: 'active',
    plan_code: 'starter',
    subdomain: '',
    custom_domain: '',
    vendor_type: 'mc',
    owner_whatsapp: '',
    notes: '',
    extend_days: '',
    overrides_text: '{}',
  });

  const [payForm, setPayForm] = useState({
    plan_code: 'professional',
    billing_cycle: 'monthly',
    amount: 299000,
    payment_method: 'Transfer Bank / QRIS',
    notes: '',
  });

  const getCsrf = async () => {
    try {
      const r = await fetch('/api/csrf-token', { credentials: 'same-origin' });
      const d = await r.json();
      return d.token || '';
    } catch {
      return '';
    }
  };

  const apiFetch = useCallback(async (url: string, opts: RequestInit = {}) => {
    const method = (opts.method || 'GET').toUpperCase();
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...((opts.headers as Record<string, string>) || {}),
    };
    if (method !== 'GET') {
      headers['Content-Type'] = 'application/json';
      const token = await getCsrf();
      if (token) headers['X-CSRF-TOKEN'] = token;
    }
    return fetch(url, { ...opts, headers, credentials: 'same-origin' });
  }, []);

  const loadAll = useCallback(async () => {
    const [tRes, pRes, payRes] = await Promise.all([
      apiFetch('/api/super-admin/tenants'),
      apiFetch('/api/super-admin/plans'),
      apiFetch('/api/super-admin/payments'),
    ]);
    if (tRes.ok) {
      const d = await tRes.json();
      setSummary(d.summary);
      setTenants(d.tenants || []);
    }
    if (pRes.ok) {
      const d = await pRes.json();
      setPlans(d.plans || []);
    }
    if (payRes.ok) {
      const d = await payRes.json();
      setPayments(d.payments || []);
    }
  }, [apiFetch]);

  useEffect(() => {
    apiFetch('/api/super-admin/session')
      .then(async (res) => {
        if (res.ok) {
          const d = await res.json();
          setVendorPresets(d.vendor_presets || {});
          if (d.support_whatsapp) setSupportWa(d.support_whatsapp);
          setAuth(true);
          loadAll();
        } else {
          setAuth(false);
        }
      })
      .catch(() => setAuth(false));
  }, [apiFetch, loadAll]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowCreate(false);
        setEditTenant(null);
        setPaymentTenant(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    try {
      const res = await fetch('/api/super-admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email, password }),
      });
      const d = await res.json();
      if (res.ok && d.success) {
        setAuth(true);
        toast.success('Login Super-Admin berhasil.');
        loadAll();
      } else {
        toast.error(d.message || 'Login gagal.');
      }
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    await apiFetch('/api/super-admin/logout', { method: 'POST' });
    setAuth(false);
  };

  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/api/super-admin/tenants', {
      method: 'POST',
      body: JSON.stringify(createForm),
    });
    const d = await res.json();
    if (res.ok && d.success) {
      toast.success(`Klien '${d.tenant.name}' berhasil dibuat!`);
      setShowCreate(false);
      setCreateForm({
        business_name: '',
        email: '',
        password: '',
        owner_whatsapp: '',
        vendor_type: 'mc',
        plan_code: 'trial',
        subdomain: '',
        custom_domain: '',
        trial_days: 14,
        notes: '',
      });
      loadAll();
    } else {
      toast.error(d.message || 'Gagal membuat klien.');
    }
  };

  const openEdit = (t: TenantRow) => {
    setEditTenant(t);
    setDnsResult(null);
    setEditForm({
      status: t.status,
      plan_code: t.plan_code,
      subdomain: t.subdomain || '',
      custom_domain: t.custom_domain || '',
      vendor_type: t.vendor_type,
      owner_whatsapp: t.owner_whatsapp || '',
      notes: t.notes || '',
      extend_days: '',
      overrides_text: JSON.stringify(
        t.plan_overrides && !Array.isArray(t.plan_overrides) ? t.plan_overrides : {},
        null,
        2
      ),
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTenant) return;
    let parsedOverrides = {};
    try {
      parsedOverrides = JSON.parse(editForm.overrides_text || '{}');
    } catch {
      toast.error('Format JSON plan_overrides tidak valid.');
      return;
    }

    const payload: any = {
      status: editForm.status,
      plan_code: editForm.plan_code,
      subdomain: editForm.subdomain || null,
      custom_domain: editForm.custom_domain || null,
      vendor_type: editForm.vendor_type,
      owner_whatsapp: editForm.owner_whatsapp || null,
      notes: editForm.notes || null,
      plan_overrides: parsedOverrides,
    };
    if (editForm.extend_days) {
      payload.extend_days = Number(editForm.extend_days);
    }

    const res = await apiFetch(`/api/super-admin/tenants/${editTenant.id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    const d = await res.json();
    if (res.ok && d.success) {
      toast.success('Data klien diperbarui.');
      setEditTenant(null);
      loadAll();
    } else {
      toast.error(d.message || 'Gagal menyimpan perubahan.');
    }
  };

  const handleCheckDns = async (id: number) => {
    const res = await apiFetch(`/api/super-admin/tenants/${id}/check-dns`, { method: 'POST' });
    const d = await res.json();
    setDnsResult(d);
    if (res.ok) {
      toast[d.resolved ? 'success' : 'warning'](
        d.resolved ? `DNS '${d.domain}' sudah terhubung.` : `DNS '${d.domain}' belum terdeteksi.`
      );
    } else {
      toast.error(d.message || 'Gagal cek DNS.');
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentTenant) return;
    const res = await apiFetch(`/api/super-admin/tenants/${paymentTenant.id}/payments`, {
      method: 'POST',
      body: JSON.stringify(payForm),
    });
    const d = await res.json();
    if (res.ok && d.success) {
      toast.success('Pembayaran dicatat & masa aktif diperpanjang!');
      setPaymentTenant(null);
      loadAll();
    } else {
      toast.error(d.message || 'Gagal mencatat pembayaran.');
    }
  };

  const handleSavePlan = async (plan: PlanRow) => {
    const res = await apiFetch(`/api/super-admin/plans/${plan.code}`, {
      method: 'PATCH',
      body: JSON.stringify({
        name: plan.name,
        tagline: plan.tagline,
        price_monthly: Number(plan.price_monthly),
        price_annual: plan.price_annual !== null ? Number(plan.price_annual) : null,
        features_json: plan.features_json || {},
        is_featured: plan.is_featured,
        is_active: plan.is_active,
      }),
    });
    const d = await res.json();
    if (res.ok && d.success) {
      toast.success(d.message || 'Harga paket berhasil disimpan.');
      loadAll();
    } else {
      toast.error(d.message || 'Gagal memperbarui paket.');
    }
  };

  const handleSupportAccess = async (t: TenantRow) => {
    const res = await apiFetch(`/api/super-admin/tenants/${t.id}/support-ticket`, { method: 'POST' });
    const d = await res.json();
    if (res.ok && d.redeem_url) {
      window.open(d.redeem_url, '_blank', 'noopener');
      toast.success('Sesi bantuan support dibuka (tiket berlaku 45 detik).');
    } else {
      toast.error(d.message || 'Tidak dapat membuka mode bantuan.');
    }
  };

  const handleResetDemo = async () => {
    const res = await apiFetch('/api/super-admin/reset-demo', { method: 'POST' });
    const d = await res.json();
    if (res.ok) toast.success(d.message || 'Demo di-reset.');
    else toast.error('Gagal reset demo.');
  };

  const filteredTenants = tenants.filter((t) => {
    const q = search.toLowerCase();
    return (
      t.name.toLowerCase().includes(q) ||
      t.email.toLowerCase().includes(q) ||
      (t.effective_domain || '').toLowerCase().includes(q) ||
      t.vendor_type.toLowerCase().includes(q)
    );
  });

  if (auth === null) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center">
        <RefreshCw className="h-6 w-6 animate-spin text-amber-400" />
      </div>
    );
  }

  if (!auth) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-amber-500/30 bg-slate-900 p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="h-12 w-12 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-white">Super-Admin Console</h1>
              <p className="text-xs text-slate-400">Domain Utama SaaS Control Plane</p>
            </div>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="sa-email" className="block text-xs font-semibold text-slate-300 mb-1">Email Super-Admin</label>
              <input
                id="sa-email"
                name="email"
                autoComplete="username"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="sa-password" className="block text-xs font-semibold text-slate-300 mb-1">Password</label>
              <input
                id="sa-password"
                name="password"
                autoComplete="current-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
              />
            </div>
            <Button type="submit" disabled={loginLoading} className="w-full bg-amber-500 text-slate-950 font-bold hover:bg-amber-400">
              {loginLoading ? 'Memverifikasi...' : 'Masuk ke Super-Admin'}
            </Button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-white">MC-Connect Super-Admin</h1>
              <p className="text-xs text-slate-400">Manajemen Multi-Tenant, Harga Dinamis, Billing MRR & Support</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleResetDemo} className="border-slate-700 text-slate-200">
              <RotateCcw className="h-3.5 w-3.5 mr-1.5" /> Reset Demo
            </Button>
            <Button size="sm" onClick={() => setShowCreate(true)} className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400">
              <Plus className="h-3.5 w-3.5 mr-1.5" /> Tambah Klien
            </Button>
            <Button variant="outline" size="sm" onClick={handleLogout} className="border-slate-700 text-slate-300">
              <LogOut className="h-3.5 w-3.5 mr-1.5" /> Logout
            </Button>
          </div>
        </header>

        {/* Summary Cards */}
        {summary && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                <Users className="h-4 w-4 text-amber-400" /> Klien Aktif Berbayar
              </div>
              <div className="text-2xl font-extrabold text-white">{summary.active_paid}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                <Settings className="h-4 w-4 text-sky-400" /> Klien Trial Aktif
              </div>
              <div className="text-2xl font-extrabold text-white">{summary.active_trial}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                <DollarSign className="h-4 w-4 text-emerald-400" /> Estimasi MRR
              </div>
              <div className="text-2xl font-extrabold text-emerald-400">{formatRupiah(summary.mrr)}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                <AlertTriangle className="h-4 w-4 text-rose-400" /> Jatuh Tempo ≤ 3 Hari
              </div>
              <div className="text-2xl font-extrabold text-rose-400">{summary.expiring_soon?.length || 0}</div>
            </div>
          </div>
        )}

        {/* Expiring Soon Alert */}
        {summary?.expiring_soon?.length > 0 && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-2">
            <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" /> Pengingat Jatuh Tempo (H-3)
            </h2>
            <div className="flex flex-wrap gap-2">
              {summary.expiring_soon.map((item: any) => {
                const wa = (item.owner_whatsapp || supportWa).replace(/\D+/g, '');
                const msg = `Halo ${item.name}, masa aktif langganan MC-Connect (${item.domain || '-'}) tersisa ${item.days_remaining} hari. Yuk perpanjang agar website tetap aktif.`;
                return (
                  <a
                    key={item.id}
                    href={`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 px-3 py-1.5 text-xs text-emerald-200 hover:bg-emerald-600/30"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    {item.name} ({item.days_remaining} hr)
                  </a>
                );
              })}
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 border-b border-slate-800">
          {[
            { id: 'tenants', label: `Daftar Klien (${tenants.length})` },
            { id: 'plans', label: 'Harga & Paket Dinamis' },
            { id: 'payments', label: `Riwayat Pembayaran (${payments.length})` },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id as any)}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors ${
                tab === item.id
                  ? 'border-amber-500 text-amber-400'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Tenants Tab */}
        {tab === 'tenants' && (
          <div className="space-y-4">
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <input
                id="sa-tenant-search"
                name="tenant_search"
                aria-label="Cari nama, email, domain, profesi"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, email, domain, profesi..."
                className="w-full rounded-xl border border-slate-800 bg-slate-900 pl-9 pr-3 py-2 text-xs text-white"
              />
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-950/60 text-slate-400 uppercase text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Klien & Profesi</th>
                    <th className="px-4 py-3">Domain</th>
                    <th className="px-4 py-3">Paket</th>
                    <th className="px-4 py-3">Kuota Kru</th>
                    <th className="px-4 py-3">Status & Masa Aktif</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filteredTenants.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <div className="font-bold text-white flex items-center gap-1.5">
                          {t.name}
                          {t.is_demo && (
                            <span className="rounded bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 text-[10px]">DEMO</span>
                          )}
                        </div>
                        <div className="text-slate-400">{t.email}</div>
                        <span className="inline-block mt-1 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-amber-300 uppercase">
                          {t.vendor_type}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300">
                        {t.effective_domain || <span className="text-slate-500">-</span>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-white uppercase">{t.plan_code}</div>
                        <div className="text-slate-400">{formatRupiah(t.price_monthly)}/bln</div>
                      </td>
                      <td className="px-4 py-3">
                        {t.usage.resources} / {t.limits.max_resources ?? '∞'}
                      </td>
                      <td className="px-4 py-3">
                        {t.is_locked ? (
                          <span className="inline-flex items-center gap-1 text-rose-400 font-bold">
                            <XCircle className="h-3.5 w-3.5" /> {t.lock_reason}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Aktif
                          </span>
                        )}
                        <div className="text-slate-400 mt-0.5">
                          {t.trial_expires_at ? `s/d ${t.trial_expires_at.slice(0, 10)} (${t.days_remaining} hr)` : 'Tanpa batas'}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <Button size="sm" variant="outline" onClick={() => openEdit(t)} className="h-7 px-2 border-slate-700 text-slate-200" title="Edit / DNS / Override">
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setPaymentTenant(t);
                              setPayForm({
                                plan_code: t.plan_code === 'trial' ? 'professional' : t.plan_code,
                                billing_cycle: 'monthly',
                                amount: t.price_monthly || 299000,
                                payment_method: 'Transfer Bank / QRIS',
                                notes: '',
                              });
                            }}
                            className="h-7 px-2 border-emerald-700/60 text-emerald-300"
                            title="Catat Pembayaran"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleSupportAccess(t)}
                            className="h-7 px-2 border-amber-700/60 text-amber-300"
                            title="Buka Admin Bantuan (Opt-in)"
                          >
                            <HeadphonesIcon className="h-3.5 w-3.5" />
                          </Button>
                          <a
                            href={`/api/super-admin/tenants/${t.id}/export`}
                            className="inline-flex h-7 items-center justify-center rounded-md border border-slate-700 px-2 text-slate-300 hover:bg-slate-800"
                            title="Ekspor Arsip JSON"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Dynamic Plans Pricing Tab */}
        {tab === 'plans' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {plans.map((plan, idx) => (
              <div key={plan.code} className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="rounded bg-amber-500/20 text-amber-300 px-2 py-0.5 text-[10px] font-mono uppercase">
                    {plan.code}
                  </span>
                  <label className="text-xs text-slate-300 flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={plan.is_featured}
                      onChange={(e) => {
                        const copy = [...plans];
                        copy[idx] = { ...plan, is_featured: e.target.checked };
                        setPlans(copy);
                      }}
                    />
                    Paling Diminati
                  </label>
                </div>
                <input
                  value={plan.name}
                  onChange={(e) => {
                    const copy = [...plans];
                    copy[idx] = { ...plan, name: e.target.value };
                    setPlans(copy);
                  }}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-bold text-white"
                />
                <input
                  value={plan.tagline || ''}
                  onChange={(e) => {
                    const copy = [...plans];
                    copy[idx] = { ...plan, tagline: e.target.value };
                    setPlans(copy);
                  }}
                  placeholder="Tagline paket"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-300"
                />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Harga / Bulan (IDR)</label>
                    <input
                      type="number"
                      value={plan.price_monthly}
                      onChange={(e) => {
                        const copy = [...plans];
                        copy[idx] = { ...plan, price_monthly: Number(e.target.value) };
                        setPlans(copy);
                      }}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm font-mono text-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Harga / Tahun (IDR)</label>
                    <input
                      type="number"
                      value={plan.price_annual ?? ''}
                      onChange={(e) => {
                        const copy = [...plans];
                        copy[idx] = { ...plan, price_annual: e.target.value === '' ? null : Number(e.target.value) };
                        setPlans(copy);
                      }}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm font-mono text-slate-200"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Maks. Kru/Aset (kosong = ∞)</label>
                    <input
                      type="number"
                      value={(plan.features_json?.max_resources as number | null) ?? ''}
                      onChange={(e) => {
                        const copy = [...plans];
                        copy[idx] = {
                          ...plan,
                          features_json: {
                            ...(plan.features_json || {}),
                            max_resources: e.target.value === '' ? null : Number(e.target.value),
                          },
                        };
                        setPlans(copy);
                      }}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Maks. Token AI (kosong = ∞)</label>
                    <input
                      type="number"
                      value={(plan.features_json?.max_ai_tokens as number | null) ?? ''}
                      onChange={(e) => {
                        const copy = [...plans];
                        copy[idx] = {
                          ...plan,
                          features_json: {
                            ...(plan.features_json || {}),
                            max_ai_tokens: e.target.value === '' ? null : Number(e.target.value),
                          },
                        };
                        setPlans(copy);
                      }}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-mono text-white"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 text-[11px] text-slate-300">
                  {[
                    ['custom_domain', 'Custom Domain'],
                    ['ai_script', 'AI Script'],
                    ['ecc_print', 'ECC Print'],
                    ['wardrobe', 'Wardrobe'],
                    ['music_bank', 'Music Bank'],
                    ['soundboard', 'Soundboard'],
                    ['presskit', 'Press Kit'],
                    ['live_share', 'Live Share'],
                    ['audit_logs', 'Audit Logs'],
                  ].map(([key, label]) => (
                    <label key={key} className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(plan.features_json?.[key])}
                        onChange={(e) => {
                          const copy = [...plans];
                          copy[idx] = {
                            ...plan,
                            features_json: {
                              ...(plan.features_json || {}),
                              [key]: e.target.checked,
                            },
                          };
                          setPlans(copy);
                        }}
                        className="accent-amber-500"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
                <Button size="sm" onClick={() => handleSavePlan(plan)} className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400">
                  Simpan Paket, Fitur & Harga
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* Payments History Tab */}
        {tab === 'payments' && (
          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-950/60 text-slate-400 uppercase text-[10px]">
                <tr>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Klien</th>
                  <th className="px-4 py-3">Paket / Siklus</th>
                  <th className="px-4 py-3">Nominal</th>
                  <th className="px-4 py-3">Periode</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3">{(p.paid_at || '').slice(0, 10)}</td>
                    <td className="px-4 py-3 font-semibold text-white">
                      {p.tenant?.business_name || p.tenant?.nama_panggung || '-'}
                    </td>
                    <td className="px-4 py-3 uppercase">{p.plan_code} / {p.billing_cycle}</td>
                    <td className="px-4 py-3 font-mono text-emerald-400">{formatRupiah(p.amount)}</td>
                    <td className="px-4 py-3 text-slate-400">
                      {(p.period_start || '').slice(0, 10)} → {(p.period_end || '').slice(0, 10)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Tenant Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white">Tambah Klien Baru (Manual)</h2>
              <button type="button" aria-label="Tutup modal" onClick={() => setShowCreate(false)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleCreateTenant} className="space-y-3 text-xs">
              <input required placeholder="Nama Usaha / Panggung" value={createForm.business_name} onChange={(e) => setCreateForm({ ...createForm, business_name: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input required type="email" placeholder="Email Login" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
                <input required minLength={8} type="text" placeholder="Password Awal (min 8)" value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select value={createForm.vendor_type} onChange={(e) => setCreateForm({ ...createForm, vendor_type: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white">
                  {Object.entries(vendorPresets).length > 0
                    ? Object.entries(vendorPresets).map(([k, v]: [string, any]) => <option key={k} value={k}>{v.label}</option>)
                    : <option value="mc">MC & Event Host</option>}
                </select>
                <select value={createForm.plan_code} onChange={(e) => setCreateForm({ ...createForm, plan_code: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white">
                  {plans.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input placeholder="Subdomain (tanpa titik)" value={createForm.subdomain} onChange={(e) => setCreateForm({ ...createForm, subdomain: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
                <input placeholder="Custom Domain (opsional)" value={createForm.custom_domain} onChange={(e) => setCreateForm({ ...createForm, custom_domain: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input placeholder="WhatsApp Klien (628...)" value={createForm.owner_whatsapp} onChange={(e) => setCreateForm({ ...createForm, owner_whatsapp: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
                <input type="number" placeholder="Durasi Trial (hari)" value={createForm.trial_days} onChange={(e) => setCreateForm({ ...createForm, trial_days: Number(e.target.value) })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
              </div>
              <Button type="submit" className="w-full bg-amber-500 text-slate-950 font-bold">Buat Klien Sekarang</Button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Tenant Modal */}
      {editTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Kelola: {editTenant.name}</h2>
              <button type="button" aria-label="Tutup modal" onClick={() => setEditTenant(null)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white">
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
                <select value={editForm.plan_code} onChange={(e) => setEditForm({ ...editForm, plan_code: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white">
                  {plans.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input placeholder="Subdomain" value={editForm.subdomain} onChange={(e) => setEditForm({ ...editForm, subdomain: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
                <input placeholder="Custom Domain" value={editForm.custom_domain} onChange={(e) => setEditForm({ ...editForm, custom_domain: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input placeholder="WhatsApp Klien" value={editForm.owner_whatsapp} onChange={(e) => setEditForm({ ...editForm, owner_whatsapp: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
                <input type="number" placeholder="Perpanjang (+hari)" value={editForm.extend_days} onChange={(e) => setEditForm({ ...editForm, extend_days: e.target.value })} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">plan_overrides (JSON)</label>
                <textarea rows={3} value={editForm.overrides_text} onChange={(e) => setEditForm({ ...editForm, overrides_text: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-amber-300" />
              </div>
              <div className="flex gap-2">
                <Button type="submit" className="flex-1 bg-amber-500 text-slate-950 font-bold">Simpan</Button>
                <Button type="button" variant="outline" onClick={() => handleCheckDns(editTenant.id)} className="border-slate-700 text-slate-200">
                  <Globe className="h-3.5 w-3.5 mr-1.5" /> Cek DNS
                </Button>
              </div>
              {dnsResult && (
                <pre className="rounded-lg bg-slate-950 border border-slate-800 p-3 text-[10px] text-slate-300 overflow-x-auto">
                  {JSON.stringify(dnsResult, null, 2)}
                </pre>
              )}
            </form>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {paymentTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Catat Pembayaran: {paymentTenant.name}</h2>
              <button type="button" aria-label="Tutup modal" onClick={() => setPaymentTenant(null)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleRecordPayment} className="space-y-3 text-xs">
              <select value={payForm.plan_code} onChange={(e) => setPayForm({ ...payForm, plan_code: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white">
                {plans.filter((p) => p.code !== 'trial').map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
              </select>
              <select value={payForm.billing_cycle} onChange={(e) => setPayForm({ ...payForm, billing_cycle: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white">
                <option value="monthly">Bulanan (+1 bulan)</option>
                <option value="annual">Tahunan (+1 tahun)</option>
              </select>
              <input type="number" required value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: Number(e.target.value) })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white font-mono" />
              <input placeholder="Metode Pembayaran" value={payForm.payment_method} onChange={(e) => setPayForm({ ...payForm, payment_method: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white" />
              <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold">Simpan & Perpanjang Masa Aktif</Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
