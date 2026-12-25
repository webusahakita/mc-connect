<?php

use App\Http\Controllers\AiCoPilotController;
use App\Http\Controllers\CmsApiController;
use App\Http\Controllers\FinanceApiController;
use App\Http\Controllers\ProfileApiController;
use App\Http\Controllers\PublicController;
use App\Http\Controllers\ResourceApiController;
use App\Http\Controllers\StageShareController;
use App\Http\Controllers\SuperAdminApiController;
use App\Http\Controllers\TenantApiController;
use App\Http\Middleware\EnsureMcAuthenticated;
use Illuminate\Support\Facades\Route;

// Session and CSRF middleware are applied to this API group in bootstrap/app.php.
Route::get('/csrf-token', fn () => response()->json(['token' => csrf_token()])
    ->header('Cache-Control', 'no-store, private'));
Route::post('/mc/login', [ProfileApiController::class, 'login'])->middleware('throttle:10,1');
Route::post('/mc/demo-login', [ProfileApiController::class, 'demoLogin'])->middleware('throttle:10,1');

// Public Tenant Status & Dynamic SaaS Plans (exempt from tenant lock so UI can show lock screen)
Route::get('/tenant/status', [TenantApiController::class, 'status']);
Route::get('/public/plans', [TenantApiController::class, 'publicPlans']);

// Public Shareable Stage Command & Vendor Cue API (rate-limited, token-validated)
Route::middleware('throttle:60,1')->group(function () {
    Route::get('/public/stage/{token}', [StageShareController::class, 'show']);
    Route::post('/public/stage/{token}/ack/{itemId}', [StageShareController::class, 'acknowledgeCue']);
});

// Super-Admin Control Plane API (STRICTLY main SaaS host only + separate session)
Route::middleware('saas.main')->prefix('super-admin')->group(function () {
    Route::post('/login', [SuperAdminApiController::class, 'login'])->middleware('throttle:8,1');
    Route::middleware('super_admin')->group(function () {
        Route::get('/session', [SuperAdminApiController::class, 'session']);
        Route::post('/logout', [SuperAdminApiController::class, 'logout']);
        Route::get('/tenants', [SuperAdminApiController::class, 'tenants']);
        Route::post('/tenants', [SuperAdminApiController::class, 'storeTenant']);
        Route::patch('/tenants/{id}', [SuperAdminApiController::class, 'updateTenant']);
        Route::post('/tenants/{id}/check-dns', [SuperAdminApiController::class, 'checkDns']);
        Route::post('/tenants/{id}/payments', [SuperAdminApiController::class, 'recordPayment']);
        Route::post('/tenants/{id}/support-ticket', [SuperAdminApiController::class, 'createSupportTicket']);
        Route::get('/tenants/{id}/export', [SuperAdminApiController::class, 'exportTenant']);
        Route::post('/tenants/{id}/archive', [SuperAdminApiController::class, 'archiveTenant']);
        Route::get('/payments', [SuperAdminApiController::class, 'listPayments']);
        Route::get('/plans', [SuperAdminApiController::class, 'plans']);
        Route::patch('/plans/{code}', [SuperAdminApiController::class, 'updatePlan']);
        Route::post('/reset-demo', [SuperAdminApiController::class, 'resetDemo']);
    });
});

// Public booking and published website content.
Route::get('/system/version', function () {
    return response()->json([
        'version' => '2.5.0',
        'app' => 'MC-Connect SaaS',
        'status' => 'stable',
    ])->header('Cache-Control', 'public, max-age=3600');
});
Route::get('/calendar/availability', [PublicController::class, 'getCalendarEvents']);
Route::post('/calendar/check-availability', [PublicController::class, 'checkAvailability']);
Route::post('/book/request', [PublicController::class, 'submitBookingRequest'])->middleware('throttle:6,1');
Route::get('/event-categories', [CmsApiController::class, 'getEventCategories']);
Route::get('/cms/public-bootstrap', [CmsApiController::class, 'getPublicBootstrap']);
foreach ([
    'biodata' => 'getBiodata',
    'gallery' => 'getGallery',
    'packages' => 'getPackages',
    'policies' => 'getPolicies',
    'testimonials' => 'getTestimonials',
    'presskit' => 'getPressKit',
    'riders' => 'getRiders',
    'event-categories' => 'getEventCategories',
] as $path => $action) {
    Route::get('/cms/'.$path, [CmsApiController::class, $action]);
}

Route::post('/pricing/calculate-quotation', [FinanceApiController::class, 'calculateQuotation']);

