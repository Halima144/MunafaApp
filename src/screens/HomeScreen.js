
import React, { useCallback, useState } from 'react';
import {
  ScrollView,
  View,
  Text,
  Image,
  Pressable,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import Logo from '../../assets/logo4.png';
import Page from '../components/Page';
import OrderTable from '../components/OrderTable';
import { getSalesReport } from '../../api';
import { summarize, money } from '../utils';

const C = {
  navy: '#183A32',
  green: '#19A875',
  background: '#F5F8F7',
  muted: '#84958E',
  white: '#FFFFFF',
};

const STAT_ITEMS = [
  {
    key: 'sales',
    label: 'Total Sales',
    icon: 'wallet-outline',
    color: '#187B61',
    background: '#E3F4ED',
  },
  {
    key: 'orders',
    label: 'Total Orders',
    icon: 'receipt-outline',
    color: '#4268C5',
    background: '#E9EEFF',
  },
  {
    key: 'average',
    label: 'Average Order',
    icon: 'trending-up-outline',
    color: '#BB7929',
    background: '#FFF2DF',
  },
];

function DashboardStat({ item, value }) {
  return (
    <View
      style={[
        styles.statCard,
        { backgroundColor: item.background },
      ]}
    >
      <View
        style={[
          styles.statIcon,
          { backgroundColor: item.color },
        ]}
      >
        <Ionicons
          name={item.icon}
          size={21}
          color="#FFFFFF"
        />
      </View>

      <View style={styles.statDetails}>
        <Text style={styles.statLabel}>
          {item.label}
        </Text>

        <Text
          style={[styles.statValue, { color: item.color }]}
          numberOfLines={1}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}
const getTodayDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};
export default function HomeScreen() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
     const today = getTodayDate();
const report = await getSalesReport(today, today);
setStats(summarize(report));
    } catch (e) {
      setError(e.message);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <Page title="Today">
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={C.green}
          />
        }
      >
        {/* Brand Header */}
        <View style={styles.brandHeader}>
          <View style={styles.brandLeft}>
            <View style={styles.logoCircle}>
              <Image
                source={Logo}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>

            <View style={styles.brandTextArea}>
              <View style={styles.brandRow}>
                <Text style={styles.brandMunafa}>
                  Munafa
                </Text>

                <Text style={styles.brandApp}>
                  App
                </Text>
              </View>

              <Text style={styles.brandCaption}>
                BUSINESS MADE SIMPLE
              </Text>
            </View>
          </View>
        </View>

        {/* Overview */}
        <View style={styles.heading}>
          <Text style={styles.headingTitle}>
            Overview
          </Text>

          <Text style={styles.headingSubtitle}>
            Your business at a glance
          </Text>
        </View>

        {/* Error */}
        {!!error && (
          <View style={styles.errorBox}>
            <Ionicons
              name="alert-circle-outline"
              size={19}
              color="#DC3545"
            />

            <Text style={styles.error}>
              {error}
            </Text>

            <Pressable onPress={load} hitSlop={10}>
              <Text style={styles.retry}>Retry</Text>
            </Pressable>
          </View>
        )}

        {/* Loading */}
        {!stats && !error && (
          <ActivityIndicator
            color={C.green}
            size="large"
            style={{ marginTop: 45 }}
          />
        )}

        {!!stats && (
          <>
            {/* Statistics */}
            <View style={styles.statsGrid}>
              {STAT_ITEMS.map((item) => {
                let value = '';

                if (item.key === 'sales') {
                  value = money(stats.total);
                } else if (item.key === 'orders') {
                  value = String(stats.count);
                } else {
                  value = money(stats.average);
                }

                return (
                  <DashboardStat
                    key={item.key}
                    item={item}
                    value={value}
                  />
                );
              })}
            </View>
          
          </>
        )}

        <Text style={styles.bottomBrand}>
          POWERED BY MUNAFAAPP
        </Text>
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.background,
  },

  content: {
    padding: 16,
    paddingBottom: 35,
  },

  brandHeader: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: '#E8EFEB',
    shadowColor: '#263E35',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },

  brandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  logoCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#DCEFE6',
  },

  logo: {
    width: 48,
    height: 48,
  },

  brandTextArea: {
    flex: 1,
  },

  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  brandMunafa: {
    color: '#183A32',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.7,
  },

  brandApp: {
    color: '#19A875',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.7,
  },

  brandCaption: {
    color: '#84958E',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.3,
    marginTop: 4,
  },

  heading: {
    marginBottom: 19,
  },

  headingTitle: {
    fontSize: 25,
    fontWeight: '900',
    color: C.navy,
    letterSpacing: -0.5,
  },

  headingSubtitle: {
    fontSize: 13,
    color: C.muted,
    marginTop: 5,
  },

  statsGrid: {
    gap: 11,
  },

  statCard: {
    minHeight: 100,
    borderRadius: 17,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderColor: '#E8EFEB',
    shadowColor: '#263E35',
    shadowOpacity: 0.04,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },

  statIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },

  statDetails: {
    flex: 1,
  },

  statLabel: {
    color: '#73847D',
    fontSize: 12,
    fontWeight: '700',
  },

  statValue: {
    fontSize: 21,
    fontWeight: '900',
    marginTop: 5,
  },

  sectionHeader: {
    marginTop: 27,
    marginBottom: 13,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: C.navy,
  },

  sectionSubtitle: {
    fontSize: 12,
    color: C.muted,
    marginTop: 5,
  },

  orderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E8EFEB',
    shadowColor: '#263E35',
    shadowOpacity: 0.045,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
    overflow: 'hidden',
  },

  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF0F0',
    borderRadius: 12,
    padding: 12,
    gap: 8,
    marginBottom: 15,
  },

  error: {
    color: '#DC3545',
    fontSize: 12,
    flex: 1,
  },

  retry: {
    color: '#4268C5',
    fontWeight: '900',
  },

  bottomBrand: {
    textAlign: 'center',
    color: '#A6B3AD',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.8,
    marginTop: 30,
  },
});
