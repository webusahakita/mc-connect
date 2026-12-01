<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('cms_packages') && !Schema::hasColumn('cms_packages', 'badge')) {
            Schema::table('cms_packages', function (Blueprint $table) {
                $table->string('badge')->nullable()->after('duration');
            });
        }

        if (Schema::hasTable('cms_cashflow_transactions')) {
            Schema::table('cms_cashflow_transactions', function (Blueprint $table) {
                if (!Schema::hasColumn('cms_cashflow_transactions', 'source_type')) {
                    $table->string('source_type', 32)->default('manual')->after('event_id');
                }
                if (!Schema::hasColumn('cms_cashflow_transactions', 'source_ref')) {
                    $table->string('source_ref', 120)->nullable()->after('source_type');
                }
            });
        }

        if (!Schema::hasTable('audit_logs')) {
            Schema::create('audit_logs', function (Blueprint $table) {
                $table->id();
                $table->foreignId('mc_id')->nullable()->constrained('users_mc')->onDelete('cascade');
                $table->string('user_name')->nullable();
                $table->string('action', 24); // LOGIN, LOGOUT, CREATE, UPDATE, DELETE
                $table->string('module', 48); // Auth, Client, Event, CashFlow, Wardrobe, MusicBank, Soundboard, CMS, Settings
                $table->string('target_id', 64)->nullable();
                $table->string('description', 500);
                $table->json('old_data')->nullable();
                $table->json('new_data')->nullable();
                $table->string('ip_address', 45)->nullable();
                $table->string('user_agent', 255)->nullable();
                $table->timestamps();
                $table->index(['mc_id', 'created_at']);
                $table->index(['mc_id', 'module', 'action']);
            });
        }

        if (!Schema::hasTable('soundboard_items')) {
            Schema::create('soundboard_items', function (Blueprint $table) {
                $table->id();
                $table->foreignId('mc_id')->constrained('users_mc')->onDelete('cascade');
                $table->string('name');
                $table->string('shortcut', 16)->nullable();
                $table->string('category', 64)->default('Sound Effect');
                $table->string('preset_type', 64)->nullable(); // fanfare, drumroll, chime, buzzer, applause, custom
                $table->string('audio_url', 500)->nullable();
                $table->string('color', 24)->default('#D4AF37');
                $table->boolean('carry_to_stage')->default(true);
                $table->integer('urutan')->default(0);
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('soundboard_items');
        Schema::dropIfExists('audit_logs');
    }
};
