<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SaasPlan extends Model
{
    use HasFactory;

    protected $table = 'saas_plans';

    protected $fillable = [
        'code',
        'name',
        'tagline',
        'price_monthly',
        'price_annual',
        'features_json',
        'display_bullets',
        'is_featured',
        'sort_order',
        'is_active',
    ];

    protected $casts = [
        'price_monthly' => 'integer',
        'price_annual' => 'integer',
        'features_json' => 'array',
        'display_bullets' => 'array',
        'is_featured' => 'boolean',
        'sort_order' => 'integer',
        'is_active' => 'boolean',
    ];
}
