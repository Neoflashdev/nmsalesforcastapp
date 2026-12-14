import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TextInput, TouchableOpacity, FlatList, Alert } from 'react-native';
import { X, Check, Pencil, Trash2, Package, Search } from 'lucide-react-native';
import { theme } from '../../theme';
import { Button } from '../ui';
import { Supplier, nameError, productIdsOf } from '../../services/suppliers';
import type { useSuppliers } from '../../hooks/useSuppliers';

type Store = ReturnType<typeof useSuppliers>;
type Product = { productId: string; productName: string };

/** Runs one save at a time and shows why it failed. */
function useSave() {
  const [saving, setSaving] = useState(false);
  const save = async (action: () => Promise<void>) => {
    setSaving(true);
    try {
      await action();
      return true;
    } catch (e: any) {
      Alert.alert('Not saved', e?.message || 'Please check your internet connection.');
      return false;
    } finally {
      setSaving(false);
    }
  };
  return { saving, save };
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
              <X size={24} color={theme.colors.textSecondary} />
            </TouchableOpacity>
            <Text style={styles.title} numberOfLines={2}>{title}</Text>
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}

function CheckRow({ label, checked, onPress }: { label: string; checked: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.checkBox, checked && styles.checkBoxOn]}>
        {checked && <Check size={14} color="#fff" />}
      </View>
      <Text style={styles.rowText}>{label}</Text>
    </TouchableOpacity>
  );
}

function SaveButton({ label, saving, onPress }: { label: string; saving: boolean; onPress: () => void }) {
  return <Button label={label} loading={saving} onPress={onPress} style={styles.saveBtn} />;
}

const toggle = (ids: string[], id: string) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);

/** Tick many products of one seller. */
function ProductList({ supplier, products, store, onDone }: { supplier: Supplier; products: Product[]; store: Store; onDone: () => void }) {
  const [ticked, setTicked] = useState(() => productIdsOf(store.links, supplier.id));
  // ticked at opening stay on top; rows must not move while ticking
  const [ordered] = useState(() =>
    [...products].sort((a, b) =>
      Number(ticked.includes(b.productId)) - Number(ticked.includes(a.productId)) || a.productName.localeCompare(b.productName)));
  const [query, setQuery] = useState('');
  const { saving, save } = useSave();
  const shown = ordered.filter((p) => p.productName.toLowerCase().includes(query.toLowerCase()));

  return (
    <Sheet title={`Products of ${supplier.name}`} onClose={onDone}>
      <View style={styles.inputRow}>
        <Search size={18} color={theme.colors.textSecondary} />
        <TextInput style={styles.searchInput} placeholder="Search item..." placeholderTextColor={theme.colors.textSecondary} value={query} onChangeText={setQuery} />
      </View>
      <FlatList
        data={shown}
        keyExtractor={(p) => p.productId}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <CheckRow label={item.productName} checked={ticked.includes(item.productId)} onPress={() => setTicked((t) => toggle(t, item.productId))} />
        )}
      />
      <SaveButton
        label={`Save (${ticked.length} items)`}
        saving={saving}
        onPress={async () => { if (await save(() => store.setSupplierProducts(supplier.id, ticked))) onDone(); }}
      />
    </Sheet>
  );
}

