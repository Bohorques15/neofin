import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'uniwind/components';
import { Card } from '../src/components/Card';
import { CategoryIconPicker } from '../src/components/CategoryIconPicker';
import { Action, Field, FormSheet } from '../src/components/FormSheet';
import { IconBadge } from '../src/components/IconBadge';
import { ScreenContainer } from '../src/components/ScreenContainer';
import { ScreenHeader } from '../src/components/ScreenHeader';
import type { Category } from '../src/data/mock';
import { useBudgetsStore } from '../src/store/budgets';

function EditCategory({ category, onClose }: { category: Category; onClose: () => void }) {
  const editCategory = useBudgetsStore((state) => state.editCategory);
  const [name, setName] = useState(category.name);
  const [description, setDescription] = useState(category.description);
  const [icon, setIcon] = useState(category.icon);
  const [error, setError] = useState('');

  function save() {
    const message = editCategory(category.id, { name, description, icon });
    if (message) setError(message);
    else onClose();
  }

  return (
    <FormSheet title="Editar categoría" onClose={onClose}>
      <Field label="Nombre de la categoría" value={name} onChange={setName} />
      <Field label="Descripción (opcional)" value={description} onChange={setDescription} />
      <CategoryIconPicker value={icon} onChange={setIcon} />
      {error ? <Text accessibilityRole="alert" className="text-expense">{error}</Text> : null}
      <Action label="Guardar cambios" onPress={save} />
    </FormSheet>
  );
}

export default function CategoriasScreen() {
  const categories = useBudgetsStore((state) => state.categories);
  const [selected, setSelected] = useState<Category | null>(null);

  return (
    <ScreenContainer>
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
      {selected && <EditCategory category={selected} onClose={() => setSelected(null)} />}
    </ScreenContainer>
  );
}
