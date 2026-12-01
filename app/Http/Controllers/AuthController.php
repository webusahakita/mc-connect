<?php

namespace App\Http\Controllers;

use App\Models\UserMC;
use App\Services\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function showLoginForm()
    {
        if (session()->has('mc_user_id')) {
            return redirect()->route('admin.dashboard');
        }
        return view('auth.login');
    }

    public function login(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $mc = UserMC::where('email', $validated['email'])->first();

        if ($mc && Hash::check($validated['password'], $mc->password_hash)) {
            $request->session()->regenerate();
            session([
                'mc_user_id' => $mc->id,
                'mc_name' => $mc->nama_panggung,
                'mc_email' => $mc->email,
                'mc_tier' => $mc->tier_langganan,
                'is_admin' => true,
            ]);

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

            return redirect()->intended(route('admin.dashboard'))
                ->with('success', "Selamat datang kembali, {$mc->nama_panggung}!");
        }

        return back()->withErrors([
            'email' => 'Email atau kata sandi yang Anda masukkan salah.',
        ])->onlyInput('email');
    }

    public function logout(Request $request)
    {
        $mcId = session('mc_user_id');
        $mcName = session('mc_name');
        if ($mcId) {
            AuditLogger::record(
                (int) $mcId,
                $mcName,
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

        return redirect()->route('login')->with('info', 'Anda telah keluar dari ruang kerja MC.');
    }
}
