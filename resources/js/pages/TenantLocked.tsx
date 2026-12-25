import React from 'react';
import { Lock, MessageCircle, RefreshCw, ShieldAlert } from 'lucide-react';
import { useTenant } from '../context/TenantContext';
import { Button } from '../components/ui/button';

export default function TenantLocked() {
  const { data, buildWhatsappUrl, refresh } = useTenant();
  const isSuspended = data?.lock_reason === 'TENANT_SUSPENDED';
  const tenantName = data?.tenant?.name || 'Workspace Vendor';
  const domain = data?.tenant?.domain || window.location.host;
  const planName = data?.plan?.plan_name || '-';

  const waMessage = isSuspended
    ? `Halo Support, akun ${tenantName} (${domain}) saat ini berstatus NONAKTIF/SUSPENDED. Mohon bantuan aktivasi kembali.`
    : `Halo Support, masa aktif paket ${planName} untuk ${tenantName} (${domain}) sudah berakhir. Saya ingin memperpanjang langganan.`;

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 p-6">
      <div className="w-full max-w-lg rounded-2xl border border-amber-500/30 bg-slate-900/95 p-8 text-center shadow-2xl shadow-amber-500/10">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
          {isSuspended ? <ShieldAlert className="h-8 w-8" /> : <Lock className="h-8 w-8" />}
        </div>

        <h1 className="text-2xl font-extrabold text-white mb-2">
          {isSuspended ? 'Layanan Dinonaktifkan Sementara' : 'Masa Aktif Berlangganan Berakhir'}
        </h1>

        <p className="text-sm text-slate-300 leading-relaxed mb-6">
          {isSuspended
            ? `Workspace ${tenantName} (${domain}) saat ini sedang dinonaktifkan oleh administrator SaaS. Silakan hubungi tim support untuk informasi dan pengaktifan kembali.`
            : `Masa aktif atau periode trial untuk ${tenantName} (${domain}) telah berakhir. Seluruh data acara, klien, dan portofolio Anda tetap aman. Silakan perpanjang untuk membuka akses kembali.`}
        </p>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-left text-xs text-slate-300 space-y-1.5 mb-6">
          <div className="flex justify-between">
            <span className="text-slate-400">Nama Usaha</span>
            <span className="font-semibold text-white">{tenantName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Domain</span>
            <span className="font-mono text-amber-400">{domain}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Paket Terakhir</span>
            <span className="font-semibold text-white">{planName}</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <a
            href={buildWhatsappUrl(waMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 py-3 text-sm transition-colors"
          >
            <MessageCircle className="h-4 w-4" />
            Hubungi Support WhatsApp
          </a>
          <Button
            variant="outline"
            onClick={() => refresh()}
            className="border-slate-700 text-slate-200 hover:bg-slate-800"
          >
            <RefreshCw className="h-4 w-4 mr-1.5" /> Cek Status Lagi
          </Button>
        </div>
      </div>
    </div>
  );
}
