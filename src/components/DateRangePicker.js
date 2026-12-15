import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { colors } from '../theme';
import { ymd } from '../utils';

const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return ymd(d);
};

const PRESETS = [
  { key: 'today', label: 'Today', range: () => [ymd(new Date()), ymd(new Date())] },
  { key: '7', label: '7 days', range: () => [daysAgo(6), ymd(new Date())] },
  { key: '30', label: '30 days', range: () => [daysAgo(29), ymd(new Date())] },
  {
    key: 'month',
    label: 'This month',
    range: () => {
      const d = new Date();
      return [ymd(new Date(d.getFullYear(), d.getMonth(), 1)), ymd(d)];
    },
  },
];

const valid = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s);

export default function DateRangePicker({ from, to, onChange }) {
  const [active, setActive] = useState('today');
  const [f, setF] = useState(from);
  const [t, setT] = useState(to);

  const pick = (p) => {
    const [a, b] = p.range();
    setActive(p.key);
    setF(a);
    setT(b);
    onChange(a, b);
  };

  const apply = () => {
    if (valid(f) && valid(t) && f <= t) {
      setActive('custom');
      onChange(f, t);
    }
  };

  return (
    <View>
      <View style={styles.chips}>
        {PRESETS.map((p) => (
          <TouchableOpacity
            key={p.key}
            onPress={() => pick(p)}
            style={[styles.chip, active === p.key && styles.chipOn]}
          >
            <Text style={[styles.chipText, active === p.key && styles.chipTextOn]}>{p.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.inputs}>
        <TextInput style={styles.input} value={f} onChangeText={setF} placeholder="YYYY-MM-DD" autoCapitalize="none" />
        <Text style={styles.to}>to</Text>
        <TextInput style={styles.input} value={t} onChangeText={setT} placeholder="YYYY-MM-DD" autoCapitalize="none" />
        <TouchableOpacity style={styles.apply} onPress={apply}>
          <Text style={styles.applyText}>Apply</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
  },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.ink, fontWeight: '600', fontSize: 13 },
  chipTextOn: { color: '#fff' },
  inputs: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  input: {
    flex: 1,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: colors.ink,
    fontSize: 13,
  },
  to: { color: colors.muted },
  apply: { backgroundColor: colors.ink, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10 },
  applyText: { color: '#fff', fontWeight: '700', fontSize: 13 },
});