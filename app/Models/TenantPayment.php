<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TenantPayment extends Model
{
    use HasFactory;

    protected $table = 'tenant_payments';

    protected $fillable = [
        'mc_id',
        'plan_code',
        'billing_cycle',
        'amount',
        'paid_at',
        'period_start',
        'period_end',
        'payment_method',
        'notes',
    ];

    protected $casts = [
        'amount' => 'integer',
        'paid_at' => 'datetime',
        'period_start' => 'datetime',
        'period_end' => 'datetime',
    ];

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(UserMC::class, 'mc_id');
    }
}
