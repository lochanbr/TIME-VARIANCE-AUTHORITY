/**
 * Ephemeral in-memory flag distinguishing an in-app client navigation back to the
 * Homepage Hero from a fresh browser load or Chrome Refresh (F5 / Reload).
 * Lives strictly in JS memory so full page loads/reloads always reset to false.
 */
let pendingSoftHomepageReturn = false;

export function markSoftReturnToHomepage(): void {
  pendingSoftHomepageReturn = true;
}

export function peekSoftReturnToHomepage(): boolean {
  return pendingSoftHomepageReturn;
}

export function clearSoftReturnToHomepage(): void {
  pendingSoftHomepageReturn = false;
}
