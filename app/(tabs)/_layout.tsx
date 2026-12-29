import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { useWide, type IconName } from '@/components/ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { font, useColors } from '@/lib/theme';

const TABS: [name: string, title: string, icon: IconName][] = [
  ['index', 'Today', 'layers'], ['food', 'Food', 'restaurant'], ['move', 'Move', 'walk'], ['trends', 'Trends', 'stats-chart'], ['coach', 'Coach', 'chatbubble-ellipses'],
];

export default function TabLayout() {
  const c = useColors();
  const wide = useWide();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs screenOptions={{
      headerShown: false, tabBarActiveTintColor: c.brand, tabBarInactiveTintColor: c.soft, tabBarActiveBackgroundColor: wide ? c.tint : 'transparent', sceneStyle: { backgroundColor: c.bg },
      tabBarLabelStyle: { fontFamily: font.medium, fontSize: wide ? 15 : 12 },
      tabBarPosition: wide ? 'left' : 'bottom', tabBarLabelPosition: wide ? 'beside-icon' : 'below-icon',
      tabBarStyle: { backgroundColor: c.surface, borderColor: c.line, ...(wide ? { minWidth: 200, paddingTop: 24 } : { height: 62 + bottom, paddingTop: 4 }) },
    }}>
      {TABS.map(([name, title, icon]) => (
        <Tabs.Screen key={name} name={name} options={{ title, tabBarAccessibilityLabel: title, tabBarIcon: ({ color, focused }) => <Ionicons size={22} name={focused ? icon : (`${icon}-outline` as IconName)} color={color} /> }} />
      ))}
    </Tabs>
  );
}
