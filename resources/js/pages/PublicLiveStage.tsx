import React, { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, Clock, Headphones, Mic, RefreshCw, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

interface PublicLiveProps {
  token: string;
  mode: 'stage' | 'vendor';
}

interface RundownRow {
  id: number;
  urutan: number;
  waktu_segmen: string;
  judul_segmen: string;
  naskah_prompter?: string;
  instruksi_musik?: string;
  is_completed: boolean;
}

export default function PublicLiveStage({ token, mode }: PublicLiveProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [eventInfo, setEventInfo] = useState<any>(null);
  const [rundown, setRundown] = useState<RundownRow[]>([]);
  const [acked, setAcked] = useState<Record<number, boolean>>({});

  const fetchLive = useCallback(async () => {
    try {
      const res = await fetch(`/api/public/stage/${encodeURIComponent(token)}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || 'Tautan tidak valid atau sudah dinonaktifkan.');
        return;
      }
      setEventInfo(data.event);
      setRundown(data.rundown || []);
      setError('');
    } catch {
      setError('Gagal terhubung ke server live rundown.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchLive();
    const timer = setInterval(fetchLive, 5000);
    return () => clearInterval(timer);
  }, [fetchLive]);

  const handleAck = async (itemId: number) => {
    try {
      const res = await fetch(`/api/public/stage/${encodeURIComponent(token)}/ack/${itemId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ by: mode === 'vendor' ? 'Vendor Crew' : 'Stage' }),
      });
      if (res.ok) {
        setAcked((prev) => ({ ...prev, [itemId]: true }));
        toast.success('Cue dikonfirmasi siap!');
      }
    } catch {
      toast.error('Gagal mengirim konfirmasi cue.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex flex-col items-center justify-center gap-3">
        <RefreshCw className="h-6 w-6 animate-spin text-amber-400" />
        <p className="text-xs font-semibold tracking-wider text-amber-400">MEMUAT LIVE RUNDOWN...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-red-500/30 bg-slate-900 p-6 text-center">
          <AlertCircle className="h-10 w-10 text-red-400 mx-auto mb-3" />
          <h1 className="text-lg font-bold text-white mb-1">Akses Ditolak</h1>
          <p className="text-sm text-slate-400">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6">
      <div className="max-w-4xl mx-auto space-y-5">
        <header className="rounded-2xl border border-amber-500/30 bg-slate-900 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-400 mb-1">
              {mode === 'vendor' ? <Headphones className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              {mode === 'vendor' ? 'Live Vendor Cue (Publik)' : 'Live Stage Rundown (Publik)'}
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white">{eventInfo?.nama_acara}</h1>
            <p className="text-xs text-slate-400 mt-0.5">
              {eventInfo?.owner_name} • {eventInfo?.tanggal_acara} • {eventInfo?.lokasi}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-full self-start sm:self-center">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Live Sync 5 dtk
          </div>
        </header>

        <div className="space-y-3">
          {rundown.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center text-sm text-slate-400">
              Belum ada segmen rundown untuk acara ini.
            </div>
          ) : (
            rundown.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-amber-400 font-mono">
                    <Clock className="h-3.5 w-3.5" />
                    <span>{item.waktu_segmen}</span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300 uppercase">
                      {item.is_completed ? 'Selesai' : 'Aktif'}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-white">{item.judul_segmen}</h2>
                  {item.naskah_prompter && <p className="text-xs text-slate-400">{item.naskah_prompter}</p>}
                  {item.instruksi_musik && (
                    <p className="text-xs text-indigo-300">Cue Musik: {item.instruksi_musik}</p>
                  )}
                </div>

                {mode === 'vendor' && (
                  <button
                    type="button"
                    onClick={() => handleAck(item.id)}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                      acked[item.id]
                        ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {acked[item.id] ? 'Siap ✓' : 'Konfirmasi Siap'}
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