Route::middleware([EnsureMcAuthenticated::class, 'tenant.active'])->group(function () {
    Route::get('/cms/bootstrap', [CmsApiController::class, 'getBootstrap']);
    Route::get('/mc/session', [ProfileApiController::class, 'session']);
    Route::post('/mc/logout', [ProfileApiController::class, 'logout']);
    Route::get('/mc/profile', [ProfileApiController::class, 'getProfile']);
    Route::post('/mc/profile', [ProfileApiController::class, 'updateProfile']);
    Route::post('/mc/change-password', [ProfileApiController::class, 'changePassword']);
    Route::post('/mc/support-access', [ProfileApiController::class, 'updateSupportAccess']);
    Route::post('/events/{id}/ai/generate-script', [AiCoPilotController::class, 'generateScript'])->middleware('plan.feature:ai_script');
    Route::get('/events/{id}/financials', [FinanceApiController::class, 'getEventFinancials']);
    Route::post('/events/{id}/expenses', [FinanceApiController::class, 'recordExpense']);

    // Multi-Vendor Crew / Asset Anti-Bentrok CRUD
    Route::get('/resources', [ResourceApiController::class, 'index']);
    Route::post('/resources', [ResourceApiController::class, 'store']);
    Route::put('/resources/{id}', [ResourceApiController::class, 'update']);
    Route::delete('/resources/{id}', [ResourceApiController::class, 'destroy']);
    Route::post('/events/{id}/resources', [ResourceApiController::class, 'assignToEvent']);

    // Public Stage Command & Vendor Cue Share Link Controls
    Route::post('/events/{id}/stage-share/generate', [StageShareController::class, 'generate'])->middleware('plan.feature:live_share');
    Route::post('/events/{id}/stage-share/revoke', [StageShareController::class, 'revoke']);

    foreach ([
        'payment-settings' => 'getPaymentSettings',
        'cashflow-transactions' => 'getCashflowTransactions',
        'wardrobe-catalog' => 'getWardrobeCatalog',
        'cashflow-categories' => 'getCashflowCategories',
        'customers' => 'getCustomers',
        'client-categories' => 'getClientCategories',
        'wa-templates' => 'getWaTemplates',
        'events' => 'getEventsAdmin',
        'music-bank' => 'getMusicBank',
        'soundboard' => 'getSoundboard',
    ] as $path => $action) {
        Route::get('/cms/'.$path, [CmsApiController::class, $action]);
    }
    Route::get('/cms/audit-logs', [CmsApiController::class, 'getAuditLogs'])->middleware('plan.feature:audit_logs');

    foreach ([
        'biodata' => 'updateBiodata',
        'gallery' => 'saveGallery',
        'gallery/upload' => 'uploadGallery',
        'gallery/{id}/caption' => 'updateGalleryCaption',
        'packages' => 'savePackages',
        'policies' => 'savePolicies',
        'payment-settings' => 'savePaymentSettings',
        'testimonials' => 'saveTestimonials',
        'riders' => 'saveRider',
        'cashflow-transactions' => 'saveCashflowTransaction',
        'cashflow-categories' => 'saveCashflowCategories',
        'customers' => 'saveCustomer',
        'client-categories' => 'saveClientCategories',
        'wa-templates' => 'saveWaTemplates',
        'events' => 'createEvent',
        'event-categories' => 'saveEventCategories',
        'cashflow-transactions/backfill' => 'backfillCashflowFromEcc',
        'events/upload-expense-proof' => 'uploadExpenseProof',
    ] as $path => $action) {
        Route::post('/cms/'.$path, [CmsApiController::class, $action]);
    }
    Route::post('/cms/presskit', [CmsApiController::class, 'savePressKit'])->middleware('plan.feature:presskit');
    Route::post('/cms/wardrobe-catalog', [CmsApiController::class, 'saveWardrobeCatalogItem'])->middleware('plan.feature:wardrobe');
    Route::post('/cms/music-bank', [CmsApiController::class, 'saveMusicBank'])->middleware('plan.feature:music_bank');
    Route::post('/cms/music-bank/upload', [CmsApiController::class, 'uploadMusicBankFile'])->middleware('plan.feature:music_bank');
    Route::post('/cms/soundboard', [CmsApiController::class, 'saveSoundboardItem'])->middleware('plan.feature:soundboard');
    Route::post('/cms/soundboard/upload', [CmsApiController::class, 'uploadSoundboardAudio'])->middleware('plan.feature:soundboard');
    Route::post('/cms/soundboard/reset', [CmsApiController::class, 'resetSoundboard'])->middleware('plan.feature:soundboard');
    Route::put('/cms/events/{id}', [CmsApiController::class, 'updateEvent']);

    foreach ([
        'gallery' => 'deleteGallery',
        'riders' => 'deleteRider',
        'cashflow-transactions' => 'deleteCashflowTransaction',
        'customers' => 'deleteCustomer',
        'events' => 'deleteEvent',
    ] as $path => $action) {
        Route::delete('/cms/'.$path.'/{id}', [CmsApiController::class, $action]);
    }
    Route::delete('/cms/wardrobe-catalog/{id}', [CmsApiController::class, 'deleteWardrobeCatalogItem'])->middleware('plan.feature:wardrobe');
    Route::delete('/cms/soundboard/{id}', [CmsApiController::class, 'deleteSoundboardItem'])->middleware('plan.feature:soundboard');
});
