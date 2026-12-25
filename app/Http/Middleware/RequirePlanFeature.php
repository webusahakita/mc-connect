<?php

namespace App\Http\Middleware;

use App\Services\PlanService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RequirePlanFeature
{
    public function handle(Request $request, Closure $next, string $featureKey): Response
    {
        $mc = $request->attributes->get('mc') ?? $request->attributes->get('tenant');
        if (!$mc) {
            return $next($request);
        }

        $entitlements = app(PlanService::class)->resolveEntitlements($mc);
        $allowed = (bool) ($entitlements['features'][$featureKey] ?? false);

        if (!$allowed) {
            return response()->json([
                'success' => false,
                'code' => 'PLAN_FEATURE_LOCKED',
                'feature' => $featureKey,
                'plan' => $mc->normalizedPlanCode(),
                'message' => "Fitur '{$featureKey}' tidak tersedia pada paket saat ini. Silakan upgrade paket Anda.",
                'support_whatsapp' => config('saas.support_whatsapp'),
            ], 403)->header('Cache-Control', 'no-store, private');
        }

        return $next($request);
    }
}
