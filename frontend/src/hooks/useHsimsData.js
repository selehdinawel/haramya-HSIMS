import { useEffect, useState } from 'react';
import { useAuth } from './useAuth';

export function useStoreRevision() {
  const { store } = useAuth();
  const [rev, setRev] = useState(0);

  useEffect(() => {
    return store.subscribe(() => setRev((r) => r + 1));
  }, [store]);

  return rev;
}
