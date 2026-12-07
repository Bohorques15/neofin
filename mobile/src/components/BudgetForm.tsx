import { useState } from 'react';
import { Pressable, Text, View } from 'uniwind/components';
import { findCategoryByName, useBudgetsStore, type Interval } from '../store/budgets';
import { Action, Field, FormSheet } from './FormSheet';
import { SegmentedControl } from './SegmentedControl';
import { CategoryIconPicker } from './CategoryIconPicker';
import { IconBadge } from './IconBadge';
import type { IconName } from '../lib/icons';
import { parseMoney } from '../lib/format';

export function BudgetForm({ category, onClose }: { category: boolean; onClose: () => void }) {
  const state = useBudgetsStore();
  const period = state.periods.find((item) => item.id === state.selectedId)!;
  const [month, setMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const [interval, setInterval] = useState<Interval>('mensual');
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<IconName>('pricetag');
  const existing = category ? findCategoryByName(state.categories, name) : undefined;
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  async function save() {
    const limit = parseMoney(amount);
    if (!(limit > 0) || (category && !name.trim())) {
      setError('Completa los campos e introduce un límite mayor que cero.');
      return;
    }
    try {
      if (category) await state.addCategory(name, limit, icon);
      else await state.addPeriod(month, interval, limit);
      onClose();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'No se pudo guardar el presupuesto.');
    }
  }
  function moveMonth(offset: number) {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  }
  return (
    <FormSheet
      title={category ? 'Nueva categoría de presupuesto' : 'Nuevo presupuesto'}
      onClose={onClose}
    >
      {category ? (
        <>
          <Text className="text-ink-secondary">{period?.label}</Text>
          <Field label="Nombre de la categoría" value={name} onChange={setName} />
          <View className="flex-row flex-wrap gap-2">
            {state.categories
              .filter((item) => !period?.allocations.some((row) => row.categoryId === item.id))
              .map((item) => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  onPress={() => setName(item.name)}
                  className="rounded-pill bg-canvas px-3 py-2"
                >
                  <Text className="text-ink">{item.name}</Text>
                </Pressable>
              ))}
          </View>
          {existing ? (
            <View className="flex-row items-center gap-2">
              <IconBadge icon={existing.icon} color={existing.color} />
              <Text className="flex-1 text-ink-secondary">Icono actual de {existing.name}</Text>
            </View>
          ) : <CategoryIconPicker value={icon} onChange={setIcon} />}
        </>
      ) : (
        <>
          <SegmentedControl
            options={[
              { value: 'mensual', label: 'Mensual' },
              { value: 'quincenal', label: 'Quincenal' },
            ]}
            value={interval === 'mensual' ? 'mensual' : 'quincenal'}
            onChange={(value) => setInterval(value === 'mensual' ? 'mensual' : 'primera')}
          />
          <View className="flex-row items-center justify-between">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Mes anterior"
              className="p-3"
              onPress={() => moveMonth(-1)}
            >
              <Text>‹</Text>
            </Pressable>
            <Text className="font-bold text-ink">
              {month.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Mes siguiente"
              className="p-3"
              onPress={() => moveMonth(1)}
            >
              <Text>›</Text>
            </Pressable>
          </View>
          {interval !== 'mensual' && (
            <SegmentedControl
              options={[
                { value: 'primera', label: '1–15' },
                {
                  value: 'segunda',
                  label: `16–${new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()}`,
                },
              ]}
              value={interval}
              onChange={setInterval}
            />
          )}
        </>
      )}
      <Field label="Límite ($)" numeric value={amount} onChange={setAmount} />
      {error && (
        <Text accessibilityRole="alert" className="text-expense">
          {error}
        </Text>
      )}
      <Action label={category ? 'Guardar categoría' : 'Guardar presupuesto'} onPress={save} />
    </FormSheet>
  );
}
