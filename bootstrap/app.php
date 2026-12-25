<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Resolve tenant from custom domain or subdomain before session/auth checks
        $middleware->web(prepend: [
            \App\Http\Middleware\ResolveTenantByHost::class,
        ]);
        // Enable session cookies on API routes so SPA sessions remain authenticated
        $middleware->api(prepend: [
            \App\Http\Middleware\ResolveTenantByHost::class,
            \Illuminate\Cookie\Middleware\EncryptCookies::class,
            \Illuminate\Cookie\Middleware\AddQueuedCookiesToResponse::class,
            \Illuminate\Session\Middleware\StartSession::class,
        ]);
        $middleware->alias([
            'tenant.active' => \App\Http\Middleware\EnsureTenantActive::class,
            'saas.main' => \App\Http\Middleware\EnsureSaasMainHost::class,
            'super_admin' => \App\Http\Middleware\EnsureSuperAdminAuthenticated::class,
            'plan.feature' => \App\Http\Middleware\RequirePlanFeature::class,
        ]);
        $middleware->validateCsrfTokens(except: [
            'api/mc/login',
            'api/mc/demo-login',
            'api/super-admin/login',
            'api/book/request',
            'api/calendar/check-availability',
            'api/pricing/calculate-quotation',
            'api/public/stage/*',
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })->create();
