import { useEffect } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Text } from 'uniwind/components';
import { Action, FormSheet } from '../src/components/FormSheet';
import { useTransactionsStore } from '../src/store/transactions';

export default function IniciarTransaccionScreen() {
  const { accounts, accountsStatus, retryAccounts } = useTransactionsStore();
  const hasAccounts = accounts.length > 0;

  useEffect(() => {
    if (hasAccounts) router.replace('/nueva-transaccion');
  }, [hasAccounts]);

  if (hasAccounts) return null;

  const close = () => router.back();
  const title = {
    pending: 'Cargando cuentas',
    error: 'No se pudieron cargar las cuentas',
    success: 'Agrega tu primera cuenta',
  }[accountsStatus];

  return (
    <FormSheet inline title={title} onClose={close}>
      {accountsStatus === 'pending' && <ActivityIndicator accessibilityLabel="Cargando cuentas" />}
      {accountsStatus === 'error' && (
        <Action label="Reintentar" icon="refresh-outline" onPress={retryAccounts} />
      )}
      {accountsStatus === 'success' && (
        <>
          <Text className="text-ink-secondary">Necesitas una cuenta para registrar movimientos.</Text>
          <Action label="Crear cuenta" icon="wallet-outline" onPress={() => {
            router.replace({ pathname: '/cuentas', params: { create: '1' } });
          }} />
        </>
      )}
      <Action label="Volver" icon="arrow-back" secondary onPress={close} />
    </FormSheet>
  );
}
