<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureSaasMainHost
{
    public function handle(Request $request, Closure $next): Response
    {
        $isMain = (bool) $request->attributes->get('saas_is_main_host', ResolveTenantByHost::isMainHost($request->getHost()));

        if (!$isMain) {
            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json(['success' => false, 'message' => 'Not Found'], 404);
            }
            abort(404);
        }

        return $next($request);
    }
}
