<?php

use Illuminate\Support\Facades\Route;
use App\Http\Middleware\EnsureMcAuthenticated;
use App\Http\Middleware\EnsureSaasMainHost;
use App\Http\Controllers\InvoiceController;
use App\Http\Controllers\SpaController;
use App\Http\Controllers\SuperAdminApiController;
use App\Http\Controllers\TenantApiController;

// Dynamic tenant-aware PWA manifest
Route::get('/manifest.json', [TenantApiController::class, 'manifest'])->name('tenant.manifest');

// Public Document Access (Secured by Token / Session Validation in Controller)
Route::get('/invoices/{id}/print', [InvoiceController::class, 'show'])->name('invoice.print');
Route::get('/invoices/{id}/pdf', [InvoiceController::class, 'downloadPdf'])->name('invoice.pdf');
Route::get('/events/{id}/spk', [InvoiceController::class, 'showSpk'])->name('event.spk');

// Support Impersonation One-Time Ticket Redeem (validates host & 45s single-use token)
Route::get('/support-access/{ticket}', [SuperAdminApiController::class, 'redeemSupportTicket'])->name('support.redeem');

// Public Shareable Live Stage Command & Vendor Cue (no login required, validated by token)
Route::get('/live/stage/{token}', SpaController::class)->name('live.stage');
Route::get('/live/vendor/{token}', SpaController::class)->name('live.vendor');

// Super-Admin Web Console (STRICTLY main SaaS host only)
Route::middleware(EnsureSaasMainHost::class)->group(function () {
    Route::get('/super-admin', SpaController::class)->name('super-admin');
    Route::get('/super-admin/{any}', SpaController::class)->where('any', '.*');
});

// Modern Decoupled SPA Routes (React 19 + TypeScript)
Route::get('/', SpaController::class)->name('home');
Route::get('/landing', SpaController::class)->name('landing');
Route::get('/app', SpaController::class)->name('app.spa');
Route::get('/app/{any}', SpaController::class)->where('any', '.*');

Route::get('/index.html', fn () => redirect('/', 301));
Route::get('/legacy', fn () => redirect('/', 301))->name('legacy.home');
Route::get('/legacy/{any}', fn () => redirect('/', 301))->where('any', '.*');

Route::get('/login', function () {
    return response(file_get_contents(public_path('login.html')), 200)
        ->header('Content-Type', 'text/html; charset=UTF-8');
})->name('login');

Route::get('/login.html', fn () => redirect('/login', 301));

Route::get('/bisnis', function () {
    return response(file_get_contents(public_path('keunggulan.html')), 200)
        ->header('Content-Type', 'text/html; charset=UTF-8');
})->name('bisnis');

// Redirect legacy /keunggulan and *.html variants to /bisnis
Route::get('/keunggulan', fn () => redirect('/bisnis', 301));
Route::get('/keunggulan.html', fn () => redirect('/bisnis', 301));
Route::get('/bisnis.html', fn () => redirect('/bisnis', 301));

Route::middleware(EnsureMcAuthenticated::class)->group(function () {
    // Authenticated MC Operational Print Routes (ESC/POS Thermal)
    Route::get('/invoices/{id}/thermal', [InvoiceController::class, 'showThermalReceipt'])->name('invoice.thermal');
    Route::get('/invoices/{id}/thermal-binary', [InvoiceController::class, 'downloadThermalBinary'])->name('invoice.thermal-binary');

    foreach (['admin', 'stage', 'vendor'] as $page) {
        // Modern Decoupled React 19 SPA Handlers
        Route::get('/'.$page, SpaController::class)->name($page === 'admin' ? 'admin.dashboard' : $page);
        Route::get('/'.$page.'.html', fn () => redirect('/'.$page, 301));
    }
});
