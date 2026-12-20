// Aucun identifiant, cookie ou dossier n'est copié entre onglets.
type Scope = 'staff' | 'admin';
const key = (scope: Scope) => 'waitlist-session-' + scope;

const channels = new Map<Scope, BroadcastChannel>();

export function notifySession(scope: Scope) {
  const active = channels.get(scope);
  if (active) {
    // Le canal émetteur ne reçoit pas sa propre annonce.
    active.postMessage('changed');
    return;
  }
  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel(key(scope));
    channel.postMessage('changed');
    channel.close();
    return;
  }
  try { localStorage.setItem(key(scope), String(Date.now())); } catch { /* Stockage désactivé */ }
}

export function watchSession(scope: Scope, changed: () => void) {
  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel(key(scope));
    channels.set(scope, channel);
    channel.onmessage = changed;
    return () => {
      channels.delete(scope);
      channel.close();
    };
  }
  const storage = (event: StorageEvent) => {
    if (event.key === key(scope)) changed();
  };
  window.addEventListener('storage', storage);
  return () => window.removeEventListener('storage', storage);
}

// Les cookies sont partagés. Sérialiser connexion, renouvellement et déconnexion.
export async function sessionLock<T>(scope: Scope, operation: () => Promise<T>): Promise<T> {
  if (navigator.locks) return await navigator.locks.request(key(scope), operation);
  return operation();
}
