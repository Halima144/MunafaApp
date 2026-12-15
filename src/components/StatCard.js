import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, shadow } from '../theme';

export default function StatCard({ label, value, accent }) {
  return (
    <View style={[styles.card, shadow]}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, accent && { color: colors.primary }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: '47%',
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
  },
  label: { fontSize: 13, color: colors.muted, marginBottom: 6 },
  value: { fontSize: 22, fontWeight: '800', color: colors.ink },
});