export type VariantOption = {
  name: string;
  priceDelta: number;
};

export type VariantGroup = {
  group: string;
  required: boolean;
  options: VariantOption[];
};

export type SelectedVariantOption = {
  group: string;
  name: string;
  priceDelta: number;
};

export function parseVariantGroups(raw: string): VariantGroup[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (item): item is VariantGroup =>
        Boolean(item) &&
        typeof item.group === 'string' &&
        typeof item.required === 'boolean' &&
        Array.isArray(item.options),
    );
  } catch {
    return [];
  }
}

export function parseSelectedOptions(raw: string): SelectedVariantOption[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (item): item is SelectedVariantOption =>
        Boolean(item) && typeof item.group === 'string' && typeof item.name === 'string',
    );
  } catch {
    return [];
  }
}

export function formatRupiah(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  const absolute = Math.abs(Math.round(amount));
  const formatted = new Intl.NumberFormat('id-ID').format(absolute);
  return `${sign}Rp ${formatted}`;
}

export function formatTimeWib(input: string | Date): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function formatDateTimeWib(input: string | Date): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function slugifyWorkspace(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || 'outlet'}-${suffix}`;
}
