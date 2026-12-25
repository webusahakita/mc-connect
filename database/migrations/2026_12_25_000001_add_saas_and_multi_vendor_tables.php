<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Extend users_mc with SaaS multi-tenant & multi-vendor columns
        Schema::table('users_mc', function (Blueprint $table) {
            if (!Schema::hasColumn('users_mc', 'slug')) {
                $table->string('slug', 100)->nullable()->unique()->after('id');
            }
            if (!Schema::hasColumn('users_mc', 'subdomain')) {
                $table->string('subdomain', 100)->nullable()->unique()->after('custom_domain');
            }
            if (!Schema::hasColumn('users_mc', 'business_name')) {
                $table->string('business_name', 150)->nullable()->after('nama_panggung');
            }
            if (!Schema::hasColumn('users_mc', 'vendor_type')) {
                $table->string('vendor_type', 40)->default('mc')->after('business_name');
            }
            if (!Schema::hasColumn('users_mc', 'enabled_modules')) {
                $table->json('enabled_modules')->nullable()->after('vendor_type');
            }
            if (!Schema::hasColumn('users_mc', 'plan_code')) {
                $table->string('plan_code', 40)->default('professional')->after('tier_langganan');
            }
            if (!Schema::hasColumn('users_mc', 'status')) {
                $table->string('status', 20)->default('active')->after('plan_code');
            }
            if (!Schema::hasColumn('users_mc', 'trial_expires_at')) {
                $table->dateTime('trial_expires_at')->nullable()->after('status');
            }
            if (!Schema::hasColumn('users_mc', 'plan_overrides')) {
                $table->json('plan_overrides')->nullable()->after('trial_expires_at');
            }
            if (!Schema::hasColumn('users_mc', 'is_demo')) {
                $table->boolean('is_demo')->default(false)->after('plan_overrides');
            }
            if (!Schema::hasColumn('users_mc', 'last_active_at')) {
                $table->dateTime('last_active_at')->nullable()->after('is_demo');
            }
            if (!Schema::hasColumn('users_mc', 'owner_whatsapp')) {
                $table->string('owner_whatsapp', 30)->nullable()->after('no_telp');
            }
            if (!Schema::hasColumn('users_mc', 'notes')) {
                $table->text('notes')->nullable()->after('last_active_at');
            }
            if (!Schema::hasColumn('users_mc', 'allow_support_access')) {
                $table->boolean('allow_support_access')->default(false)->after('notes');
            }
        });

        // 2. Editable SaaS plans (synced to /bisnis & MRR calculation)
        if (!Schema::hasTable('saas_plans')) {
            Schema::create('saas_plans', function (Blueprint $table) {
                $table->id();
                $table->string('code', 40)->unique();
                $table->string('name', 100);
                $table->string('tagline', 200)->nullable();
                $table->unsignedInteger('price_monthly')->default(0);
                $table->unsignedInteger('price_annual')->nullable();
                $table->json('features_json')->nullable();
                $table->json('display_bullets')->nullable();
                $table->boolean('is_featured')->default(false);
                $table->unsignedInteger('sort_order')->default(0);
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        // 3. Tenant subscription payment history (MRR & renewal tracking)
        if (!Schema::hasTable('tenant_payments')) {
            Schema::create('tenant_payments', function (Blueprint $table) {
                $table->id();
                $table->foreignId('mc_id')->constrained('users_mc')->cascadeOnDelete();
                $table->string('plan_code', 40);
                $table->string('billing_cycle', 20)->default('monthly');
                $table->unsignedInteger('amount')->default(0);
                $table->dateTime('paid_at');
                $table->dateTime('period_start');
                $table->dateTime('period_end');
                $table->string('payment_method', 50)->nullable();
                $table->text('notes')->nullable();
                $table->timestamps();
            });
        }

        // 4. Multi-vendor crew/asset anti-collision tables
        if (!Schema::hasTable('vendor_resources')) {
            Schema::create('vendor_resources', function (Blueprint $table) {
                $table->id();
                $table->foreignId('mc_id')->constrained('users_mc')->cascadeOnDelete();
                $table->string('name', 120);
                $table->string('role', 100)->nullable();
                $table->string('resource_type', 30)->default('person'); // person | equipment | set
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('event_resource_assignments')) {
            Schema::create('event_resource_assignments', function (Blueprint $table) {
                $table->id();
                $table->foreignId('event_id')->constrained('events')->cascadeOnDelete();
                $table->foreignId('resource_id')->constrained('vendor_resources')->cascadeOnDelete();
                $table->string('notes', 255)->nullable();
                $table->timestamps();
                $table->unique(['event_id', 'resource_id']);
            });
        }

        // 5. Public shareable Stage Command & Vendor Cue token on events
        Schema::table('events', function (Blueprint $table) {
            if (!Schema::hasColumn('events', 'stage_share_token')) {
                $table->string('stage_share_token', 64)->nullable()->unique()->after('metadata');
            }
            if (!Schema::hasColumn('events', 'stage_share_enabled')) {
                $table->boolean('stage_share_enabled')->default(false)->after('stage_share_token');
            }
        });
    }

    public function down(): void
    {
        Schema::table('events', function (Blueprint $table) {
            if (Schema::hasColumn('events', 'stage_share_token')) {
                $table->dropUnique(['stage_share_token']);
                $table->dropColumn('stage_share_token');
            }
            if (Schema::hasColumn('events', 'stage_share_enabled')) {
                $table->dropColumn('stage_share_enabled');
            }
        });

        Schema::dropIfExists('event_resource_assignments');
        Schema::dropIfExists('vendor_resources');
        Schema::dropIfExists('tenant_payments');
        Schema::dropIfExists('saas_plans');

        Schema::table('users_mc', function (Blueprint $table) {
            $cols = [
                'slug', 'subdomain', 'business_name', 'vendor_type', 'enabled_modules',
                'plan_code', 'status', 'trial_expires_at', 'plan_overrides', 'is_demo',
                'last_active_at', 'owner_whatsapp', 'notes', 'allow_support_access',
            ];
            foreach ($cols as $col) {
                if (Schema::hasColumn('users_mc', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
