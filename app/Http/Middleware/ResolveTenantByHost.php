<?php

namespace App\Http\Middleware;

use App\Models\UserMC;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\HttpFoundation\Response;

class ResolveTenantByHost
{
    public static function normalizeHost(?string $host): string
    {
        $host = strtolower(trim((string) $host));
        // Strip port if present
        $host = preg_replace('/:\d+$/', '', $host);
        // Strip leading www.
        if (str_starts_with($host, 'www.')) {
            $host = substr($host, 4);
        }
        return $host;
    }

    public static function isMainHost(string $rawHost): bool
    {
        $normalized = self::normalizeHost($rawHost);
        $mainHosts = array_map([self::class, 'normalizeHost'], config('saas.main_hosts', ['localhost', '127.0.0.1']));
        if (in_array($normalized, $mainHosts, true)) {
            return true;
        }
        $base = self::normalizeHost(config('saas.base_domain', ''));
        return $base !== '' && $normalized === $base;
    }

    public function handle(Request $request, Closure $next): Response
    {
        $rawHost = $request->getHost();
        $normalized = self::normalizeHost($rawHost);
        $isMainHost = self::isMainHost($rawHost);

        $tenant = null;
        if (config('saas.enabled', true) && $normalized !== '' && Schema::hasTable('users_mc')) {
            // 1. Custom domain exact match (normalized without www.)
            $tenant = UserMC::where('custom_domain', $normalized)
                ->orWhere('custom_domain', 'www.' . $normalized)
                ->first();

            // 2. Subdomain match under SAAS_BASE_DOMAIN
            if (!$tenant) {
                $base = self::normalizeHost(config('saas.base_domain', ''));
                if ($base !== '' && str_ends_with($normalized, '.' . $base)) {
                    $sub = substr($normalized, 0, -strlen('.' . $base));
                    if ($sub !== '' && !str_contains($sub, '.')) {
                        $tenant = UserMC::where('subdomain', $sub)->first();
                    }
                }
            }
        }

        // Fallback to first tenant only on main host (for single-tenant / local dev compatibility)
        if ($tenant) {
            $isMainHost = false;
            // Lightweight throttled last_active_at tracking
            if (!$tenant->last_active_at || $tenant->last_active_at->lt(now()->subMinutes(5))) {
                $tenant->timestamps = false;
                $tenant->forceFill(['last_active_at' => now()])->saveQuietly();
                $tenant->timestamps = true;
            }
        }

        $request->attributes->set('saas_is_main_host', $isMainHost);
        $request->attributes->set('tenant', $tenant);
        $request->attributes->set('tenant_resolved_by_host', $tenant !== null);

        return $next($request);
    }
}