/** Add, rename and delete sellers, and open one seller's product list. */
export function SellersModal({ store, products, onClose }: { store: Store; products: Product[]; onClose: () => void }) {
  const [name, setName] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [picking, setPicking] = useState<Supplier | null>(null);
  const { saving, save } = useSave();

  if (picking) return <ProductList supplier={picking} products={products} store={store} onDone={() => setPicking(null)} />;

  const reset = () => { setName(''); setEditId(null); };

  const submit = async () => {
    const problem = nameError(name, store.suppliers, editId ?? undefined);
    if (problem) {
      Alert.alert('Seller name', problem);
      return;
    }
    if (await save(() => (editId ? store.renameSupplier(editId, name) : store.addSupplier(name)))) reset();
  };

  const confirmDelete = (s: Supplier) =>
    Alert.alert('Delete seller', `Delete ${s.name}? The product ticks of this seller are removed too. Products are not deleted.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { if (await save(() => store.deleteSupplier(s.id)) && editId === s.id) reset(); } },
    ]);

  return (
    <Sheet title="Wholesale sellers" onClose={onClose}>
      {store.tablesMissing && <Text style={styles.warning}>Run supabase/sql/008_wholesale_suppliers.sql in Supabase first.</Text>}
      <View style={styles.inputRow}>
        <TextInput style={styles.searchInput} placeholder="Seller name" placeholderTextColor={theme.colors.textSecondary} value={name} onChangeText={setName} onSubmitEditing={submit} />
        {editId && (
          <TouchableOpacity onPress={reset} style={styles.iconBtn}>
            <X size={18} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        )}
        <Button label={editId ? 'Save' : 'Add'} loading={saving} onPress={submit} style={styles.addBtn} />
      </View>
      <FlatList
        data={store.suppliers}
        keyExtractor={(s) => s.id}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Text style={styles.empty}>No sellers yet. Add one above.</Text>}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.rowText}>{item.name}</Text>
            <TouchableOpacity style={styles.productsBtn} onPress={() => setPicking(item)}>
              <Package size={14} color={theme.colors.blue} />
              <Text style={styles.productsText}>{productIdsOf(store.links, item.id).length} items</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={() => { setEditId(item.id); setName(item.name); }}>
              <Pencil size={18} color={theme.colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={() => confirmDelete(item)} disabled={saving}>
              <Trash2 size={18} color={theme.colors.red} />
            </TouchableOpacity>
          </View>
        )}
      />
    </Sheet>
  );
}

/** Tick the sellers of one product. */
export function ProductSellersModal({ store, product, onClose }: { store: Store; product: Product; onClose: () => void }) {
  const [ticked, setTicked] = useState(() => store.links.filter((l) => l.product_id === product.productId).map((l) => l.supplier_id));
  const { saving, save } = useSave();

  return (
    <Sheet title={product.productName} onClose={onClose}>
      <FlatList
        data={store.suppliers}
        keyExtractor={(s) => s.id}
        ListEmptyComponent={<Text style={styles.empty}>No sellers yet. Add them with the Sellers button in the filter line.</Text>}
        renderItem={({ item }) => (
          <CheckRow label={item.name} checked={ticked.includes(item.id)} onPress={() => setTicked((t) => toggle(t, item.id))} />
        )}
      />
      {store.suppliers.length > 0 && (
        <SaveButton
          label="Save"
          saving={saving}
          onPress={async () => { if (await save(() => store.setProductSuppliers(product.productId, ticked))) onClose(); }}
        />
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: theme.colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, height: '90%', paddingBottom: 24 },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  title: { flex: 1, marginLeft: 8, fontSize: 18, fontFamily: 'Inter_700Bold', color: theme.colors.text },
  warning: { margin: 16, marginBottom: 0, color: theme.colors.red, fontFamily: 'Inter_500Medium', fontSize: 13 },
  inputRow: { flexDirection: 'row', alignItems: 'center', margin: 16, paddingHorizontal: 12, height: 44, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radius.md, backgroundColor: theme.colors.card },
  searchInput: { flex: 1, marginHorizontal: 8, fontFamily: 'Inter_500Medium', fontSize: 14, color: theme.colors.text },
  addBtn: { minHeight: 34, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  rowText: { flex: 1, fontFamily: 'Inter_500Medium', fontSize: 14, color: theme.colors.text },
  checkBox: { width: 22, height: 22, marginRight: 12, borderRadius: 6, borderWidth: 1, borderColor: theme.colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.card },
  checkBoxOn: { backgroundColor: theme.colors.blue, borderColor: theme.colors.blue },
  productsBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: theme.colors.blueBg, borderRadius: theme.radius.full, paddingHorizontal: 10, paddingVertical: 6, marginRight: 4 },
  productsText: { fontFamily: 'Inter_600SemiBold', fontSize: 12, color: theme.colors.blue },
  iconBtn: { padding: 6 },
  empty: { textAlign: 'center', padding: 24, fontFamily: 'Inter_500Medium', fontSize: 13, color: theme.colors.textSecondary },
  saveBtn: { marginHorizontal: 16, marginTop: 8 },
});
