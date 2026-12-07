import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { Pressable, Text } from 'uniwind/components';
import { api, auth } from '../lib/api';
import { ScreenContainer } from './ScreenContainer';

export function Wallet({ children }: { children: ReactNode }) {
  const wallet = useQuery({
    queryKey: ['wallet'],
    staleTime: Infinity,
    queryFn: () => api('/wallet', 'POST', { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
  });
  if (wallet.isSuccess) return children;
  return <ScreenContainer>
    <Text>{wallet.isError ? 'No se pudo abrir la cartera.' : 'Abriendo tu cartera…'}</Text>
    {wallet.isError && (
      <Pressable accessibilityRole="button" onPress={() => void wallet.refetch()}>
        <Text className="font-semibold text-primary">Reintentar</Text>
      </Pressable>
    )}
  </ScreenContainer>;
}

export function SessionGate({ children }: { children: (signedIn: boolean) => ReactNode }) {
  const [session, setSession] = useState<string | null | undefined>(auth ? undefined : null);
  const client = useMemo(() => new QueryClient(), [session]);
  useEffect(() => () => client.clear(), [client]);

  useEffect(() => {
    if (!auth) return;
    let active = true;
    const unsubscribe = auth.subscribe(setSession);
    void auth.restore().then(
      (token) => { if (active) setSession(token); },
      () => { if (active) setSession(null); },
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);
  if (session === undefined) {
    return <ScreenContainer><Text className="text-ink">Comprobando sesión…</Text></ScreenContainer>;
  }

  return <QueryClientProvider client={client}>{children(Boolean(session))}</QueryClientProvider>;
}
