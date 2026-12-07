import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SOFT_SHADOW } from '../src/components/tokens';
import { useRef, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'uniwind/components';
import { Card } from '../src/components/Card';
import { CategoryIconPicker } from '../src/components/CategoryIconPicker';
import { Action, Field, FormSheet } from '../src/components/FormSheet';
import { IconBadge } from '../src/components/IconBadge';
import { ScreenContainer } from '../src/components/ScreenContainer';
import { ScreenHeader } from '../src/components/ScreenHeader';
import type { Category } from '../src/data/models';
import { useBudgetsStore } from '../src/store/budgets';

function CategoryForm({ category, onClose }: { category?: Category; onClose: () => void }) {
  const { createCategory, editCategory } = useBudgetsStore();
  const saving = useRef(false);
  const [pending, setPending] = useState(false);
  const [name, setName] = useState(category?.name ?? '');
  const [description, setDescription] = useState(category?.description ?? '');
  const [icon, setIcon] = useState(category?.icon ?? 'pricetag');
  const [error, setError] = useState('');

  async function save() {
    if (saving.current) return;
    if (!name.trim() || name.trim().length > 160 || description.trim().length > 1000) {
      setError('Escribe un nombre de hasta 160 caracteres y una descripción de hasta 1000.');
      return;
    }
    saving.current = true;
    setPending(true);
    setError('');
    try {
      const details = { name: name.trim(), description: description.trim(), icon };
      if (category) await editCategory(category.id, details);
      else await createCategory(details);
      onClose();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'No se pudo guardar la categoría.');
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  return (
    <FormSheet title={category ? 'Editar categoría' : 'Nueva categoría'}
      onClose={() => { if (!saving.current) onClose(); }}>
      <Field label="Nombre de la categoría" value={name} onChange={setName} />
      <Field label="Descripción (opcional)" value={description} onChange={setDescription} />
      <CategoryIconPicker value={icon} onChange={setIcon} />
      {error ? <Text accessibilityRole="alert" className="text-expense">{error}</Text> : null}
      <Action label={pending ? 'Guardando…' : category ? 'Guardar cambios' : 'Guardar categoría'} onPress={save} />
    </FormSheet>
  );
}

export default function CategoriasScreen() {
  const { categories, isLoading, isError, retry } = useBudgetsStore();
  const [selected, setSelected] = useState<Category | 'new' | null>(null);
  const { bottom } = useSafeAreaInsets();

  return (
    <View className="flex-1">
      <ScreenContainer clearance={bottom + 80}>
        {isLoading && <Text>Cargando categorías…</Text>}
        {isError && <Text onPress={() => void retry()}>No se pudieron cargar las categorías. Reintentar</Text>}
        <ScreenHeader title="Categorías" actions={[
          { id: 'back', icon: 'arrow-back', label: 'Volver a Resumen', onPress: () => router.back() },
        ]} />
        <View className="gap-3">
          {categories.map((category) => (
            <Pressable
              key={category.id}
              accessibilityRole="button"
              accessibilityLabel={`Editar categoría ${category.name}`}
              onPress={() => setSelected(category)}
            >
              <Card className="flex-row items-center gap-3">
                <IconBadge icon={category.icon} color={category.color} />
                <View className="min-w-0 flex-1 gap-1">
                  <Text className="font-semibold text-ink">{category.name}</Text>
                  {category.description ? (
                    <Text className="text-sm text-ink-secondary">{category.description}</Text>
                  ) : null}
                </View>
                <Ionicons name="create-outline" size={18} color="#64748B" />
              </Card>
            </Pressable>
          ))}
        </View>
      </ScreenContainer>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Agregar categoría"
        onPress={() => setSelected('new')}
        className="absolute right-5 h-14 w-14 items-center justify-center rounded-pill bg-primary"
        style={[SOFT_SHADOW, { bottom: bottom + 12 }]}
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </Pressable>
      {selected && <CategoryForm category={selected === 'new' ? undefined : selected} onClose={() => setSelected(null)} />}
    </View>
  );
}
