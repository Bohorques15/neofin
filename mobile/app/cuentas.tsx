import { useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, Platform } from 'react-native';
import { KeyboardAvoidingView, Text, View } from 'uniwind/components';
import { ScreenContainer } from '../src/components/ScreenContainer';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { Card } from '../src/components/Card';
import { Action, Field, FormSheet } from '../src/components/FormSheet';
import { accountBalance, useTransactionsStore, type Account } from '../src/store/transactions';
import { formatUSD, parseMoney } from '../src/lib/format';

export default function CuentasScreen() {
  const { create } = useLocalSearchParams<{ create?: string }>();
  const { accounts, transactions, addAccount, updateAccount, deleteAccount } = useTransactionsStore();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const busy = useRef(false);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('0');
  const [error, setError] = useState('');
  async function save() {
    if (busy.current) return;
    const balance = parseMoney(amount);
    if (!name.trim() || !Number.isFinite(balance)) {
      setError('Escribe un nombre y un saldo válido con hasta dos decimales.');
      return;
    }
    busy.current = true;
    try {
      if (editing) await updateAccount(editing.id, name, balance);
      else await addAccount(name, balance);
      if (create === '1') router.replace('/nueva-transaccion');
      else setOpen(false);
    } catch {
      setError('No se pudo guardar la cuenta. Inténtalo de nuevo.');
    } finally {
      busy.current = false;
    }
  }
  function close() {
    if (busy.current) return;
    if (create === '1') router.back();
    else setOpen(false);
  }

  async function remove(account: Account) {
    if (busy.current) return;
    busy.current = true;
    try {
      await deleteAccount(account.id);
      setOpen(false);
    } catch (error) {
      setError(error instanceof Error && error.message.startsWith('Para eliminar esta cuenta')
        ? error.message : 'No se pudo eliminar la cuenta. Inténtalo de nuevo.');
    } finally {
      busy.current = false;
    }
  }

  const fields = (
    <>
      <Field label="Nombre de la cuenta" value={name} onChange={setName} />
      <Field label="Saldo inicial ($)" numeric value={amount} onChange={setAmount} />
      {error && (
        <Text accessibilityRole="alert" className="text-expense">
          {error}
        </Text>
      )}
      <Action label={editing ? 'Guardar cambios' : 'Guardar cuenta'} onPress={save} />
    </>
  );

  if (create === '1') return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenContainer>
        <ScreenHeader title="Agregar cuenta" actions={[
          { id: 'back', icon: 'arrow-back', label: 'Volver', onPress: close },
        ]} />
        <View className="gap-3">{fields}</View>
      </ScreenContainer>
    </KeyboardAvoidingView>
  );

  return (
    <ScreenContainer>
      <ScreenHeader
        title="Cuentas"
        actions={[
          {
            id: 'back',
            icon: 'arrow-back',
            label: 'Volver a Resumen',
            onPress: () => router.back(),
          },
        ]}
      />
      <View className="gap-3">
        {accounts.map((account) => (
          <Card key={account.id}>
            <Text className="font-semibold text-ink">{account.name}</Text>
            <View className="my-4">
              <Text className="text-sm text-ink-secondary">Saldo disponible</Text>
              <Text className="text-xl font-bold text-ink">
                {formatUSD(accountBalance(account, transactions))}
              </Text>
            </View>
            <Action label="Editar cuenta" icon="pencil-outline" secondary onPress={() => {
              setEditing(account);
              setName(account.name);
              setAmount(String(account.openingBalance));
              setError('');
              setOpen(true);
            }} />
          </Card>
        ))}
        <Action
          label="Agregar cuenta"
          onPress={() => {
            setEditing(null);
            setName('');
            setAmount('0');
            setError('');
            setOpen(true);
          }}
        />
      </View>
      {open && (
        <FormSheet title={editing ? 'Editar cuenta' : 'Agregar cuenta'} onClose={close}>
          {fields}
          {editing && <Action label="Eliminar cuenta" icon="trash-outline" destructive onPress={() => {
            Alert.alert('¿Eliminar cuenta?', editing.name, [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Eliminar', style: 'destructive', onPress: () => void remove(editing) },
            ]);
          }} />}
        </FormSheet>
      )}
    </ScreenContainer>
  );
}
