import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, FlatList, ScrollView, Modal, Pressable,
  ActivityIndicator, RefreshControl, StyleSheet,
} from 'react-native';

import DateRangePicker from '../components/DateRangePicker';
import { apiGet } from '../../api';
import { ymd } from '../utils';
import { colors } from '../theme';

const num = (v) => Number(v || 0);
const rs = (v) => {
  const n = Math.round(num(v));
  return `${n < 0 ? '-' : ''}Rs. ${String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
};
const typeName = (t) => ({ dine_in: 'Dine In', takeaway: 'Takeaway', delivery: 'Delivery' }[t] || t || '-');

// SQLite ka time UTC mein hota hai, phone ke local time mein dikhate hain
const dateTime = (s) => {
  if (!s) return '-';
  const d = new Date(`${s.replace(' ', 'T')}Z`);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${d.getHours() % 12 || 12}:${p(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
};

const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return ymd(d);
};

const PRESETS = [
  ['Today', () => ({ from: daysAgo(0), to: daysAgo(0) })],
  ['Yesterday', () => ({ from: daysAgo(1), to: daysAgo(1) })],
  ['Last 7 Days', () => ({ from: daysAgo(6), to: daysAgo(0) })],
  ['This Month', () => {
    const n = new Date();
    return { from: ymd(new Date(n.getFullYear(), n.getMonth(), 1)), to: ymd(n) };
  }],
  ['All Time', () => ({ from: '2020-01-01', to: daysAgo(0) })],
];

const Row = ({ label, value, bold }) => (
  <View style={styles.between}>
    <Text style={[styles.text, bold && styles.bold]}>{label}</Text>
    <Text style={[styles.text, styles.bold]}>{value}</Text>
  </View>
);

const Summary = ({ view, onClose }) => {
  const data = view?.data;
  const shift = data?.shift;
  const closed = shift?.status === 'closed';
  return (
    <Modal visible={!!view} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {view?.loading && <ActivityIndicator color={colors.primary} />}
          {!!view?.error && <Text style={{ color: colors.bad }}>{view.error}</Text>}
          {!!shift && (
            <ScrollView>
              <Text style={styles.title}>Shift #{shift.id} · {shift.cashier_name}</Text>
              <Text style={styles.muted}>Opened: {dateTime(shift.opened_at)}</Text>
              {closed && <Text style={styles.muted}>Closed: {dateTime(shift.closed_at)}</Text>}

              <View style={styles.divider} />
              <Row label="Total orders" value={String(num(data.orders_count))} />
              <Row label="Paid orders" value={String(num(data.paid_orders))} />
              <Row label="Partial orders" value={String(num(data.partial_orders))} />
              <Row label="Unpaid orders" value={String(num(data.unpaid_orders))} />

              <View style={styles.divider} />
              <Row label="Total sales" value={rs(data.total_sales)} bold />
              <Row label="Pending amount" value={rs(data.pending_amount)} />
              <Row label="Opening cash" value={rs(shift.opening_cash)} />
              <Row label="Cash received" value={rs(data.cash_received)} />
              <Row label="Expected cash" value={rs(closed ? shift.expected_cash : data.expected_cash)} bold />
              {closed && (
                <>
                  <Row label="Counted (closing) cash" value={rs(shift.closing_cash)} />
                  <Row label="Difference" value={rs(shift.difference)} />
                </>
              )}
              {!!shift.notes && <Text style={styles.muted}>Notes: {shift.notes}</Text>}

              {!!data.by_type?.length && (
                <>
                  <View style={styles.divider} />
                  <Text style={styles.title}>Order Types</Text>
                  {data.by_type.map((t) => (
                    <Row key={t.order_type} label={`${typeName(t.order_type)} (${t.orders})`} value={rs(t.sales)} />
                  ))}
                </>
              )}
            </ScrollView>
          )}
          <Pressable style={styles.button} onPress={onClose}>
            <Text style={styles.buttonText}>Close</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

export default function ShiftsScreen() {
  const [range, setRange] = useState(() => PRESETS[0][1]());
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState(null);
  const requestNo = useRef(0);

  const load = useCallback(async () => {
    const mine = ++requestNo.current;
    setLoading(true);
    setError('');
    try {
      const data = await apiGet(`/shifts?from=${range.from}&to=${range.to}`);
      if (mine !== requestNo.current) return;
      setShifts(Array.isArray(data) ? data : []);
    } catch (e) {
      if (mine !== requestNo.current) return;
      setShifts([]);
      setError(e.message);
    } finally {
      if (mine === requestNo.current) setLoading(false);
    }
  }, [range]);

  useEffect(() => { load(); }, [load]);

  const openSummary = async (id) => {
    setView({ loading: true });
    try {
      setView({ data: await apiGet(`/shifts/${id}/summary`) });
    } catch (e) {
      setView({ error: e.message });
    }
  };

  return (
    <>
      <FlatList
        style={{ backgroundColor: colors.bg }}
        contentContainerStyle={{ padding: 16 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colors.primary} />}
        data={loading ? [] : shifts}
        keyExtractor={(s) => String(s.id)}
        ListHeaderComponent={
          <View>
            <DateRangePicker from={range.from} to={range.to} onChange={(from, to) => setRange({ from, to })} />
            <View style={styles.chips}>
              {PRESETS.map(([label, make]) => {
                const r = make();
                const active = r.from === range.from && r.to === range.to;
                return (
                  <Pressable key={label} style={[styles.chip, active && styles.chipActive]} onPress={() => setRange(r)}>
                    <Text style={[styles.text, active && { color: '#fff' }]}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>
            {loading && <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} />}
            {!!error && <Text style={{ color: colors.bad, marginTop: 14 }}>{error}</Text>}
          </View>
        }
        ListEmptyComponent={!loading && !error ? <Text style={[styles.muted, { marginTop: 14 }]}>Is range mein koi shift nahi.</Text> : null}
        renderItem={({ item: s }) => (
          <View style={styles.card}>
            <View style={styles.between}>
              <Text style={styles.title}>Shift #{s.id} · {s.cashier_name}</Text>
              <Text style={[styles.badge, s.status === 'open' && styles.badgeOpen]}>{s.status}</Text>
            </View>
            <Text style={styles.muted}>Opened: {dateTime(s.opened_at)}</Text>
            {!!s.closed_at && <Text style={styles.muted}>Closed: {dateTime(s.closed_at)}</Text>}
            <View style={{ marginTop: 8 }}>
              <Row label="Opening" value={rs(s.opening_cash)} />
              <Row label="Sales" value={rs(s.live_sales)} />
            </View>
            <Pressable style={styles.button} onPress={() => openSummary(s.id)}>
              <Text style={styles.buttonText}>Summary</Text>
            </Pressable>
          </View>
        )}
      />
      <Summary view={view} onClose={() => setView(null)} />
    </>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e7eb' },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#e5e7eb', marginTop: 12 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 3 },
  title: { fontSize: 15, fontWeight: '800', color: colors.ink },
  text: { fontSize: 13, color: colors.ink },
  bold: { fontWeight: '800' },
  muted: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  badge: { fontSize: 12, fontWeight: '700', color: '#4b5563', backgroundColor: '#f3f4f6', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, overflow: 'hidden' },
  badgeOpen: { color: '#15803d', backgroundColor: '#dcfce7' },
  button: { backgroundColor: colors.ink, borderRadius: 10, padding: 12, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontWeight: '700' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 18, maxHeight: '85%' },
  divider: { height: 1, backgroundColor: '#e5e7eb', marginVertical: 10 },
});