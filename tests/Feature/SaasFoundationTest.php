<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Event;
use App\Models\RundownItem;
use App\Models\SaasPlan;
use App\Models\UserMC;
use App\Models\VendorResource;
use App\Services\AntiCollisionService;
use App\Services\PlanService;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SaasFoundationTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        Artisan::call('migrate', ['--force' => true]);
        app(PlanService::class)->seedDefaultPlans();
        config(['saas.base_domain' => 'saas.test']);
        config(['saas.main_hosts' => ['saas.test', 'localhost', '127.0.0.1']]);
    }

    private function makeTenant(array $overrides = []): UserMC
    {
        return UserMC::create(array_merge([
            'slug' => 'tenant-' . uniqid(),
            'nama_panggung' => 'Vendor Test',
            'business_name' => 'Vendor Test',
            'vendor_type' => 'mc',
            'email' => uniqid('v_') . '@example.test',
            'password_hash' => Hash::make('password1234'),
            'tier_langganan' => UserMC::legacyTierForPlan($overrides['plan_code'] ?? 'professional'),
            'plan_code' => $overrides['plan_code'] ?? 'professional',
            'status' => 'active',
        ], $overrides));
    }

    public function test_resolves_tenant_by_custom_domain_and_subdomain(): void
    {
        $a = $this->makeTenant(['custom_domain' => 'mcbudi.test', 'subdomain' => 'mcbudi']);
        $b = $this->makeTenant(['subdomain' => 'muasari', 'vendor_type' => 'mua']);

        $resA = $this->getJson('http://mcbudi.test/api/tenant/status');
        $resA->assertOk()
            ->assertJsonPath('tenant.id', $a->id)
            ->assertJsonPath('is_main_host', false);

        $resB = $this->getJson('http://muasari.saas.test/api/tenant/status');
        $resB->assertOk()
            ->assertJsonPath('tenant.id', $b->id)
            ->assertJsonPath('tenant.vendor_type', 'mua');
    }

    public function test_blocks_cross_tenant_login_on_client_domain(): void
    {
        $a = $this->makeTenant(['custom_domain' => 'alpha.test', 'email' => 'alpha@example.test']);
        $b = $this->makeTenant(['custom_domain' => 'beta.test', 'email' => 'beta@example.test']);

        $res = $this->postJson('http://alpha.test/api/mc/login', [
            'email' => $b->email,
            'password' => 'password1234',
        ]);
        $res->assertStatus(401);

        $ok = $this->postJson('http://alpha.test/api/mc/login', [
            'email' => $a->email,
            'password' => 'password1234',
        ]);
        $ok->assertOk()->assertJsonPath('user.id', $a->id);
    }

    public function test_locked_tenant_blocked_on_admin_api_but_status_readable(): void
    {
        $expired = $this->makeTenant([
            'custom_domain' => 'expired.test',
            'trial_expires_at' => now()->subDay(),
        ]);

        $this->getJson('http://expired.test/api/tenant/status')
            ->assertOk()
            ->assertJsonPath('is_locked', true)
            ->assertJsonPath('lock_reason', 'TENANT_EXPIRED');

        $this->withSession([
            'mc_user_id' => $expired->id,
            'mc_tenant_id' => $expired->id,
        ])->getJson('http://expired.test/api/resources')
            ->assertStatus(403)
            ->assertJsonPath('code', 'TENANT_EXPIRED');
    }

    public function test_super_admin_endpoints_isolated_from_client_domains(): void
    {
        $this->makeTenant(['custom_domain' => 'client.test']);

        $this->getJson('http://client.test/api/super-admin/tenants')
            ->assertStatus(404);
    }

    public function test_dynamic_plan_pricing_reflected_in_public_plans(): void
    {
        SaasPlan::where('code', 'professional')->update(['price_monthly' => 349000]);

        $res = $this->getJson('http://saas.test/api/public/plans');
        $res->assertOk();
        $pro = collect($res->json('plans'))->firstWhere('code', 'professional');
        $this->assertEquals(349000, $pro['price_monthly']);
    }

    public function test_resource_quota_and_plan_overrides(): void
    {
        $starter = $this->makeTenant([
            'custom_domain' => 'starter.test',
            'plan_code' => 'starter',
        ]);

        $session = [
            'mc_user_id' => $starter->id,
            'mc_tenant_id' => $starter->id,
        ];

        $this->withSession($session)->postJson('http://starter.test/api/resources', [
            'name' => 'Lead 1',
            'resource_type' => 'person',
        ])->assertStatus(201);

        $this->withSession($session)->postJson('http://starter.test/api/resources', [
            'name' => 'Lead 2',
            'resource_type' => 'person',
        ])->assertStatus(403)->assertJsonPath('code', 'PLAN_LIMIT_REACHED');

        // Apply override to increase max_resources to 2
        $starter->plan_overrides = ['max_resources' => 2];
        $starter->save();

        $this->withSession($session)->postJson('http://starter.test/api/resources', [
            'name' => 'Lead 2',
            'resource_type' => 'person',
        ])->assertStatus(201);
    }

    public function test_multi_resource_anti_collision(): void
    {
        $wo = $this->makeTenant(['vendor_type' => 'wo']);
        $r1 = VendorResource::create(['mc_id' => $wo->id, 'name' => 'Tim A', 'resource_type' => 'person', 'is_active' => true]);
        $r2 = VendorResource::create(['mc_id' => $wo->id, 'name' => 'Tim B', 'resource_type' => 'person', 'is_active' => true]);

        $client = Client::create([
            'mc_id' => $wo->id,
            'nama_pic' => 'Client WO',
            'no_wa' => '08123456789',
            'tipe_klien' => 'Personal',
        ]);
        $event = Event::create([
            'client_id' => $client->id,
            'nama_acara' => 'Wedding A',
            'lokasi' => 'Ballroom',
            'tanggal_acara' => '2026-12-30',
            'waktu_mulai' => '18:00:00',
            'waktu_selesai' => '21:00:00',
            'status' => 'Terkunci',
        ]);
        $event->assignedResources()->sync([$r1->id]);

        $service = app(AntiCollisionService::class);

        // General check: Tim B still free -> no collision
        $this->assertFalse($service->checkCollision($wo->id, '2026-12-30', '18:30', '20:30')['has_collision']);
        // Specific check for Tim A -> collision
        $this->assertTrue($service->checkCollision($wo->id, '2026-12-30', '18:30', '20:30', null, null, $r1->id)['has_collision']);
        // Specific check for Tim B -> no collision
        $this->assertFalse($service->checkCollision($wo->id, '2026-12-30', '18:30', '20:30', null, null, $r2->id)['has_collision']);
    }

    public function test_public_stage_share_token_lifecycle(): void
    {
        $tenant = $this->makeTenant(['custom_domain' => 'stage.test']);
        $client = Client::create([
            'mc_id' => $tenant->id,
            'nama_pic' => 'Stage Client',
            'no_wa' => '08123456789',
            'tipe_klien' => 'Personal',
        ]);
        $event = Event::create([
            'client_id' => $client->id,
            'nama_acara' => 'Gala Dinner',
            'lokasi' => 'Hotel',
            'tanggal_acara' => '2026-12-31',
            'waktu_mulai' => '19:00:00',
            'waktu_selesai' => '22:00:00',
            'status' => 'Terkunci',
        ]);
        RundownItem::create([
            'event_id' => $event->id,
            'urutan' => 1,
            'waktu_segmen' => '19:00 - 19:15',
            'judul_segmen' => 'Opening',
            'is_completed' => false,
        ]);

        $session = ['mc_user_id' => $tenant->id, 'mc_tenant_id' => $tenant->id];
        $gen = $this->withSession($session)->postJson("http://stage.test/api/events/{$event->id}/stage-share/generate");
        $gen->assertOk();
        $token = $gen->json('stage_share_token');

        $this->getJson("http://stage.test/api/public/stage/{$token}")
            ->assertOk()
            ->assertJsonPath('event.nama_acara', 'Gala Dinner');

        $this->withSession($session)->postJson("http://stage.test/api/events/{$event->id}/stage-share/revoke")
            ->assertOk();

        $this->getJson("http://stage.test/api/public/stage/{$token}")
            ->assertStatus(404);
    }
}
