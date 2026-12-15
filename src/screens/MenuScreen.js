import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View, Text, TextInput, FlatList, ScrollView, Modal, Pressable, Switch, Alert,
  KeyboardAvoidingView, Platform, ActivityIndicator, RefreshControl, StyleSheet, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { apiRequest } from '../../api';

// POS wale rang
const C = {
  bg: '#f6f7fb', white: '#ffffff', ink: '#292524', muted: '#78716c', faint: '#a8a29e',
  line: '#e7e5e4', soft: '#f5f5f4',
  orange: '#ea580c', orangeSoft: '#fff7ed',
  blue: '#2563eb', blueSoft: '#eff6ff',
  green: '#16a34a', greenSoft: '#dcfce7',
  red: '#dc2626', redSoft: '#fef2f2',
  violet: '#7c3aed', violetSoft: '#ede9fe',
};

const num = (v) => Number(v || 0);
const rs = (v) => `Rs. ${String(Math.round(num(v))).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;

// Discount tab lagta hai jab 0 se zyada aur asli price se kam ho
const isDisc = (price, disc) => num(disc) > 0 && num(disc) < num(price);
const finalPrice = (price, disc) => (isDisc(price, disc) ? num(disc) : num(price));
const offPct = (price, disc) => Math.round((1 - num(disc) / num(price)) * 100);
const lowestPrice = (p) => (p.variants?.length
  ? Math.min(...p.variants.map((v) => finalPrice(v.price, v.discount_price)))
  : finalPrice(p.base_price, p.discount_price));
const hasDiscount = (p) => (p.variants?.length
  ? p.variants.some((v) => isDisc(v.price, v.discount_price))
  : isDisc(p.base_price, p.discount_price));

const SORTS = {
  'Name A-Z': (a, b) => a.name.localeCompare(b.name),
  'Name Z-A': (a, b) => b.name.localeCompare(a.name),
  'Price Low': (a, b) => lowestPrice(a) - lowestPrice(b),
  'Price High': (a, b) => lowestPrice(b) - lowestPrice(a),
};

// Server error { success:false, error } bhej sakta hai
const call = async (path, { method = 'GET', body } = {}) => {
  const data = await apiRequest(path, { method, body: body ? JSON.stringify(body) : undefined });
  if (data?.error || data?.success === false) throw new Error(data.error || data.message);
  return data;
};

// Gallery ya camera se photo le kar chhoti karta hai (server bari image nahi leta)
const pickImage = async (fromCamera) => {
  if (fromCamera) {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) throw new Error('Camera ki permission dein.');
  }
  const open = fromCamera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
  const result = await open({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 });
  if (result.canceled) return null;

  const context = ImageManipulator.manipulate(result.assets[0].uri);
  context.resize({ width: 400 });
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
  return `data:image/jpeg;base64,${saved.base64}`;
};

/* ---------- chhote components ---------- */
const Button = ({ title, icon, onPress, color = C.orange, textColor = C.white, disabled, style }) => (
  <Pressable
    style={({ pressed }) => [styles.button, { backgroundColor: color, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 }, style]}
    onPress={onPress}
    disabled={disabled}
  >
    {!!icon && <Ionicons name={icon} size={17} color={textColor} />}
    <Text style={[styles.buttonText, { color: textColor }]}>{title}</Text>
  </Pressable>
);

const Chip = ({ label, count, active, onPress, onDelete }) => (
  <View style={[styles.chip, active && styles.chipActive]}>
    <Pressable style={styles.chipMain} onPress={onPress}>
      <Text style={[styles.chipText, active && { color: C.white }]}>{label}</Text>
      {count !== undefined && <Text style={[styles.chipCount, active && { color: '#ffedd5' }]}>{count}</Text>}
    </Pressable>
    {!!onDelete && (
      <Pressable style={styles.chipDelete} onPress={onDelete} hitSlop={6}>
        <Ionicons name="trash-outline" size={14} color={active ? C.white : C.red} />
      </Pressable>
    )}
  </View>
);

const Field = ({ label, style, ...props }) => (
  <View style={[{ marginBottom: 12 }, style]}>
    {!!label && <Text style={styles.label}>{label}</Text>}
    <TextInput style={styles.input} placeholderTextColor={C.faint} {...props} />
  </View>
);

const Stat = ({ icon, label, value, color, tint }) => (
  <View style={styles.stat}>
    <View style={[styles.statIcon, { backgroundColor: tint }]}>
      <Ionicons name={icon} size={19} color={color} />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  </View>
);

const PriceTag = ({ price, disc, small }) => {
  const sale = isDisc(price, disc);
  const size = small ? 11 : 14;
  return (
    <View style={styles.priceRow}>
      {sale && <Text style={[styles.oldPrice, { fontSize: size - 1 }]}>{rs(price)}</Text>}
      <Text style={{ fontSize: size, fontWeight: '800', color: sale ? C.green : C.ink }}>{rs(finalPrice(price, disc))}</Text>
      {sale && !small && <Text style={styles.offBadge}>-{offPct(price, disc)}%</Text>}
    </View>
  );
};

const Sheet = ({ title, onClose, children }) => (
  <Modal visible transparent animationType="slide" onRequestClose={onClose}>
    <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.sheet}>
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>{title}</Text>
          <Pressable onPress={onClose} hitSlop={10}>
            <Ionicons name="close" size={22} color={C.ink} />
          </Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 16 }}>
          {children}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  </Modal>
);

/* ---------- Add / Edit product ---------- */
function ProductForm({ product, categories, defaultCategory, busy, onSave, onClose }) {
  const [name, setName] = useState(product?.name || '');
  const [categoryId, setCategoryId] = useState(product?.category_id || defaultCategory || categories[0]?.id);
  const [price, setPrice] = useState(product && !product.variants?.length ? String(product.base_price ?? '') : '');
  const [discount, setDiscount] = useState(product?.discount_price ? String(product.discount_price) : '');
  const [image, setImage] = useState(product?.image || '');
  const [variants, setVariants] = useState((product?.variants || []).map((v) => ({
    key: String(v.id),
    size_name: v.size_name,
    price: String(v.price),
    discount_price: v.discount_price ? String(v.discount_price) : '',
  })));

  const choose = async (fromCamera) => {
    try {
      const picked = await pickImage(fromCamera);
      if (picked) setImage(picked);
    } catch (e) {
      Alert.alert('Image nahi li ja saki', e.message);
    }
  };

  const setVariant = (key, field, value) =>
    setVariants((list) => list.map((v) => (v.key === key ? { ...v, [field]: value } : v)));

  const submit = () => {
    const bad = (m) => Alert.alert('Check karein', m);
    if (!name.trim()) return bad('Item ka naam likhein.');
    if (!categoryId) return bad('Category select karein.');

    const valid = (p, d) => num(p) > 0 && (d === '' || (num(d) >= 0 && num(d) < num(p)));
    const withVariants = variants.length > 0;
    if (withVariants) {
      if (variants.some((v) => !v.size_name.trim() || !valid(v.price, v.discount_price))) {
        return bad('Har size ka naam aur price sahi likhein. Discount price asli price se kam ho.');
      }
    } else if (!valid(price, discount)) {
      return bad('Price sahi likhein. Discount price asli price se kam ho.');
    }

    return onSave({
      category_id: categoryId,
      name: name.trim(),
      base_price: withVariants ? 0 : Number(price),
      discount_price: withVariants ? null : discount || null,
      has_variants: withVariants,
      image,
      variants: variants.map((v) => ({
        size_name: v.size_name.trim(),
        price: Number(v.price),
        discount_price: v.discount_price || null,
      })),
    });
  };

  return (
    <Sheet title={product ? 'Edit Product' : 'Add Product'} onClose={onClose}>
      <Text style={styles.label}>Product image (optional)</Text>
      <View style={styles.imageRow}>
        {image
          ? <Image source={{ uri: image }} style={styles.preview} />
          : (
            <View style={[styles.preview, styles.previewEmpty]}>
              <Ionicons name="image-outline" size={28} color={C.faint} />
            </View>
          )}
        <View style={{ flex: 1, gap: 6 }}>
          <Button title="Gallery" icon="images-outline" color={C.orangeSoft} textColor={C.orange} style={styles.smallButton} onPress={() => choose(false)} />
          <Button title="Camera" icon="camera-outline" color={C.orangeSoft} textColor={C.orange} style={styles.smallButton} onPress={() => choose(true)} />
          {!!image && (
            <Pressable onPress={() => setImage('')}>
              <Text style={styles.remove}>Remove image</Text>
            </Pressable>
          )}
        </View>
      </View>

      <Text style={styles.label}>Category</Text>
      <View style={styles.wrap}>
        {categories.map((c) => (
          <Chip key={c.id} label={c.name} active={c.id === categoryId} onPress={() => setCategoryId(c.id)} />
        ))}
      </View>

      <Field label="Product name" placeholder="Product name" value={name} onChangeText={setName} />

      {!variants.length && (
        <>
          <View style={styles.twoColumns}>
            <Field style={{ flex: 1 }} label="Actual price (Rs.)" value={price} onChangeText={setPrice} keyboardType="numeric" />
            <Field style={{ flex: 1 }} label="Discounted (optional)" value={discount} onChangeText={setDiscount} keyboardType="numeric" />
          </View>
          {isDisc(price, discount) && (
            <Text style={styles.saving}>
              Customer {rs(price)} ki jagah {rs(discount)} dega ({offPct(price, discount)}% off)
            </Text>
          )}
        </>
      )}

      <View style={styles.variantBox}>
        <Text style={styles.label}>Variants (optional)</Text>
        {variants.map((v) => (
          <View key={v.key} style={styles.variant}>
            <View style={styles.between}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Size (Small, Large...)"
                placeholderTextColor={C.faint}
                value={v.size_name}
                onChangeText={(t) => setVariant(v.key, 'size_name', t)}
              />
              <Pressable style={[styles.iconButton, { backgroundColor: C.redSoft, marginLeft: 8 }]} onPress={() => setVariants((list) => list.filter((x) => x.key !== v.key))}>
                <Ionicons name="trash-outline" size={17} color={C.red} />
              </Pressable>
            </View>
            <View style={[styles.twoColumns, { marginTop: 8 }]}>
              <Field style={styles.variantField} placeholder="Price" value={v.price} keyboardType="numeric" onChangeText={(t) => setVariant(v.key, 'price', t)} />
              <Field style={styles.variantField} placeholder="Discounted" value={v.discount_price} keyboardType="numeric" onChangeText={(t) => setVariant(v.key, 'discount_price', t)} />
            </View>
          </View>
        ))}
        <Button
          title="Size add karein"
          icon="add"
          color={C.ink}
          style={styles.smallButton}
          onPress={() => setVariants((list) => [...list, { key: `new-${Date.now()}`, size_name: '', price: '', discount_price: '' }])}
        />
      </View>

      <Button title={busy ? 'Saving...' : product ? 'Update Product' : 'Save Product'} disabled={busy} onPress={submit} />
    </Sheet>
  );
}

/* ---------- Add / Rename category ---------- */
function CategoryForm({ category, busy, onSave, onClose }) {
  const [name, setName] = useState(category?.name || '');
  return (
    <Sheet title={category ? 'Rename Category' : 'Add Category'} onClose={onClose}>
      <Field placeholder="Category name" value={name} onChangeText={setName} autoFocus />
      <Button title={busy ? 'Saving...' : 'Save Category'} disabled={busy || !name.trim()} onPress={() => onSave(name.trim())} />
    </Sheet>
  );
}

/* ---------- screen ---------- */
export default function MenuScreen() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null); // null = All
  const [sort, setSort] = useState('Name A-Z');
  const [modal, setModal] = useState(null);

  const load = useCallback(async () => {
    try {
      setError('');
      const [p, c] = await Promise.all([call('/products?all=1'), call('/categories')]);
      if (!Array.isArray(p) || !Array.isArray(c)) throw new Error('Menu ka data sahi nahi aaya.');
      setProducts(p);
      setCategories(c);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Har change ke baad server se taza list aati hai
  const save = async (path, options) => {
    setBusy(true);
    try {
      await call(path, options);
      setModal(null);
      await load();
    } catch (e) {
      Alert.alert('Nahi ho saka', e.message);
    } finally {
      setBusy(false);
    }
  };

  const countIn = (id) => products.filter((p) => p.category_id === id).length;
  const current = categories.find((c) => c.id === selected);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => (!selected || p.category_id === selected) && p.name.toLowerCase().includes(q))
      .sort(SORTS[sort]);
  }, [products, selected, search, sort]);

  const confirmDelete = (message, onYes) => Alert.alert('Delete?', message, [
    { text: 'Nahi', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: onYes },
  ]);

  const deleteCategory = (category) => {
    if (countIn(category.id)) {
      setModal({ type: 'move', category });
      return;
    }
    confirmDelete(`"${category.name}" category delete karein?`, async () => {
      await save(`/categories/${category.id}`, { method: 'DELETE' });
      setSelected(null);
    });
  };

  const header = (
    <View>
      <View style={styles.twoColumns}>
        <Button title="Add Category" icon="folder-open-outline" color={C.blue} style={{ flex: 1 }} onPress={() => setModal({ type: 'category' })} />
        <Button
          title="Add Product"
          icon="add"
          color={C.green}
          style={{ flex: 1 }}
          onPress={() => (categories.length ? setModal({ type: 'product' }) : Alert.alert('Pehle category add karein.'))}
        />
      </View>

      <View style={styles.stats}>
        <Stat icon="restaurant-outline" label="Total items" value={products.length} color={C.orange} tint="#ffedd5" />
        <Stat icon="grid-outline" label="Categories" value={categories.length} color={C.blue} tint="#dbeafe" />
        <Stat icon="layers-outline" label="Out of stock" value={products.filter((p) => !num(p.is_available)).length} color={C.violet} tint={C.violetSoft} />
        <Stat icon="pricetag-outline" label="Discount par" value={products.filter(hasDiscount).length} color={C.green} tint={C.greenSoft} />
      </View>

      <View style={styles.search}>
        <Ionicons name="search" size={17} color={C.faint} />
        <TextInput
          style={styles.searchInput}
          placeholder="Item ka naam search karein"
          placeholderTextColor={C.faint}
          value={search}
          onChangeText={setSearch}
        />
        {!!search && (
          <Pressable onPress={() => setSearch('')} hitSlop={8}>
            <Ionicons name="close-circle" size={18} color={C.faint} />
          </Pressable>
        )}
      </View>

      <View style={styles.sortBar}>
        {Object.keys(SORTS).map((s) => (
          <Pressable key={s} style={[styles.sortItem, s === sort && styles.sortActive]} onPress={() => setSort(s)}>
            <Text style={[styles.sortText, s === sort && { color: C.orange }]}>{s}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        <Chip label="All" count={products.length} active={!selected} onPress={() => setSelected(null)} />
        {categories.map((c) => (
          <Chip
            key={c.id}
            label={c.name}
            count={countIn(c.id)}
            active={c.id === selected}
            onPress={() => setSelected(c.id)}
            onDelete={() => deleteCategory(c)}
          />
        ))}
      </ScrollView>

      {!!current && (
        <Pressable style={styles.rename} onPress={() => setModal({ type: 'category', category: current })}>
          <Ionicons name="pencil" size={13} color={C.blue} />
          <Text style={styles.renameText}>"{current.name}" ka naam badlein</Text>
        </Pressable>
      )}

      {loading && <ActivityIndicator color={C.orange} style={{ marginTop: 20 }} />}
      {!!error && <Text style={styles.error}>{error}</Text>}

      <View style={styles.catalogHeader}>
        <Text style={styles.catalogTitle}>Menu Catalog</Text>
        <Text style={styles.muted}>
          {visible.length === products.length ? `${products.length} Items` : `${visible.length} of ${products.length} Items`}
        </Text>
      </View>
    </View>
  );

  const renderItem = ({ item: p }) => {
    const off = !num(p.is_available);
    return (
      <View style={[styles.row, off && { backgroundColor: '#fafaf9' }]}>
        <View style={[styles.rowTop, off && { opacity: 0.5 }]}>
          {p.image
            ? <Image source={{ uri: p.image }} style={styles.thumb} />
            : (
              <View style={[styles.thumb, styles.noImage]}>
                <Ionicons name="restaurant-outline" size={22} color={C.orange} />
              </View>
            )}
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{p.name}</Text>
            <Text style={styles.categoryPill}>{p.category_name}</Text>
            {p.variants?.length ? (
              <View style={styles.variantPrices}>
                {p.variants.map((v) => (
                  <View key={v.id} style={styles.variantPrice}>
                    <Text style={styles.variantName}>{v.size_name}:</Text>
                    <PriceTag price={v.price} disc={v.discount_price} small />
                  </View>
                ))}
              </View>
            ) : (
              <View style={{ marginTop: 6 }}>
                <PriceTag price={p.base_price} disc={p.discount_price} />
              </View>
            )}
          </View>
        </View>

        <View style={[styles.between, { marginTop: 10 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Switch
              value={!off}
              disabled={busy}
              trackColor={{ true: '#22c55e', false: '#d6d3d1' }}
              thumbColor={C.white}
              onValueChange={(on) => save(`/products/${p.id}/availability`, { method: 'PUT', body: { is_available: on ? 1 : 0 } })}
            />
            <Text style={[styles.stock, { color: off ? C.faint : '#15803d' }]}>{off ? 'Out of stock' : 'Available'}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable style={[styles.iconButton, { backgroundColor: C.blueSoft }]} onPress={() => setModal({ type: 'product', product: p })}>
              <Ionicons name="pencil" size={17} color={C.blue} />
            </Pressable>
            <Pressable
              style={[styles.iconButton, { backgroundColor: C.redSoft }]}
              onPress={() => confirmDelete(`"${p.name}" delete karein?`, () => save(`/products/${p.id}`, { method: 'DELETE' }))}
            >
              <Ionicons name="trash-outline" size={17} color={C.red} />
            </Pressable>
          </View>
        </View>
      </View>
    );
  };

  return (
    <>
      <FlatList
        style={{ backgroundColor: C.bg }}
        contentContainerStyle={{ padding: 14, paddingBottom: 30 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={C.orange} />}
        data={visible}
        keyExtractor={(p) => String(p.id)}
        ListHeaderComponent={header}
        ListEmptyComponent={!loading && !error ? <Text style={styles.empty}>Koi item nahi mila.</Text> : null}
        ListFooterComponent={<View style={styles.catalogFooter} />}
        renderItem={renderItem}
      />

      {modal?.type === 'product' && (
        <ProductForm
          product={modal.product}
          categories={categories}
          defaultCategory={selected}
          busy={busy}
          onClose={() => setModal(null)}
          onSave={(body) => save(
            modal.product ? `/products/${modal.product.id}` : '/products',
            { method: modal.product ? 'PUT' : 'POST', body },
          )}
        />
      )}

      {modal?.type === 'category' && (
        <CategoryForm
          category={modal.category}
          busy={busy}
          onClose={() => setModal(null)}
          onSave={(name) => save(
            modal.category ? `/categories/${modal.category.id}` : '/categories',
            { method: modal.category ? 'PUT' : 'POST', body: { name } },
          )}
        />
      )}

      {modal?.type === 'move' && (
        <Sheet title="Delete Category" onClose={() => setModal(null)}>
          <Text style={styles.moveText}>
            "{modal.category.name}" mein {countIn(modal.category.id)} item(s) hain. Category chunein; items wahan chale jayenge aur ye category delete ho jayegi.
          </Text>
          {categories.filter((c) => c.id !== modal.category.id).map((c) => (
            <Button
              key={c.id}
              title={c.name}
              color={C.soft}
              textColor={C.ink}
              disabled={busy}
              onPress={() => confirmDelete(`Items "${c.name}" mein le ja kar "${modal.category.name}" delete karein?`, async () => {
                await save(`/categories/${modal.category.id}?move_to=${c.id}`, { method: 'DELETE' });
                setSelected(null);
              })}
            />
          ))}
        </Sheet>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  twoColumns: { flexDirection: 'row', gap: 10 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  muted: { fontSize: 12, color: C.muted },
  label: { fontSize: 12, fontWeight: '700', color: C.muted, marginBottom: 5 },
  input: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, color: C.ink },
  button: { flexDirection: 'row', gap: 6, borderRadius: 12, paddingVertical: 13, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  smallButton: { paddingVertical: 9, marginTop: 0 },
  buttonText: { fontWeight: '800', fontSize: 13 },
  iconButton: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },

  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginVertical: 14 },
  stat: { flexBasis: '47%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.white, borderRadius: 16, padding: 12, borderWidth: 1, borderColor: C.line },
  statIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  statValue: { fontSize: 20, fontWeight: '900', color: C.ink },
  statLabel: { fontSize: 11, color: C.muted },

  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 12 },
  searchInput: { flex: 1, paddingVertical: 11, color: C.ink },
  sortBar: { flexDirection: 'row', backgroundColor: '#e9eaf0', borderRadius: 12, padding: 4, marginVertical: 10 },
  sortItem: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  sortActive: { backgroundColor: C.white },
  sortText: { fontSize: 11, fontWeight: '700', color: C.muted },

  chip: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 20 },
  chipActive: { backgroundColor: C.orange, borderColor: C.orange },
  chipMain: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 13, paddingVertical: 8 },
  chipText: { fontSize: 12, fontWeight: '700', color: C.ink },
  chipCount: { fontSize: 11, color: C.faint },
  chipDelete: { paddingRight: 11, paddingVertical: 8 },
  rename: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 10 },
  renameText: { fontSize: 12, fontWeight: '700', color: C.blue },
  error: { color: C.red, marginTop: 12 },

  catalogHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, padding: 14, backgroundColor: '#fafaf9', borderWidth: 1, borderColor: C.line, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  catalogTitle: { fontSize: 14, fontWeight: '800', color: C.ink },
  catalogFooter: { height: 16, backgroundColor: C.white, borderWidth: 1, borderTopWidth: 0, borderColor: C.line, borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
  empty: { textAlign: 'center', color: C.muted, padding: 30, backgroundColor: C.white, borderLeftWidth: 1, borderRightWidth: 1, borderColor: C.line },
  row: { backgroundColor: C.white, padding: 14, borderLeftWidth: 1, borderRightWidth: 1, borderBottomWidth: 1, borderColor: C.line },
  rowTop: { flexDirection: 'row', gap: 12 },
  thumb: { width: 64, height: 64, borderRadius: 14 },
  noImage: { backgroundColor: C.orangeSoft, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15, fontWeight: '800', color: C.ink },
  categoryPill: { alignSelf: 'flex-start', marginTop: 4, fontSize: 11, fontWeight: '600', color: C.orange, backgroundColor: C.orangeSoft, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },
  priceRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 5 },
  oldPrice: { color: C.faint, textDecorationLine: 'line-through' },
  offBadge: { fontSize: 10, fontWeight: '800', color: C.red, backgroundColor: '#fee2e2', borderRadius: 6, paddingHorizontal: 5, paddingVertical: 2, overflow: 'hidden' },
  variantPrices: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 7 },
  variantPrice: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.soft, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  variantName: { fontSize: 11, fontWeight: '700', color: C.ink },
  stock: { fontSize: 11, fontWeight: '800' },

  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.white, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18, maxHeight: '90%' },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  sheetTitle: { fontSize: 17, fontWeight: '800', color: C.ink },
  imageRow: { flexDirection: 'row', gap: 12, alignItems: 'center', marginBottom: 14 },
  preview: { width: 100, height: 100, borderRadius: 14 },
  previewEmpty: { borderWidth: 1, borderStyle: 'dashed', borderColor: '#d6d3d1', alignItems: 'center', justifyContent: 'center' },
  remove: { fontSize: 12, fontWeight: '700', color: C.red, textAlign: 'center', paddingTop: 2 },
  saving: { fontSize: 12, fontWeight: '700', color: C.green, marginBottom: 10 },
  variantBox: { backgroundColor: '#fafaf9', borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 10, marginBottom: 6 },
  variant: { marginBottom: 10, borderBottomWidth: 1, borderColor: C.line, paddingBottom: 8 },
  variantField: { flex: 1, marginBottom: 0 },
  moveText: { fontSize: 13, color: C.ink, marginBottom: 8 },
});