import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, TextInput, FlatList, ScrollView, Modal, Pressable, Alert,
  KeyboardAvoidingView, Platform, ActivityIndicator, RefreshControl, StyleSheet,
} from 'react-native';

import DateRangePicker from '../components/DateRangePicker';
import { apiGet, apiPost, apiDelete } from '../../api';
import { ymd } from '../utils';
import { colors } from '../theme';

const METHODS = ['Cash', 'Bank Transfer', 'Easypaisa / JazzCash', 'Cheque'];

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

/* ---------- New payment ---------- */
function PaymentForm({ suppliers, defaultSupplier, onClose, onSaved }) {
  const [supplierId, setSupplierId] = useState(defaultSupplier);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(daysAgo(0));
  const [method, setMethod] = useState('Cash');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const supplier = suppliers.find((s) => s.id === supplierId);

  const submit = async () => {
    const bad = (m) => Alert.alert('Check karein', m);
    if (!supplierId) return bad('Supplier select karein.');
    if (!(Number(amount) > 0)) return bad('Raqam 0 se zyada likhein.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return bad('Date YYYY-MM-DD format mein likhein.');

    setBusy(true);
    try {
      await apiPost('/payments', {
        supplier_id: supplierId, amount: Number(amount), payment_date: date, method, notes,
      });
      onSaved();
    } catch (e) {
      Alert.alert('Payment save nahi hui', e.message);
      setBusy(false);
    }
    return null;
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.sheet}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={styles.title}>New Payment (supplier ko)</Text>

            <Text style={styles.label}>Supplier</Text>
            {!suppliers.length && <Text style={{ color: colors.bad }}>Pehle Suppliers screen mein kam az kam ek supplier add karein.</Text>}
            <View style={styles.chips}>
              {suppliers.map((s) => (
                <Chip key={s.id} label={s.name} active={s.id === supplierId} onPress={() => setSupplierId(s.id)} />
              ))}
            </View>
            {!!supplier && <Text style={styles.muted}>Baqaya: {rs(supplier.balance)}</Text>}

            <Text style={styles.label}>Raqam</Text>
            <TextInput style={styles.input} value={amount} onChangeText={setAmount} keyboardType="numeric" />

            <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
            <TextInput style={styles.input} value={date} onChangeText={setDate} />

            <Text style={styles.label}>Method</Text>
            <View style={styles.chips}>
              {METHODS.map((m) => <Chip key={m} label={m} active={m === method} onPress={() => setMethod(m)} />)}
            </View>

            <Text style={styles.label}>Notes (optional)</Text>
            <TextInput style={styles.input} value={notes} onChangeText={setNotes} />

            <Pressable style={[styles.button, { backgroundColor: '#16a34a', opacity: busy ? 0.5 : 1 }]} onPress={submit} disabled={busy}>
              <Text style={styles.buttonText}>{busy ? 'Saving...' : 'Save Payment'}</Text>
            </Pressable>
            <Pressable style={[styles.button, { backgroundColor: '#6b7280' }]} onPress={onClose} disabled={busy}>
              <Text style={styles.buttonText}>Cancel</Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/* ---------- screen ---------- */
export default function ScreenPayments() {
  const [range, setRange] = useState(monthRange);
  const [supplierId, setSupplierId] = useState(null); // null = sab suppliers
  const [payments, setPayments] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const requestNo = useRef(0);

  const load = useCallback(async () => {
    const mine = ++requestNo.current;
    setLoading(true);
    setError('');
    try {
      const filter = supplierId ? `&supplier_id=${supplierId}` : '';
      const [list, sups] = await Promise.all([
        apiGet(`/payments?from=${range.from}&to=${range.to}${filter}`),
        apiGet('/suppliers'),
      ]);
      if (mine !== requestNo.current) return;
      setPayments(Array.isArray(list) ? list : []);
      setSuppliers(Array.isArray(sups) ? sups : []);
    } catch (e) {
      if (mine !== requestNo.current) return;
      setPayments([]);
      setError(e.message);
    } finally {
      if (mine === requestNo.current) setLoading(false);
    }
  }, [range, supplierId]);

  useEffect(() => { load(); }, [load]);

  const remove = (p) => Alert.alert('Delete?', `${p.supplier_name} ki ${rs(p.amount)} payment delete karein?`, [
    { text: 'Nahi', style: 'cancel' },
    {
      text: 'Delete',
      style: 'destructive',
      onPress: async () => {
        try {
          await apiDelete(`/payments/${p.id}`);
          await load();
        } catch (e) {
          Alert.alert('Delete nahi hui', e.message);
        }
      },
    },
  ]);

  const paidTotal = payments.reduce((sum, p) => sum + num(p.amount), 0);
  const balanceTotal = suppliers.reduce((sum, s) => sum + num(s.balance), 0);

  return (
    <>
      <FlatList
        style={{ backgroundColor: colors.bg }}
        contentContainerStyle={{ padding: 16 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colors.primary} />}
        data={loading ? [] : payments}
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

            <Text style={styles.label}>Supplier</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Chip label="Sab suppliers" active={!supplierId} onPress={() => setSupplierId(null)} />
                {suppliers.map((s) => (
                  <Chip key={s.id} label={s.name} active={s.id === supplierId} onPress={() => setSupplierId(s.id)} />
                ))}
              </View>
            </ScrollView>

            <View style={styles.card}>
              <Text style={styles.muted}>Is range mein di gayi payments</Text>
              <Text style={[styles.big, { color: '#16a34a' }]}>{loading ? '...' : rs(paidTotal)}</Text>
            </View>
            <View style={styles.card}>
              <Text style={styles.muted}>Sab suppliers ka total baqaya (dene hain)</Text>
              <Text style={[styles.big, { color: colors.bad }]}>{loading ? '...' : rs(balanceTotal)}</Text>
            </View>

            <Pressable style={[styles.button, { backgroundColor: '#16a34a' }]} onPress={() => setAdding(true)}>
              <Text style={styles.buttonText}>+ New Payment</Text>
            </Pressable>

            <Text style={[styles.title, { marginTop: 18 }]}>Payments ({payments.length})</Text>
            {loading && <ActivityIndicator color={colors.primary} style={{ marginTop: 20 }} />}
            {!!error && <Text style={{ color: colors.bad, marginTop: 8 }}>{error}</Text>}
          </View>
        }
        ListEmptyComponent={!loading && !error ? (
          <Text style={styles.muted}>Is range mein koi payment nahi mili. "New Payment" dabayein.</Text>
        ) : null}
        renderItem={({ item: p }) => (
          <View style={styles.card}>
            <View style={styles.between}>
              <Text style={[styles.title, { flex: 1 }]}>{p.supplier_name}</Text>
              <Text style={styles.title}>{rs(p.amount)}</Text>
            </View>
            <Text style={styles.muted}>{p.payment_date} · {p.method}</Text>
            {!!p.notes && <Text style={styles.muted}>{p.notes}</Text>}
            <Pressable onPress={() => remove(p)}>
              <Text style={{ color: colors.bad, fontWeight: '700', marginTop: 8 }}>Delete</Text>
            </Pressable>
          </View>
        )}
      />

      {adding && (
        <PaymentForm
          suppliers={suppliers}
          defaultSupplier={supplierId}
          onClose={() => setAdding(false)}
          onSaved={() => { setAdding(false); load(); }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e7eb' },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#e5e7eb', marginTop: 12 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 15, fontWeight: '800', color: colors.ink },
  big: { fontSize: 22, fontWeight: '800', marginTop: 6 },
  text: { fontSize: 13, color: colors.ink },
  muted: { fontSize: 12, color: '#6b7280', marginTop: 4 },
  label: { fontSize: 12, fontWeight: '700', color: '#6b7280', marginTop: 12, marginBottom: 6 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, padding: 10, color: colors.ink },
  button: { borderRadius: 10, padding: 12, alignItems: 'center', marginTop: 12 },
  buttonText: { color: '#fff', fontWeight: '700' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 18, maxHeight: '88%' },
});