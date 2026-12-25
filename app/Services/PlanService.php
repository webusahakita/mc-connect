<?php

namespace App\Services;

use App\Models\SaasPlan;
use App\Models\UserMC;
use App\Models\VendorResource;

class PlanService
{
    public static function defaultPlans(): array
    {
        return [
            [
                'code' => 'trial',
                'name' => 'Trial (Setara Professional)',
                'tagline' => 'Akses penuh sementara untuk uji coba operasional',
                'price_monthly' => 0,
                'price_annual' => 0,
                'is_featured' => false,
                'sort_order' => 0,
                'is_active' => true,
                'features_json' => [
                    'max_resources' => 3,
                    'max_ai_tokens' => 10,
                    'custom_domain' => false,
                    'ai_script' => true,
                    'ecc_print' => true,
                    'wardrobe' => true,
                    'music_bank' => true,
                    'soundboard' => true,
                    'presskit' => true,
                    'live_share' => true,
                    'audit_logs' => false,
                ],
                'display_bullets' => [
                    'Akses uji coba fitur Professional',
                    'Subdomain otomatis untuk demo bisnis Anda',
                ],
            ],
            [
                'code' => 'starter',
                'name' => 'Starter MC',
                'tagline' => 'Ideal untuk MC Pernikahan & Vendor Independen',
                'price_monthly' => 149000,
                'price_annual' => 1490000,
                'is_featured' => false,
                'sort_order' => 1,
                'is_active' => true,
                'features_json' => [
                    'max_resources' => 1,
                    'max_ai_tokens' => 0,
                    'custom_domain' => false,
                    'ai_script' => false,
                    'ecc_print' => false,
                    'wardrobe' => false,
                    'music_bank' => false,
                    'soundboard' => false,
                    'presskit' => false,
                    'live_share' => false,
                    'audit_logs' => false,
                ],
                'display_bullets' => [
                    'Portal Landing Page Pribadi & Video Showreel',
                    'Kalender Ketersediaan Real-Time Anti-Bentrok (1 Kru/Solo)',
                    'Live Stage Prompter & Speech-to-Scroll Suara',
                    'Sinkronisasi Real-Time ke Layar Operator Sound',
                    'Invoicing QRIS Resmi Bisnis & Expense Tracker',
                    'WhatsApp Direct Gateway Otomatis',
                    'Service Worker PWA 100% Offline-Ready',
                ],
            ],
            [
                'code' => 'professional',
                'name' => 'Professional MC',
                'tagline' => 'Untuk MC Papan Atas, WO, MUA, Foto & Management Talent',
                'price_monthly' => 299000,
                'price_annual' => 2990000,
                'is_featured' => true,
                'sort_order' => 2,
                'is_active' => true,
                'features_json' => [
                    'max_resources' => 3,
                    'max_ai_tokens' => 50,
                    'custom_domain' => true,
                    'ai_script' => true,
                    'ecc_print' => true,
                    'wardrobe' => true,
                    'music_bank' => true,
                    'soundboard' => true,
                    'presskit' => true,
                    'live_share' => true,
                    'audit_logs' => false,
                ],
                'display_bullets' => [
                    'Semua Fitur Paket Starter',
                    '1 Custom Domain Pribadi & Hingga 3 Kru/Aset Anti-Bentrok',
                    'AI Co-Pilot: 4 Persona Panggung & Generator Cue Audio',
                    'Event Command Center: Finansial 2 Kolom & Cetak SPK/Thermal',
                    'Wardrobe Tracker, Music Bank & Soundboard DSP',
                    'One-Click Press Kit PDF Profil & Riders Generator',
                    'Link Publik Live Stage & Vendor Cue (/live/*)',
                ],
            ],
            [
                'code' => 'enterprise',
                'name' => 'Enterprise Agency',
                'tagline' => 'Untuk EO Skala Besar, Multi-Kru & Management Talent',
                'price_monthly' => 499000,
                'price_annual' => 4990000,
                'is_featured' => false,
                'sort_order' => 3,
                'is_active' => true,
                'features_json' => [
                    'max_resources' => null,
                    'max_ai_tokens' => null,
                    'custom_domain' => true,
                    'ai_script' => true,
                    'ecc_print' => true,
                    'wardrobe' => true,
                    'music_bank' => true,
                    'soundboard' => true,
                    'presskit' => true,
                    'live_share' => true,
                    'audit_logs' => true,
                ],
                'display_bullets' => [
                    'Semua Fitur Paket Professional',
                    'Kru / Aset Anti-Bentrok Tanpa Batas (Unlimited)',
                    'Token AI Co-Pilot Tanpa Batas',
                    'Custom Domain & Branding Eksklusif',
                    'Audit Log Keamanan & Proteksi Kriptografi Enterprise',
                    'Dukungan Konsultasi Teknis & Dedicated Support',
                ],
            ],
        ];
    }

