import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

export interface TenantStatusPayload {
  is_main_host: boolean;
  has_tenant: boolean;
  is_locked: boolean;
  lock_reason: 'TENANT_EXPIRED' | 'TENANT_SUSPENDED' | null;
  status: string;
  trial_expires_at: string | null;
  days_remaining: number | null;
  is_demo: boolean;
  allow_support_access: boolean;
  support_mode: boolean;
  support_whatsapp: string;
  tenant?: {
    id: number;
    slug: string;
    name: string;
    domain: string;
    vendor_type: string;
    vendor_label: string;
    owner_label: string;
    metadata_panel?: { key: string; title: string; fields: string[] } | null;
    enabled_modules: string[];
  };
  plan?: {
    plan_code: string;
    plan_name: string;
    price_monthly: number;
    limits: {
      max_resources: number | null;
      max_ai_tokens: number | null;
    };
    features: Record<string, boolean>;
    overrides: Record<string, unknown>;
  };
  usage?: {
    resources: number;
    ai_tokens_remaining: number;
  };
}

interface TenantContextValue {
  loading: boolean;
  data: TenantStatusPayload | null;
  refresh: () => Promise<void>;
  hasFeature: (key: string) => boolean;
  hasModule: (key: string) => boolean;
  buildWhatsappUrl: (message: string) => string;
}

const TenantContext = createContext<TenantContextValue>({
  loading: true,
  data: null,
  refresh: async () => {},
  hasFeature: () => true,
  hasModule: () => true,
  buildWhatsappUrl: (msg) => `https://wa.me/6287886136189?text=${encodeURIComponent(msg)}`,
});

export function TenantProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<TenantStatusPayload | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/tenant/status', {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch {
      // Keep UI functional in offline mode
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const hasFeature = useCallback(
    (key: string) => {
      if (!data?.plan?.features) return true;
      return Boolean(data.plan.features[key]);
    },
    [data]
  );

  const hasModule = useCallback(
    (key: string) => {
      if (!data?.tenant?.enabled_modules) return true;
      return data.tenant.enabled_modules.includes(key);
    },
    [data]
  );

  const buildWhatsappUrl = useCallback(
    (message: string) => {
      const wa = (data?.support_whatsapp || '6287886136189').replace(/\D+/g, '');
      return `https://wa.me/${wa}?text=${encodeURIComponent(message)}`;
    },
    [data]
  );

  return (
    <TenantContext.Provider value={{ loading, data, refresh, hasFeature, hasModule, buildWhatsappUrl }}>
      {children}
    </TenantContext.Provider>
  );
}

export function useTenant() {
  return useContext(TenantContext);
}
