import { Tabs } from 'expo-router/js-tabs';
import { TabBar } from '../../src/components/TabBar';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: 'Resumen' }} />
      <Tabs.Screen name="transacciones" options={{ title: 'Transacciones' }} />
      <Tabs.Screen name="presupuestos" options={{ title: 'Presupuestos' }} />
      <Tabs.Screen name="reportes" options={{ title: 'Reportes' }} />
    </Tabs>
  );
}
