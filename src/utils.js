export const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const money = (v) =>
  'Rs. ' + num(v).toLocaleString('en-PK', { maximumFractionDigits: 0 });

export const toArray = (data) => {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object') {
    const first = Object.values(data).find(Array.isArray);
    if (first) return first;
  }
  return [];
};

export const ymd = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');

export const normalizeOrder = (o) => ({
  id: o.id ?? o.order_id ?? o.order_no ?? '-',
  total: num(o.total ?? o.grand_total ?? o.amount),
  status: String(o.status ?? o.payment_status ?? ''),
  type: String(o.order_type ?? o.type ?? ''),
  customer: o.customer_name ?? o.customer ?? '',
  time: String(o.created_at ?? o.date ?? o.time ?? '').replace('T', ' ').slice(0, 16),
});

export const summarize = (data) => {
  const orders = toArray(data?.orders_list).map(normalizeOrder);
  const total = num(data?.totals?.total_sales);
  const count = num(data?.totals?.orders_count);

  return {
    orders,
    total,
    count,
    average: count ? total / count : 0,
    pending: num(data?.pending?.pending_amount),
    cancelled: num(data?.cancelled?.cancelled_amount),
    purchases: num(data?.purchases?.total),
  };
};