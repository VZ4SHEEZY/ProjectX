const MAX_ACTIVE_ORGANIC = 3;
const slots = new Map<string, number>();

export function requestOrganicGpuSlot(id: string): boolean {
  if (slots.has(id)) return true;
  if (slots.size >= MAX_ACTIVE_ORGANIC) return false;
  slots.set(id, Date.now());
  return true;
}

export function releaseOrganicGpuSlot(id: string): void {
  slots.delete(id);
}

export function activeOrganicGpuCount(): number {
  return slots.size;
}

export function maxOrganicGpuSlots(): number {
  return MAX_ACTIVE_ORGANIC;
}