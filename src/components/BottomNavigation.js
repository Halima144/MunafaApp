import React from 'react';
import { Ionicons } from '@expo/vector-icons';

const ICONS = {
  Home: 'home-outline',
  Business: 'briefcase-outline',
  More: 'ellipsis-horizontal-circle-outline',
};

export const tabScreenOptions = ({ route }) => ({
  headerShown: false,
  tabBarActiveTintColor: '#E65B12',
  tabBarInactiveTintColor: '#8992A5',
  tabBarIcon: ({ color, size }) => (
    <Ionicons name={ICONS[route.name]} size={size} color={color} />
  ),
  tabBarStyle: {
    height: 68,
    paddingTop: 8,
    paddingBottom: 8,
    backgroundColor: '#FFFFFF',
    borderTopColor: '#E9ECF2',
  },
});