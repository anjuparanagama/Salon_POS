import { useEffect, useState } from "react";
import { API_BASE_URL } from "../config/api.config";

export interface PlatformAnnouncement {
  id: string;
  title: string;
  message: string;
  severity: "info" | "promo" | "warning" | "maintenance";
  is_active: boolean;
  created_at: string;
}

export interface PlatformConfig {
  seasonal_theme: "xmas" | "none";
  maintenance_mode: boolean;
  maintenance_message: string;
  announcements: PlatformAnnouncement[];
}

const DEFAULT_CONFIG: PlatformConfig = {
  seasonal_theme: "xmas",
  maintenance_mode: false,
  maintenance_message: "",
  announcements: [],
};

let cachedConfig: PlatformConfig | null = null;
let inflightPromise: Promise<PlatformConfig> | null = null;

async function fetchPlatformConfig(): Promise<PlatformConfig> {
  if (cachedConfig) return cachedConfig;
  if (inflightPromise) return inflightPromise;

  inflightPromise = fetch(`${API_BASE_URL}/api/v1/super-admin/public/platform-config`)
    .then((res) => {
      if (!res.ok) throw new Error("Failed to load platform config");
      return res.json() as Promise<PlatformConfig>;
    })
    .then((data) => {
      cachedConfig = data;
      return data;
    })
    .catch(() => DEFAULT_CONFIG)
    .finally(() => {
      inflightPromise = null;
    });

  return inflightPromise;
}

export function usePlatformConfig(): PlatformConfig {
  const [config, setConfig] = useState<PlatformConfig>(cachedConfig ?? DEFAULT_CONFIG);

  useEffect(() => {
    let active = true;
    fetchPlatformConfig().then((data) => {
      if (active) setConfig(data);
    });
    return () => {
      active = false;
    };
  }, []);

  return config;
}
