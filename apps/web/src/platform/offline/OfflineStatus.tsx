import { useOfflineStatus } from './useOfflineStatus';

function Register() {
  useOfflineStatus();
  return null;
}

/**
 * Mounts the service-worker registration in production builds only; development and unit tests run without a
 * worker (doc 11 §A.3), and the badge then stays hidden ('unknown').
 */
export const OfflineStatus = import.meta.env.PROD ? Register : () => null;
