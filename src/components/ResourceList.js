import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity, Modal, Alert,
  ActivityIndicator, RefreshControl, StyleSheet, KeyboardAvoidingView, Platform,
} from 'react-native';
import { colors, shadow } from '../theme';
import { apiGet, apiPost, apiDelete } from '../../api';
import { toArray } from '../utils';

export default function ResourceList({ endpoint, map, fields, canDelete, emptyText = 'Nothing here yet.' }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
      setItems(toArray(await apiGet(endpoint)));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [endpoint]);

  useEffect(() => { load(); }, [load]);

  const rows = useMemo(() => {
    const mapped = items.map(map);
    const q = query.trim().toLowerCase();
    return q
      ? mapped.filter((r) => `${r.title} ${r.subtitle ?? ''}`.toLowerCase().includes(q))
      : mapped;
  }, [items, query, map]);

  const save = async () => {
    const missing = fields.find((f) => f.required && !String(form[f.key] ?? '').trim());
    if (missing) return Alert.alert('Missing field', `${missing.label} is required.`);
    setSaving(true);
    try {
      await apiPost(endpoint, form);
      setOpen(false);
      setForm({});
      load();
    } catch (e) {
      Alert.alert('Could not save', e.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = (row) =>
    Alert.alert('Delete', `Delete "${row.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiDelete(`${endpoint}/${row.id}`);
            load();
          } catch (e) {
            Alert.alert('Could not delete', e.message);
          }
        },
      },
    ]);

  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />;

  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        <TextInput
          style={styles.search}
          placeholder="Search"
          placeholderTextColor={colors.muted}
          value={query}
          onChangeText={setQuery}
        />
        {!!fields && (
          <TouchableOpacity style={styles.add} onPress={() => setOpen(true)}>
            <Text style={styles.addText}>+ Add</Text>
          </TouchableOpacity>
        )}
      </View>

      {!!error && <Text style={styles.error}>{error}</Text>}

      <FlatList
        data={rows}
        keyExtractor={(r, i) => String(r.id ?? i)}
        contentContainerStyle={{ padding: 16, paddingTop: 4 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); load(); }}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={!error && <Text style={styles.empty}>{emptyText}</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={canDelete ? 0.6 : 1}
            onLongPress={canDelete ? () => remove(item) : undefined}
            style={[styles.row, shadow]}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{item.title}</Text>
              {!!item.subtitle && <Text style={styles.sub}>{item.subtitle}</Text>}
            </View>
            {!!item.right && <Text style={styles.right}>{item.right}</Text>}
          </TouchableOpacity>
        )}
        ListFooterComponent={
          canDelete && rows.length ? <Text style={styles.hint}>Long-press a row to delete it.</Text> : null
        }
      />

      {!!fields && (
        <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.backdrop}
          >
            <View style={styles.sheet}>
              <Text style={styles.sheetTitle}>Add new</Text>
              {fields.map((f) => (
                <TextInput
                  key={f.key}
                  style={styles.input}
                  placeholder={f.label + (f.required ? ' *' : '')}
                  placeholderTextColor={colors.muted}
                  keyboardType={f.keyboard}
                  secureTextEntry={f.secure}
                  autoCapitalize="none"
                  value={String(form[f.key] ?? '')}
                  onChangeText={(v) => setForm((p) => ({ ...p, [f.key]: v }))}
                />
              ))}
              <View style={styles.actions}>
                <TouchableOpacity style={[styles.btn, styles.btnGhost]} onPress={() => setOpen(false)}>
                  <Text style={{ color: colors.ink, fontWeight: '700' }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.btn} onPress={save} disabled={saving}>
                  <Text style={{ color: '#fff', fontWeight: '700' }}>{saving ? 'Saving...' : 'Save'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', gap: 10, padding: 16, paddingBottom: 8 },
  search: {
    flex: 1, backgroundColor: colors.card, borderRadius: 12, paddingHorizontal: 14,
    paddingVertical: 10, borderWidth: 1, borderColor: colors.line, color: colors.ink,
  },
  add: { backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 16, justifyContent: 'center' },
  addText: { color: '#fff', fontWeight: '800' },
  row: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card,
    borderRadius: 14, padding: 14, marginBottom: 10,
  },
  title: { fontSize: 15, fontWeight: '700', color: colors.ink },
  sub: { fontSize: 12, color: colors.muted, marginTop: 3 },
  right: { fontSize: 15, fontWeight: '800', color: colors.primary, marginLeft: 10 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 40 },
  error: { color: colors.bad, paddingHorizontal: 16, paddingBottom: 6 },
  hint: { textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: 6 },
  backdrop: { flex: 1, backgroundColor: 'rgba(27,34,51,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20 },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: colors.ink, marginBottom: 12 },
  input: {
    borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 14,
    paddingVertical: 12, marginBottom: 10, color: colors.ink,
  },
  actions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  btn: { flex: 1, backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  btnGhost: { backgroundColor: colors.bg },
});