export type Burst = 'air' | 'surface';
export type WeaponStatus = 'in_service' | 'retired' | 'test_only' | 'designed' | 'improvised' | 'hypothetical';

export interface Weapon {
  id: number;
  kind: 'weapon' | 'preset';
  key: string;
  name: string;
  yield_kt: number | null;
  yield_label: string | null;
  burst: Burst;
  burst_height_m: number | null;
  year: number | null;
  country: string | null;
  status: WeaponStatus | null;
  published: boolean;
  weight: number | null;
  changed: number;
  edit_url: string;
}

export interface Zone {
  id: number;
  key: string;
  name: string;
  effect: string;
  threshold: number | null;
  unit: string;
  color: string | null;
  killed_pct: number | null;
  injured_pct: number | null;
  active: boolean;
  weight: number | null;
  edit_url: string;
}

export interface Settings {
  layer_label: string;
  theme: 'wopr' | 'plain';
  default_weapon: string;
  default_burst: Burst;
  show_mushroom_pin: boolean;
  pin_icon_key: string;
  show_radius_rings: boolean;
  max_concurrent: number;
  start_at_user_location: boolean;
  pin_historic_places: boolean;
  disclaimer: string;
}

export interface LabelRow {
  key: string;
  title: string;
  help: string;
  value: string;
}

export interface PanelData {
  schema_version: number;
  settings: Settings;
  labels: LabelRow[];
  weapons: Weapon[];
  zones: Zone[];
  links: { classic: string; simulators: string; app_data: string };
  export?: { pending: boolean; due_in: number | null };
}

export const STATUS_LABELS: Record<WeaponStatus, string> = {
  in_service: 'In service',
  retired: 'Retired',
  test_only: 'Test device only',
  designed: 'Designed, never built',
  improvised: 'Improvised (estimate)',
  hypothetical: 'Hypothetical',
};
