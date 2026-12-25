<?php

namespace App\Console\Commands;

use App\Models\Client;
use App\Models\CmsCashflowTransaction;
use App\Models\Event;
use App\Models\Invoice;
use App\Models\RundownItem;
use App\Models\UserMC;
use App\Models\VendorResource;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class ResetDemoTenant extends Command
{
    protected $signature = 'saas:reset-demo';
    protected $description = 'Reset and seed realistic simulation data for Sandbox Demo tenants (is_demo = true)';

    public function handle(): int
    {
        $demo = UserMC::where('is_demo', true)->first();

        if (!$demo) {
            $demo = UserMC::create([
                'slug' => 'demo',
                'subdomain' => 'demo',
                'nama_panggung' => 'MC-Connect Sandbox Demo',
                'business_name' => 'MC-Connect Sandbox Demo',
                'vendor_type' => 'mc',
                'enabled_modules' => config('vendor_presets.mc.default_modules', []),
                'email' => 'demo@mc-connect.local',
                'password_hash' => Hash::make(Str::random(24)),
                'tier_langganan' => 'Pro',
                'plan_code' => 'professional',
                'status' => 'active',
                'is_demo' => true,
                'token_ai_tersisa' => 50,
                'bio' => 'Akun simulasi otomatis untuk mencoba seluruh fitur MC-Connect SaaS.',
            ]);
        }

        // Clear only demo tenant transactional records
        $clientIds = Client::where('mc_id', $demo->id)->pluck('id');
        if ($clientIds->isNotEmpty()) {
            $eventIds = Event::whereIn('client_id', $clientIds)->pluck('id');
            if ($eventIds->isNotEmpty()) {
                RundownItem::whereIn('event_id', $eventIds)->delete();
                Invoice::whereIn('event_id', $eventIds)->delete();
                Event::whereIn('id', $eventIds)->delete();
            }
            Client::whereIn('id', $clientIds)->delete();
        }
        CmsCashflowTransaction::where('mc_id', $demo->id)->delete();
        VendorResource::where('mc_id', $demo->id)->delete();

        // Re-seed realistic crew/assets
        $res1 = VendorResource::create([
            'mc_id' => $demo->id,
            'name' => 'Lead MC (Demo)',
            'role' => 'Host Utama',
            'resource_type' => 'person',
            'is_active' => true,
        ]);
        VendorResource::create([
            'mc_id' => $demo->id,
            'name' => 'Co-Host / Tim B (Demo)',
            'role' => 'Asisten Panggung',
            'resource_type' => 'person',
            'is_active' => true,
        ]);

        // Re-seed sample client, event, rundown, invoice & cashflow
        $client = Client::create([
            'mc_id' => $demo->id,
            'nama_pic' => 'Raka & Nisa',
            'no_wa' => '081234567890',
            'email' => 'raka.nisa@example.test',
            'tipe_klien' => 'Personal',
        ]);

        $event = Event::create([
            'client_id' => $client->id,
            'nama_acara' => 'The Wedding of Raka & Nisa',
            'lokasi' => 'Grand Ballroom Hotel Nusantara',
            'tanggal_acara' => now()->addDays(14)->toDateString(),
            'waktu_mulai' => '18:00:00',
            'waktu_selesai' => '21:30:00',
            'status' => 'Terkunci',
            'tipe_acara' => 'Wedding',
            'nilai_kontrak' => 12500000,
            'status_pembayaran' => 'DP',
        ]);
        $event->assignedResources()->sync([$res1->id]);

        RundownItem::create([
            'event_id' => $event->id,
            'urutan' => 1,
            'waktu_segmen' => '18:00 - 18:20',
            'judul_segmen' => 'Opening & Grand Entrance',
            'naskah_prompter' => 'Sambut tamu VIP & perkenalan kedua keluarga.',
            'instruksi_musik' => 'Romantic Entrance Anthem',
            'is_completed' => false,
        ]);

        Invoice::create([
            'event_id' => $event->id,
            'invoice_number' => 'INV-DEMO-001',
            'total_biaya' => 12500000,
            'dp_dibayar' => 5000000,
            'sisa_tagihan' => 7500000,
            'status' => 'DP',
            'tanggal_jatuh_tempo' => now()->addDays(7)->toDateString(),
        ]);

        CmsCashflowTransaction::create([
            'mc_id' => $demo->id,
            'tipe' => 'in',
            'kategori' => 'DP Booking',
            'nominal' => 5000000,
            'tanggal' => now()->toDateString(),
            'deskripsi' => 'DP Wedding Raka & Nisa (Demo)',
            'event_id' => $event->id,
            'is_verified' => true,
        ]);

        $this->info("Sandbox demo tenant '{$demo->slug}' has been reset.");
        return self::SUCCESS;
    }
}
