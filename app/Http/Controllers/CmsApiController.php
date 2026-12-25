<?php

namespace App\Http\Controllers;

use App\Models\UserMC;
use App\Models\AuditLog;
use App\Models\SoundboardItem;
use App\Models\CmsCashflowTransaction;
use App\Models\CmsGallery;
use App\Models\CmsPackage;
use App\Models\CmsPressKit;
use App\Models\CmsRider;
use App\Models\CmsWardrobeCatalog;
use App\Models\CmsCashflowCategory;
use App\Models\Client;
use App\Models\Event;
use App\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class CmsApiController extends Controller
{
    /**
     * Admin requests use the MC verified by session middleware.
     * Public website requests fall back to the default MC.
     */
    private function getMC(): UserMC
    {
        $mc = request()->attributes->get('mc') ?? request()->attributes->get('tenant') ?? UserMC::first();
        if (!$mc) {
            abort(404, 'MC tidak ditemukan di database.');
        }
        return $mc;
    }

    private function normalizeEventMetadata($metadata): array
    {
        // Older records may still contain a JSON string after Eloquent's array cast.
        if (is_string($metadata)) {
            $metadata = json_decode($metadata, true);
        }

        return is_array($metadata) ? $metadata : [];
    }

    // ============================================================
    // 0. AGGREGATED BOOTSTRAP API (Optimasi Round-Trip)
    // ============================================================

    private function audit(UserMC $mc, string $action, string $module, string $description, $targetId = null, ?array $oldData = null, ?array $newData = null): void
    {
        AuditLogger::record($mc->id, $mc->nama_panggung, $action, $module, $description, $targetId, $oldData, $newData);
    }

    /**
     * Sinkronisasi otomatis pemasukan & pengeluaran ECC ke Cash Flow (idempotent via source_ref)
     */
    private function syncEccCashflowForEvent(UserMC $mc, Event $event): void
    {
        $meta = $this->normalizeEventMetadata($event->metadata);
        $eventName = $event->nama_acara ?: ('Event #' . $event->id);

        // 1. Sinkronkan Expenses ECC -> Cash Flow (out)
        $expenses = is_array($meta['expenses'] ?? null) ? $meta['expenses'] : [];
        $activeExpRefs = [];
        $catMap = [
            'transport' => 'Transportasi & BBM',
            'wardrobe'  => 'Biaya Wardrobe & Dry Cleaning',
            'crew'      => 'Honor Asisten / Kru',
            'other'     => 'Lainnya',
        ];

        foreach ($expenses as $idx => $exp) {
            $expId = (string)($exp['id'] ?? ('idx_' . $idx));
            $ref = "ecc_exp_{$event->id}_{$expId}";
            $activeExpRefs[] = $ref;
            $amount = max(0, (float)($exp['amount'] ?? 0));
            if ($amount <= 0) {
                continue;
            }
            $rawCat = (string)($exp['category'] ?? 'other');
            $kategori = $catMap[$rawCat] ?? $rawCat;
            $tanggal = !empty($exp['date']) ? substr((string)$exp['date'], 0, 10) : ($event->tanggal_acara ?: date('Y-m-d'));
            $desc = '[ECC] ' . ($exp['desc'] ?? 'Pengeluaran Acara') . ' — ' . $eventName;

            $existing = CmsCashflowTransaction::where('mc_id', $mc->id)
                ->where('source_type', 'ecc_expense')
                ->where('source_ref', $ref)
                ->first();

            $payload = [
                'mc_id'       => $mc->id,
                'tipe'        => 'out',
                'kategori'    => $kategori,
                'nominal'     => $amount,
                'tanggal'     => $tanggal,
                'deskripsi'   => $desc,
                'event_id'    => $event->id,
                'source_type' => 'ecc_expense',
                'source_ref'  => $ref,
                'is_verified' => true,
            ];
            if (!empty($exp['proof']) && is_string($exp['proof'])) {
                $cleanProof = preg_replace('#^.*/storage/#', '', $exp['proof']);
                if (!str_starts_with($cleanProof, 'http')) {
                    $payload['bukti_file'] = $cleanProof;
                }
            }

            if ($existing) {
                $existing->update($payload);
            } else {
                CmsCashflowTransaction::create($payload);
            }
        }

        // Hapus transaksi cashflow ecc_expense yang sudah dihapus di ECC
        CmsCashflowTransaction::where('mc_id', $mc->id)
            ->where('event_id', $event->id)
            ->where('source_type', 'ecc_expense')
            ->when(!empty($activeExpRefs), fn($q) => $q->whereNotIn('source_ref', $activeExpRefs))
            ->when(empty($activeExpRefs), fn($q) => $q)
            ->delete();

        // 2. Sinkronkan Pemasukan ECC (payment_history atau nominal_dp) -> Cash Flow (in)
        $history = is_array($meta['payment_history'] ?? null) ? $meta['payment_history'] : [];
        if (empty($history) && !empty($meta['nominal_dp']) && (float)$meta['nominal_dp'] > 0) {
            $history = [[
                'date'   => $event->created_at ? $event->created_at->format('Y-m-d') : date('Y-m-d'),
                'amount' => (float)$meta['nominal_dp'],
                'label'  => 'Pembayaran DP / Booking',
            ]];
        }

        foreach ($history as $idx => $ph) {
            $amount = max(0, (float)($ph['amount'] ?? 0));
            if ($amount <= 0) {
                continue;
            }
            $ref = "ecc_inc_{$event->id}_{$idx}";
            $tanggal = !empty($ph['date']) ? substr((string)$ph['date'], 0, 10) : date('Y-m-d');
            $label = $ph['label'] ?? ('Pembayaran ke-' . ($idx + 1));
            $desc = "[ECC] {$label} — {$eventName}";

            $existing = CmsCashflowTransaction::where('mc_id', $mc->id)
                ->where('source_type', 'ecc_income')
                ->where('source_ref', $ref)
                ->first();

            if (!$existing) {
                // Hindari duplikasi jika sebelumnya pernah tercatat manual oleh updateEvent lama pada tanggal & nominal sama
                $legacyMatch = CmsCashflowTransaction::where('mc_id', $mc->id)
                    ->where('source_type', 'manual')
                    ->where('tipe', 'in')
                    ->where('nominal', $amount)
                    ->where('deskripsi', 'like', '%' . $eventName . '%')
                    ->first();
                if ($legacyMatch) {
                    $legacyMatch->update([
                        'event_id'    => $event->id,
                        'source_type' => 'ecc_income',
                        'source_ref'  => $ref,
                    ]);
                    continue;
                }
            }

            $payload = [
                'mc_id'       => $mc->id,
                'tipe'        => 'in',
                'kategori'    => 'Pendapatan Booking',
                'nominal'     => $amount,
                'tanggal'     => $tanggal,
                'deskripsi'   => $desc,
                'event_id'    => $event->id,
                'source_type' => 'ecc_income',
                'source_ref'  => $ref,
                'is_verified' => true,
            ];

            if ($existing) {
                $existing->update($payload);
            } else {
                CmsCashflowTransaction::create($payload);
            }
        }
    }

    private function backfillEccCashflow(UserMC $mc): int
    {
        $events = Event::whereHas('client', fn($q) => $q->where('mc_id', $mc->id))->get();
        foreach ($events as $event) {
            $this->syncEccCashflowForEvent($mc, $event);
        }
        return $events->count();
    }

    public function getBootstrap(Request $request)
    {
        if (function_exists('session_write_close') && session()->isStarted()) {
            session_write_close();
        }

        $mc = $this->getMC();

        if (\Illuminate\Support\Facades\Cache::add('mc_ecc_cashflow_backfilled_v1_' . $mc->id, true, 3600)) {
            $this->backfillEccCashflow($mc);
        }

        return response()->json([
            'success'    => true,
            'csrf_token' => csrf_token(),
            'data'       => [
                'biodata'               => $this->getBiodataData($mc),
                'gallery'               => $this->getGalleryData($mc),
                'packages'              => $this->getPackagesData($mc),
                'policies'              => $this->getPoliciesData($mc),
                'payment_settings'      => $this->getPaymentSettingsData($mc),
                'testimonials'          => $this->getTestimonialsData(),
                'presskit'              => $this->getPressKitData($mc),
                'riders'                => $this->getRidersData($mc),
                'wardrobe_catalog'      => $this->getWardrobeCatalogData($mc),
                'cashflow_categories'   => $this->getCashflowCategoriesData($mc),
                'cashflow_transactions' => $this->getCashflowTransactionsData($mc),
                'customers'             => $this->getCustomersData($mc),
                'events'                => $this->getEventsAdminData($mc),
                'event_categories'      => $this->getEventCategoriesData($mc),
                'client_categories'     => $this->getClientCategoriesData($mc),
                'wa_templates'          => $this->getWaTemplatesData($mc),
                'music_bank'            => $this->getMusicBankData($mc),
                'soundboard'            => $this->getSoundboardData($mc),
            ]
        ]);
    }

    public function getPublicBootstrap(Request $request)
    {
        if (function_exists('session_write_close') && session()->isStarted()) {
            session_write_close();
        }

        $host = $request->getHost();
        $cacheKey = 'mc_public_bootstrap_' . md5($host);

        $cachedData = \Illuminate\Support\Facades\Cache::remember($cacheKey, 3600, function () use ($host) {
            $mc = \App\Models\UserMC::where('custom_domain', $host)->first() ?? \App\Models\UserMC::first();
            if (!$mc) {
                return null;
            }

            return [
                'biodata'          => $this->getBiodataData($mc),
                'gallery'          => $this->getGalleryData($mc),
                'packages'         => $this->getPackagesData($mc),
                'policies'         => $this->getPoliciesData($mc),
                'testimonials'     => $this->getTestimonialsData(),
                'presskit'         => $this->getPressKitData($mc),
                'riders'           => $this->getRidersData($mc),
                'event_categories' => $this->getEventCategoriesData($mc),
            ];
        });

        if (!$cachedData) {
            return response()->json(['success' => false, 'message' => 'MC not found'], 404);
        }

        return response()->json([
            'success'    => true,
            'csrf_token' => csrf_token(),
            'data'       => $cachedData
        ]);
    }

    /**
     * Helper pembersih cache publik saat ada mutasi data CMS
     */
    protected function invalidatePublicCache(): void
    {
        try {
            \Illuminate\Support\Facades\Cache::flush();
        } catch (\Throwable $e) {
            // Ignore cache flush failures
        }
    }

    /**
     * Pipeline otomatis optimasi dan konversi foto ke WebP
     */
    protected function convertAndSaveImage($file, string $folder, string $prefix = 'img'): array
    {
        $destinationPath = public_path($folder);
        if (!file_exists($destinationPath)) {
            @mkdir($destinationPath, 0755, true);
        }

        $sourcePath = $file->getRealPath();
        $ext = strtolower($file->getClientOriginalExtension());
        
        // Cek dukungan GD imagewebp
        if (function_exists('imagewebp') && in_array($ext, ['jpg', 'jpeg', 'png', 'webp'])) {
            try {
                $image = match ($ext) {
                    'jpg', 'jpeg' => @imagecreatefromjpeg($sourcePath),
                    'png'         => @imagecreatefrompng($sourcePath),
                    'webp'        => @imagecreatefromwebp($sourcePath),
                    default       => null
                };

                if ($image) {
                    if ($ext === 'png') {
                        imagepalettetotruecolor($image);
                        imagealphablending($image, true);
                        imagesavealpha($image, true);
                    }

                    $webpFilename = $prefix . '_' . time() . '_' . uniqid() . '.webp';
                    $webpFullPath = $destinationPath . '/' . $webpFilename;

                    if (@imagewebp($image, $webpFullPath, 82)) {
                        @imagedestroy($image);
                        return [
                            'filename'  => $webpFilename,
                            'file_path' => $folder . '/' . $webpFilename,
                            'url'       => '/' . $folder . '/' . $webpFilename,
                        ];
                    }
                    @imagedestroy($image);
                }
            } catch (\Throwable $e) {
                // Abaikan dan lanjutkan fallback
            }
        }

        // Fallback simpan format asli
        $originalFilename = $prefix . '_' . time() . '_' . uniqid() . '.' . $ext;
        $file->move($destinationPath, $originalFilename);
        return [
            'filename'  => $originalFilename,
            'file_path' => $folder . '/' . $originalFilename,
            'url'       => '/' . $folder . '/' . $originalFilename,
        ];
    }

    // ============================================================
    // 1. BIODATA MC
    // ============================================================

    public function getBiodataData(UserMC $mc): array
    {
        return [
            'name'                => $mc->nama_panggung,
            'bio'                 => $mc->bio,
            'photo'               => $mc->foto_profil,
            'spec'                => $mc->spesialisasi,
            'statEvents'          => $mc->stat_events ?? '500+ Events',
            'statYears'           => $mc->stat_years ?? '8+ Tahun',
            'showreel_youtube_id' => $mc->showreel_youtube_id,
            'showreel_url'        => $mc->showreel_url,
            'ig'                  => $mc->instagram_handle,
            'tiktok'              => $mc->tiktok_handle,
            'fb'                  => $mc->facebook_handle,
            'email'               => $mc->email,
            'no_telp'             => $mc->no_telp,
            'calendarConfig'      => is_string($mc->calendar_config) ? json_decode($mc->calendar_config, true) : $mc->calendar_config,
            'webConfig'           => is_string($mc->payment_config) ? json_decode($mc->payment_config, true) : $mc->payment_config,
        ];
    }

    public function getBiodata()
    {
        $mc = $this->getMC();
        return response()->json([
            'success' => true,
            'data'    => $this->getBiodataData($mc)
        ]);
    }

    public function updateBiodata(Request $request)
    {
        $mc = $this->getMC();

        // Handle foto profil upload (file)
        $photoPath = $mc->foto_profil;
        if ($request->hasFile('photo_file')) {
            $file = $request->file('photo_file');
            $filename = 'profile_' . time() . '.' . $file->getClientOriginalExtension();
            
            $relDir = 'uploads/' . $mc->uploadPrefix('profile');
            $destinationPath = public_path($relDir);
            if (!file_exists($destinationPath)) {
                mkdir($destinationPath, 0755, true);
            }
            $file->move($destinationPath, $filename);
            
            // Delete old file if it's a local storage path and different
            if ($mc->foto_profil && \Illuminate\Support\Str::startsWith($mc->foto_profil, '/uploads/')) {
                $oldPath = public_path(ltrim($mc->foto_profil, '/'));
                if (file_exists($oldPath) && realpath($oldPath) !== realpath($destinationPath . '/' . $filename)) {
                    @unlink($oldPath);
                }
            }
            $photoPath = '/uploads/profile/' . $filename;
        } elseif ($request->filled('photo')) {
            $photoData = $request->input('photo');
            if (strpos($photoData, 'data:image/') === 0) {
                $start = strlen('data:image/');
                $end = strpos($photoData, ';', $start);
                if ($end !== false) {
                    $type = strtolower(substr($photoData, $start, $end - $start));
                    $base64Start = strpos($photoData, ',', $end);
                    
                    if ($base64Start !== false) {
                        $base64Data = substr($photoData, $base64Start + 1);
                        $decodedData = base64_decode($base64Data);
                        
                        if ($decodedData !== false) {
                            $ext = in_array($type, ['jpg', 'jpeg', 'png', 'gif', 'webp']) ? $type : 'jpg';
                            if ($ext === 'jpeg') $ext = 'jpg';
                            $filename = 'profile_' . time() . '.' . $ext;
                            $relDir = 'uploads/' . $mc->uploadPrefix('profile');
                            $destinationPath = public_path($relDir);
                            if (!file_exists($destinationPath)) {
                                mkdir($destinationPath, 0755, true);
                            }
                            file_put_contents($destinationPath . '/' . $filename, $decodedData);
                            
                            if ($mc->foto_profil && \Illuminate\Support\Str::startsWith($mc->foto_profil, '/uploads/')) {
                                $oldPath = public_path(ltrim($mc->foto_profil, '/'));
                                if (file_exists($oldPath) && realpath($oldPath) !== realpath($destinationPath . '/' . $filename)) {
                                    @unlink($oldPath);
                                }
                            }
                            $photoPath = '/uploads/profile/' . $filename;
                        }
                    }
                }
            } elseif (filter_var($photoData, FILTER_VALIDATE_URL) && strlen($photoData) <= 255) {
                $photoPath = $photoData;
            } elseif (\Illuminate\Support\Str::startsWith($photoData, '/uploads/') && strlen($photoData) <= 255) {
                $photoPath = $photoData;
            }
        }

        $mc->update([
            'nama_panggung'      => $request->input('name', $mc->nama_panggung),
            'bio'                => $request->input('bio', $mc->bio),
            'spesialisasi'       => $request->input('spec', $mc->spesialisasi),
            'foto_profil'        => $photoPath,
            'stat_events'        => $request->input('statEvents', $mc->stat_events),
            'stat_years'         => $request->input('statYears', $mc->stat_years),
            'showreel_youtube_id'=> $request->input('showreel_youtube_id', $mc->showreel_youtube_id),
            'showreel_url'       => $request->input('showreel_url', $mc->showreel_url),
            'instagram_handle'   => $request->input('ig', $mc->instagram_handle),
            'tiktok_handle'      => $request->input('tiktok', $mc->tiktok_handle),
            'facebook_handle'    => $request->input('fb', $mc->facebook_handle),
            'no_telp'            => $request->input('no_telp', $mc->no_telp),
            'calendar_config'    => $request->input('calendarConfig') ? json_encode($request->input('calendarConfig')) : $mc->calendar_config,
            'payment_config'     => $request->input('webConfig') ? json_encode($request->input('webConfig')) : $mc->payment_config,
        ]);

        $this->invalidatePublicCache();

        return response()->json([
            'success' => true,
            'message' => 'Biodata berhasil disimpan ke database!',
            'data'    => ['photo' => $mc->fresh()->foto_profil]
        ]);
    }

    // ============================================================
    // 2. GALLERY
    // ============================================================

    public function getGalleryData(UserMC $mc)
    {
        $items = CmsGallery::where('mc_id', $mc->id)->orderBy('urutan')->get();
        return $items->map(fn($g) => [
            'id'      => 'g_' . $g->id,
            'db_id'   => $g->id,
            'url'     => $g->url,
            'caption' => $g->caption,
        ])->values();
    }

    public function getGallery()
    {
        $mc = $this->getMC();
        return response()->json([
            'success' => true,
            'data'    => $this->getGalleryData($mc)
        ]);
    }

    public function uploadGallery(Request $request)
    {
        $mc = $this->getMC();
        $request->validate(['files' => 'required|array', 'files.*' => 'file|image|max:10240']);

        $maxOrder = CmsGallery::where('mc_id', $mc->id)->max('urutan') ?? 0;
        $uploaded = [];

        foreach ($request->file('files') as $i => $file) {
            $saved = $this->convertAndSaveImage($file, 'uploads/gallery', 'gallery_' . $i);

            $gallery = CmsGallery::create([
                'mc_id'     => $mc->id,
                'file_path' => $saved['file_path'],
                'url'       => $saved['url'],
                'caption'   => pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME),
                'urutan'    => $maxOrder + $i + 1,
            ]);
            $uploaded[] = ['id' => 'g_' . $gallery->id, 'db_id' => $gallery->id, 'url' => $saved['url'], 'caption' => $gallery->caption];
        }

        $this->invalidatePublicCache();

        return response()->json(['success' => true, 'message' => count($uploaded) . ' foto berhasil diunggah!', 'data' => $uploaded]);
    }

    public function saveGallery(Request $request)
    {
        $mc = $this->getMC();
        $gallery = $request->input('gallery', []);

        CmsGallery::where('mc_id', $mc->id)->delete();

        foreach ($gallery as $idx => $g) {
            $url = $g['url'];
            if ($url && preg_match('/^data:image\/(\w+);base64,/', $url, $type)) {
                $photoData = substr($url, strpos($url, ',') + 1);
                $ext = strtolower($type[1]);
                if (in_array($ext, ['jpg', 'jpeg', 'png', 'gif', 'webp'])) {
                    $photoData = base64_decode($photoData);
                    if ($photoData !== false) {
                        $filename = 'gallery_' . time() . '_' . $idx . '.' . $ext;
                        $relDir = 'uploads/' . $mc->uploadPrefix('gallery');
                        $destinationPath = public_path($relDir);
                        if (!file_exists($destinationPath)) {
                            mkdir($destinationPath, 0755, true);
                        }
                        file_put_contents($destinationPath . '/' . $filename, $photoData);
                        $url = '/' . $relDir . '/' . $filename;
                    }
                }
            }

            CmsGallery::create([
                'mc_id'     => $mc->id,
                'file_path' => '', 
                'url'       => $url,
                'caption'   => $g['caption'],
                'urutan'    => $idx + 1,
            ]);
        }

        $this->invalidatePublicCache();
        return response()->json(['success' => true, 'message' => 'Galeri disimpan ke database!']);
    }

    public function updateGalleryCaption(Request $request, $id)
    {
        $item = CmsGallery::where('mc_id', $this->getMC()->id)->findOrFail($id);
        $item->update(['caption' => $request->input('caption', '')]);
        $this->invalidatePublicCache();
        return response()->json(['success' => true]);
    }

    public function deleteGallery($id)
    {
        $item = CmsGallery::where('mc_id', $this->getMC()->id)->findOrFail($id);
        $item->delete(); // booted() handles file deletion
        $this->invalidatePublicCache();
        return response()->json(['success' => true, 'message' => 'Foto dihapus.']);
    }

    // ============================================================
    // 3. PACKAGES (Paket Harga)
    // ============================================================

    public function getPackagesData(UserMC $mc)
    {
        $pkgs = CmsPackage::where('mc_id', $mc->id)->orderBy('urutan')->get();
        return $pkgs->map(fn($p) => [
            'id'       => $p->id,
            'name'     => $p->name,
            'category' => $p->category,
            'price'    => $p->price,
            'duration' => $p->duration,
            'features' => $p->features ?? [],
            'badge'    => $p->badge,
        ])->values();
    }

    public function getPackages()
    {
        $mc = $this->getMC();
        return response()->json(['success' => true, 'data' => $this->getPackagesData($mc)]);
    }

    public function savePackages(Request $request)
    {
        $mc = $this->getMC();
        $packages = $request->input('packages', []);

        CmsPackage::where('mc_id', $mc->id)->delete();
        foreach ($packages as $i => $pkg) {
            CmsPackage::create([
                'mc_id'    => $mc->id,
                'name'     => $pkg['name'] ?? 'Paket ' . ($i + 1),
                'category' => $pkg['category'] ?? 'Standard',
                'price'    => max(0, abs((float)($pkg['price'] ?? 0))),
                'duration' => $pkg['duration'] ?? 'Max. 4 Jam',
                'features' => $pkg['features'] ?? [],
                'badge'    => $pkg['badge'] ?? null,
                'urutan'   => $i,
            ]);
        }
        $this->invalidatePublicCache();
        $this->audit($mc, 'UPDATE', 'CMS', 'Menyimpan daftar paket layanan (' . count($packages) . ' paket)');
        return response()->json(['success' => true, 'message' => 'Paket harga disimpan ke database!']);
    }

    // ============================================================
    // 4. POLICIES (Terms, Refund, FAQ, Riders text)
    // ============================================================

    public function getPoliciesData(UserMC $mc): array
    {
        $articles = \App\Models\CmsArticle::where('mc_id', $mc->id)->get()->keyBy('kategori');
        $faqArticle = $articles->get('FAQ');
        $faqs = [];
        if ($faqArticle) {
            preg_match_all('/Q: (.+?)\nA: (.+?)(?=\n\nQ:|$)/s', $faqArticle->konten, $matches);
            for ($i = 0; $i < count($matches[1]); $i++) {
                $faqs[] = ['q' => trim($matches[1][$i]), 'a' => trim($matches[2][$i])];
            }
        }
        return [
            'terms'  => $articles->get('Terms')?->konten ?? '',
            'refund' => $articles->get('Refund')?->konten ?? '',
            'riders' => $articles->get('Riders')?->konten ?? '',
            'faqs'   => $faqs,
        ];
    }

    public function getPolicies()
    {
        $mc = $this->getMC();
        return response()->json(['success' => true, 'data' => $this->getPoliciesData($mc)]);
    }

    public function savePolicies(Request $request)
    {
        $mc = $this->getMC();
        $map = ['Terms' => 'terms', 'Refund' => 'refund', 'Riders' => 'riders'];

        foreach ($map as $kat => $field) {
            $content = $request->input($field, '');
            \App\Models\CmsArticle::updateOrCreate(
                ['mc_id' => $mc->id, 'kategori' => $kat],
                ['judul' => $kat, 'slug' => Str::slug($kat), 'konten' => $content, 'is_published' => 1]
            );
        }
        // Save FAQs
        $faqs = $request->input('faqs', []);
        $faqContent = collect($faqs)->map(fn($f) => "Q: {$f['q']}\nA: {$f['a']}")->implode("\n\n");
        \App\Models\CmsArticle::updateOrCreate(
            ['mc_id' => $mc->id, 'kategori' => 'FAQ'],
            ['judul' => 'FAQ', 'slug' => 'faq', 'konten' => $faqContent, 'is_published' => 1]
        );
        $this->invalidatePublicCache();
        return response()->json(['success' => true, 'message' => 'Kebijakan & FAQ disimpan ke database!']);
    }

    // ============================================================
    // Payment Settings (Config in UsersMC)
    // ============================================================
    public function getPaymentSettingsData(UserMC $mc)
    {
        $config = is_string($mc->payment_config) ? json_decode($mc->payment_config, true) : $mc->payment_config;
        return $config ?: null;
    }

    public function getPaymentSettings()
    {
        $mc = $this->getMC();
        return response()->json([
            'success' => true,
            'data'    => $this->getPaymentSettingsData($mc)
        ]);
    }

    public function savePaymentSettings(Request $request)
    {
        $mc = $this->getMC();
        $payload = $request->all();
        if (isset($payload['accounts']) && is_array($payload['accounts'])) {
            foreach ($payload['accounts'] as &$acc) {
                if (isset($acc['number'])) {
                    $acc['number'] = preg_replace('/[^0-9]/', '', (string)$acc['number']);
                }
            }
            unset($acc);
        }
        // Handle QRIS image upload if base64 provided
        if (isset($payload['qrisUrl']) && is_string($payload['qrisUrl']) && \Illuminate\Support\Str::startsWith($payload['qrisUrl'], 'data:image/')) {
            $dataUrl = $payload['qrisUrl'];
            $semicolonPos = strpos($dataUrl, ';');
            if ($semicolonPos !== false) {
                $type = substr($dataUrl, 11, $semicolonPos - 11);
                $base64Start = strpos($dataUrl, ',');
                if ($base64Start !== false) {
                    $base64Data = substr($dataUrl, $base64Start + 1);
                    $decoded = base64_decode($base64Data);
                    if ($decoded !== false) {
                        $ext = in_array($type, ['jpg', 'jpeg', 'png', 'webp']) ? $type : 'png';
                        if ($ext === 'jpeg') $ext = 'jpg';
                        $filename = 'qris_' . $mc->id . '_' . time() . '.' . $ext;
                        $relDir = 'uploads/' . $mc->uploadPrefix('qris');
                        $destinationPath = public_path($relDir);
                        if (!file_exists($destinationPath)) {
                            @mkdir($destinationPath, 0755, true);
                        }
                        file_put_contents($destinationPath . '/' . $filename, $decoded);
                        $payload['qrisUrl'] = '/' . $relDir . '/' . $filename;
                    }
                }
            }
        }

        // Handle Logo uploads (Web Logo, PC Installer Logo, HP Installer Logo)
        $logoFields = [
            'logoUrl'   => 'logo_web',
            'logoPcUrl' => 'logo_pc',
            'logoHpUrl' => 'logo_hp'
        ];
        foreach ($logoFields as $field => $prefix) {
            if (isset($payload[$field]) && is_string($payload[$field]) && \Illuminate\Support\Str::startsWith($payload[$field], 'data:image/')) {
                $dataUrl = $payload[$field];
                $semicolonPos = strpos($dataUrl, ';');
                if ($semicolonPos !== false) {
                    $type = substr($dataUrl, 11, $semicolonPos - 11);
                    $base64Start = strpos($dataUrl, ',');
                    if ($base64Start !== false) {
                        $base64Data = substr($dataUrl, $base64Start + 1);
                        $decoded = base64_decode($base64Data);
                        if ($decoded !== false) {
                            $ext = in_array($type, ['jpg', 'jpeg', 'png', 'webp', 'svg+xml']) ? $type : 'png';
                            if ($ext === 'jpeg') $ext = 'jpg';
                            if ($ext === 'svg+xml') $ext = 'svg';

                            // Sanitize SVG content to prevent Stored XSS
                            if ($ext === 'svg') {
                                $cleanSvg = preg_replace('/<script\b[^>]*>(.*?)<\/script>/is', '', $decoded);
                                $cleanSvg = preg_replace('/(\s+on\w+\s*=\s*(["\']).*?\2|\s+on\w+\s*=\s*[^>\s]+)/is', '', $cleanSvg);
                                $cleanSvg = preg_replace('/href\s*=\s*(["\'])\s*javascript:[^"\']*\1/is', '', $cleanSvg);
                                $cleanSvg = preg_replace('/<foreignObject\b[^>]*>(.*?)<\/foreignObject>/is', '', $cleanSvg);
                                if (!str_contains($cleanSvg, '<svg')) {
                                    continue;
                                }
                                $decoded = $cleanSvg;
                            }

                            $filename = $prefix . '_' . $mc->id . '_' . time() . '.' . $ext;
                            $relDir = 'uploads/' . $mc->uploadPrefix('logos');
                            $destPath = public_path($relDir);
                            if (!file_exists($destPath)) {
                                @mkdir($destPath, 0755, true);
                            }
                            file_put_contents($destPath . '/' . $filename, $decoded);
                            $payload[$field] = '/' . $relDir . '/' . $filename;
                        }
                    }
                }
            }
        }

        // Update manifest.json if mobile/pc installer logo changed
        $manifestPath = public_path('manifest.json');
        if (file_exists($manifestPath) && (!empty($payload['logoHpUrl']) || !empty($payload['logoPcUrl']))) {
            $manifest = json_decode(file_get_contents($manifestPath), true);
            if (is_array($manifest)) {
                $newIcons = [];
                if (!empty($payload['logoHpUrl'])) {
                    $newIcons[] = [
                        'src'     => $payload['logoHpUrl'],
                        'sizes'   => '192x192 512x512',
                        'type'    => 'image/png',
                        'purpose' => 'any maskable'
                    ];
                }
                if (!empty($payload['logoPcUrl'])) {
                    $newIcons[] = [
                        'src'     => $payload['logoPcUrl'],
                        'sizes'   => '192x192 512x512',
                        'type'    => 'image/png',
                        'purpose' => 'any'
                    ];
                }
                if (count($newIcons) > 0) {
                    $manifest['icons'] = $newIcons;
                    @file_put_contents($manifestPath, json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
                }
            }
        }

        $mc->payment_config = json_encode($payload);
        $mc->save();
        $this->invalidatePublicCache();

        return response()->json([
            'success' => true,
            'qrisUrl' => $payload['qrisUrl'] ?? ''
        ]);
    }

    // ============================================================
    // 4.5. TESTIMONIALS
    // ============================================================

    public function getTestimonialsData()
    {
        $items = \App\Models\CmsTestimonial::orderBy('urutan')->get();
        return $items->map(fn($t) => [
            'id' => $t->id,
            'rating' => $t->rating,
            'text' => $t->text,
            'author' => $t->author_name,
            'role' => $t->author_role,
        ])->values();
    }

    public function getTestimonials()
    {
        return response()->json(['success' => true, 'data' => $this->getTestimonialsData()]);
    }

    public function saveTestimonials(Request $request)
    {
        $testimonials = $request->input('testimonials', []);
        
        \App\Models\CmsTestimonial::truncate();
        
        foreach ($testimonials as $i => $testi) {
            \App\Models\CmsTestimonial::create([
                'rating' => $testi['rating'] ?? 5,
                'text' => $testi['text'],
                'author_name' => $testi['author'],
                'author_role' => $testi['role'],
                'urutan' => $i,
            ]);
        }
        
        return response()->json(['success' => true, 'message' => 'Testimoni disimpan ke database!']);
    }

    // ============================================================
    // 5. PRESS KIT
    // ============================================================

    public function getPressKitData(UserMC $mc)
    {
        $pk = CmsPressKit::where('mc_id', $mc->id)->first();
        if (!$pk) {
            return null;
        }
        return [
            'stageName'   => $pk->stage_name,
            'spesialisasi'=> $pk->spesialisasi,
            'tagline'     => $pk->tagline,
            'bio'         => $pk->bio,
            'pic'         => $pk->pic_name,
            'wa'          => $pk->wa,
            'email'       => $pk->email,
            'sosmed'      => $pk->sosmed,
            'domisili'    => $pk->domisili,
            'scope1'      => $pk->scope_corporate,
            'scope2'      => $pk->scope_wedding,
            'scope3'      => $pk->scope_entertainment,
            'scope4'      => $pk->scope_nilai_tambah,
            'footerNote'  => $pk->footer_note,
            'ridersFooter'=> $pk->riders_footer_note,
        ];
    }

    public function getPressKit()
    {
        $mc = $this->getMC();
        return response()->json(['success' => true, 'data' => $this->getPressKitData($mc)]);
    }

    public function savePressKit(Request $request)
    {
        $mc = $this->getMC();
        CmsPressKit::updateOrCreate(
            ['mc_id' => $mc->id],
            [
                'stage_name'          => $request->input('stageName', ''),
                'spesialisasi'        => $request->input('spesialisasi', ''),
                'tagline'             => $request->input('tagline', ''),
                'bio'                 => $request->input('bio', ''),
                'pic_name'            => $request->input('pic', ''),
                'wa'                  => $request->input('wa', ''),
                'email'               => $request->input('email', ''),
                'sosmed'              => $request->input('sosmed', ''),
                'domisili'            => $request->input('domisili', ''),
                'scope_corporate'     => $request->input('scope1', ''),
                'scope_wedding'       => $request->input('scope2', ''),
                'scope_entertainment' => $request->input('scope3', ''),
                'scope_nilai_tambah'  => $request->input('scope4', ''),
                'footer_note'         => $request->input('footerNote', ''),
                'riders_footer_note'  => $request->input('ridersFooter', ''),
            ]
        );
        $this->invalidatePublicCache();
        return response()->json(['success' => true, 'message' => 'Press Kit disimpan ke database!']);
    }

    // ============================================================
    // 6. RIDERS (Event Riders)
    // ============================================================

    public function getRidersData(UserMC $mc)
    {
        $riders = CmsRider::where('mc_id', $mc->id)->orderBy('urutan')->get();
        return $riders->map(fn($r) => [
            'id'    => 'rv_' . $r->id,
            'db_id' => $r->id,
            'title' => $r->title,
            'notes' => $r->notes,
        ])->values();
    }

    public function getRiders()
    {
        $mc = $this->getMC();
        return response()->json(['success' => true, 'data' => $this->getRidersData($mc)]);
    }

    public function saveRider(Request $request)
    {
        $mc = $this->getMC();
        $dbId = $request->input('db_id');
        $data = [
            'mc_id'      => $mc->id,
            'rider_key'  => $request->input('rider_key', ''),
            'title'      => $request->input('title', ''),
            'notes'      => $request->input('notes', ''),
        ];

        if ($dbId) {
            $rider = CmsRider::where('mc_id', $mc->id)->find($dbId);
            if ($rider) {
                $rider->update($data);
            } else {
                $maxOrder = CmsRider::where('mc_id', $mc->id)->max('urutan') ?? 0;
                $data['urutan'] = $maxOrder + 1;
                $rider = CmsRider::create($data);
            }
        } else {
            $maxOrder = CmsRider::where('mc_id', $mc->id)->max('urutan') ?? 0;
            $data['urutan'] = $maxOrder + 1;
            $rider = CmsRider::create($data);
        }

        $this->invalidatePublicCache();

        return response()->json(['success' => true, 'message' => 'Rider disimpan!', 'data' => [
            'id'    => 'rv_' . $rider->id,
            'db_id' => $rider->id,
            'title' => $rider->title,
            'notes' => $rider->notes,
        ]]);
    }

    public function deleteRider($id)
    {
        $mc = $this->getMC();
        $rider = CmsRider::where('mc_id', $mc->id)->find($id);
        if ($rider) {
            $rider->delete();
        }
        $this->invalidatePublicCache();
        return response()->json(['success' => true, 'message' => 'Rider dihapus.']);
    }

    // ============================================================
    // 7. WARDROBE CATALOG
    // ============================================================

    public function getWardrobeCatalogData(UserMC $mc)
    {
        $items = CmsWardrobeCatalog::where('mc_id', $mc->id)->get();
        
        // AUTO-SEED DUMMY DATA JIKA KOSONG (SESUAI PERMINTAAN USER)
        if($items->count() === 0) {
            $dummyData = [
                ['mc_id' => $mc->id, 'nama' => 'Classic Black Tuxedo', 'deskripsi' => 'Jas formal hitam dengan kerah satin elegan.', 'warna' => '#000000', 'kategori' => 'Formal', 'is_active' => true, 'foto_url' => 'https://images.unsplash.com/photo-1594938291221-94f18cbb5660?q=80&w=200&auto=format&fit=crop'],
                ['mc_id' => $mc->id, 'nama' => 'Midnight Blue Suit', 'deskripsi' => 'Setelan jas warna biru dongker, cocok untuk acara malam.', 'warna' => '#191970', 'kategori' => 'Formal', 'is_active' => true, 'foto_url' => 'https://images.unsplash.com/photo-1594938328870-9623159c8c99?q=80&w=200&auto=format&fit=crop'],
                ['mc_id' => $mc->id, 'nama' => 'Maroon Velvet Blazer', 'deskripsi' => 'Blazer bahan velvet maroon untuk gaya semi-formal dan eksentrik.', 'warna' => '#800000', 'kategori' => 'Semi-Formal', 'is_active' => true, 'foto_url' => 'https://images.unsplash.com/photo-1593032465175-481ac7f401a0?q=80&w=200&auto=format&fit=crop'],
                ['mc_id' => $mc->id, 'nama' => 'White Floral Batik', 'deskripsi' => 'Kemeja batik motif floral putih, untuk acara resepsi siang.', 'warna' => '#FFFFFF', 'kategori' => 'Batik/Tradisional', 'is_active' => false, 'foto_url' => 'https://images.unsplash.com/photo-1620012253295-c15bc3e658e3?q=80&w=200&auto=format&fit=crop']
            ];
            foreach($dummyData as $d) {
                CmsWardrobeCatalog::create($d);
            }
            $items = CmsWardrobeCatalog::where('mc_id', $mc->id)->get();
        }
        
        return $items->map(fn($w) => [
            'id'       => 'w_' . $w->id,
            'db_id'    => $w->id,
            'imgUrl'   => $w->foto_url,
            'desc'     => $w->deskripsi,
            'colorHex' => $w->warna,
            'name'     => $w->nama,
            'colorName'=> $w->kategori,
            'status'   => $w->is_active ? 'Siap Pakai' : 'Sedang Dicuci/Diperbaiki'
        ])->values();
    }

    public function getWardrobeCatalog()
    {
        $mc = $this->getMC();
        return response()->json(['success' => true, 'data' => $this->getWardrobeCatalogData($mc)]);
    }

    public function saveWardrobeCatalogItem(Request $request)
    {
        $mc = $this->getMC();
        $wardrobe = $request->input('wardrobe', []);

        CmsWardrobeCatalog::where('mc_id', $mc->id)->delete();

        foreach ($wardrobe as $idx => $w) {
            $url = $w['imgUrl'] ?? '';
            if ($url && preg_match('/^data:image\/(\w+);base64,/', $url, $type)) {
                $photoData = substr($url, strpos($url, ',') + 1);
                $ext = strtolower($type[1]);
                if (in_array($ext, ['jpg', 'jpeg', 'png', 'gif', 'webp'])) {
                    $photoData = base64_decode($photoData);
                    if ($photoData !== false) {
                        $filename = 'wardrobe_' . time() . '_' . $idx . '.' . $ext;
                        $relDir = 'uploads/' . $mc->uploadPrefix('wardrobe');
                        $destinationPath = public_path($relDir);
                        if (!file_exists($destinationPath)) {
                            mkdir($destinationPath, 0755, true);
                        }
                        file_put_contents($destinationPath . '/' . $filename, $photoData);
                        $url = '/' . $relDir . '/' . $filename;
                    }
                }
            }

            CmsWardrobeCatalog::create([
                'mc_id'     => $mc->id,
                'nama'      => $w['name'] ?? ($w['colorName'] ?? ''),
                'deskripsi' => $w['desc'] ?? '',
                'warna'     => $w['colorHex'] ?? '#1A365D',
                'file_path' => '',
                'foto_url'  => $url,
                'kategori'  => $w['colorName'] ?? 'Formal',
                'is_active' => ($w['status'] ?? 'Siap Pakai') === 'Siap Pakai'
            ]);
        }

        $this->audit($mc, 'UPDATE', 'Wardrobe', 'Memperbarui katalog wardrobe (' . count($wardrobe) . ' item)');
        return response()->json(['success' => true, 'message' => 'Wardrobe disimpan ke database!']);
    }

    public function deleteWardrobeCatalogItem($id)
    {
        $mc = $this->getMC();
        $w = CmsWardrobeCatalog::where('mc_id', $mc->id)->findOrFail($id);
        $this->audit($mc, 'DELETE', 'Wardrobe', "Menghapus item wardrobe: {$w->nama}", $w->id);
        $w->delete();
        return response()->json(['success' => true, 'message' => 'Item wardrobe dihapus.']);
    }

    // ============================================================
    // 8. CASHFLOW CATEGORIES
    // ============================================================

    public function getCashflowCategoriesData(UserMC $mc)
    {
        $items = CmsCashflowCategory::where('mc_id', $mc->id)->get();
        return $items->map(fn($c) => [
            'id'    => 'cc_' . $c->id,
            'db_id' => $c->id,
            'nama'  => $c->nama,
            'tipe'  => $c->tipe,
            'warna' => $c->warna,
        ])->values();
    }

    public function getCashflowCategories()
    {
        $mc = $this->getMC();
        return response()->json(['success' => true, 'data' => $this->getCashflowCategoriesData($mc)]);
    }

    public function saveCashflowCategories(Request $request)
    {
        $mc = $this->getMC();
        $categories = $request->input('categories', []);

        CmsCashflowCategory::where('mc_id', $mc->id)->delete();
        foreach ($categories as $cat) {
            $nama = trim($cat['nama'] ?? '');
            if ($nama === '') continue;
            $rawTipe = strtolower(trim($cat['tipe'] ?? ''));
            $tipe = in_array($rawTipe, ['in', 'income', 'pemasukan']) ? 'in' : 'out';
            CmsCashflowCategory::create([
                'mc_id' => $mc->id,
                'nama'  => $nama,
                'tipe'  => $tipe,
                'warna' => $cat['warna'] ?? ($tipe === 'in' ? '#10B981' : '#EF4444'),
            ]);
        }
        $this->invalidatePublicCache();
        return response()->json(['success' => true, 'message' => 'Kategori cashflow disimpan ke database!']);
    }

    // ============================================================
    // 9. CUSTOMERS (Data Pelanggan / Clients)
    // ============================================================

    public function getCustomersData(UserMC $mc)
    {
        $categoriesRaw = $mc->event_categories ? (is_string($mc->event_categories) ? json_decode($mc->event_categories, true) : $mc->event_categories) : [
            'Wedding', 'Corporate', 'Sweet 17', 'Gala Dinner'
        ];

        // Normalisasi untuk backward compatibility dan pencarian
        $categoriesNames = array_map(function($c) {
            return is_array($c) ? $c['name'] : $c;
        }, $categoriesRaw);

        $categoriesMap = [];
        foreach($categoriesRaw as $c) {
            if (is_array($c)) {
                $categoriesMap[$c['name']] = $c['icon'];
            } else {
                // Default icon jika masih berupa string lama
                $icon = '✨';
                if ($c === 'Wedding') $icon = '💍';
                if ($c === 'Corporate') $icon = '🏢';
                if ($c === 'Private Gala') $icon = '🎉';
                $categoriesMap[$c] = $icon;
            }
        }

        $clients = Client::with('events')->where('mc_id', $mc->id)->orderBy('created_at', 'desc')->get();
        return $clients->map(function($c) use ($categoriesNames, $categoriesMap) {
            $cat = $c->kategori;
            // Jika kategori masih default 'Wedding', kita timpa dengan tipe_acara dari relasi Event (jika ada)
            if (empty($cat) || $cat === 'Wedding') {
                $eventCat = $c->events->first()?->tipe_acara;
                // Hanya timpa jika $eventCat adalah kategori yang valid (mencegah nama paket masuk)
                if ($eventCat && in_array($eventCat, $categoriesNames)) {
                    $cat = $eventCat;
                }
            }
            
            $catIcon = $categoriesMap[$cat ?? 'Wedding'] ?? '✨';

            return [
                'id'              => $c->id,
                'name'            => $c->nama_pic,
                'org'             => $c->instansi_atau_organisasi ?? '',
                'initials'        => $this->getInitials($c->nama_pic),
                'initialsBg'      => 'linear-gradient(135deg,#D4AF37,#F59E0B)',
                'initialsColor'   => '#000000',
                'category'        => $cat ?? 'Wedding',
                'categoryIcon'    => $catIcon,
                'wa'              => $c->no_wa,
                'email'           => $c->email ?? '',
                'event'           => $c->nama_acara ?? '',
                'startTime'       => $c->events->first()?->waktu_mulai ? substr($c->events->first()->waktu_mulai, 0, 5) : '18:00',
                'endTime'         => $c->events->first()?->waktu_selesai ? substr($c->events->first()->waktu_selesai, 0, 5) : '22:00',
                'date'            => $c->tanggal_acara ? $c->tanggal_acara->format('Y-m-d') : '',
                'formattedDate'   => $c->tanggal_acara ? $c->tanggal_acara->format('j M Y') : '',
                'price'           => (float) ($c->nilai_kontrak ?? 0),
                'paymentStatus'   => $c->status_pembayaran ?? 'Belum Bayar',
                'isVip'           => (bool) $c->is_vip,
                'client_category' => $c->client_category ?? '',
                'calendarStatus'  => $c->calendar_status ?? 'Review',
                'notes'           => $c->catatan_khusus ?? '',
                'created_at'      => $c->created_at ? $c->created_at->toISOString() : null,
                'updated_at'      => $c->updated_at ? $c->updated_at->toISOString() : null,
            ];
        })->values();
    }

    public function getCustomers()
    {
        $mc = $this->getMC();
        return response()->json(['success' => true, 'data' => $this->getCustomersData($mc)]);
    }

    public function saveCustomer(Request $request)
    {
        $mc = $this->getMC();
        $id = $request->input('id');

        // Ensure calendar_status is never null — MySQL enum NOT NULL constraint
        $calendarStatus = $request->input('calendarStatus') ?: 'Review';
        $allowedStatuses = ['Review', 'Tentative', 'Terkunci', 'Selesai'];
        if (!in_array($calendarStatus, $allowedStatuses)) {
            $calendarStatus = 'Review';
        }

        // Preserve or calculate status_pembayaran dynamically from invoice if it exists
        $paymentStatus = 'Belum Bayar';
        $event = $id ? Event::where('client_id', $id)->first() : null;
        if ($event && $event->metadata) {
            $metadata = $this->normalizeEventMetadata($event->metadata);
            if (isset($metadata['nominal_dp'])) {
                $dp = (int)$metadata['nominal_dp'];
                $totalForSync = $request->input('price') !== null ? (int)$request->input('price') : (int)$event->nilai_kontrak;
                if ($dp >= $totalForSync && $totalForSync > 0) {
                    $paymentStatus = 'Lunas 100%';
                    if ($calendarStatus === 'Review' || $calendarStatus === 'Tentative') {
                        $calendarStatus = 'Terkunci';
                    }
                } elseif ($dp > 0) {
                    $paymentStatus = 'DP Dibayar';
                    if ($calendarStatus === 'Review' || $calendarStatus === 'Tentative') {
                        $calendarStatus = 'Terkunci';
                    }
                }
            }
        } else {
            // Fallback to manual if no invoice logic
            if ($request->filled('paymentStatus')) {
                $paymentStatus = $request->input('paymentStatus');
            } elseif ($calendarStatus === 'Selesai') {
                $paymentStatus = 'Lunas 100%';
            } elseif ($calendarStatus === 'Tentative') {
                $paymentStatus = 'Belum Bayar';
            }
        }

        $data = [
            'mc_id'                    => $mc->id,
            'nama_pic'                 => $request->input('name', $request->input('nama_pic', '')) ?: '',
            'no_wa'                    => $request->input('wa', $request->input('no_wa', '')) ?: '',
            'email'                    => $request->input('email', '') ?: '',
            'tipe_klien'               => $request->input('tipe', 'Personal') ?: 'Personal',
            'instansi_atau_organisasi' => $request->input('org', $request->input('instansi', '')) ?: '',
            'kategori'                 => $request->input('category', 'Wedding') ?: 'Wedding',
            'client_category'          => $request->input('client_category', '') ?: '',
            'nilai_kontrak'            => $request->input('price') !== null ? $request->input('price') : 0,
            'status_pembayaran'        => $paymentStatus,
            'nama_acara'               => $request->input('event', '') ?: '',
            'tanggal_acara'            => $request->input('date') ?: null,
            'calendar_status'          => $calendarStatus,
            'is_vip'                   => $request->input('isVip', false),
            'catatan_khusus'           => $request->input('notes', '') ?: '',
        ];
        if ($id) {
            $client = Client::where('mc_id', $this->getMC()->id)->findOrFail($id);
            $client->update($data);
        } else {
            $client = Client::create($data);
        }

        // Sync to Event to ensure Calendar integration
        $eventData = [
            'client_id'         => $client->id,
            'nama_acara'        => $data['nama_acara'] ?: 'Acara Baru',
            'tanggal_acara'     => $data['tanggal_acara'],
            'status'            => $calendarStatus,
            'status_pembayaran' => $data['status_pembayaran'],
            'nilai_kontrak'     => $data['nilai_kontrak'],
            'total_budget'      => $data['nilai_kontrak'],
            'tipe_acara'        => $data['kategori'] ?: 'Wedding',
            'catatan_khusus'    => $data['catatan_khusus'],
        ];

        // Append waktu if provided, with seconds suffix for DB format
        $waktuMulai = $request->input('startTime');
        if ($waktuMulai) {
            $eventData['waktu_mulai'] = strlen($waktuMulai) === 5 ? $waktuMulai . ':00' : $waktuMulai;
        }

        $waktuSelesai = $request->input('endTime');
        if ($waktuSelesai) {
            $eventData['waktu_selesai'] = strlen($waktuSelesai) === 5 ? $waktuSelesai . ':00' : $waktuSelesai;
        }

        $event = Event::where('client_id', $client->id)->first();
        if ($event) {
            $event->update($eventData);
        } else {
            if (!isset($eventData['waktu_mulai'])) $eventData['waktu_mulai'] = '18:00:00';
            if (!isset($eventData['waktu_selesai'])) $eventData['waktu_selesai'] = '22:00:00';
            $eventData['lokasi'] = 'Venue TBD';
            Event::create($eventData);
        }

        $this->audit($mc, !empty($id) ? 'UPDATE' : 'CREATE', 'Client', (!empty($id) ? 'Memperbarui' : 'Menambah') . " data pelanggan: {$client->nama_pic}", $client->id);
        return response()->json(['success' => true, 'message' => 'Data pelanggan disimpan!', 'data' => ['id' => $client->id]]);
    }

    public function deleteCustomer($id)
    {
        $mc = $this->getMC();
        $client = Client::where('mc_id', $mc->id)->findOrFail($id);
        $this->audit($mc, 'DELETE', 'Client', "Menghapus pelanggan: {$client->nama_pic}", $client->id);
        // Cascade: hapus event terkait juga
        Event::where('client_id', $client->id)->delete();
        $client->delete();
        return response()->json(['success' => true, 'message' => 'Data pelanggan dihapus.']);
    }

    private function getInitials(string $name): string
    {
        $words = preg_split('/\s+/', trim($name));
        if (count($words) >= 2) {
            return strtoupper(mb_substr($words[0], 0, 1) . mb_substr($words[1], 0, 1));
        }
        return strtoupper(mb_substr($name, 0, 2));
    }

    // ==========================================
    // Cash Flow Transactions
    // ==========================================
    public function getCashflowTransactionsData(UserMC $mc)
    {
        $transactions = CmsCashflowTransaction::where('mc_id', $mc->id)->orderBy('tanggal', 'desc')->orderBy('id', 'desc')->get();
        return $transactions->map(fn($t) => [
            'id'         => $t->id,
            'type'       => $t->tipe,
            'category'   => $t->kategori,
            'amount'     => (float)$t->nominal,
            'date'       => $t->tanggal ? $t->tanggal->format('Y-m-d') : null,
            'desc'       => $t->deskripsi,
            'eventId'    => $t->event_id,
            'sourceType' => $t->source_type ?? 'manual',
            'sourceRef'  => $t->source_ref,
            'proof'      => $t->bukti_file ? url('storage/' . $t->bukti_file) : null
        ])->values();
    }

    public function getCashflowTransactions()
    {
        $mc = $this->getMC();
        return response()->json([
            'success' => true,
            'data'    => $this->getCashflowTransactionsData($mc)
        ]);
    }

    public function backfillCashflowFromEcc()
    {
        $mc = $this->getMC();
        $count = $this->backfillEccCashflow($mc);
        $this->audit($mc, 'UPDATE', 'CashFlow', "Sinkronisasi / backfill transaksi ECC ke Cash Flow ({$count} event diperiksa)");
        return response()->json([
            'success' => true,
            'message' => "Sinkronisasi ECC selesai ({$count} acara).",
            'data'    => $this->getCashflowTransactionsData($mc),
        ]);
    }

    public function saveCashflowTransaction(Request $request)
    {
        $mc = $this->getMC();
        
        $validated = $request->validate([
            'id'           => 'nullable|integer',
            'type'         => 'required|in:in,out',
            'category'     => 'required|string|max:120',
            'amount'       => 'required|numeric|min:0',
            'date'         => 'required|date',
            'desc'         => 'required|string|max:500',
            'eventId'      => 'nullable|integer',
            'proof'        => 'nullable|file|mimes:jpg,jpeg,png,webp,pdf|max:5120',
            'remove_proof' => 'nullable|boolean',
        ]);

        $buktiPath = null;
        if ($request->hasFile('proof')) {
            $buktiPath = $request->file('proof')->store($mc->uploadPrefix('cashflow_proofs'), 'public');
        }

        if (!empty($validated['id'])) {
            $transaction = CmsCashflowTransaction::where('mc_id', $mc->id)->findOrFail($validated['id']);
            $oldSnapshot = $transaction->only(['tipe', 'kategori', 'nominal', 'tanggal', 'deskripsi']);
            $updateData = [
                'tipe'      => $validated['type'],
                'kategori'  => $validated['category'],
                'nominal'   => $validated['amount'],
                'tanggal'   => $validated['date'],
                'deskripsi' => $validated['desc'],
                'event_id'  => $validated['eventId'] ?? $transaction->event_id,
            ];
            if ($buktiPath) {
                $updateData['bukti_file'] = $buktiPath;
            } elseif ($request->boolean('remove_proof')) {
                $updateData['bukti_file'] = null;
            }
            $transaction->update($updateData);

            // Sinkron balik ke ECC jika transaksi berasal dari ecc_expense
            if ($transaction->source_type === 'ecc_expense' && $transaction->event_id && $transaction->source_ref) {
                $ev = Event::find($transaction->event_id);
                if ($ev) {
                    $meta = $this->normalizeEventMetadata($ev->metadata);
                    $expenses = is_array($meta['expenses'] ?? null) ? $meta['expenses'] : [];
                    $prefix = "ecc_exp_{$ev->id}_";
                    $targetExpId = str_starts_with($transaction->source_ref, $prefix)
                        ? substr($transaction->source_ref, strlen($prefix))
                        : null;
                    if ($targetExpId !== null) {
                        foreach ($expenses as &$exp) {
                            if ((string)($exp['id'] ?? '') === $targetExpId) {
                                $exp['amount'] = (float)$validated['amount'];
                                $exp['date'] = $validated['date'];
                                $exp['desc'] = preg_replace('/^\[ECC\]\s*/', '', explode(' — ', $validated['desc'])[0]);
                                if ($buktiPath) {
                                    $exp['proof'] = url('storage/' . $buktiPath);
                                }
                            }
                        }
                        unset($exp);
                        $meta['expenses'] = $expenses;
                        $ev->update(['metadata' => $meta]);
                    }
                }
            }

            $this->audit($mc, 'UPDATE', 'CashFlow', "Memperbarui transaksi kas: {$validated['desc']}", $transaction->id, $oldSnapshot, $updateData);
        } else {
            $transaction = CmsCashflowTransaction::create([
                'mc_id'       => $mc->id,
                'tipe'        => $validated['type'],
                'kategori'    => $validated['category'],
                'nominal'     => $validated['amount'],
                'tanggal'     => $validated['date'],
                'deskripsi'   => $validated['desc'],
                'event_id'    => $validated['eventId'] ?? null,
                'source_type' => 'manual',
                'is_verified' => true,
                'bukti_file'  => $buktiPath
            ]);
            $this->audit($mc, 'CREATE', 'CashFlow', "Mencatat transaksi kas ({$validated['type']}): {$validated['desc']} - Rp " . number_format((float)$validated['amount'], 0, ',', '.'), $transaction->id);
        }

        return response()->json(['success' => true, 'message' => 'Transaksi kas disimpan!', 'data' => [
            'id'         => $transaction->id,
            'type'       => $transaction->tipe,
            'category'   => $transaction->kategori,
            'amount'     => (float)$transaction->nominal,
            'date'       => $transaction->tanggal->format('Y-m-d'),
            'desc'       => $transaction->deskripsi,
            'eventId'    => $transaction->event_id,
            'sourceType' => $transaction->source_type ?? 'manual',
            'sourceRef'  => $transaction->source_ref,
            'proof'      => $transaction->bukti_file ? url('storage/' . $transaction->bukti_file) : null
        ]]);
    }

    public function deleteCashflowTransaction($id)
    {
        $mc = $this->getMC();
        $transaction = CmsCashflowTransaction::where('id', $id)->where('mc_id', $mc->id)->first();
        if ($transaction) {
            // Sinkron balik hapus di ECC jika ecc_expense
            if ($transaction->source_type === 'ecc_expense' && $transaction->event_id && $transaction->source_ref) {
                $ev = Event::find($transaction->event_id);
                if ($ev) {
                    $meta = $this->normalizeEventMetadata($ev->metadata);
                    $expenses = is_array($meta['expenses'] ?? null) ? $meta['expenses'] : [];
                    $prefix = "ecc_exp_{$ev->id}_";
                    $targetExpId = str_starts_with($transaction->source_ref, $prefix)
                        ? substr($transaction->source_ref, strlen($prefix))
                        : null;
                    if ($targetExpId !== null) {
                        $meta['expenses'] = array_values(array_filter($expenses, fn($e) => (string)($e['id'] ?? '') !== $targetExpId));
                        $ev->update(['metadata' => $meta]);
                    }
                }
            }
            $this->audit($mc, 'DELETE', 'CashFlow', "Menghapus transaksi kas: {$transaction->deskripsi}", $transaction->id, $transaction->only(['tipe', 'kategori', 'nominal', 'deskripsi']));
            $transaction->delete();
        }
        return response()->json(['success' => true]);
    }

    // ============================================================
    // 10. EVENTS ADMIN (Data Acara)
    // ============================================================

    public function getEventsAdminData(UserMC $mc)
    {
        // Auto-delete tentative events older than 24 hours (throttled to avoid DB lock on every GET)
        if ($mc && \Illuminate\Support\Facades\Cache::add('mc_tentative_cleaned_' . $mc->id, true, 1800)) {
            Event::whereHas('client', function ($q) use ($mc) {
                $q->where('mc_id', $mc->id);
            })->where('status', 'Tentative')
              ->where('created_at', '<', now()->subHours(24))
              ->delete();
        }

        $events = Event::whereHas('client', fn($q) => $q->where('mc_id', $mc->id))
            ->with('client')
            ->orderBy('tanggal_acara', 'desc')
            ->get();

        return $events->map(function($e) {
            $meta = $this->normalizeEventMetadata($e->metadata);
            $client = $e->client;
            $timeStr = substr($e->waktu_mulai, 0, 5) . ' - ' . substr($e->waktu_selesai, 0, 5) . ' WIB';

            return [
                'id'            => $e->id,
                'customerId'    => $client?->id,
                'title'         => $e->nama_acara,
                'date'          => $e->tanggal_acara instanceof \Carbon\Carbon ? $e->tanggal_acara->format('Y-m-d') : (string) $e->tanggal_acara,
                'time'          => $timeStr,
                'startTime'     => substr($e->waktu_mulai, 0, 5),
                'endTime'       => substr($e->waktu_selesai, 0, 5),
                'venue'         => $e->lokasi,
                'pic'           => $client ? $client->nama_pic . ($client->no_wa ? " ({$client->no_wa})" : '') : '',
                'email'         => $client?->email ?? '',
                'clientCategory'=> $client?->client_category ?: ($client?->is_vip ? 'VIP' : 'REGULAR'),
                'price'         => 'Rp ' . number_format((float) ($e->nilai_kontrak ?? $e->total_budget ?? 0), 0, ',', '.'),
                'rawPrice'      => (float) ($e->nilai_kontrak ?? $e->total_budget ?? 0),
                'status'        => $e->status,
                'paymentStatus' => $e->status_pembayaran ?? ($e->status === 'Terkunci' ? 'DP 50% Paid' : 'Tentative (Hold)'),
                'note'          => $e->catatan_khusus ?? '',
                'category'      => $e->tipe_acara ?? 'Wedding',
                'vipNotes'      => $meta['vipNotes'] ?? '',
                'vipProtocol'   => $meta['vipProtocol'] ?? [],
                'checklist'     => $meta['checklist'] ?? [],
                'expenses'      => $meta['expenses'] ?? [],
                'wardrobeIds'   => $meta['wardrobeIds'] ?? [],
                'invoiceItems'  => $meta['invoice_items'] ?? null,
                'musicList'     => $meta['musicList'] ?? [],
                'landingMusic'  => $meta['landingMusic'] ?? [],
                'rundown'       => $meta['rundown'] ?? [],
                'soundboard'    => $meta['soundboard'] ?? [],
                'metadata'      => $meta,
                'created_at'    => $e->created_at ? $e->created_at->toISOString() : null,
            ];
        })->values();
    }

    public function getEventsAdmin()
    {
        $mc = $this->getMC();
        return response()->json(['success' => true, 'data' => $this->getEventsAdminData($mc)]);
    }

    public function createEvent(Request $request)
    {
        $mc = $this->getMC();

        // Cari atau buat client baru berdasarkan nama PIC
        $namaPic = $request->input('nama_pic', 'Klien Baru');
        $noWa = $request->input('no_wa', '081234567890');

        $client = Client::firstOrCreate(
            ['mc_id' => $mc->id, 'nama_pic' => $namaPic],
            [
                'no_wa'    => $noWa,
                'email'    => $request->input('email', ''),
                'kategori' => $request->input('tipe_acara', 'Wedding'),
            ]
        );

        // Update client fields
        $client->update([
            'nama_acara'        => $request->input('nama_acara', 'Acara Baru'),
            'tanggal_acara'     => $request->input('tanggal_acara'),
            'kategori'          => $request->input('tipe_acara', $client->kategori ?? 'Wedding'),
            'nilai_kontrak'     => $request->input('nilai_kontrak', 0),
            'status_pembayaran' => $request->input('status_pembayaran', 'Tentative (Hold)'),
        ]);

        $event = Event::create([
            'client_id'         => $client->id,
            'nama_acara'        => $request->input('nama_acara', 'Acara Baru'),
            'lokasi'            => $request->input('lokasi', 'Venue TBD'),
            'tanggal_acara'     => $request->input('tanggal_acara'),
            'waktu_mulai'       => $request->input('waktu_mulai', '18:00:00'),
            'waktu_selesai'     => $request->input('waktu_selesai', '21:00:00'),
            'status'            => $request->input('status', 'Tentative'),
            'tipe_acara'        => $request->input('tipe_acara', 'Wedding Reception'),
            'catatan_khusus'    => $request->input('catatan_khusus', ''),
            'nilai_kontrak'     => $request->input('nilai_kontrak', 0),
            'status_pembayaran' => $request->input('status_pembayaran', 'Tentative (Hold)'),
            'metadata'          => $request->has('metadata') ? $this->normalizeEventMetadata($request->input('metadata')) : null,
        ]);

        $this->audit($mc, 'CREATE', 'Event', "Menambah jadwal acara: {$event->nama_acara} ({$event->tanggal_acara})", $event->id);

        return response()->json([
            'success' => true,
            'message' => 'Acara berhasil disimpan ke database!',
            'data'    => [
                'id'             => $event->id,
                'client_id'      => $client->id,
                'nama_acara'     => $event->nama_acara,
                'tanggal_acara'  => $event->tanggal_acara,
                'waktu_mulai'    => $event->waktu_mulai,
                'waktu_selesai'  => $event->waktu_selesai,
                'status'         => $event->status,
                'lokasi'         => $event->lokasi,
            ]
        ]);
    }

    public function updateEvent(Request $request, $id)
    {
        if (str_starts_with($id, 'v_')) {
            $clientId = str_replace('v_', '', $id);
            $client = Client::where('mc_id', $this->getMC()->id)->findOrFail($clientId);
            $event = Event::create([
                'client_id'         => $client->id,
                'nama_acara'        => $client->nama_acara ?? ('Event ' . $client->nama_pic),
                'lokasi'            => 'Venue TBD',
                'tanggal_acara'     => $client->tanggal_acara ?? date('Y-m-d'),
                'waktu_mulai'       => '18:00:00',
                'waktu_selesai'     => '21:00:00',
                'status'            => 'Tentative',
                'tipe_acara'        => $client->kategori ?? 'Wedding',
                'nilai_kontrak'     => $client->nilai_kontrak ?? 0,
                'status_pembayaran' => $client->status_pembayaran ?? 'Tentative (Hold)',
                'metadata'          => null,
            ]);
        } else {
            $event = Event::whereHas('client', fn ($query) => $query->where('mc_id', $this->getMC()->id))->findOrFail($id);
        }

        $allowedStatuses = ['Review', 'Tentative', 'Terkunci', 'Selesai'];

        $data = [];
        if ($request->has('nama_acara'))       $data['nama_acara'] = $request->input('nama_acara');
        if ($request->has('lokasi'))            $data['lokasi'] = $request->input('lokasi');
        if ($request->has('tanggal_acara'))     $data['tanggal_acara'] = $request->input('tanggal_acara');
        if ($request->has('waktu_mulai'))       $data['waktu_mulai'] = $request->input('waktu_mulai');
        if ($request->has('waktu_selesai'))     $data['waktu_selesai'] = $request->input('waktu_selesai');
        if ($request->has('status')) {
            $statusVal = $request->input('status');
            $data['status'] = in_array($statusVal, $allowedStatuses) ? $statusVal : $event->status;
        }
        if ($request->has('tipe_acara'))        $data['tipe_acara'] = $request->input('tipe_acara');
        if ($request->has('catatan_khusus'))    $data['catatan_khusus'] = $request->input('catatan_khusus');
        if ($request->has('nilai_kontrak')) {
            $data['nilai_kontrak'] = $request->input('nilai_kontrak');
            $data['total_budget'] = $request->input('nilai_kontrak');
        }
        if ($request->has('total_budget')) {
            $data['total_budget'] = $request->input('total_budget');
            $data['nilai_kontrak'] = $request->input('total_budget');
        }
        if ($request->has('status_pembayaran')) $data['status_pembayaran'] = $request->input('status_pembayaran');
        if ($request->has('metadata')) {
            $incomingMeta = $this->normalizeEventMetadata($request->input('metadata'));
            $existingMeta = $this->normalizeEventMetadata($event->metadata);
            $data['metadata'] = array_merge($existingMeta, $incomingMeta);
        }

        // Tentukan prioritas status_pembayaran berdasarkan nominal_dp di invoice (kasir)
        $totalForSync = isset($data['nilai_kontrak']) ? (int)$data['nilai_kontrak'] : (int)$event->nilai_kontrak;
        if (isset($incomingMeta['nominal_dp'])) {
            $inputMeta = $incomingMeta;
            $newDp = (int)$inputMeta['nominal_dp'];
            $oldMeta = $existingMeta;
            
            $oldDp = 0;
            if (isset($oldMeta['payment_history']) && is_array($oldMeta['payment_history'])) {
                foreach ($oldMeta['payment_history'] as $ph) {
                    $oldDp += (int)($ph['amount'] ?? 0);
                }
            } else {
                $oldDp = (int)($oldMeta['nominal_dp'] ?? 0);
            }
            
            $difference = $newDp - $oldDp;
            if ($difference > 0) {
                // Save payment history (sinkron ke Cash Flow dilakukan oleh syncEccCashflowForEvent)
                $history = (isset($oldMeta['payment_history']) && is_array($oldMeta['payment_history'])) ? $oldMeta['payment_history'] : [];
                $history[] = [
                    'date' => date('Y-m-d'),
                    'amount' => $difference,
                    'label' => 'Pembayaran ke-' . (count($history) + 1)
                ];
                
                // Fix: Merge into the already merged metadata, not just the input meta
                $mergedForPayment = $data['metadata'];
                $mergedForPayment['payment_history'] = $history;
                $data['metadata'] = $mergedForPayment;
            }

            $dp = $newDp;
            if ($dp >= $totalForSync && $totalForSync > 0) {
                $data['status_pembayaran'] = 'Lunas 100%';
                if (!isset($data['status']) || $data['status'] === 'Review' || $data['status'] === 'Tentative') {
                    $data['status'] = 'Terkunci';
                }
            } elseif ($dp > 0) {
                $data['status_pembayaran'] = 'DP Dibayar';
                if (!isset($data['status']) || $data['status'] === 'Review' || $data['status'] === 'Tentative') {
                    $data['status'] = 'Terkunci';
                }
            } else {
                $data['status_pembayaran'] = 'Belum Bayar';
            }
        } elseif (isset($data['status'])) {
            // Fallback manual status calendar updates
            $status = $data['status'];
            if ($status === 'Selesai') {
                $data['status_pembayaran'] = 'Lunas 100%';
            } elseif ($status === 'Tentative') {
                $data['status_pembayaran'] = 'Belum Bayar';
            }
        }

        $event->update($data);

        // Sinkronisasi otomatis pemasukan & pengeluaran ECC ke Cash Flow
        $mc = $this->getMC();
        $this->syncEccCashflowForEvent($mc, $event->fresh());
        $this->audit($mc, 'UPDATE', 'Event', "Memperbarui data ECC / acara: {$event->nama_acara}", $event->id);

        // Update linked invoice if price, DP, or payment status changed
        if (isset($data['nilai_kontrak']) || isset($data['status_pembayaran']) || isset($incomingMeta['nominal_dp'])) {
            $inv = \App\Models\Invoice::where('event_id', $event->id)->first();
            if ($inv) {
                $totalInv = isset($data['nilai_kontrak']) ? (float)$data['nilai_kontrak'] : (float)$inv->total_biaya;
                $dpNominal = isset($incomingMeta['nominal_dp'])
                    ? (float)$incomingMeta['nominal_dp']
                    : (isset($data['nilai_kontrak']) ? $totalInv / 2 : (float)$inv->nominal_dp);
                $invUpdate = [
                    'total_biaya' => $totalInv,
                    'nominal_dp' => $dpNominal,
                    'sisa_tagihan' => max(0, $totalInv - $dpNominal),
                ];
                if (isset($data['status_pembayaran'])) {
                    $sp = strtolower((string)$data['status_pembayaran']);
                    $invUpdate['status_bayar'] = str_contains($sp, 'lunas') || str_contains($sp, 'fully')
                        ? 'Fully Paid'
                        : (str_contains($sp, 'dp') ? 'DP Paid' : 'Unpaid');
                }
                $inv->update($invUpdate);
            }
        }

        // Also update linked client if relevant fields changed (bidirectional sync)
        if ($event->client) {
            $clientData = [];
            if ($request->has('nama_acara'))        $clientData['nama_acara'] = $request->input('nama_acara');
            if ($request->has('tanggal_acara'))     $clientData['tanggal_acara'] = $request->input('tanggal_acara');
            if (isset($data['nilai_kontrak']))      $clientData['nilai_kontrak'] = $data['nilai_kontrak'];
            if (isset($data['status_pembayaran']))  $clientData['status_pembayaran'] = $data['status_pembayaran'];
            if (isset($data['status']))             $clientData['calendar_status'] = $data['status'];
            
            if (!empty($clientData)) {
                $event->client->update($clientData);
            }
        }

        return response()->json(['success' => true, 'message' => 'Acara berhasil diperbarui!', 'data' => ['id' => $event->id]]);
    }

    public function deleteEvent($id)
    {
        $mc = $this->getMC();
        $event = Event::whereHas('client', fn ($query) => $query->where('mc_id', $mc->id))->findOrFail($id);
        $this->audit($mc, 'DELETE', 'Event', "Menghapus acara: {$event->nama_acara}", $event->id);
        $event->delete();
        return response()->json(['success' => true, 'message' => 'Acara berhasil dihapus dari database.']);
    }

    public function getEventCategoriesData(UserMC $mc)
    {
        return $mc->event_categories ? (is_string($mc->event_categories) ? json_decode($mc->event_categories, true) : $mc->event_categories) : [
            'Wedding', 'Corporate', 'Sweet 17', 'Gala Dinner'
        ];
    }

    public function getClientCategoriesData(UserMC $mc)
    {
        return $mc->client_categories ? (is_string($mc->client_categories) ? json_decode($mc->client_categories, true) : $mc->client_categories) : [
            ['icon' => '⭐', 'name' => 'VIP'],
            ['icon' => '🏢', 'name' => 'Corporate'],
            ['icon' => '👥', 'name' => 'Regular']
        ];
    }

    public function getWaTemplatesData(UserMC $mc)
    {
        $mcName = ($mc->nama_panggung && trim($mc->nama_panggung) !== '') ? trim($mc->nama_panggung) : 'MC';

        $defaultTemplates = [
            [
                'title' => 'Sapaan Awal',
                'message' => "Halo Kak {name}, salam hangat dari {$mcName} (Master of Ceremony).\n\nTerkait persiapan acara \"{event}\", kami siap berkoordinasi untuk rundown panggung, naskah prompter, serta kebutuhan teknis acara Anda. Ada detail khusus yang ingin dikoordinasikan hari ini?"
            ],
            [
                'title' => 'Follow Up H-7',
                'message' => "Halo Kak {name}, mengingatkan kembali bahwa acara \"{event}\" tinggal 7 hari lagi!\n\nMohon pastikan semua rundown dan daftar VIP sudah final. Hubungi kami jika butuh bantuan."
            ]
        ];

        $templates = $mc->wa_templates ? (is_string($mc->wa_templates) ? json_decode($mc->wa_templates, true) : $mc->wa_templates) : $defaultTemplates;

        if (is_array($templates)) {
            foreach ($templates as &$tmpl) {
                if (isset($tmpl['message'])) {
                    $tmpl['message'] = str_replace(['Vanya Arsyad', '{mc_name}'], $mcName, $tmpl['message']);
                }
                if (isset($tmpl['body'])) {
                    $tmpl['body'] = str_replace(['Vanya Arsyad', '{mc_name}'], $mcName, $tmpl['body']);
                }
            }
        }

        return $templates;
    }

    public function getMusicBankData(UserMC $mc)
    {
        return $mc->music_bank ? (is_string($mc->music_bank) ? json_decode($mc->music_bank, true) : $mc->music_bank) : [];
    }

    // ============================================================
    // 11. EVENT CATEGORIES (Kategori Acara)
    // ============================================================

    public function getEventCategories(Request $request)
    {
        // Handle public access via host or authenticated admin
        $host = $request->getHost();
        if ($request->attributes->has('mc')) {
            $mc = $this->getMC();
        } else {
            $mc = \App\Models\UserMC::where('custom_domain', $host)->first() ?? \App\Models\UserMC::first();
        }

        if (!$mc) {
            return response()->json(['success' => false, 'message' => 'MC not found']);
        }

        return response()->json(['success' => true, 'data' => $this->getEventCategoriesData($mc)]);
    }

    public function saveEventCategories(Request $request)
    {
        $mc = $this->getMC();
        $categories = $request->input('categories', []);

        $cleanCategories = [];
        foreach ($categories as $cat) {
            if (is_array($cat) && isset($cat['name'])) {
                $name = trim($cat['name']);
                if ($name !== '') {
                    $cleanCategories[] = [
                        'icon' => trim($cat['icon'] ?? '✨'),
                        'name' => $name
                    ];
                }
            } elseif (is_string($cat)) {
                $name = trim($cat);
                if ($name !== '') {
                    $cleanCategories[] = [
                        'icon' => '✨',
                        'name' => $name
                    ];
                }
            }
        }

        $mc->event_categories = json_encode($cleanCategories);
        $mc->save();

        $this->invalidatePublicCache();

        return response()->json(['success' => true, 'message' => 'Kategori Acara berhasil disimpan!', 'data' => $cleanCategories]);
    }

    // ============================================================
    // 12. CLIENT CATEGORIES (Kategori Klien)
    // ============================================================

    public function getClientCategories(Request $request)
    {
        $host = $request->getHost();
        if ($request->attributes->has('mc')) {
            $mc = $this->getMC();
        } else {
            $mc = \App\Models\UserMC::where('custom_domain', $host)->first() ?? \App\Models\UserMC::first();
        }

        if (!$mc) {
            return response()->json(['success' => false, 'message' => 'MC not found']);
        }

        return response()->json(['success' => true, 'data' => $this->getClientCategoriesData($mc)]);
    }

    public function saveClientCategories(Request $request)
    {
        $mc = $this->getMC();
        $categories = $request->input('categories', []);

        $cleanCategories = [];
        foreach ($categories as $cat) {
            if (is_array($cat) && isset($cat['name'])) {
                $name = trim($cat['name']);
                if ($name !== '') {
                    $cleanCategories[] = [
                        'icon' => trim($cat['icon'] ?? '⭐'),
                        'name' => $name
                    ];
                }
            } elseif (is_string($cat)) {
                $name = trim($cat);
                if ($name !== '') {
                    $cleanCategories[] = [
                        'icon' => '⭐',
                        'name' => $name
                    ];
                }
            }
        }

        $mc->client_categories = json_encode($cleanCategories);
        $mc->save();
        $this->invalidatePublicCache();

        return response()->json(['success' => true, 'message' => 'Kategori Klien berhasil disimpan!', 'data' => $cleanCategories]);
    }
    // ============================================================
    // 13. WA TEMPLATES (Template Pesan WhatsApp)
    // ============================================================

    public function getWaTemplates(Request $request)
    {
        $host = $request->getHost();
        if ($request->attributes->has('mc')) {
            $mc = $this->getMC();
        } else {
            $mc = \App\Models\UserMC::where('custom_domain', $host)->first() ?? \App\Models\UserMC::first();
        }

        if (!$mc) {
            return response()->json(['success' => false, 'message' => 'MC not found']);
        }

        return response()->json(['success' => true, 'data' => $this->getWaTemplatesData($mc)]);
    }

    public function saveWaTemplates(Request $request)
    {
        $mc = $this->getMC();
        $templates = $request->input('templates', []);

        $cleanTemplates = [];
        foreach ($templates as $tpl) {
            if (is_array($tpl) && isset($tpl['title']) && isset($tpl['message'])) {
                $title = trim($tpl['title']);
                $message = trim($tpl['message']);
                if ($title !== '' && $message !== '') {
                    $cleanTemplates[] = [
                        'title' => $title,
                        'message' => $message
                    ];
                }
            }
        }

        $mc->wa_templates = json_encode($cleanTemplates);
        $mc->save();

        return response()->json(['success' => true, 'message' => 'Template WA berhasil disimpan!', 'data' => $cleanTemplates]);
    }

    public function getMusicBank(Request $request)
    {
        $host = $request->getHost();
        if ($request->attributes->has('mc')) {
            $mc = $this->getMC();
        } else {
            $mc = \App\Models\UserMC::where('custom_domain', $host)->first() ?? \App\Models\UserMC::first();
        }

        if (!$mc) {
            return response()->json(['success' => false, 'message' => 'MC not found']);
        }

        return response()->json(['success' => true, 'data' => $this->getMusicBankData($mc)]);
    }

    public function saveMusicBank(Request $request)
    {
        $mc = $this->getMC();
        if (!$mc) return response()->json(['success' => false, 'message' => 'Not authenticated']);
        
        $mc->music_bank = json_encode($request->input('data', []));
        $mc->save();
        
        return response()->json(['success' => true]);
    }

    public function uploadMusicBankFile(Request $request)
    {
        $validator = \Illuminate\Support\Facades\Validator::make($request->all(), [
            'file' => 'required|file|mimes:mp3,wav,ogg,aac,m4a,flac|max:30720',
        ], [
            'file.required' => 'Berkas audio wajib diunggah.',
            'file.mimes' => 'Format berkas audio harus berupa MP3, WAV, OGG, AAC, M4A, atau FLAC.',
            'file.max' => 'Ukuran berkas audio maksimal 30MB.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first()
            ], 422);
        }

        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $ext = strtolower($file->getClientOriginalExtension());
            if (!in_array($ext, ['mp3', 'wav', 'ogg', 'aac', 'm4a', 'flac'])) {
                $ext = 'mp3';
            }
            $safeBaseName = preg_replace('/[^a-zA-Z0-9_-]/', '_', pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME));
            $safeBaseName = substr($safeBaseName, 0, 40);
            $filename = 'audio_' . time() . '_' . \Illuminate\Support\Str::random(10) . '_' . $safeBaseName . '.' . $ext;
            $relDir = 'uploads/' . $mc->uploadPrefix('music');
            $destPath = public_path($relDir);
            if (!file_exists($destPath)) {
                @mkdir($destPath, 0755, true);
            }
            $file->move($destPath, $filename);
            return response()->json([
                'success' => true,
                'url' => '/' . $relDir . '/' . $filename
            ]);
        }
        return response()->json(['success' => false, 'message' => 'Tidak ada berkas yang diunggah.'], 400);
    }

    public function uploadExpenseProof(Request $request, \App\Services\ImageSanitizerService $sanitizer)
    {
        if ($request->hasFile('file') || $request->hasFile('proof')) {
            $file = $request->file('file') ?? $request->file('proof');
            try {
                $saved = $sanitizer->sanitizeAndStore($file, 'uploads/expenses', 'proof');
                return response()->json([
                    'success' => true,
                    'url' => $saved['url'],
                    'file_name' => $saved['file_name']
                ]);
            } catch (\Throwable $e) {
                return response()->json(['success' => false, 'message' => $e->getMessage()], 422);
            }
        }
        return response()->json(['success' => false, 'message' => 'No file uploaded'], 400);
    }

    // ============================================================
    // 12. INSTANT SOUNDBOARD CRUD
    // ============================================================

    private function defaultSoundboardPresets(): array
    {
        return [
            ['name' => 'Grand Fanfare Opening', 'shortcut' => '1', 'category' => 'Opening', 'preset_type' => 'fanfare', 'color' => '#D4AF37', 'carry_to_stage' => true],
            ['name' => 'Suspense Drum Roll', 'shortcut' => '2', 'category' => 'Tension', 'preset_type' => 'drumroll', 'color' => '#EF4444', 'carry_to_stage' => true],
            ['name' => 'VIP Entrance Chime', 'shortcut' => '3', 'category' => 'Entrance', 'preset_type' => 'chime', 'color' => '#3B82F6', 'carry_to_stage' => true],
            ['name' => 'Tepuk Tangan Meriah', 'shortcut' => '4', 'category' => 'Crowd', 'preset_type' => 'applause', 'color' => '#10B981', 'carry_to_stage' => true],
            ['name' => 'Games Buzzer', 'shortcut' => '5', 'category' => 'Games', 'preset_type' => 'buzzer', 'color' => '#F59E0B', 'carry_to_stage' => true],
            ['name' => 'Romantic Chime Toast', 'shortcut' => '6', 'category' => 'Toast', 'preset_type' => 'chime', 'color' => '#A855F7', 'carry_to_stage' => false],
        ];
    }

    public function getSoundboardData(UserMC $mc)
    {
        $items = SoundboardItem::where('mc_id', $mc->id)->orderBy('urutan')->orderBy('id')->get();
        if ($items->isEmpty()) {
            foreach ($this->defaultSoundboardPresets() as $i => $preset) {
                SoundboardItem::create(array_merge($preset, [
                    'mc_id' => $mc->id,
                    'urutan' => $i,
                ]));
            }
            $items = SoundboardItem::where('mc_id', $mc->id)->orderBy('urutan')->orderBy('id')->get();
        }
        return $items->map(fn($s) => [
            'id' => $s->id,
            'name' => $s->name,
            'shortcut' => $s->shortcut,
            'category' => $s->category,
            'preset_type' => $s->preset_type,
            'audio_url' => $s->audio_url,
            'color' => $s->color,
            'carry_to_stage' => (bool)$s->carry_to_stage,
        ])->values();
    }

    public function getSoundboard()
    {
        $mc = $this->getMC();
        return response()->json(['success' => true, 'data' => $this->getSoundboardData($mc)]);
    }

    public function saveSoundboardItem(Request $request)
    {
        $mc = $this->getMC();
        $validated = $request->validate([
            'id' => 'nullable|integer',
            'name' => 'required|string|max:120',
            'shortcut' => 'nullable|string|max:16',
            'category' => 'nullable|string|max:64',
            'preset_type' => 'nullable|string|max:64',
            'audio_url' => 'nullable|string|max:500',
            'color' => 'nullable|string|max:24',
            'carry_to_stage' => 'nullable|boolean',
        ]);

        if (!empty($validated['id'])) {
            $item = SoundboardItem::where('mc_id', $mc->id)->findOrFail($validated['id']);
            $item->update([
                'name' => $validated['name'],
                'shortcut' => $validated['shortcut'] ?? null,
                'category' => $validated['category'] ?? 'Sound Effect',
                'preset_type' => $validated['preset_type'] ?? null,
                'audio_url' => $validated['audio_url'] ?? $item->audio_url,
                'color' => $validated['color'] ?? '#D4AF37',
                'carry_to_stage' => $request->has('carry_to_stage') ? $request->boolean('carry_to_stage') : $item->carry_to_stage,
            ]);
            $this->audit($mc, 'UPDATE', 'Soundboard', "Memperbarui soundbar: {$item->name}", $item->id);
        } else {
            $maxOrder = SoundboardItem::where('mc_id', $mc->id)->max('urutan') ?? 0;
            $item = SoundboardItem::create([
                'mc_id' => $mc->id,
                'name' => $validated['name'],
                'shortcut' => $validated['shortcut'] ?? null,
                'category' => $validated['category'] ?? 'Sound Effect',
                'preset_type' => $validated['preset_type'] ?? 'fanfare',
                'audio_url' => $validated['audio_url'] ?? null,
                'color' => $validated['color'] ?? '#D4AF37',
                'carry_to_stage' => $request->has('carry_to_stage') ? $request->boolean('carry_to_stage') : true,
                'urutan' => $maxOrder + 1,
            ]);
            $this->audit($mc, 'CREATE', 'Soundboard', "Menambah soundbar: {$item->name}", $item->id);
        }

        return response()->json([
            'success' => true,
            'message' => 'Soundbar berhasil disimpan!',
            'data' => $this->getSoundboardData($mc),
        ]);
    }

    public function uploadSoundboardAudio(Request $request)
    {
        if ($request->hasFile('audio')) {
            $request->validate(['audio' => 'required|file|mimes:mp3,wav,ogg,m4a,aac|max:10240']);
            $file = $request->file('audio');
            $filename = time() . '_sb_' . Str::random(8) . '.' . $file->getClientOriginalExtension();
            $relDir = 'uploads/' . $mc->uploadPrefix('soundboard');
            $dest = public_path($relDir);
            if (!file_exists($dest)) {
                mkdir($dest, 0755, true);
            }
            $file->move($dest, $filename);
            return response()->json(['success' => true, 'url' => '/' . $relDir . '/' . $filename]);
        }
        return response()->json(['success' => false, 'message' => 'Tidak ada file audio yang diunggah.'], 400);
    }

    public function deleteSoundboardItem($id)
    {
        $mc = $this->getMC();
        $item = SoundboardItem::where('mc_id', $mc->id)->findOrFail($id);
        $this->audit($mc, 'DELETE', 'Soundboard', "Menghapus soundbar: {$item->name}", $item->id);
        $item->delete();
        return response()->json(['success' => true, 'data' => $this->getSoundboardData($mc)]);
    }

    public function resetSoundboard()
    {
        $mc = $this->getMC();
        SoundboardItem::where('mc_id', $mc->id)->delete();
        $data = $this->getSoundboardData($mc);
        $this->audit($mc, 'UPDATE', 'Soundboard', 'Mereset soundbar ke 6 preset default');
        return response()->json(['success' => true, 'message' => 'Soundboard direset ke preset default.', 'data' => $data]);
    }

    // ============================================================
    // 13. AUDIT TRAIL
    // ============================================================

    public function getAuditLogs(Request $request)
    {
        $mc = $this->getMC();
        $query = AuditLog::where('mc_id', $mc->id)->orderBy('id', 'desc');
        if ($request->filled('module') && $request->input('module') !== 'ALL') {
            $query->where('module', $request->input('module'));
        }
        if ($request->filled('action') && $request->input('action') !== 'ALL') {
            $query->where('action', strtoupper($request->input('action')));
        }
        if ($request->filled('q')) {
            $q = $request->input('q');
            $query->where('description', 'like', "%{$q}%");
        }
        $logs = $query->limit(250)->get()->map(fn($l) => [
            'id' => $l->id,
            'user_name' => $l->user_name,
            'action' => $l->action,
            'module' => $l->module,
            'target_id' => $l->target_id,
            'description' => $l->description,
            'ip_address' => $l->ip_address,
            'created_at' => $l->created_at ? $l->created_at->format('Y-m-d H:i:s') : null,
        ])->values();

        return response()->json(['success' => true, 'data' => $logs]);
    }
}

