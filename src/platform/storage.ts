export async function isStorageNearlyFull() {
  const estimate = await navigator.storage?.estimate?.();
  if (!estimate?.quota) return false;
  return (estimate.usage ?? 0) / estimate.quota > 0.9;
}
