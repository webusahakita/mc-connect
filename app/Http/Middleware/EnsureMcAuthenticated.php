<?php

namespace App\Http\Middleware;

use App\Models\UserMC;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureMcAuthenticated
{
    public function handle(Request $request, Closure $next): Response
    {
        $mcId = $request->session()->get('mc_user_id');
        $mc = $mcId ? UserMC::find($mcId) : null;

        // Enforce 30-minute timeout for Support Impersonation sessions
        $supportExpiresAt = $request->session()->get('mc_support_expires_at');
        if ($supportExpiresAt && now()->timestamp > (int) $supportExpiresAt) {
            $request->session()->forget(['mc_user_id', 'mc_tenant_id', 'mc_support_mode', 'mc_support_expires_at', 'mc_support_actor']);
            $mc = null;
        }

        // Bind session strictly to the resolved tenant host when accessed via a tenant domain
        $hostTenant = $request->attributes->get('tenant');
        $sessionTenantId = $request->session()->get('mc_tenant_id');
        if ($mc && $hostTenant && $hostTenant->id !== $mc->id) {
            $mc = null;
        } elseif ($mc && $sessionTenantId && (int) $sessionTenantId !== (int) $mc->id) {
            $mc = null;
        }

        if (!$mc) {
            $request->session()->forget(['mc_user_id', 'mc_tenant_id', 'mc_support_mode', 'mc_support_expires_at', 'mc_support_actor']);
            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json(['success' => false, 'message' => 'Silakan login terlebih dahulu.'], 401)
                    ->header('Cache-Control', 'no-store, private');
            }

            return redirect()->guest(route('login', ['redirect' => $request->getRequestUri()]));
        }

        $request->attributes->set('mc', $mc);

        return $next($request)->header('Cache-Control', 'no-store, private');
    }
}
