<?php

namespace App\Services;

use App\Models\Event;
use App\Models\Client;
use App\Models\Invoice;
use App\Models\CmsPackage;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AntiCollisionService
{
    /**
     * Buffer waktu perjalanan dan persiapan antar-venue (dalam menit).
     * Default: 90 menit (1.5 jam).
     */
    protected int $defaultBufferMinutes = 90;

    /**
     * Memeriksa apakah jadwal yang diminta bertabrakan dengan acara yang sudah ada.
     *
     * @param int $mcId
     * @param string $eventDate Format: Y-m-d
     * @param string $startTime Format: H:i atau H:i:s
     * @param string $endTime Format: H:i atau H:i:s
     * @param int|null $excludeEventId ID acara yang dikecualikan (misal saat edit acara)
     * @param int|null $bufferMinutes Waktu transit kustom (opsional)
     * @return array
     */
    public function checkCollision(
        int $mcId,
        string $eventDate,
        string $startTime,
        string $endTime,
        ?int $excludeEventId = null,
        ?int $bufferMinutes = null,
        ?int $resourceId = null
    ): array {
        $buffer = $bufferMinutes ?? $this->defaultBufferMinutes;

        // Standarisasi format waktu ke H:i:s
        $startFormatted = strlen($startTime) === 5 ? $startTime . ':00' : $startTime;
        $endFormatted = strlen($endTime) === 5 ? $endTime . ':00' : $endTime;

        $query = Event::with('assignedResources')
            ->whereHas('client', function ($q) use ($mcId) {
                $q->where('mc_id', $mcId);
            })
            ->whereDate('tanggal_acara', $eventDate)
            ->whereIn('status', ['Terkunci', 'Tentative', 'Review']);

        if ($excludeEventId) {
            $query->where('id', '!=', $excludeEventId);
        }

        // Geser batas buffer pada sisi REQUEST (di PHP) agar query portabel lintas-database
        // (MySQL & SQLite) tanpa fungsi khusus seperti ADDTIME/SUBTIME.
        $toSeconds = static function (string $t): int {
            $parts = array_pad(explode(':', $t), 3, '0');
            return ((int) $parts[0]) * 3600 + ((int) $parts[1]) * 60 + (int) $parts[2];
        };
        $toTime = static function (int $sec): string {
            $sec = max(0, min(86399, $sec));
            return sprintf('%02d:%02d:%02d', intdiv($sec, 3600), intdiv($sec % 3600, 60), $sec % 60);
        };
        $bufferSeconds = $buffer * 60;
        $reqStartMinusBuffer = $toTime($toSeconds($startFormatted) - $bufferSeconds);
        $reqEndPlusBuffer = $toTime($toSeconds($endFormatted) + $bufferSeconds);

        // Logika overlap: Event bertabrakan jika:
        // (ReqStart < ExistingEnd + Buffer) AND (ReqEnd > ExistingStart - Buffer)
        // <=> (waktu_selesai > ReqStart - Buffer) AND (waktu_mulai < ReqEnd + Buffer)
        $conflicts = $query->where(function ($q) use ($reqStartMinusBuffer, $reqEndPlusBuffer) {
            $q->where('waktu_selesai', '>', $reqStartMinusBuffer)
              ->where('waktu_mulai', '<', $reqEndPlusBuffer);
        })->get();

        // Multi-resource Anti-Bentrok evaluation (solo vendors with 0/1 active resource keep strict overlap lock)
        $activeResourceIds = \App\Models\VendorResource::where('mc_id', $mcId)
            ->where('is_active', true)
            ->pluck('id')
            ->all();
        $totalResources = count($activeResourceIds);

        if ($conflicts->isNotEmpty() && $totalResources > 1) {
            if ($resourceId !== null) {
                $resourceConflicts = $conflicts->filter(function (Event $ev) use ($resourceId) {
                    return $ev->assignedResources->contains('id', $resourceId);
                });
                if ($resourceConflicts->isEmpty()) {
                    return [
                        'has_collision' => false,
                        'count' => 0,
                        'remaining_capacity' => $totalResources - $conflicts->count(),
                        'conflicting_event' => null,
                        'message' => 'Kru/aset yang dipilih tersedia pada jadwal tersebut.',
                    ];
                }
                $conflicts = $resourceConflicts;
            } else {
                $busyResourceIds = [];
                foreach ($conflicts as $ev) {
                    foreach ($ev->assignedResources as $res) {
                        $busyResourceIds[$res->id] = true;
                    }
                }
                $busyCount = count($busyResourceIds);
                // If unassigned overlapping events exist, count each as consuming 1 slot
                $unassignedCount = $conflicts->filter(fn (Event $ev) => $ev->assignedResources->isEmpty())->count();
                $remaining = $totalResources - min($totalResources, $busyCount + $unassignedCount);
                if ($remaining > 0) {
                    return [
                        'has_collision' => false,
                        'count' => 0,
                        'remaining_capacity' => $remaining,
                        'conflicting_event' => null,
                        'message' => "Jadwal tersedia ({$remaining} dari {$totalResources} kru/aset masih kosong).",
                    ];
                }
            }
        }

        if ($conflicts->isNotEmpty()) {
            $first = $conflicts->first();
            $existingStart = substr($first->waktu_mulai, 0, 5);
            $existingEnd = substr($first->waktu_selesai, 0, 5);

            return [
                'has_collision' => true,
                'count' => $conflicts->count(),
                'conflicting_event' => [
                    'id' => $first->id,
                    'nama_acara' => $first->status === 'Terkunci' ? 'Jadwal Panggung Terkunci' : $first->nama_acara,
                    'status' => $first->status,
                    'waktu_mulai' => $existingStart,
                    'waktu_selesai' => $existingEnd,
                    'lokasi' => $first->lokasi,
                ],
                'message' => "Jadwal bertabrakan dengan acara '{$first->nama_acara}' ({$existingStart} - {$existingEnd} WIB) pada tanggal yang sama, termasuk jeda transit {$buffer} menit.",
            ];
        }

        return [
            'has_collision' => false,
            'count' => 0,
            'conflicting_event' => null,
            'message' => 'Jadwal aman dan tersedia untuk dibooking.',
        ];
    }

    /**
     * Mengeksekusi booking secara atomik (Race-Condition Safe).
     * Menggunakan DB::transaction dan SELECT ... FOR UPDATE untuk mengunci baris data jadwal.
     *
     * @param int $mcId
     * @param array $validatedData
     * @return array
     * @throws ValidationException
     */
    public function executeAtomicBooking(int $mcId, array $validatedData): array
    {
        return DB::transaction(function () use ($mcId, $validatedData) {
            $eventDate = $validatedData['tanggal_acara'];
            $startTime = $validatedData['waktu_mulai'];
            $endTime = $validatedData['waktu_selesai'];

            // 1. Kunci baris jadwal yang ada pada tanggal tersebut untuk mencegah race-condition
            Event::whereHas('client', function ($q) use ($mcId) {
                $q->where('mc_id', $mcId);
            })
            ->where('tanggal_acara', $eventDate)
            ->lockForUpdate()
            ->get();

            // 2. Evaluasi bentrok jadwal di dalam transaksi terisolasi
            $collision = $this->checkCollision($mcId, $eventDate, $startTime, $endTime);

            if ($collision['has_collision']) {
                throw ValidationException::withMessages([
                    'tanggal_acara' => [$collision['message']],
                ]);
            }

            // 3. Tentukan Harga Paket Layanan (Zero-Trust)
            $packagePrice = 12500000.00;
            if (!empty($validatedData['paket_layanan'])) {
                $package = CmsPackage::where('name', $validatedData['paket_layanan'])
                    ->where('mc_id', $mcId)
                    ->first();
                if ($package) {
                    $packagePrice = (float) $package->price;
                }
            }

            // 4. Buat Rekord Klien
            $client = Client::create([
                'mc_id' => $mcId,
                'nama_pic' => $validatedData['nama_pic'],
                'no_wa' => $validatedData['no_wa'],
                'email' => $validatedData['email'] ?? null,
                'tipe_klien' => $validatedData['tipe_klien'] ?? 'Personal',
                'kategori' => $validatedData['tipe_acara'] ?? 'Wedding',
                'nilai_kontrak' => $packagePrice,
                'nama_acara' => $validatedData['nama_acara'],
                'tanggal_acara' => $eventDate,
            ]);

            // 5. Buat Rekord Acara (Status awal: Tentative)
            $event = Event::create([
                'client_id' => $client->id,
                'nama_acara' => $validatedData['nama_acara'],
                'lokasi' => $validatedData['lokasi'],
                'tanggal_acara' => $eventDate,
                'waktu_mulai' => $startTime,
                'waktu_selesai' => $endTime,
                'status' => 'Tentative',
                'catatan_khusus' => $validatedData['catatan_khusus'] ?? '',
                'tipe_acara' => $validatedData['tipe_acara'] ?? 'Wedding Reception',
                'total_budget' => $packagePrice,
                'nilai_kontrak' => $packagePrice,
            ]);

            // 6. Buat Draft Tagihan / Invoice Resmi
            $dpNominal = $packagePrice * 0.30; // Kebijakan DP 30% standar
            $invNumber = 'INV-' . date('Ym') . '-' . str_pad((string) $event->id, 4, '0', STR_PAD_LEFT);

            $invoice = Invoice::create([
                'event_id' => $event->id,
                'invoice_number' => $invNumber,
                'total_biaya' => $packagePrice,
                'nominal_dp' => $dpNominal,
                'sisa_tagihan' => $packagePrice - $dpNominal,
                'status_bayar' => 'Unpaid',
                'batas_waktu_bayar' => now()->addDays(3),
                'qris_url' => 'https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=' . $invNumber,
            ]);

            return [
                'client' => $client,
                'event' => $event,
                'invoice' => $invoice,
            ];
        });
    }
}
