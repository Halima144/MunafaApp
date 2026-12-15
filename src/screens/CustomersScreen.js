import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, TextInput, FlatList, ScrollView, Modal, Pressable, Alert,
  KeyboardAvoidingView, Platform, ActivityIndicator, RefreshControl, StyleSheet,
} from 'react-native';

import { apiGet, apiPost, apiPut, apiDelete } from '../../api';
import { colors } from '../theme';

const num = (v) => Number(v || 0);
const balanceOf = (c) => num(c.balance ?? c.opening_balance);
const rs = (v) => {
  const n = Math.round(num(v) * 100) / 100;
  const [whole, dec] = String(Math.abs(n)).split('.');
  return `${n < 0 ? '-' : ''}Rs. ${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}${dec ? `.${dec}` : ''}`;
};

const Field = ({ label, ...props }) => (
  <View style={{ marginBottom: 10 }}>
    <Text style={styles.muted}>{label}</Text>
    <TextInput style={styles.input} {...props} />
  </View>
);

function CustomerForm({ customer, onClose, onSaved }) {
  const [name, setName] = useState(customer?.name || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [address, setAddress] = useState(customer?.address || '');
  const [opening, setOpening] = useState(String(customer?.opening_balance ?? ''));
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!name.trim()) return Alert.alert('Check karein', 'Customer ka naam zaroori hai.');
    if (Number.isNaN(Number(opening || 0))) return Alert.alert('Check karein', 'Opening balance sahi likhein.');

    setBusy(true);
    const body = { name, phone, address, opening_balance: Number(opening || 0) };
    try {
      if (customer) await apiPut(`/customers/${customer.id}`, body);
      else await apiPost('/customers', body);
      onSaved();
    } catch (e) {
      Alert.alert('Save nahi hua', e.message);
      setBusy(false);
    }
    return null;
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.sheet}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={styles.title}>{customer ? 'Edit Customer' : 'Add Customer'}</Text>
            <Field label="Name" placeholder="Customer ka naam" placeholderTextColor="#9ca3af" value={name} onChangeText={setName} />
            <Field label="Phone" placeholder="03xx-xxxxxxx" placeholderTextColor="#9ca3af" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            <Field label="Address" placeholder="Address" placeholderTextColor="#9ca3af" value={address} onChangeText={setAddress} />
            <Field label="Opening balance (purana udhar, Rs.)" placeholder="0" placeholderTextColor="#9ca3af" value={opening} onChangeText={setOpening} keyboardType="numeric" />
            <Pressable style={[styles.button, { backgroundColor: '#16a34a', opacity: busy ? 0.5 : 1 }]} onPress={submit} disabled={busy}>
              <Text style={styles.buttonText}>{busy ? 'Saving...' : 'Save'}</Text>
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

export default function CustomersScreen() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);

  const load = useCallback(async () => {
    try {
      setError('');
      const data = await apiGet('/customers');
      setCustomers(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const remove = (s) => Alert.alert('Delete?', `"${s.name}" delete karein?`, [
    { text: 'Nahi', style: 'cancel' },
    {
      text: 'Delete',
      style: 'destructive',
      onPress: async () => {
        try {
          await apiDelete(`/customers/${s.id}`);
          await load();
        } catch (e) {
          Alert.alert('Delete nahi hua', e.message);
        }
      },
    },
  ]);

  const q = search.trim().toLowerCase();
  const visible = customers.filter((s) => `${s.name} ${s.phone || ''} ${s.address || ''}`.toLowerCase().includes(q));
  const total = customers.reduce((sum, s) => sum + balanceOf(s), 0);

  return (
    <>
      <FlatList
        style={{ backgroundColor: colors.bg }}
        contentContainerStyle={{ padding: 16 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colors.primary} />}
        data={visible}
        keyExtractor={(s) => String(s.id)}
        ListHeaderComponent={
          <View>
            <View style={styles.card}>
              <Text style={styles.muted}>TOTAL CUSTOMERS</Text>
              <Text style={[styles.big, { color: colors.ink }]}>{customers.length}</Text>
            </View>
            <View style={styles.card}>
              <Text style={styles.muted}>TOTAL RECEIVABLE (LENE HAIN)</Text>
              <Text style={[styles.big, { color: colors.bad }]}>{rs(total)}</Text>
            </View>
            <Pressable style={[styles.button, { backgroundColor: '#16a34a' }]} onPress={() => setForm({})}>
              <Text style={styles.buttonText}>+ Add Customer</Text>
            </Pressable>
            <TextInput style={[styles.input, { marginTop: 12 }]} placeholder="Naam / phone / address search" placeholderTextColor="#9ca3af" value={search} onChangeText={setSearch} />
            <Text style={[styles.title, { marginTop: 16 }]}>Customers ({visible.length})</Text>
            {loading && <ActivityIndicator color={colors.primary} style={{ marginTop: 20 }} />}
            {!!error && <Text style={{ color: colors.bad }}>{error}</Text>}
          </View>
        }
        ListEmptyComponent={!loading && !error ? <Text style={styles.muted}>{q ? 'Koi customer nahi mila.' : 'Abhi koi customer nahi hai. "Add Customer" dabayein.'}</Text> : null}
        renderItem={({ item: s }) => (
          <View style={styles.card}>
            <View style={styles.between}>
              <Text style={[styles.title, { flex: 1 }]}>{s.name}</Text>
              <Text style={styles.title}>{rs(balanceOf(s))}</Text>
            </View>
            {!!(s.phone || s.address) && <Text style={styles.muted}>{[s.phone, s.address].filter(Boolean).join(' · ')}</Text>}
            <View style={styles.actions}>
              <Pressable onPress={() => setForm({ customer: s })}><Text style={styles.link}>Edit</Text></Pressable>
              <Pressable onPress={() => remove(s)}><Text style={[styles.link, { color: colors.bad }]}>Delete</Text></Pressable>
            </View>
          </View>
        )}
      />

      {!!form && (
        <CustomerForm
          customer={form.customer}
          onClose={() => setForm(null)}
          onSaved={() => { setForm(null); load(); }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#e5e7eb', marginTop: 10 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  actions: { flexDirection: 'row', gap: 24, marginTop: 10 },
  title: { fontSize: 15, fontWeight: '800', color: colors.ink, marginBottom: 4 },
  big: { fontSize: 22, fontWeight: '800', marginTop: 6 },
  muted: { fontSize: 12, color: '#6b7280', marginBottom: 4 },
  link: { color: colors.primary, fontWeight: '700' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, padding: 10, color: colors.ink },
  button: { borderRadius: 10, padding: 12, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontWeight: '700' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 18, maxHeight: '88%' },
});