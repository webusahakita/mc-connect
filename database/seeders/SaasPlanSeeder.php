<?php

namespace Database\Seeders;

use App\Services\PlanService;
use Illuminate\Database\Seeder;

class SaasPlanSeeder extends Seeder
{
    public function run(): void
    {
        app(PlanService::class)->seedDefaultPlans();
    }
}
