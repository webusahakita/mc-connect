<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureTenantActive
{
    public function handle(Request $request, Closure $next): Response
    {
        $tenant = $request->attributes->get('mc') ?? $request->attributes->get('tenant');

        if ($tenant && $tenant->isLocked()) {
            $reason = $tenant->lockReason() ?? 'TENANT_EXPIRED';
            $payload = [
                'success' => false,
                'code' => $reason,
                'message' => $reason === 'TENANT_SUSPENDED'
                    ? 'Akun sedang dinonaktifkan sementara. Silakan hubungi tim support.'
                    : 'Masa aktif atau trial akun telah berakhir. Silakan perpanjang langganan.',
                'support_whatsapp' => config('saas.support_whatsapp'),
                'tenant' => [
                    'name' => $tenant->displayName(),
                    'domain' => $tenant->effectiveDomain() ?: $request->getHost(),
                    'plan' => $tenant->normalizedPlanCode(),
                    'trial_expires_at' => $tenant->trial_expires_at?->toIso8601String(),
                ],
            ];

            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json($payload, 403)->header('Cache-Control', 'no-store, private');
            }

            // Let SPA render the full-screen TenantLocked view on web routes
            return $next($request)->header('Cache-Control', 'no-store, private');
        }

        return $next($request);
    }
}
