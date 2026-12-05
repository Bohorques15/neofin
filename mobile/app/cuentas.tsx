import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'uniwind/components';
import { ScreenContainer } from '../src/components/ScreenContainer';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { Card } from '../src/components/Card';
import { Action, Field, FormSheet } from '../src/components/FormSheet';
import { accountBalance, useTransactionsStore } from '../src/store/transactions';
import { formatUSD, parseMoney } from '../src/lib/format';

export default function CuentasScreen() {
  const { accounts, transactions, addAccount } = useTransactionsStore();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('0');
  const [error, setError] = useState('');
  function save() {
    const balance = parseMoney(amount);
    if (!name.trim() || !Number.isFinite(balance)) {
      setError('Escribe un nombre y un saldo válido con hasta dos decimales.');
      return;
    }
    addAccount(name, balance);
    setOpen(false);
  }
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
            <Text className="mt-2 text-sm text-ink-secondary">Saldo disponible</Text>
            <Text className="text-xl font-bold text-ink">
              {formatUSD(accountBalance(account, transactions))}
            </Text>
          </Card>
        ))}
        <Action
          label="Agregar cuenta"
          onPress={() => {
            setName('');
            setAmount('0');
            setError('');
            setOpen(true);
          }}
        />
      </View>
      {open && (
        <FormSheet title="Agregar cuenta" onClose={() => setOpen(false)}>
          <Field label="Nombre de la cuenta" value={name} onChange={setName} />
          <Field label="Saldo inicial ($)" numeric value={amount} onChange={setAmount} />
          {error && (
            <Text accessibilityRole="alert" className="text-expense">
              {error}
            </Text>
          )}
          <Action label="Guardar cuenta" onPress={save} />
        </FormSheet>
      )}
    </ScreenContainer>
  );
}
