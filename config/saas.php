<?php

return [
    'enabled' => filter_var(env('SAAS_MULTI_TENANT_ENABLED', true), FILTER_VALIDATE_BOOLEAN),

    // Base domain for tenant subdomains (e.g. mc-connect.id => budi.mc-connect.id)
    'base_domain' => strtolower(trim((string) env('SAAS_BASE_DOMAIN', 'localhost'))),

    // Comma-separated hostnames that serve the main SaaS platform (/bisnis, /super-admin)
    'main_hosts' => array_values(array_filter(array_map(
        static fn (string $h) => strtolower(trim($h)),
        explode(',', (string) env('SAAS_MAIN_HOSTS', 'localhost,127.0.0.1,::1'))
    ))),

    // WhatsApp number for SaaS sales/support CTA links (digits only, international format)
    'support_whatsapp' => preg_replace('/\D+/', '', (string) env('SAAS_SUPPORT_WHATSAPP', '6287886136189')),

    // Separate Super-Admin credentials (never stored in users_mc)
    'super_admin' => [
        'email' => strtolower(trim((string) env('SUPER_ADMIN_EMAIL', ''))),
        'password_hash' => (string) env('SUPER_ADMIN_PASSWORD_HASH', ''),
    ],
];
