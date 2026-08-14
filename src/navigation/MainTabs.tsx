import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import {
  Home,
  List,
  PiggyBank,
  CreditCard,
  TrendingUp,
} from "lucide-react-native";
import { useTheme } from "../theme/ThemeContext";
import { InicioScreen } from "../modules/inicio/InicioScreen";
import { MovimientosScreen } from "../modules/movimientos/MovimientosScreen";
import { PatrimonioScreen } from "../modules/patrimonio/PatrimonioScreen";
import { DeudasScreen } from "../modules/deudas/DeudasScreen";
import { AnalisisScreen } from "../modules/analisis/AnalisisScreen";
import { TabsParamList } from "./tipos";

const Tabs = createBottomTabNavigator<TabsParamList>();

// Las 5 pestañas del prototipo: Inicio, Movtos., Patrim., Deudas, Análisis.
export function MainTabs() {
  const { C } = useTheme();
  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.blue,
        tabBarInactiveTintColor: C.textSecondary,
        tabBarLabelStyle: { fontSize: 12 },
        tabBarStyle: {
          backgroundColor: C.card,
          borderTopColor: C.separator,
        },
      }}
    >
      <Tabs.Screen
        name="Inicio"
        component={InicioScreen}
        options={{
          tabBarLabel: "Inicio",
          tabBarIcon: ({ color, focused }) => (
            <Home size={21} color={color} strokeWidth={focused ? 2.4 : 1.8} />
          ),
        }}
      />
      <Tabs.Screen
        name="Movimientos"
        component={MovimientosScreen}
        options={{
          tabBarLabel: "Movtos.",
          tabBarIcon: ({ color, focused }) => (
            <List size={21} color={color} strokeWidth={focused ? 2.4 : 1.8} />
          ),
        }}
      />
      <Tabs.Screen
        name="Patrimonio"
        component={PatrimonioScreen}
        options={{
          tabBarLabel: "Patrim.",
          tabBarIcon: ({ color, focused }) => (
            <PiggyBank size={21} color={color} strokeWidth={focused ? 2.4 : 1.8} />
          ),
        }}
      />
      <Tabs.Screen
        name="Deudas"
        component={DeudasScreen}
        options={{
          tabBarLabel: "Deudas",
          tabBarIcon: ({ color, focused }) => (
            <CreditCard size={21} color={color} strokeWidth={focused ? 2.4 : 1.8} />
          ),
        }}
      />
      <Tabs.Screen
        name="Analisis"
        component={AnalisisScreen}
        options={{
          tabBarLabel: "Análisis",
          tabBarIcon: ({ color, focused }) => (
            <TrendingUp size={21} color={color} strokeWidth={focused ? 2.4 : 1.8} />
          ),
        }}
      />
    </Tabs.Navigator>
  );
}
