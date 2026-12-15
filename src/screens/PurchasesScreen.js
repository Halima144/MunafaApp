import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, FlatList, ScrollView, Pressable,
  ActivityIndicator, RefreshControl, StyleSheet,
} from 'react-native';

import DateRangePicker from '../components/DateRangePicker';
import { apiGet } from '../../api';
import { ymd } from '../utils';
import { colors } from '../theme';

const num = (v) => Number(v || 0);
const rs = (v) => {
  const n = Math.round(num(v) * 100) / 100;
  const [whole, dec] = String(Math.abs(n)).split('.');
  return `${n < 0 ? '-' : ''}Rs. ${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}${dec ? `.${dec}` : ''}`;
};

const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return ymd(d);
};

const monthRange = () => {
  const n = new Date();
  return { from: ymd(new Date(n.getFullYear(), n.getMonth(), 1)), to: ymd(n) };
};

const PRESETS = [
  ['Today', () => ({ from: daysAgo(0), to: daysAgo(0) })],
  ['Last 7 Days', () => ({ from: daysAgo(6), to: daysAgo(0) })],
  ['This Month', monthRange],
  ['All', () => ({ from: '2020-01-01', to: daysAgo(0) })],
];

const Chip = ({ label, active, onPress }) => (
  <Pressable style={[styles.chip, active && styles.chipActive]} onPress={onPress}>
    <Text style={[styles.text, active && { color: '#fff' }]}>{label}</Text>
  </Pressable>
);

const Total = ({ label, value, color }) => (
  <View style={styles.card}>
    <Text style={styles.muted}>{label}</Text>
    <Text style={[styles.big, { color }]}>{value}</Text>
  </View>
);

export default function PurchasesScreen() {
  const [range, setRange] = useState(monthRange);
  const [supplierId, setSupplierId] = useState(null); // null = sab suppliers
  const [all, setAll] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestNo = useRef(0);

  const load = useCallback(async () => {
    const mine = ++requestNo.current;
    setLoading(true);
    setError('');
    try {
      const [data, sups] = await Promise.all([
        apiGet(`/purchases?from=${range.from}&to=${range.to}`),
        apiGet('/suppliers'),
      ]);
      if (mine !== requestNo.current) return;
      const list = Array.isArray(data) ? data : data?.purchases;
      if (!Array.isArray(list)) throw new Error('Purchases ka data sahi format mein nahi aaya.');
      setAll(list);
      setSuppliers(Array.isArray(sups) ? sups : []);
    } catch (e) {
      if (mine !== requestNo.current) return;
      setAll([]);
      setError(e.message);
    } finally {
      if (mine === requestNo.current) setLoading(false);
    }
  }, [range]);

  useEffect(() => { load(); }, [load]);

  // Filter yahan bhi lagta hai taake date aur supplier hamesha sahi rahein
  const purchases = all.filter((p) => {
    const day = String(p.purchase_date || '').slice(0, 10);
    return day >= range.from && day <= range.to && (!supplierId || p.supplier_id === supplierId);
  });

  const total = purchases.reduce((s, p) => s + num(p.total_amount), 0);
  const paid = purchases.reduce((s, p) => s + num(p.paid_amount), 0);
  const nameOf = (p) => suppliers.find((s) => s.id === p.supplier_id)?.name || p.supplier_name || 'Unknown';

  return (
    <FlatList
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 16 }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colors.primary} />}
      data={loading ? [] : purchases}
      keyExtractor={(p) => String(p.id)}
      ListHeaderComponent={
        <View>
          <DateRangePicker from={range.from} to={range.to} onChange={(from, to) => setRange({ from, to })} />
          <View style={styles.chips}>
            {PRESETS.map(([label, make]) => {
              const r = make();
              return (
                <Chip key={label} label={label} active={r.from === range.from && r.to === range.to} onPress={() => setRange(r)} />
              );
            })}
          </View>

          <Text style={[styles.muted, { marginTop: 12, marginBottom: 6 }]}>Supplier</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Chip label="Sab suppliers" active={!supplierId} onPress={() => setSupplierId(null)} />
              {suppliers.map((s) => (
                <Chip key={s.id} label={s.name} active={s.id === supplierId} onPress={() => setSupplierId(s.id)} />
              ))}
            </View>
          </ScrollView>

          <Total label="TOTAL PURCHASES" value={loading ? '...' : rs(total)} color={colors.ink} />
          <Total label="PAID" value={loading ? '...' : rs(paid)} color="#16a34a" />
          <Total label="BAQAYA (DUE)" value={loading ? '...' : rs(total - paid)} color={colors.bad} />

          <Text style={[styles.title, { marginTop: 18 }]}>Purchases ({purchases.length})</Text>
          {loading && <ActivityIndicator color={colors.primary} style={{ marginTop: 20 }} />}
          {!!error && <Text style={{ color: colors.bad, marginTop: 8 }}>{error}</Text>}
        </View>
      }
      ListEmptyComponent={!loading && !error ? <Text style={styles.muted}>Is range mein koi purchase nahi mili.</Text> : null}
      renderItem={({ item: p }) => (
        <View style={styles.card}>
          <View style={styles.between}>
            <Text style={[styles.title, { flex: 1 }]}>{nameOf(p)}</Text>
            <Text style={styles.title}>{rs(p.total_amount)}</Text>
          </View>
          <Text style={styles.muted}>{String(p.purchase_date || '').slice(0, 10)}</Text>
          <Text style={styles.muted}>Paid: {rs(p.paid_amount)} · Baqaya: {rs(num(p.total_amount) - num(p.paid_amount))}</Text>
          {!!p.notes && <Text style={styles.muted}>{p.notes}</Text>}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e7eb' },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#e5e7eb', marginTop: 12 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 15, fontWeight: '800', color: colors.ink },
  big: { fontSize: 22, fontWeight: '800', marginTop: 6 },
  text: { fontSize: 13, color: colors.ink },
  muted: { fontSize: 12, color: '#6b7280', marginTop: 4 },
});