<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureSuperAdminAuthenticated
{
    public function handle(Request $request, Closure $next): Response
    {
        $authenticated = $request->session()->get('saas_super_admin_authenticated') === true;
        $email = (string) $request->session()->get('saas_super_admin_email', '');

        if (!$authenticated || $email === '') {
            return response()->json([
                'success' => false,
                'message' => 'Autentikasi Super-Admin diperlukan.',
            ], 401)->header('Cache-Control', 'no-store, private');
        }

        return $next($request)->header('Cache-Control', 'no-store, private');
    }
}
