import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, TextInput, FlatList, ScrollView, Modal, Pressable, Alert,
  KeyboardAvoidingView, Platform, ActivityIndicator, RefreshControl, StyleSheet,
} from 'react-native';

import { apiGet, apiPost, apiPut, apiDelete } from '../../api';
import { colors } from '../theme';

const Field = ({ label, ...props }) => (
  <View style={{ marginBottom: 10 }}>
    <Text style={styles.muted}>{label}</Text>
    <TextInput style={styles.input} autoCorrect={false} {...props} />
  </View>
);

const Sheet = ({ title, busy, saveLabel, onSave, onClose, children }) => (
  <Modal visible transparent animationType="slide" onRequestClose={onClose}>
    <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.sheet}>
        <ScrollView keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>{title}</Text>
          {children}
          <Pressable style={[styles.button, { backgroundColor: '#16a34a', opacity: busy ? 0.5 : 1 }]} onPress={onSave} disabled={busy}>
            <Text style={styles.buttonText}>{busy ? 'Saving...' : saveLabel}</Text>
          </Pressable>
          <Pressable style={[styles.button, { backgroundColor: '#6b7280' }]} onPress={onClose} disabled={busy}>
            <Text style={styles.buttonText}>Cancel</Text>
          </Pressable>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  </Modal>
);

function AddUser({ onClose, onSaved }) {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [role, setRole] = useState('cashier');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!name.trim() || !username.trim()) return Alert.alert('Check karein', 'Naam aur username zaroori hain.');
    if (password.length < 8) return Alert.alert('Check karein', 'Password kam az kam 8 characters ka ho.');

    setBusy(true);
    try {
      await apiPost('/users', { name: name.trim(), username: username.trim(), password, role, pin_code: pin || null });
      onSaved();
    } catch (e) {
      Alert.alert('User add nahi hua', e.message);
      setBusy(false);
    }
    return null;
  };

  return (
    <Sheet title="Add User" saveLabel="Save" busy={busy} onSave={submit} onClose={onClose}>
      <Field label="Full name" value={name} onChangeText={setName} />
      <Field label="Username" value={username} onChangeText={setUsername} autoCapitalize="none" />
      <Field label="Password (kam az kam 8)" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" />
      <Field label="PIN (optional)" value={pin} onChangeText={setPin} keyboardType="number-pad" secureTextEntry />
      <Text style={styles.muted}>Role</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 6 }}>
        {['cashier', 'admin'].map((r) => (
          <Pressable key={r} style={[styles.chip, r === role && styles.chipActive]} onPress={() => setRole(r)}>
            <Text style={{ color: r === role ? '#fff' : colors.ink }}>{r.toUpperCase()}</Text>
          </Pressable>
        ))}
      </View>
    </Sheet>
  );
}

function ResetPassword({ user, isMe, onClose }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const [repeat, setRepeat] = useState('');

  const change = async () => {
    setBusy(true);
    try {
      await apiPut(`/users/${user.id}/password`, { password });
      onClose();
      Alert.alert(
        'Password change ho gaya',
        isMe
          ? 'Ab POS aur mobile dono par Logout karke naye password se login karein.'
          : `${user.name} agli dafa naye password se login karein.`,
      );
    } catch (e) {
      Alert.alert('Password change nahi hua', e.message);
      setBusy(false);
    }
  };

  const submit = () => {
    if (password.length < 8) return Alert.alert('Check karein', 'Password kam az kam 8 characters ka ho.');
    if (password !== repeat) return Alert.alert('Check karein', 'Dono password aik jaise nahi hain.');
    return Alert.alert(
      'Password change karein?',
      isMe ? 'Ye aap ka apna account hai. POS par bhi yehi naya password lagega.' : `${user.name} ka password badal jayega.`,
      [{ text: 'Nahi', style: 'cancel' }, { text: 'Haan', onPress: change }],
    );
  };

  return (
    <Sheet title={`Reset Password: ${user.name}`} saveLabel="Change Password" busy={busy} onSave={submit} onClose={onClose}>
      <Field label="Naya password (kam az kam 8)" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" />
      <Field label="Naya password dobara likhein" value={repeat} onChangeText={setRepeat} secureTextEntry autoCapitalize="none" />
    </Sheet>
  );
}

export default function StaffScreen() {
  const [users, setUsers] = useState([]);
  const [myId, setMyId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [resetting, setResetting] = useState(null);

  const load = useCallback(async () => {
    try {
      setError('');
      const [list, me] = await Promise.all([apiGet('/users'), apiGet('/auth/me')]);
      setUsers(Array.isArray(list) ? list : []);
      setMyId(me?.user?.id);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const remove = (u) => Alert.alert(
    'Delete user?',
    u.id === myId
      ? 'Ye aap ka APNA account hai. Delete hone ke baad aap logout ho jayengi aur is se dobara login nahi hoga.'
      : `"${u.name}" delete karein? Reports mein is ki purani sales "Unknown" ke naam se dikhengi.`,
    [
      { text: 'Nahi', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiDelete(`/users/${u.id}`);
            await load();
          } catch (e) {
            Alert.alert('Delete nahi hua', e.message);
          }
        },
      },
    ],
  );

  return (
    <>
      <FlatList
        style={{ backgroundColor: colors.bg }}
        contentContainerStyle={{ padding: 16 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colors.primary} />}
        data={users}
        keyExtractor={(u) => String(u.id)}
        ListHeaderComponent={
          <View>
            <Pressable style={[styles.button, { backgroundColor: colors.primary }]} onPress={() => setAdding(true)}>
              <Text style={styles.buttonText}>+ Add User</Text>
            </Pressable>
            <Text style={[styles.title, { marginTop: 16 }]}>Staff Users ({users.length})</Text>
            {loading && <ActivityIndicator color={colors.primary} style={{ marginTop: 20 }} />}
            {!!error && <Text style={{ color: colors.bad }}>{error}</Text>}
          </View>
        }
        renderItem={({ item: u }) => (
          <View style={styles.card}>
            <Text style={styles.title}>{u.name} <Text style={styles.muted}>(@{u.username})</Text></Text>
            <Text style={styles.muted}>Role: {String(u.role).toUpperCase()}</Text>
            <View style={styles.actions}>
              <Pressable onPress={() => setResetting(u)}><Text style={styles.link}>Reset Password</Text></Pressable>
              <Pressable onPress={() => remove(u)}><Text style={[styles.link, { color: colors.bad }]}>Delete</Text></Pressable>
            </View>
          </View>
        )}
      />

      {adding && <AddUser onClose={() => setAdding(false)} onSaved={() => { setAdding(false); load(); }} />}
      {!!resetting && <ResetPassword user={resetting} isMe={resetting.id === myId} onClose={() => setResetting(null)} />}
    </>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#e5e7eb', marginTop: 10 },
  actions: { flexDirection: 'row', gap: 24, marginTop: 10 },
  title: { fontSize: 15, fontWeight: '800', color: colors.ink, marginBottom: 6 },
  muted: { fontSize: 12, fontWeight: '400', color: '#6b7280', marginBottom: 4 },
  link: { color: colors.primary, fontWeight: '700' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, padding: 10, color: colors.ink },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e7eb' },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  button: { borderRadius: 10, padding: 12, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontWeight: '700' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 18, maxHeight: '88%' },
});