
import React from 'react';
import {
  ScrollView,
  Pressable,
  Text,
  View,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import Page from '../components/Page';

const ITEMS = [
  {
    name: 'Reports',
    label: 'Reports',
    description: 'Sales and performance',
    icon: 'bar-chart-outline',
    color: '#4268C5',
    background: '#E9EEFF',
  },
  {
    name: 'Menu',
    label: 'Menu',
    description: 'Products and categories',
    icon: 'pizza-outline',
    color: '#C87932',
    background: '#FFF0E1',
  },
  {
    name: 'Customers',
    label: 'Customers',
    description: 'Customer records',
    icon: 'people-outline',
    color: '#16866C',
    background: '#E1F5EE',
  },
  {
    name: 'Staff',
    label: 'Staff',
    description: 'Manage your team',
    icon: 'people-circle-outline',
    color: '#8057B7',
    background: '#F0E9FA',
  },
  {
    name: 'Suppliers',
    label: 'Suppliers',
    description: 'Supplier information',
    icon: 'storefront-outline',
    color: '#BB5079',
    background: '#FBEAF0',
  },
  {
    name: 'Purchases',
    label: 'Purchases',
    description: 'Stock and purchases',
    icon: 'cart-outline',
    color: '#2384A7',
    background: '#E5F3F8',
  },
  {
    name: 'Shifts',
    label: 'Shifts',
    description: 'Daily staff shifts',
    icon: 'time-outline',
    color: '#A77527',
    background: '#FFF4DE',
  },
  {
    name: 'Payments',
    label: 'Payments',
    description: 'Payment records',
    icon: 'wallet-outline',
    color: '#27845A',
    background: '#E5F4E9',
  },
];

export default function BusinessScreen({ navigation }) {
  return (
    <Page title="Business">
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        

        <View style={styles.grid}>
          {ITEMS.map((item) => (
            <Pressable
              key={item.name}
              onPress={() => navigation.navigate(item.name)}
              style={({ pressed }) => [
                styles.tile,
                { backgroundColor: item.background },
                pressed && styles.tilePressed,
              ]}
            >
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: item.color },
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={23}
                  color="#FFFFFF"
                />
              </View>

              <Text style={styles.label}>{item.label}</Text>

              <Text style={styles.description}>
                {item.description}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.footer}>
          MUNAFAAPP BUSINESS SUITE
        </Text>
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8F7',
  },

  content: {
    padding: 16,
    paddingBottom: 30,
  },

  intro: {
    marginBottom: 19,
  },

  introTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#183A32',
  },

  introSubtitle: {
    fontSize: 12,
    color: '#84958E',
    marginTop: 5,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },

  tile: {
    width: '48%',
    minHeight: 139,
    borderRadius: 17,
    padding: 13,
    justifyContent: 'flex-start',
    borderWidth: 1,
    borderColor: 'rgba(30,60,50,0.045)',
    shadowColor: '#263E35',
    shadowOpacity: 0.055,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },

  tilePressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.82,
  },

  iconBox: {
    width: 39,
    height: 39,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 11,
  },

  label: {
    fontSize: 14,
    fontWeight: '900',
    color: '#203B34',
  },

  description: {
    fontSize: 10,
    color: '#71827B',
    lineHeight: 14,
    marginTop: 4,
  },

  footer: {
    textAlign: 'center',
    color: '#A6B3AD',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginTop: 25,
  },
});