    public function seedDefaultPlans(): void
    {
        foreach (self::defaultPlans() as $plan) {
            SaasPlan::firstOrCreate(['code' => $plan['code']], $plan);
        }
    }

    public function getPlan(?string $code): array
    {
        $code = strtolower(trim((string) $code));
        $dbPlan = SaasPlan::where('code', $code)->first();
        if ($dbPlan) {
            return [
                'code' => $dbPlan->code,
                'name' => $dbPlan->name,
                'tagline' => $dbPlan->tagline,
                'price_monthly' => (int) $dbPlan->price_monthly,
                'price_annual' => $dbPlan->price_annual !== null ? (int) $dbPlan->price_annual : null,
                'features' => is_array($dbPlan->features_json) ? $dbPlan->features_json : [],
                'display_bullets' => is_array($dbPlan->display_bullets) ? $dbPlan->display_bullets : [],
                'is_featured' => (bool) $dbPlan->is_featured,
            ];
        }

        foreach (self::defaultPlans() as $default) {
            if ($default['code'] === $code) {
                return [
                    'code' => $default['code'],
                    'name' => $default['name'],
                    'tagline' => $default['tagline'],
                    'price_monthly' => $default['price_monthly'],
                    'price_annual' => $default['price_annual'],
                    'features' => $default['features_json'],
                    'display_bullets' => $default['display_bullets'],
                    'is_featured' => $default['is_featured'],
                ];
            }
        }

        $fallback = self::defaultPlans()[3]; // enterprise
        return [
            'code' => $fallback['code'],
            'name' => $fallback['name'],
            'tagline' => $fallback['tagline'],
            'price_monthly' => $fallback['price_monthly'],
            'price_annual' => $fallback['price_annual'],
            'features' => $fallback['features_json'],
            'display_bullets' => $fallback['display_bullets'],
            'is_featured' => $fallback['is_featured'],
        ];
    }

    public function resolveEntitlements(UserMC $tenant): array
    {
        $planCode = $tenant->normalizedPlanCode();
        $plan = $this->getPlan($planCode);
        $baseFeatures = is_array($plan['features']) ? $plan['features'] : [];
        $overrides = is_array($tenant->plan_overrides) ? $tenant->plan_overrides : [];

        $merged = array_merge($baseFeatures, $overrides);

        $limits = [
            'max_resources' => array_key_exists('max_resources', $merged) ? $merged['max_resources'] : null,
            'max_ai_tokens' => array_key_exists('max_ai_tokens', $merged) ? $merged['max_ai_tokens'] : null,
        ];

        $features = [];
        foreach ($merged as $key => $val) {
            if (!in_array($key, ['max_resources', 'max_ai_tokens'], true)) {
                $features[$key] = (bool) $val;
            }
        }

        return [
            'plan_code' => $planCode,
            'plan_name' => $plan['name'],
            'price_monthly' => $plan['price_monthly'],
            'limits' => $limits,
            'features' => $features,
            'overrides' => $overrides,
        ];
    }

    public function getUsage(UserMC $tenant): array
    {
        $resourceCount = VendorResource::where('mc_id', $tenant->id)->where('is_active', true)->count();
        return [
            'resources' => $resourceCount,
            'ai_tokens_remaining' => (int) ($tenant->token_ai_tersisa ?? 0),
        ];
    }

    public function getPublicPlans(): array
    {
        $plans = SaasPlan::where('is_active', true)
            ->where('code', '!=', 'trial')
            ->orderBy('sort_order')
            ->get();

        if ($plans->isEmpty()) {
            return array_values(array_filter(self::defaultPlans(), fn ($p) => $p['code'] !== 'trial'));
        }

        return $plans->map(fn (SaasPlan $p) => [
            'code' => $p->code,
            'name' => $p->name,
            'tagline' => $p->tagline,
            'price_monthly' => (int) $p->price_monthly,
            'price_annual' => $p->price_annual !== null ? (int) $p->price_annual : null,
            'features_json' => $p->features_json ?? [],
            'display_bullets' => $p->display_bullets ?? [],
            'is_featured' => (bool) $p->is_featured,
            'sort_order' => (int) $p->sort_order,
        ])->values()->all();
    }
}
