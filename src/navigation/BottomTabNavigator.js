import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import HomeScreen from '../screens/HomeScreen';
import BusinessStack from './BusinessStack';
import ScreensMore from '../screens/ScreensMore';
import { tabScreenOptions } from '../components/BottomNavigation';

const Tab = createBottomTabNavigator();

export default function BottomTabNavigator() {
  return (
    <Tab.Navigator screenOptions={tabScreenOptions}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Business" component={BusinessStack} />
      <Tab.Screen name="More"  component={ScreensMore} />
    </Tab.Navigator>
  );
}