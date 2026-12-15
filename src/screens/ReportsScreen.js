import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import {
  View, Text, TextInput, FlatList, ScrollView, Modal, Pressable, Share, Alert,
  ActivityIndicator, RefreshControl, StyleSheet,
} from 'react-native';

import DateRangePicker from '../components/DateRangePicker';
import * as api from '../../api';
import { ymd } from '../utils';
import { colors } from '../theme';

/* ---------- helpers ---------- */
const num = (v) => Number(v || 0);
const rs = (v) => {
  const n = Math.round(num(v));
  return `${n < 0 ? '-' : ''}Rs. ${String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
};
const typeName = (t) => ({ dine_in: 'Dine In', takeaway: 'Takeaway', delivery: 'Delivery' }[t] || t || '-');
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '-');
const hourLabel = (h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;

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

const buildCsv = (orders) => {
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@]/.test(s)) s = `'${s}`; // Excel formula se bachao
    return `"${s.replace(/"/g, '""')}"`;
  };
  const head = ['Order', 'Token', 'Date/Time', 'Type', 'Table', 'Customer', 'Cashier', 'Payment',
    'Items', 'Subtotal', 'Discount', 'Tax', 'Total', 'Paid', 'Remaining'];
  const rows = orders.map((o) => [o.order_no, o.token_no, dateTime(o.created_at), typeName(o.order_type),
    o.table_no, o.customer_name || 'Walk-in', o.cashier_name, o.payment_method, o.items_count,
    o.subtotal, o.discount, o.tax, o.total_amount, o.paid_amount, o.remaining_amount]);
 return [head, ...rows]
  .map((r) => r.map(cell).join(','))
  .join('\r\n');
};

/* ---------- small components ---------- */
const Card = ({ title, children }) => (
  <View style={styles.card}>
    <Text style={styles.cardTitle}>{title}</Text>
    {children}
  </View>
);

const Stat = ({ label, value, color }) => (
  <View style={styles.stat}>
    <Text style={styles.muted}>{label}</Text>
    <Text style={[styles.statValue, !!color && { color }]}>{value}</Text>
  </View>
);

const Row = ({ left, sub, right, bold }) => (
  <View style={styles.row}>
    <View style={{ flex: 1, paddingRight: 8 }}>
      <Text style={[styles.text, bold && styles.bold]}>{left}</Text>
      {!!sub && <Text style={styles.muted}>{sub}</Text>}
    </View>
    <Text style={[styles.text, styles.bold]}>{right}</Text>
  </View>
);

const Empty = () => <Text style={styles.muted}>Is range mein koi data nahi.</Text>;

