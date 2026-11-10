const UNIT_GROUPS: Record<string, Record<string, number>> = {
  mass: { g: 0.001, kg: 1, t: 1000 },
  energy: { kWh: 1, MWh: 1000, GJ: 277.7777778 },
  area: { m2: 1, ha: 10000, mu: 666.6666667 },
  volume: { L: 1, m3: 1000 },
  distance: { m: 0.001, km: 1 },
};

export function convertUnit(value: number, from: string, to: string): number | null {
  if (!Number.isFinite(value)) return null;
  if (from === to) return value;
  for (const group of Object.values(UNIT_GROUPS)) {
    if (group[from] !== undefined && group[to] !== undefined) {
      return (value * group[from]) / group[to];
    }
  }
  return null;
}

export function isConvertible(from: string, to: string): boolean {
  return from === to || convertUnit(1, from, to) !== null;
}
