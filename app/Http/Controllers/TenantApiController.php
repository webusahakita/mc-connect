<?php

namespace App\Http\Controllers;

use App\Models\UserMC;
use App\Services\PlanService;
use Illuminate\Http\Request;

class TenantApiController extends Controller
{
    public function status(Request $request, PlanService $plans)
    {
        $tenant = $request->attributes->get('mc') ?? $request->attributes->get('tenant');
        $isMainHost = (bool) $request->attributes->get('saas_is_main_host', false);

        if (!$tenant && $request->session()->has('mc_user_id')) {
            $tenant = UserMC::find($request->session()->get('mc_user_id'));
        }
        if (!$tenant) {
            $tenant = UserMC::first();
        }

        if (!$tenant) {
            return response()->json([
                'success' => true,
                'is_main_host' => $isMainHost,
                'has_tenant' => false,
                'is_locked' => false,
                'support_whatsapp' => config('saas.support_whatsapp'),
            ])->header('Cache-Control', 'no-store, private');
        }

        $entitlements = $plans->resolveEntitlements($tenant);
        $usage = $plans->getUsage($tenant);
        $preset = config('vendor_presets.' . ($tenant->vendor_type ?: 'mc')) ?? config('vendor_presets.mc');

        return response()->json([
            'success' => true,
            'is_main_host' => $isMainHost,
            'has_tenant' => true,
            'is_locked' => $tenant->isLocked(),
            'lock_reason' => $tenant->lockReason(),
            'status' => $tenant->status ?: 'active',
            'trial_expires_at' => $tenant->trial_expires_at?->toIso8601String(),
            'days_remaining' => $tenant->daysRemaining(),
            'is_demo' => (bool) $tenant->is_demo,
            'allow_support_access' => (bool) $tenant->allow_support_access,
            'support_mode' => (bool) $request->session()->get('mc_support_mode', false),
            'support_whatsapp' => config('saas.support_whatsapp'),
            'tenant' => [
                'id' => $tenant->id,
                'slug' => $tenant->normalizedSlug(),
                'name' => $tenant->displayName(),
                'domain' => $tenant->effectiveDomain() ?: $request->getHost(),
                'vendor_type' => $tenant->vendor_type ?: 'mc',
                'vendor_label' => $preset['label'] ?? 'MC & Event Host',
                'owner_label' => $preset['owner_label'] ?? 'MC',
                'metadata_panel' => $preset['metadata_panel'] ?? null,
                'enabled_modules' => $tenant->resolvedEnabledModules(),
            ],
            'plan' => $entitlements,
            'usage' => $usage,
        ])->header('Cache-Control', 'no-store, private');
    }

    public function publicPlans(PlanService $plans)
    {
        return response()->json([
            'success' => true,
            'support_whatsapp' => config('saas.support_whatsapp'),
            'plans' => $plans->getPublicPlans(),
        ])->header('Cache-Control', 'public, max-age=60');
    }

    public function manifest(Request $request)
    {
        $tenant = $request->attributes->get('tenant') ?? UserMC::first();
        $name = $tenant ? $tenant->displayName() : 'MC-Connect SaaS';
        $shortName = $tenant ? mb_substr($name, 0, 12) : 'MC-Connect';
        $origin = $request->getSchemeAndHttpHost();

        return response()->json([
            'name' => $name,
            'short_name' => $shortName,
            'description' => $tenant ? "Portal resmi {$name}" : 'Platform All-in-One OS untuk Vendor Acara',
            'start_url' => $origin . '/',
            'display' => 'standalone',
            'background_color' => '#0a0f1d',
            'theme_color' => '#d4af37',
            'icons' => [
                [
                    'src' => '/icons/icon-192.png',
                    'sizes' => '192x192',
                    'type' => 'image/png',
                ],
                [
                    'src' => '/icons/icon-512.png',
                    'sizes' => '512x512',
                    'type' => 'image/png',
                ],
            ],
        ])->header('Content-Type', 'application/manifest+json; charset=UTF-8')
          ->header('Cache-Control', 'no-store, private');
    }
}
