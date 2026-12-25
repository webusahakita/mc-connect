<?php

namespace App\Http\Controllers;

use App\Models\Event;
use App\Models\RundownItem;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class StageShareController extends Controller
{
    public function generate(Request $request, int $eventId)
    {
        $mc = $request->attributes->get('mc');
        $event = Event::whereHas('client', fn ($q) => $q->where('mc_id', $mc->id))->findOrFail($eventId);

        if (!$event->stage_share_token) {
            $event->stage_share_token = Str::random(40);
        }
        $event->stage_share_enabled = true;
        $event->save();

        $origin = $request->getSchemeAndHttpHost();

        return response()->json([
            'success' => true,
            'stage_share_enabled' => true,
            'stage_share_token' => $event->stage_share_token,
            'stage_url' => $origin . '/live/stage/' . $event->stage_share_token,
            'vendor_url' => $origin . '/live/vendor/' . $event->stage_share_token,
        ]);
    }

    public function revoke(Request $request, int $eventId)
    {
        $mc = $request->attributes->get('mc');
        $event = Event::whereHas('client', fn ($q) => $q->where('mc_id', $mc->id))->findOrFail($eventId);

        $event->stage_share_enabled = false;
        $event->stage_share_token = null;
        $event->save();

        return response()->json([
            'success' => true,
            'stage_share_enabled' => false,
            'message' => 'Tautan berbagi panggung telah dinonaktifkan.',
        ]);
    }

    public function show(string $token)
    {
        $event = Event::with(['rundownItems', 'client.mc'])
            ->where('stage_share_token', $token)
            ->where('stage_share_enabled', true)
            ->first();

        if (!$event) {
            return response()->json([
                'success' => false,
                'message' => 'Tautan live stage tidak valid atau sudah dinonaktifkan.',
            ], 404)->header('Cache-Control', 'no-store, private');
        }

        $owner = $event->client?->mc;

        return response()->json([
            'success' => true,
            'event' => [
                'id' => $event->id,
                'nama_acara' => $event->nama_acara,
                'lokasi' => $event->lokasi,
                'tanggal_acara' => $event->tanggal_acara?->format('Y-m-d'),
                'waktu_mulai' => $event->waktu_mulai,
                'waktu_selesai' => $event->waktu_selesai,
                'status' => $event->status,
                'owner_name' => $owner?->displayName() ?? 'Vendor',
            ],
            'rundown' => $event->rundownItems->map(fn (RundownItem $item) => [
                'id' => $item->id,
                'urutan' => $item->urutan,
                'waktu_segmen' => $item->waktu_segmen,
                'judul_segmen' => $item->judul_segmen,
                'naskah_prompter' => $item->naskah_prompter,
                'instruksi_musik' => $item->instruksi_musik,
                'is_completed' => (bool) $item->is_completed,
            ])->values(),
        ])->header('Cache-Control', 'no-store, private');
    }

    public function acknowledgeCue(Request $request, string $token, int $itemId)
    {
        $event = Event::where('stage_share_token', $token)
            ->where('stage_share_enabled', true)
            ->first();

        if (!$event) {
            return response()->json(['success' => false, 'message' => 'Tautan tidak valid.'], 404);
        }

        $item = RundownItem::where('event_id', $event->id)->findOrFail($itemId);
        $meta = is_array($event->metadata) ? $event->metadata : [];
        $acks = is_array($meta['cue_acks'] ?? null) ? $meta['cue_acks'] : [];
        $acks[(string) $item->id] = [
            'status' => 'ready',
            'at' => now()->toIso8601String(),
            'by' => substr((string) $request->input('by', 'Vendor'), 0, 60),
        ];
        $meta['cue_acks'] = $acks;
        $event->metadata = $meta;
        $event->save();

        return response()->json(['success' => true, 'ack' => $acks[(string) $item->id]]);
    }
}
