<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class UserMC extends Model
{
    use HasFactory;

    protected $table = 'users_mc';

    protected $fillable = [
        'slug',
        'nama_panggung',
        'business_name',
        'vendor_type',
        'enabled_modules',
        'email',
        'password_hash',
        'tier_langganan',
        'plan_code',
        'status',
        'trial_expires_at',
        'plan_overrides',
        'is_demo',
        'last_active_at',
        'custom_domain',
        'subdomain',
        'token_ai_tersisa',
        'bio',
        'no_telp',
        'owner_whatsapp',
        'foto_profil',
        'spesialisasi',
        'showreel_youtube_id',
        'showreel_url',
        'instagram_handle',
        'tiktok_handle',
        'facebook_handle',
        'stat_events',
        'stat_years',
        'calendar_config',
        'payment_config',
        'notes',
        'allow_support_access',
    ];

    protected $hidden = [
        'password_hash',
    ];

    protected $casts = [
        'token_ai_tersisa' => 'integer',
        'calendar_config' => 'array',
        'payment_config' => 'array',
        'enabled_modules' => 'array',
        'plan_overrides' => 'array',
        'trial_expires_at' => 'datetime',
        'last_active_at' => 'datetime',
        'is_demo' => 'boolean',
        'allow_support_access' => 'boolean',
    ];

    public function clients(): HasMany
    {
        return $this->hasMany(Client::class, 'mc_id');
    }

    public function events()
    {
        return $this->hasManyThrough(Event::class, Client::class, 'mc_id', 'client_id');
    }

    public function cmsArticles(): HasMany
    {
        return $this->hasMany(CmsArticle::class, 'mc_id');
    }

    public function resources(): HasMany
    {
        return $this->hasMany(VendorResource::class, 'mc_id');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(TenantPayment::class, 'mc_id')->orderByDesc('paid_at');
    }

    public function displayName(): string
    {
        return $this->business_name ?: $this->nama_panggung ?: 'Vendor';
    }

    public function normalizedSlug(): string
    {
        if (!empty($this->slug)) {
            return $this->slug;
        }
        $base = Str::slug($this->displayName() ?: ('tenant-' . $this->id));
        return $base !== '' ? $base : ('tenant-' . $this->id);
    }

    public function effectiveDomain(): ?string
    {
        if (!empty($this->custom_domain)) {
            return $this->custom_domain;
        }
        if (!empty($this->subdomain)) {
            $base = config('saas.base_domain', 'localhost');
            return $this->subdomain . '.' . $base;
        }
        return null;
    }

    public function isLocked(): bool
    {
        if ($this->status === 'suspended') {
            return true;
        }
        if ($this->trial_expires_at && now()->greaterThan($this->trial_expires_at)) {
            return true;
        }
        return false;
    }

    public function lockReason(): ?string
    {
        if ($this->status === 'suspended') {
            return 'TENANT_SUSPENDED';
        }
        if ($this->trial_expires_at && now()->greaterThan($this->trial_expires_at)) {
            return 'TENANT_EXPIRED';
        }
        return null;
    }

    public function daysRemaining(): ?int
    {
        if (!$this->trial_expires_at) {
            return null;
        }
        $diff = (int) floor(now()->diffInSeconds($this->trial_expires_at, false) / 86400);
        return max(0, $diff);
    }

    public function normalizedPlanCode(): string
    {
        $raw = strtolower(trim((string) ($this->plan_code ?: $this->tier_langganan ?: 'enterprise')));
        return match ($raw) {
            'trial' => 'trial',
            'starter', 'starter mc', 'free', 'basic' => 'starter',
            'pro', 'professional', 'professional mc' => 'professional',
            'enterprise', 'enterprise agency', 'ultimate', 'agency' => 'enterprise',
            default => $raw,
        };
    }

    public static function legacyTierForPlan(string $planCode): string
    {
        return match (strtolower(trim($planCode))) {
            'starter', 'free', 'basic' => 'Free',
            'enterprise', 'ultimate', 'agency' => 'Agency',
            default => 'Pro',
        };
    }

    public function resolvedEnabledModules(): array
    {
        if (is_array($this->enabled_modules) && count($this->enabled_modules) > 0) {
            return array_values(array_unique($this->enabled_modules));
        }
        $preset = config('vendor_presets.' . ($this->vendor_type ?: 'mc'));
        return is_array($preset['default_modules'] ?? null)
            ? $preset['default_modules']
            : config('vendor_presets.mc.default_modules', []);
    }

    public function hasModule(string $module): bool
    {
        return in_array($module, $this->resolvedEnabledModules(), true);
    }

    public function uploadPrefix(string $sub = ''): string
    {
        $base = 'tenants/' . $this->normalizedSlug();
        $sub = trim($sub, '/');
        return $sub !== '' ? $base . '/' . $sub : $base;
    }
}
