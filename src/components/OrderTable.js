import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, shadow } from '../theme';
import { money } from '../utils';

export default function OrderTable({ orders = [] }) {
  if (!orders.length) {
    return (
      <View style={[styles.box, shadow]}>
        <Text style={styles.empty}>No orders in this period.</Text>
      </View>
    );
  }
  return (
    <View style={[styles.box, shadow]}>
      {orders.map((o, i) => (
        <View key={`${o.id}-${i}`} style={[styles.row, i > 0 && styles.divider]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.id}>Order #{o.id}</Text>
            <Text style={styles.meta} numberOfLines={1}>
              {[o.customer, o.type, o.time].filter(Boolean).join('  |  ')}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.total}>{money(o.total)}</Text>
            {!!o.status && <Text style={styles.status}>{o.status}</Text>}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.card, borderRadius: 14, paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  id: { fontSize: 15, fontWeight: '700', color: colors.ink },
  meta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  total: { fontSize: 15, fontWeight: '800', color: colors.ink },
  status: { fontSize: 12, color: colors.primary, marginTop: 2 },
  empty: { color: colors.muted, textAlign: 'center', paddingVertical: 24 },
});