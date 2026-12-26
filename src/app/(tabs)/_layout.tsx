import { Tabs } from 'expo-router/js-tabs';
import { Icon } from '../../components/icons';
import { color, shadow } from '../../components/theme';
import { haptic } from '../../components/ui';
import { t } from '../../i18n';

export default function TabsLayout() {
  return (
    <Tabs
      screenListeners={{ tabPress: haptic.tap }}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: color.ink,
        tabBarInactiveTintColor: color.soft,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '700' },
        tabBarStyle: { backgroundColor: color.card, borderTopWidth: 0, ...shadow },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.search'), tabBarIcon: ({ focused, size }) => <Icon name="search" size={size} color={focused ? color.ink : color.soft} weight={focused ? 'fill' : 'regular'} /> }} />
      <Tabs.Screen name="allergies" options={{ title: t('tabs.profile'), tabBarIcon: ({ focused, size }) => <Icon name="shield" size={size} color={focused ? color.ink : color.soft} weight={focused ? 'fill' : 'regular'} /> }} />
    </Tabs>
  );
}
