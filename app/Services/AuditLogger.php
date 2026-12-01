<?php

namespace App\Services;

use App\Models\AuditLog;
use Illuminate\Http\Request;

class AuditLogger
{
    public static function record(
        ?int $mcId,
        ?string $userName,
        string $action,
        string $module,
        string $description,
        $targetId = null,
        ?array $oldData = null,
        ?array $newData = null,
        ?Request $request = null
    ): void {
        try {
            $req = $request ?? request();
            AuditLog::create([
                'mc_id' => $mcId,
                'user_name' => $userName ?? 'MC Admin',
                'action' => strtoupper($action),
                'module' => $module,
                'target_id' => $targetId !== null ? (string) $targetId : null,
                'description' => mb_substr($description, 0, 500),
                'old_data' => $oldData,
                'new_data' => $newData,
                'ip_address' => $req ? $req->ip() : null,
                'user_agent' => $req ? mb_substr((string) $req->userAgent(), 0, 255) : null,
            ]);
        } catch (\Throwable $e) {
            // Do not break user operation if audit log fails
            \Illuminate\Support\Facades\Log::warning('AuditLog error: ' . $e->getMessage());
        }
    }
}
