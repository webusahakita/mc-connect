<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class VendorResource extends Model
{
    use HasFactory;

    protected $table = 'vendor_resources';

    protected $fillable = [
        'mc_id',
        'name',
        'role',
        'resource_type',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(UserMC::class, 'mc_id');
    }

    public function events(): BelongsToMany
    {
        return $this->belongsToMany(Event::class, 'event_resource_assignments', 'resource_id', 'event_id')
            ->withPivot('notes')
            ->withTimestamps();
    }
}
