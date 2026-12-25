<!DOCTYPE html>
<html lang="id" class="dark">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="theme-color" content="#D4AF37">
    <script>
        (function () {
            try {
                var savedTheme = localStorage.getItem('mc_theme') || 'dark';
                var theme = savedTheme === 'light' ? 'light' : 'dark';
                document.documentElement.setAttribute('data-theme', theme);
                document.documentElement.classList.toggle('dark', theme === 'dark');
            } catch (e) {
                document.documentElement.setAttribute('data-theme', 'dark');
                document.documentElement.classList.add('dark');
            }
        })();
    </script>
    <meta name="mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
    <meta name="apple-mobile-web-app-title" content="MC-Connect">
    <title>MC-Connect — Sistem Manajemen & Booking MC Terpadu</title>
    <link rel="manifest" href="/manifest.json">
    <link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192.png">
    <link rel="apple-touch-icon" sizes="192x192" href="/icons/icon-192.png">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="/css/admin.css?v=8.17">
    <link rel="stylesheet" href="/css/command-center.css?v=8.4">
    <link rel="stylesheet" href="/css/custom-modal.css?v=8.3">
    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/main.tsx'])
</head>
<body class="bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100 antialiased selection:bg-amber-500 selection:text-slate-950 min-h-screen">
    <div id="app">
        <div id="spa-initial-loader">
            <div class="spa-loader-spinner"></div>
            <div class="spa-loader-title">MEMUAT MC-CONNECT...</div>
            <p class="spa-loader-desc">Menghubungkan ke ruang kerja operasional & sinkronisasi data...</p>
            <div id="spa-loader-fallback" style="display: none; margin-top: 1.5rem;">
                <p style="font-size: 0.8rem; color: #EF4444; margin-bottom: 0.75rem;">Pemuatan membutuhkan waktu lebih lama dari biasanya.</p>
                <button onclick="window.location.reload()" style="background: #D4AF37; color: #020617; border: none; font-weight: 700; font-size: 0.82rem; padding: 0.6rem 1.25rem; border-radius: 8px; cursor: pointer;">
                    Muat Ulang Halaman
                </button>
            </div>
        </div>
        <style>
            @keyframes mcSpin { to { transform: rotate(360deg); } }
            #spa-initial-loader {
                min-height: 100vh;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                background-color: #020617;
                color: #f8fafc;
                font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
                text-align: center;
                padding: 1.5rem;
            }
            .spa-loader-spinner {
                width: 44px;
                height: 44px;
                border: 3px solid rgba(212,175,55,0.2);
                border-top-color: #D4AF37;
                border-radius: 50%;
                animation: mcSpin 0.8s linear infinite;
                margin-bottom: 1.25rem;
            }
            .spa-loader-title {
                font-size: 0.9rem;
                font-weight: 800;
                letter-spacing: 0.08em;
                color: #D4AF37;
            }
            .spa-loader-desc {
                font-size: 0.78rem;
                color: #94A3B8;
                margin-top: 0.4rem;
                max-width: 320px;
            }
            [data-theme="light"] #spa-initial-loader {
                background-color: #F1F5F9;
                color: #0F172A;
            }
            [data-theme="light"] .spa-loader-title {
                color: #B45309;
            }
            [data-theme="light"] .spa-loader-desc {
                color: #475569;
            }
        </style>
        <script>
            setTimeout(function() {
                var fallback = document.getElementById('spa-loader-fallback');
                if (fallback && document.getElementById('spa-initial-loader')) {
                    fallback.style.display = 'block';
                }
            }, 6000);
        </script>
    </div>
    <script>
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', function () {
                navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
                    .then(function (reg) { reg.update(); })
                    .catch(function () {});
            });
        }
    </script>
</body>
</html>
