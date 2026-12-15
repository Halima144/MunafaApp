import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import BusinessScreen from '../screens/BusinessScreen';
import ReportsScreen from '../screens/ReportsScreen';
import MenuScreen from '../screens/MenuScreen';
import CustomersScreen from '../screens/CustomersScreen';
import StaffScreen from '../screens/StaffScreen';
import SuppliersScreen from '../screens/SuppliersScreen';
import PurchasesScreen from '../screens/PurchasesScreen';
import ShiftsScreen from '../screens/ShiftsScreen';
import ScreenPayments from '../screens/ScreenPayments';
import { colors } from '../theme';

const Stack = createNativeStackNavigator();

export default function BusinessStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.ink, fontWeight: '800' },
        headerStyle: { backgroundColor: colors.bg },
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="BusinessHome" component={BusinessScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Reports" component={ReportsScreen} />
      <Stack.Screen name="Menu" component={MenuScreen} />
      <Stack.Screen name="Customers" component={CustomersScreen} />
      <Stack.Screen name="Staff" component={StaffScreen} />
      <Stack.Screen name="Suppliers" component={SuppliersScreen} />
      <Stack.Screen name="Purchases" component={PurchasesScreen} />
      <Stack.Screen name="Shifts" component={ShiftsScreen} />
      <Stack.Screen name="Payments" component={ScreenPayments} />
    </Stack.Navigator>
  );
}