<?php

namespace App\Http\Controllers;

use App\Http\Middleware\ResolveTenantByHost;
use App\Models\Client;
use App\Models\CmsCashflowTransaction;
use App\Models\Event;
use App\Models\SaasPlan;
use App\Models\TenantPayment;
use App\Models\UserMC;
use App\Models\VendorResource;
use App\Services\AuditLogger;
use App\Services\PlanService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class SuperAdminApiController extends Controller
{
    public function login(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $configuredEmail = config('saas.super_admin.email');
        $configuredHash = config('saas.super_admin.password_hash');

        if ($configuredEmail === '' || $configuredHash === '') {
            return response()->json([
                'success' => false,
                'message' => 'Kredensial Super-Admin belum dikonfigurasi di .env (SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD_HASH).',
            ], 503);
        }

        if (
            !hash_equals(strtolower($configuredEmail), strtolower($validated['email'])) ||
            !Hash::check($validated['password'], $configuredHash)
        ) {
            return response()->json([
                'success' => false,
                'message' => 'Email atau password Super-Admin tidak valid.',
            ], 401);
        }

        $request->session()->regenerate();
        $request->session()->put('saas_super_admin_authenticated', true);
        $request->session()->put('saas_super_admin_email', $configuredEmail);

        return response()->json([
            'success' => true,
            'email' => $configuredEmail,
            'csrf_token' => $request->session()->token(),
        ])->header('Cache-Control', 'no-store, private');
    }

    public function session(Request $request)
    {
        return response()->json([
            'success' => true,
            'email' => $request->session()->get('saas_super_admin_email'),
            'support_whatsapp' => config('saas.support_whatsapp'),
            'base_domain' => config('saas.base_domain'),
            'vendor_presets' => config('vendor_presets'),
        ]);
    }

    public function logout(Request $request)
    {
        $request->session()->forget(['saas_super_admin_authenticated', 'saas_super_admin_email']);
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['success' => true]);
    }

    public function tenants(PlanService $plans)
    {
        $plans->seedDefaultPlans();
        $tenants = UserMC::orderByDesc('id')->get();
        $mrr = 0;
        $activeCount = 0;
        $trialCount = 0;
        $expiringSoon = [];

        $rows = $tenants->map(function (UserMC $t) use ($plans, &$mrr, &$activeCount, &$trialCount, &$expiringSoon) {
            $entitlements = $plans->resolveEntitlements($t);
            $usage = $plans->getUsage($t);
            $planCode = $entitlements['plan_code'];
            $isLocked = $t->isLocked();
            $daysLeft = $t->daysRemaining();

            if (!$isLocked && $t->status === 'active' && !$t->is_demo) {
                if ($planCode === 'trial') {
                    $trialCount++;
                } else {
                    $activeCount++;
                    $mrr += (int) ($entitlements['price_monthly'] ?? 0);
                }
            }

            if (!$t->is_demo && $daysLeft !== null && $daysLeft <= 3 && !$isLocked) {
                $expiringSoon[] = [
                    'id' => $t->id,
                    'name' => $t->displayName(),
                    'domain' => $t->effectiveDomain(),
                    'owner_whatsapp' => $t->owner_whatsapp ?: $t->no_telp,
                    'days_remaining' => $daysLeft,
                    'trial_expires_at' => $t->trial_expires_at?->toIso8601String(),
                    'plan_code' => $planCode,
                ];
            }

            return [
                'id' => $t->id,
                'slug' => $t->normalizedSlug(),
                'name' => $t->displayName(),
                'nama_panggung' => $t->nama_panggung,
                'email' => $t->email,
                'owner_whatsapp' => $t->owner_whatsapp ?: $t->no_telp,
                'vendor_type' => $t->vendor_type ?: 'mc',
                'enabled_modules' => $t->resolvedEnabledModules(),
                'plan_code' => $planCode,
                'plan_name' => $entitlements['plan_name'],
                'price_monthly' => $entitlements['price_monthly'],
                'status' => $t->status ?: 'active',
                'is_locked' => $isLocked,
                'lock_reason' => $t->lockReason(),
                'trial_expires_at' => $t->trial_expires_at?->toIso8601String(),
                'days_remaining' => $daysLeft,
                'subdomain' => $t->subdomain,
                'custom_domain' => $t->custom_domain,
                'effective_domain' => $t->effectiveDomain(),
                'plan_overrides' => $t->plan_overrides ?? [],
                'is_demo' => (bool) $t->is_demo,
                'allow_support_access' => (bool) $t->allow_support_access,
                'last_active_at' => $t->last_active_at?->toIso8601String(),
                'notes' => $t->notes,
                'usage' => $usage,
                'limits' => $entitlements['limits'],
                'created_at' => $t->created_at?->toIso8601String(),
            ];
        })->values();

        return response()->json([
            'success' => true,
            'summary' => [
                'total' => $tenants->count(),
                'active_paid' => $activeCount,
                'active_trial' => $trialCount,
                'mrr' => $mrr,
                'expiring_soon' => $expiringSoon,
            ],
            'tenants' => $rows,
        ]);
    }

    public function storeTenant(Request $request, PlanService $plans)
    {
        $plans->seedDefaultPlans();
        $validated = $request->validate([
            'business_name' => 'required|string|max:150',
            'email' => 'required|email|unique:users_mc,email',
            'password' => 'required|string|min:8',
            'owner_whatsapp' => 'nullable|string|max:30',
            'vendor_type' => 'required|string|max:40',
            'plan_code' => 'required|string|max:40',
            'subdomain' => 'nullable|string|max:80',
            'custom_domain' => 'nullable|string|max:150',
            'trial_days' => 'nullable|integer|min:1|max:3650',
            'is_demo' => 'nullable|boolean',
            'notes' => 'nullable|string',
        ]);

        $slug = Str::slug($validated['business_name']);
        if ($slug === '' || UserMC::where('slug', $slug)->exists()) {
            $slug = ($slug ?: 'vendor') . '-' . Str::lower(Str::random(4));
        }

        $subdomain = !empty($validated['subdomain']) ? Str::slug($validated['subdomain']) : $slug;
        if ($subdomain !== '' && UserMC::where('subdomain', $subdomain)->exists()) {
            return response()->json(['success' => false, 'message' => "Subdomain '{$subdomain}' sudah digunakan."], 422);
        }

        $customDomain = null;
        if (!empty($validated['custom_domain'])) {
            $customDomain = ResolveTenantByHost::normalizeHost($validated['custom_domain']);
            if (UserMC::where('custom_domain', $customDomain)->exists()) {
                return response()->json(['success' => false, 'message' => "Custom domain '{$customDomain}' sudah digunakan."], 422);
            }
        }

        $preset = config('vendor_presets.' . $validated['vendor_type']) ?? config('vendor_presets.mc');
        $plan = $plans->getPlan($validated['plan_code']);
        $aiLimit = $plan['features']['max_ai_tokens'] ?? 10;

        $tenant = UserMC::create([
            'slug' => $slug,
            'nama_panggung' => $validated['business_name'],
            'business_name' => $validated['business_name'],
            'vendor_type' => $validated['vendor_type'],
            'enabled_modules' => $preset['default_modules'] ?? [],
            'email' => $validated['email'],
            'password_hash' => Hash::make($validated['password']),
            'tier_langganan' => UserMC::legacyTierForPlan($validated['plan_code']),
            'plan_code' => $validated['plan_code'],
            'status' => 'active',
            'trial_expires_at' => !empty($validated['trial_days']) ? now()->addDays((int) $validated['trial_days']) : null,
            'subdomain' => $subdomain ?: null,
            'custom_domain' => $customDomain,
            'owner_whatsapp' => $validated['owner_whatsapp'] ?? null,
            'no_telp' => $validated['owner_whatsapp'] ?? null,
            'token_ai_tersisa' => $aiLimit === null ? 9999 : (int) $aiLimit,
            'is_demo' => (bool) ($validated['is_demo'] ?? false),
            'notes' => $validated['notes'] ?? null,
        ]);

        // Seed 1 default owner resource for Anti-Bentrok
        VendorResource::create([
            'mc_id' => $tenant->id,
            'name' => $tenant->displayName(),
            'role' => $preset['owner_label'] ?? 'Owner',
            'resource_type' => 'person',
            'is_active' => true,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Klien baru berhasil dibuat.',
            'tenant' => [
                'id' => $tenant->id,
                'slug' => $tenant->slug,
                'name' => $tenant->displayName(),
                'email' => $tenant->email,
                'effective_domain' => $tenant->effectiveDomain(),
                'vendor_type' => $tenant->vendor_type,
                'plan_code' => $tenant->normalizedPlanCode(),
            ],
        ], 201);
    }

    public function updateTenant(Request $request, int $id)
    {
        $tenant = UserMC::findOrFail($id);
        $validated = $request->validate([
            'business_name' => 'sometimes|string|max:150',
            'status' => 'sometimes|in:active,suspended',
            'plan_code' => 'sometimes|string|max:40',
            'trial_expires_at' => 'nullable|date',
            'extend_days' => 'nullable|integer|min:1|max:3650',
            'subdomain' => 'nullable|string|max:80',
            'custom_domain' => 'nullable|string|max:150',
            'vendor_type' => 'sometimes|string|max:40',
            'enabled_modules' => 'nullable|array',
            'plan_overrides' => 'nullable|array',
            'owner_whatsapp' => 'nullable|string|max:30',
            'is_demo' => 'sometimes|boolean',
            'notes' => 'nullable|string',
        ]);

        if (array_key_exists('business_name', $validated)) {
            $tenant->business_name = $validated['business_name'];
            $tenant->nama_panggung = $validated['business_name'];
        }
        if (array_key_exists('status', $validated)) {
            $tenant->status = $validated['status'];
        }
        if (array_key_exists('plan_code', $validated)) {
            $tenant->plan_code = $validated['plan_code'];
            $tenant->tier_langganan = UserMC::legacyTierForPlan($validated['plan_code']);
        }
        if (!empty($validated['extend_days'])) {
            $baseDate = ($tenant->trial_expires_at && $tenant->trial_expires_at->isFuture())
                ? $tenant->trial_expires_at
                : now();
            $tenant->trial_expires_at = $baseDate->copy()->addDays((int) $validated['extend_days']);
            $tenant->status = 'active';
        } elseif (array_key_exists('trial_expires_at', $validated)) {
            $tenant->trial_expires_at = $validated['trial_expires_at'];
        }
        if (array_key_exists('subdomain', $validated)) {
            $sub = $validated['subdomain'] ? Str::slug($validated['subdomain']) : null;
            if ($sub && UserMC::where('subdomain', $sub)->where('id', '!=', $tenant->id)->exists()) {
                return response()->json(['success' => false, 'message' => "Subdomain '{$sub}' sudah dipakai."], 422);
            }
            $tenant->subdomain = $sub;
        }
        if (array_key_exists('custom_domain', $validated)) {
            $cd = $validated['custom_domain'] ? ResolveTenantByHost::normalizeHost($validated['custom_domain']) : null;
            if ($cd && UserMC::where('custom_domain', $cd)->where('id', '!=', $tenant->id)->exists()) {
                return response()->json(['success' => false, 'message' => "Custom domain '{$cd}' sudah dipakai."], 422);
            }
            $tenant->custom_domain = $cd;
        }
        if (array_key_exists('vendor_type', $validated)) {
            $tenant->vendor_type = $validated['vendor_type'];
        }
        if (array_key_exists('enabled_modules', $validated)) {
            $tenant->enabled_modules = $validated['enabled_modules'];
        }
        if (array_key_exists('plan_overrides', $validated)) {
            $tenant->plan_overrides = $validated['plan_overrides'];
        }
        if (array_key_exists('owner_whatsapp', $validated)) {
            $tenant->owner_whatsapp = $validated['owner_whatsapp'];
        }
        if (array_key_exists('is_demo', $validated)) {
            $tenant->is_demo = (bool) $validated['is_demo'];
        }
        if (array_key_exists('notes', $validated)) {
            $tenant->notes = $validated['notes'];
        }

        $tenant->save();

        return response()->json([
            'success' => true,
            'message' => 'Data klien berhasil diperbarui.',
            'tenant' => $tenant,
        ]);
    }

    public function checkDns(int $id)
    {
        $tenant = UserMC::findOrFail($id);
        $domain = $tenant->custom_domain;

        if (!$domain) {
            return response()->json(['success' => false, 'message' => 'Klien belum memiliki custom domain.'], 422);
        }

        $aRecords = @dns_get_record($domain, DNS_A) ?: [];
        $cnameRecords = @dns_get_record($domain, DNS_CNAME) ?: [];

        $ips = array_values(array_filter(array_map(fn ($r) => $r['ip'] ?? null, $aRecords)));
        $cnames = array_values(array_filter(array_map(fn ($r) => $r['target'] ?? null, $cnameRecords)));

        return response()->json([
            'success' => true,
            'domain' => $domain,
            'resolved' => count($ips) > 0 || count($cnames) > 0,
            'a_records' => $ips,
            'cname_records' => $cnames,
        ]);
    }

    public function plans(PlanService $plans)
    {
        $plans->seedDefaultPlans();
        return response()->json([
            'success' => true,
            'plans' => SaasPlan::orderBy('sort_order')->get(),
        ]);
    }

    public function updatePlan(Request $request, string $code)
    {
        $plan = SaasPlan::where('code', $code)->firstOrFail();
        $validated = $request->validate([
            'name' => 'sometimes|string|max:100',
            'tagline' => 'nullable|string|max:200',
            'price_monthly' => 'sometimes|integer|min:0',
            'price_annual' => 'nullable|integer|min:0',
            'features_json' => 'sometimes|array',
            'display_bullets' => 'sometimes|array',
            'is_featured' => 'sometimes|boolean',
            'is_active' => 'sometimes|boolean',
        ]);

        $plan->update($validated);

        return response()->json([
            'success' => true,
            'message' => "Paket '{$plan->name}' berhasil diperbarui. Halaman /bisnis akan langsung mengikuti harga terbaru.",
            'plan' => $plan,
        ]);
    }

    public function listPayments(Request $request)
    {
        $query = TenantPayment::with('tenant:id,nama_panggung,business_name,slug')->orderByDesc('paid_at');
        if ($request->filled('mc_id')) {
            $query->where('mc_id', (int) $request->input('mc_id'));
        }
        return response()->json([
            'success' => true,
            'payments' => $query->limit(100)->get(),
        ]);
    }

    public function recordPayment(Request $request, int $id)
    {
        $tenant = UserMC::findOrFail($id);
        $validated = $request->validate([
            'plan_code' => 'required|string|max:40',
            'billing_cycle' => 'required|in:monthly,annual',
            'amount' => 'required|integer|min:0',
            'payment_method' => 'nullable|string|max:50',
            'notes' => 'nullable|string',
        ]);

        $periodStart = ($tenant->trial_expires_at && $tenant->trial_expires_at->isFuture())
            ? $tenant->trial_expires_at->copy()
            : now();
        $periodEnd = $validated['billing_cycle'] === 'annual'
            ? $periodStart->copy()->addYear()
            : $periodStart->copy()->addMonth();

        $payment = TenantPayment::create([
            'mc_id' => $tenant->id,
            'plan_code' => $validated['plan_code'],
            'billing_cycle' => $validated['billing_cycle'],
            'amount' => $validated['amount'],
            'paid_at' => now(),
            'period_start' => $periodStart,
            'period_end' => $periodEnd,
            'payment_method' => $validated['payment_method'] ?? 'Transfer / QRIS',
            'notes' => $validated['notes'] ?? null,
        ]);

        $tenant->plan_code = $validated['plan_code'];
        $tenant->tier_langganan = UserMC::legacyTierForPlan($validated['plan_code']);
        $tenant->trial_expires_at = $periodEnd;
        $tenant->status = 'active';
        $tenant->save();

        return response()->json([
            'success' => true,
            'message' => 'Pembayaran dicatat dan masa aktif diperpanjang.',
            'payment' => $payment,
            'trial_expires_at' => $periodEnd->toIso8601String(),
        ], 201);
    }

    public function createSupportTicket(Request $request, int $id)
    {
        $tenant = UserMC::findOrFail($id);
        if (!$tenant->allow_support_access) {
            return response()->json([
                'success' => false,
                'message' => 'Klien belum mengaktifkan izin "Bantuan Support SaaS" di pengaturannya.',
            ], 403);
        }

        $ticket = Str::random(48);
        $actor = (string) $request->session()->get('saas_super_admin_email', 'Super-Admin');
        Cache::put('saas_support_ticket:' . $ticket, [
            'mc_id' => $tenant->id,
            'actor' => $actor,
        ], now()->addSeconds(45));

        $domain = $tenant->effectiveDomain();
        $baseUrl = $domain ? ('https://' . $domain) : $request->getSchemeAndHttpHost();

        return response()->json([
            'success' => true,
            'ticket' => $ticket,
            'expires_in_seconds' => 45,
            'redeem_url' => $baseUrl . '/support-access/' . $ticket,
        ]);
    }

    public function redeemSupportTicket(Request $request, string $ticket)
    {
        $payload = Cache::pull('saas_support_ticket:' . $ticket);
        if (!$payload || empty($payload['mc_id'])) {
            abort(403, 'Tiket bantuan tidak valid atau sudah kedaluwarsa.');
        }

        $tenant = UserMC::findOrFail((int) $payload['mc_id']);
        $hostTenant = $request->attributes->get('tenant');
        if ($hostTenant && (int) $hostTenant->id !== (int) $tenant->id) {
            abort(403, 'Tiket tidak cocok dengan domain ini.');
        }

        $request->session()->regenerate();
        $request->session()->put('mc_user_id', $tenant->id);
        $request->session()->put('mc_tenant_id', $tenant->id);
        $request->session()->put('mc_support_mode', true);
        $request->session()->put('mc_support_actor', $payload['actor'] ?? 'Super-Admin');
        $request->session()->put('mc_support_expires_at', now()->addMinutes(30)->timestamp);

        AuditLogger::record(
            $tenant->id,
            'Support: ' . ($payload['actor'] ?? 'Super-Admin'),
            'SUPPORT_ACCESS',
            'Security',
            'Sesi bantuan support dimulai (maks. 30 menit).',
            $tenant->id,
            null,
            null,
            $request
        );

        return redirect('/admin');
    }

    public function exportTenant(int $id)
    {
        $tenant = UserMC::findOrFail($id);
        $clients = Client::where('mc_id', $tenant->id)->get();
        $events = Event::whereHas('client', fn ($q) => $q->where('mc_id', $tenant->id))
            ->with(['rundownItems', 'invoice', 'assignedResources'])
            ->get();
        $cashflow = CmsCashflowTransaction::where('mc_id', $tenant->id)->get();
        $resources = VendorResource::where('mc_id', $tenant->id)->get();
        $payments = TenantPayment::where('mc_id', $tenant->id)->get();

        $uploadDir = public_path('uploads/' . $tenant->uploadPrefix());
        $files = [];
        if (is_dir($uploadDir)) {
            $it = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($uploadDir));
            foreach ($it as $file) {
                if ($file->isFile()) {
                    $files[] = str_replace(public_path(), '', $file->getPathname());
                }
            }
        }

        $archive = [
            'exported_at' => now()->toIso8601String(),
            'tenant' => $tenant->makeHidden(['password_hash'])->toArray(),
            'clients' => $clients->toArray(),
            'events' => $events->toArray(),
            'resources' => $resources->toArray(),
            'cashflow' => $cashflow->toArray(),
            'payments' => $payments->toArray(),
            'uploaded_files' => $files,
        ];

        $filename = 'archive-' . $tenant->normalizedSlug() . '-' . now()->format('Ymd-His') . '.json';

        return response()->streamDownload(function () use ($archive) {
            echo json_encode($archive, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
        }, $filename, ['Content-Type' => 'application/json']);
    }

    public function archiveTenant(Request $request, int $id)
    {
        $tenant = UserMC::findOrFail($id);
        $confirmSlug = (string) $request->input('confirm_slug', '');
        if ($confirmSlug !== $tenant->normalizedSlug()) {
            return response()->json([
                'success' => false,
                'message' => 'Konfirmasi slug tidak cocok.',
            ], 422);
        }

        $tenant->status = 'suspended';
        $tenant->save();

        return response()->json([
            'success' => true,
            'message' => "Tenant '{$tenant->normalizedSlug()}' telah diarsipkan dan dinonaktifkan.",
        ]);
    }

    public function resetDemo()
    {
        Artisan::call('saas:reset-demo');
        return response()->json([
            'success' => true,
            'message' => 'Sandbox demo berhasil di-reset.',
            'output' => trim(Artisan::output()),
        ]);
    }
}
