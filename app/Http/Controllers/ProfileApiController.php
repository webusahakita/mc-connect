<?php

namespace App\Http\Controllers;

use App\Models\UserMC;
use App\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class ProfileApiController extends Controller
{
    /**
     * API untuk mengambil data profil MC
     * Identitas MC berasal dari sesi yang diperiksa middleware.
     */
    public function getProfile(Request $request)
    {
        $mc = $request->attributes->get('mc');
        
        if (!$mc) {
            return response()->json(['error' => 'MC not found'], 404);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'name' => $mc->nama_panggung,
                'email' => $mc->email,
                'bio' => $mc->bio,
                'statEvents' => $mc->stat_events,
                'statYears' => $mc->stat_years,
                'spec' => $mc->spesialisasi,
                'photo' => $mc->foto_profil ?: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
                'ig' => $mc->instagram_handle,
                'tiktok' => $mc->tiktok_handle,
                'webConfig' => is_string($mc->payment_config) ? json_decode($mc->payment_config, true) : $mc->payment_config,
            ]
        ]);
    }

    /**
     * API untuk memperbarui profil MC dari formulir di admin.html
     */
    public function updateProfile(Request $request)
    {
        $mc = $request->attributes->get('mc');
        
        if (!$mc) {
            return response()->json(['error' => 'MC not found'], 404);
        }

        $photoData = $request->input('photo');
        $photoPath = $mc->foto_profil;

        if ($photoData) {
            if (strpos($photoData, 'data:image/') === 0) {
                $start = strlen('data:image/');
                $end = strpos($photoData, ';', $start);
                if ($end !== false) {
                    $type = strtolower(substr($photoData, $start, $end - $start));
                    $base64Start = strpos($photoData, ',', $end);
                    
                    if ($base64Start !== false && in_array($type, ['jpg', 'jpeg', 'png', 'gif', 'webp'])) {
                        $base64Data = substr($photoData, $base64Start + 1);
                        $decodedData = base64_decode($base64Data);
                        
                        if ($decodedData !== false) {
                            $filename = 'profile_' . time() . '.' . $type;
                            $relDir = 'uploads/' . $mc->uploadPrefix('profile');
                            $destinationPath = public_path($relDir);
                            if (!file_exists($destinationPath)) {
                                mkdir($destinationPath, 0755, true);
                            }
                            file_put_contents($destinationPath . '/' . $filename, $decodedData);

                            if ($mc->foto_profil && \Illuminate\Support\Str::startsWith($mc->foto_profil, '/uploads/')) {
                                $oldPath = public_path(ltrim($mc->foto_profil, '/'));
                                if (file_exists($oldPath)) {
                                    @unlink($oldPath);
                                }
                            }

                            $photoPath = '/' . $relDir . '/' . $filename;
                        }
                    }
                }
            } elseif (filter_var($photoData, FILTER_VALIDATE_URL) && strlen($photoData) <= 255) {
                $photoPath = $photoData;
            }
        }

        $mc->update([
            'nama_panggung' => $request->input('name', $mc->nama_panggung),
            'email' => $request->input('email', $mc->email),
            'bio' => $request->input('bio', $mc->bio),
            'spesialisasi' => $request->input('spec', $mc->spesialisasi),
            'stat_events' => $request->input('statEvents', $mc->stat_events),
            'stat_years' => $request->input('statYears', $mc->stat_years),
            'foto_profil' => $photoPath,
            'instagram_handle' => $request->input('ig', $mc->instagram_handle),
            'tiktok_handle' => $request->input('tiktok', $mc->tiktok_handle),
            'facebook_handle' => $request->input('fb', $mc->facebook_handle),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Profil berhasil diperbarui di Database!',
            'data' => [
                'photo' => $mc->foto_profil
            ]
        ]);
    }

    /**
     * API untuk memvalidasi login dari login.html statis
     */
    public function login(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);
        $hostTenant = $request->attributes->get('tenant');
        $mc = UserMC::where('email', $validated['email'])->first();

        // Bind login strictly to the tenant domain when accessed from a client domain
        if ($mc && $hostTenant && (int) $mc->id !== (int) $hostTenant->id) {
            return response()->json([
                'success' => false,
                'message' => 'Email tidak terdaftar pada domain ini.',
            ], 401)->header('Cache-Control', 'no-store, private');
        }

        if ($mc && Hash::check($validated['password'], $mc->password_hash)) {
            $request->session()->regenerate();
            $request->session()->put('mc_user_id', $mc->id);
            $request->session()->put('mc_tenant_id', $mc->id);
            $request->session()->forget(['mc_support_mode', 'mc_support_expires_at', 'mc_support_actor']);

            $mc->timestamps = false;
            $mc->forceFill(['last_active_at' => now()])->saveQuietly();
            $mc->timestamps = true;

            AuditLogger::record(
                $mc->id,
                $mc->nama_panggung,
                'LOGIN',
                'Auth',
                "Login berhasil ke dashboard ({$mc->email})",
                $mc->id,
                null,
                null,
                $request
            );

            return response()->json([
                'success' => true,
                'message' => 'Login Berhasil',
                'user' => [
                    'id' => $mc->id,
                    'name' => $mc->nama_panggung,
                    'business_name' => $mc->displayName(),
                    'email' => $mc->email,
                    'tier' => $mc->normalizedPlanCode(),
                    'vendor_type' => $mc->vendor_type ?: 'mc',
                    'enabled_modules' => $mc->resolvedEnabledModules(),
                    'is_demo' => (bool) $mc->is_demo,
                ],
                'csrf_token' => $request->session()->token(),
            ])->header('Cache-Control', 'no-store, private');
        }

        return response()->json([
            'success' => false,
            'message' => 'Email atau kata sandi tidak cocok.'
        ], 401)->header('Cache-Control', 'no-store, private');
    }

    public function session(Request $request)
    {
        $mc = $request->attributes->get('mc');

        return response()->json(['success' => true, 'user' => [
            'id' => $mc->id,
            'name' => $mc->nama_panggung,
            'business_name' => $mc->displayName(),
            'email' => $mc->email,
            'tier' => $mc->normalizedPlanCode(),
            'vendor_type' => $mc->vendor_type ?: 'mc',
            'enabled_modules' => $mc->resolvedEnabledModules(),
            'allow_support_access' => (bool) $mc->allow_support_access,
            'is_demo' => (bool) $mc->is_demo,
            'support_mode' => (bool) $request->session()->get('mc_support_mode', false),
            'support_actor' => $request->session()->get('mc_support_actor'),
            'photo_url' => $mc->foto_url ?? '',
        ]]);
    }

    public function updateSupportAccess(Request $request)
    {
        $mc = $request->attributes->get('mc');
        $allow = (bool) $request->boolean('allow_support_access');
        $mc->allow_support_access = $allow;
        $mc->save();

        AuditLogger::record(
            $mc->id,
            $mc->nama_panggung,
            'UPDATE',
            'Security',
            $allow ? 'Mengaktifkan izin bantuan support SaaS' : 'Menonaktifkan izin bantuan support SaaS',
            $mc->id,
            null,
            ['allow_support_access' => $allow],
            $request
        );

        return response()->json([
            'success' => true,
            'allow_support_access' => $allow,
            'message' => $allow ? 'Akses bantuan support diaktifkan.' : 'Akses bantuan support dinonaktifkan.',
        ]);
    }

    public function demoLogin(Request $request)
    {
        $hostTenant = $request->attributes->get('tenant');
        $demo = ($hostTenant && $hostTenant->is_demo)
            ? $hostTenant
            : UserMC::where('is_demo', true)->first();

        if (!$demo) {
            return response()->json([
                'success' => false,
                'message' => 'Akun Sandbox Demo belum tersedia.',
            ], 404);
        }

        $request->session()->regenerate();
        $request->session()->put('mc_user_id', $demo->id);
        $request->session()->put('mc_tenant_id', $demo->id);
        $request->session()->forget(['mc_support_mode', 'mc_support_expires_at', 'mc_support_actor']);

        return response()->json([
            'success' => true,
            'message' => 'Berhasil masuk ke Sandbox Demo.',
            'user' => [
                'id' => $demo->id,
                'name' => $demo->nama_panggung,
                'business_name' => $demo->displayName(),
                'email' => $demo->email,
                'tier' => $demo->normalizedPlanCode(),
                'vendor_type' => $demo->vendor_type ?: 'mc',
                'is_demo' => true,
            ],
            'csrf_token' => $request->session()->token(),
        ])->header('Cache-Control', 'no-store, private');
    }

    public function logout(Request $request)
    {
        $mcId = $request->session()->get('mc_user_id');
        if ($mcId) {
            $mc = UserMC::find($mcId);
            AuditLogger::record(
                (int) $mcId,
                $mc?->nama_panggung ?? 'MC Admin',
                'LOGOUT',
                'Auth',
                'Logout dari ruang kerja MC',
                $mcId,
                null,
                null,
                $request
            );
        }
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['success' => true]);
    }

    /**
     * API untuk mengganti kata sandi admin MC
     */
    public function changePassword(Request $request)
    {
        $validator = \Illuminate\Support\Facades\Validator::make($request->all(), [
            'current_password' => 'required|string',
            'new_password' => 'required|string|min:8|confirmed',
        ], [
            'current_password.required' => 'Kata sandi saat ini wajib diisi.',
            'new_password.required' => 'Kata sandi baru wajib diisi.',
            'new_password.min' => 'Kata sandi baru minimal 8 karakter.',
            'new_password.confirmed' => 'Konfirmasi kata sandi baru tidak cocok.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors()
            ], 422);
        }

        $mc = $request->attributes->get('mc') ?? ($request->session()->get('mc_user_id') ? UserMC::find($request->session()->get('mc_user_id')) : UserMC::first());
        if (!$mc) {
            return response()->json([
                'success' => false,
                'message' => 'Akun MC tidak ditemukan di sistem.'
            ], 404);
        }

        $currentPassword = $request->input('current_password');
        $newPassword = $request->input('new_password');

        // Verifikasi kata sandi saat ini secara kriptografis tanpa bypass
        if (empty($mc->password_hash) || !Hash::check($currentPassword, $mc->password_hash)) {
            return response()->json([
                'success' => false,
                'message' => 'Password saat ini (lama) tidak sesuai.'
            ], 422);
        }

        // Cegah penggunaan password yang persis sama
        if (!empty($mc->password_hash) && Hash::check($newPassword, $mc->password_hash)) {
            return response()->json([
                'success' => false,
                'message' => 'Kata sandi baru tidak boleh sama dengan kata sandi saat ini.'
            ], 422);
        }

        // Update password hash di database
        $mc->password_hash = Hash::make($newPassword);
        $mc->save();

        return response()->json([
            'success' => true,
            'message' => 'Kata sandi berhasil diperbarui dengan aman!'
        ]);
    }
}