// Payment methods, order types, category aur cashier wali progress bars
const Breakdown = ({ title, data }) => {
  const total = data.reduce((s, d) => s + num(d.value), 0);
  return (
    <Card title={title}>
      {!data.length && <Empty />}
      {data.map((d, i) => {
        const pct = total > 0 ? Math.round((num(d.value) / total) * 100) : 0;
        return (
          <View key={`${d.label}-${i}`} style={{ marginBottom: 10 }}>
            <Row left={d.label} sub={d.sub} right={`${rs(d.value)} (${pct}%)`} />
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${pct}%` }]} />
            </View>
          </View>
        );
      })}
    </Card>
  );
};

const DayChart = ({ days }) => {
  const asc = [...days].reverse();
  const max = Math.max(1, ...asc.map((d) => num(d.sales)));
  return (
    <Card title="Sales by Day">
      {!asc.length && <Empty />}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {asc.map((d) => (
          <View key={d.day} style={styles.barCol}>
            <Text style={styles.tiny}>{rs(d.sales).replace('Rs. ', '')}</Text>
            <View style={[styles.bar, { height: Math.max(3, (num(d.sales) / max) * 110) }]} />
            <Text style={styles.tiny}>{d.day.slice(5)}</Text>
            <Text style={styles.tiny}>{d.orders} orders</Text>
          </View>
        ))}
      </ScrollView>
    </Card>
  );
};

const Receipt = ({ receipt, onClose }) => (
  <Modal visible={!!receipt} transparent animationType="slide" onRequestClose={onClose}>
    <View style={styles.overlay}>
      <View style={styles.sheet}>
        {receipt?.loading && <ActivityIndicator color={colors.primary} />}
        {!!receipt?.error && <Text style={{ color: colors.bad }}>{receipt.error}</Text>}
        {!!receipt?.order && (
          <ScrollView>
            <Text style={styles.cardTitle}>{receipt.order.order_no} (Token #{receipt.order.token_no})</Text>
            <Text style={styles.muted}>
              {dateTime(receipt.order.created_at)} · {typeName(receipt.order.order_type)}
              {receipt.order.table_no ? ` · Table ${receipt.order.table_no}` : ''}
            </Text>
            <Text style={styles.muted}>
              Cashier: {receipt.order.cashier_name || '-'} · Customer: {receipt.order.customer_name || 'Walk-in'}
            </Text>
            <View style={styles.divider} />
            {(receipt.order.items || []).map((it) => (
              <Row
                key={it.id}
                left={`${it.item_name}${it.variant_name ? ` (${it.variant_name})` : ''}`}
                sub={`${it.quantity} × ${rs(it.unit_price)}${num(it.discount_pct) ? ` · ${it.discount_pct}% off` : ''}`}
                right={rs(it.total_price)}
              />
            ))}
            <View style={styles.divider} />
            <Row left="Subtotal" right={rs(receipt.order.subtotal)} />
            <Row left="Discount" right={rs(receipt.order.discount)} />
            <Row left="Tax" right={rs(receipt.order.tax)} />
            <Row left="Total" right={rs(receipt.order.total_amount)} bold />
            <Row left="Paid" right={rs(receipt.order.paid_amount)} />
            <Row left="Remaining" right={rs(receipt.order.remaining_amount)} />
            {(receipt.order.payments || []).map((p) => (
              <Row key={p.id} left={cap(p.payment_method)} sub={dateTime(p.created_at)} right={rs(p.amount)} />
            ))}
          </ScrollView>
        )}
        <Pressable style={styles.button} onPress={onClose}>
          <Text style={styles.buttonText}>Close</Text>
        </Pressable>
      </View>
    </View>
  </Modal>
);

/* ---------- screen ---------- */
export default function ReportsScreen() {
  const [range, setRange] = useState(() => PRESETS[0][1]());
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [receipt, setReceipt] = useState(null);
  const requestNo = useRef(0);

  const load = useCallback(async () => {
    const mine = ++requestNo.current; // purani request ka jawab ignore ho
    setLoading(true);
    setError('');
    try {
      const data = await api.getSalesReport(range.from, range.to);
      if (mine !== requestNo.current) return;
      if (!data?.totals) throw new Error(data?.error || 'Report ka data sahi nahi aaya.');
      setReport(data);
    } catch (e) {
      if (mine !== requestNo.current) return;
      setReport(null);
      setError(e.message);
    } finally {
      if (mine === requestNo.current) setLoading(false);
    }
  }, [range]);

  useEffect(() => { load(); }, [load]);

  const orders = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = report?.orders_list || [];
    if (!q) return list;
    return list.filter((o) =>
      [o.order_no, o.customer_name, o.cashier_name].some((v) => String(v || '').toLowerCase().includes(q)));
  }, [report, search]);

  const openReceipt = async (id) => {
    setReceipt({ loading: true });
    try {
      if (!api.getOrder) throw new Error('api.js mein getOrder function add karein.');
      const order = await api.getOrder(id);
      if (!order?.items) throw new Error(order?.error || 'Receipt load nahi hui.');
      setReceipt({ order });
    } catch (e) {
      setReceipt({ error: e.message });
    }
  };

  
const exportCsv = async () => {
  try {
    if (!report) return;

    const csv = '\uFEFF' + buildCsv(report.orders_list || []);
    const filename = `Sales_Report_${report.from}_${report.to}.csv`;
    const fileUri = FileSystem.cacheDirectory + filename;

    await FileSystem.writeAsStringAsync(fileUri, csv, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    await Sharing.shareAsync(fileUri, {
      mimeType: 'text/csv',
      UTI: 'public.comma-separated-values-text',
      dialogTitle: 'Export Sales Report',
    });

  } catch (e) {
    Alert.alert('Export nahi ho saka', e.message);
  }
};


  const renderReport = () => {
    const { totals, pending, cancelled, discounts, purchases } = report;
    const busiest = (report.by_hour || []).reduce((best, h) => (!best || num(h.sales) > num(best.sales) ? h : best), null);
    const average = num(totals.orders_count) ? num(totals.total_sales) / num(totals.orders_count) : 0;

    return (
      <>
        <Pressable style={styles.button} onPress={exportCsv}>
          <Text style={styles.buttonText}>Export CSV</Text>
        </Pressable>

        <View style={styles.grid}>
          <Stat label="Total Sales" value={rs(totals.total_sales)} color="#16a34a" />
          <Stat label="Paid Orders" value={String(num(totals.orders_count))} />
          <Stat label="Average Order" value={rs(average)} />
          <Stat label="Tax (GST)" value={rs(totals.tax)} />
          <Stat label="Subtotal" value={rs(totals.subtotal)} />
          <Stat
            label={`Discounts (${num(discounts.orders_with_discount)} orders)`}
            value={rs(num(discounts.order_discount) + num(discounts.item_discount))}
            color={colors.bad}
          />
          <Stat label={`Unpaid (${num(pending.pending_orders_count)} orders)`} value={rs(pending.pending_amount)} color={colors.primary} />
          <Stat label="Busiest Hour" value={busiest ? `${hourLabel(busiest.hour)} (${rs(busiest.sales)})` : '-'} />
          <Stat label={`Cancelled (${num(cancelled.cancelled_count)} orders)`} value={rs(cancelled.cancelled_amount)} />
        </View>

        <DayChart days={report.by_day || []} />

        <Breakdown
          title="Payment Methods"
          data={(report.by_payment || []).map((p) => ({ label: cap(p.method), sub: `${p.orders} orders`, value: p.sales }))}
        />
        <Breakdown
          title="Order Types"
          data={(report.by_type || []).map((t) => ({ label: typeName(t.order_type), sub: `${t.orders} orders`, value: t.sales }))}
        />
        <Breakdown
          title="Category Wise Sales"
          data={(report.by_category || []).map((c) => ({ label: c.category, sub: `${c.qty} sold`, value: c.sales }))}
        />
        <Breakdown
          title="Cashier Wise Sales"
          data={(report.by_cashier || []).map((c) => ({
            label: c.cashier,
            sub: `${c.orders} orders${num(c.discount) ? ` · Disc ${rs(c.discount)}` : ''}`,
            value: c.sales,
          }))}
        />

        <Card title="Top Items">
          {!report.top_items?.length && <Empty />}
          {(report.top_items || []).map((it, i) => (
            <Row
              key={`${it.item_name}-${it.variant_name}-${i}`}
              left={`${i + 1}. ${it.item_name}${it.variant_name ? ` (${it.variant_name})` : ''} × ${it.qty}`}
              right={rs(it.sales)}
            />
          ))}
        </Card>

        <Card title="Day Wise Detail">
          {!report.by_day?.length && <Empty />}
          {(report.by_day || []).map((d) => (
            <Row key={d.day} left={`${d.day} (${d.orders} orders)`} right={rs(d.sales)} />
          ))}
        </Card>

        <Card title="Kharcha aur Munafa">
          <Row left={`Purchases (${num(purchases.count)})`} right={rs(purchases.total)} />
          <Row left="Purchases mein paid" right={rs(purchases.paid)} />
          <Row left="Supplier payments" right={rs(report.supplier_paid)} />
          <Row left="Sales minus purchases" right={rs(num(totals.total_sales) - num(purchases.total))} bold />
        </Card>

        <Text style={styles.section}>All Paid Orders ({(report.orders_list || []).length})</Text>
        <TextInput
          style={styles.search}
          placeholder="Order no, customer, cashier..."
          placeholderTextColor="#9ca3af"
          value={search}
          onChangeText={setSearch}
        />
      </>
    );
  };

  const ready = !!report && !loading;

  return (
    <>
      <FlatList
        style={{ backgroundColor: colors.bg }}
        contentContainerStyle={{ padding: 16 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colors.primary} />}
        data={ready ? orders : []}
        keyExtractor={(o) => String(o.id)}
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
            {ready && renderReport()}
          </View>
        }
        renderItem={({ item: o }) => (
          <Pressable style={styles.card} onPress={() => openReceipt(o.id)}>
            <Row left={`${o.order_no} #${o.token_no}`} right={rs(o.total_amount)} bold />
            <Text style={styles.muted}>{dateTime(o.created_at)} · {typeName(o.order_type)} · {o.items_count} items</Text>
            <Text style={styles.muted}>
              {o.customer_name || 'Walk-in'} · {o.cashier_name} · {String(o.payment_method || '-').toUpperCase()}
              {num(o.discount) ? ` · Disc ${rs(o.discount)}` : ''}
            </Text>
            {num(o.remaining_amount) > 0 && <Text style={{ color: colors.bad }}>Baqi: {rs(o.remaining_amount)}</Text>}
            <Text style={styles.link}>Receipt dekhein</Text>
          </Pressable>
        )}
        ListEmptyComponent={ready ? <Empty /> : null}
      />
      <Receipt receipt={receipt} onClose={() => setReceipt(null)} />
    </>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e7eb' },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  stat: { flexBasis: '47%', flexGrow: 1, backgroundColor: '#fff', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#e5e7eb' },
  statValue: { fontSize: 18, fontWeight: '800', color: colors.ink, marginTop: 6 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#e5e7eb', marginTop: 12 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: colors.ink, marginBottom: 10 },
  section: { fontSize: 17, fontWeight: '800', color: colors.ink, marginTop: 22, marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  text: { fontSize: 13, color: colors.ink },
  bold: { fontWeight: '800' },
  muted: { fontSize: 12, color: '#6b7280' },
  tiny: { fontSize: 10, color: '#6b7280' },
  link: { color: colors.primary, fontWeight: '700', marginTop: 6 },
  track: { height: 5, backgroundColor: '#f3f4f6', borderRadius: 3 },
  fill: { height: 5, backgroundColor: colors.primary, borderRadius: 3 },
  barCol: { alignItems: 'center', justifyContent: 'flex-end', width: 58, height: 160 },
  bar: { width: 24, backgroundColor: colors.primary, borderRadius: 4, marginVertical: 4 },
  search: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, padding: 10, color: colors.ink },
  button: { backgroundColor: colors.ink, borderRadius: 10, padding: 12, alignItems: 'center', marginTop: 12 },
  buttonText: { color: '#fff', fontWeight: '700' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 18, maxHeight: '85%' },
  divider: { height: 1, backgroundColor: '#e5e7eb', marginVertical: 10 },
});