<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SoundboardItem extends Model
{
    protected $table = 'soundboard_items';

    protected $fillable = [
        'mc_id',
        'name',
        'shortcut',
        'category',
        'preset_type',
        'audio_url',
        'color',
        'carry_to_stage',
        'urutan',
    ];

    protected $casts = [
        'carry_to_stage' => 'boolean',
        'urutan' => 'integer',
    ];
}
