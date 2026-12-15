
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  StyleSheet,
  ScrollView,
  TextInput,
  Switch,
  Image,
  ActivityIndicator,
} from 'react-native';

import * as ImagePicker from 'expo-image-picker';
import Page from '../components/Page';
import { useAuth } from '../navigation/AuthContext';
import { colors, shadow } from '../theme';
import { apiGet, apiPut } from '../../api';

const DEFAULT_SETTINGS = {
  business: {
    name: '',
    logo: '',
    address: '',
    phone: '',
    email: '',
  },
  receipt: {
    paperSize: '80mm',
    showLogo: true,
    showBusinessName: true,
    showAddress: true,
    showPhone: true,
    showDateTime: true,
    showCustomer: true,
    showCashier: true,
    showItemName: true,
    showQuantity: true,
    showPrice: true,
    showSubtotal: true,
    showDiscount: true,
    showTax: true,
    showTotal: true,
    showPaymentStatus: true,
    footer: 'Thank you for visiting!',
  },
};

const receiptOptions = [
  ['showLogo', 'Business logo'],
  ['showBusinessName', 'Business name'],
  ['showAddress', 'Business address'],
  ['showPhone', 'Phone number'],
  ['showDateTime', 'Date and time'],
  ['showCustomer', 'Customer details'],
  ['showCashier', 'Cashier name'],
  ['showItemName', 'Item name'],
  ['showQuantity', 'Quantity'],
  ['showPrice', 'Item price'],
  ['showSubtotal', 'Subtotal'],
  ['showDiscount', 'Discount'],
  ['showTax', 'Tax'],
  ['showTotal', 'Total amount'],
  ['showPaymentStatus', 'Payment status'],
];

const mergeSettings = (data) => ({
  business: {
    ...DEFAULT_SETTINGS.business,
    ...(data?.business || {}),
  },
  receipt: {
    ...DEFAULT_SETTINGS.receipt,
    ...(data?.receipt || {}),
  },
});

export default function ScreensMore() {
  const { signOut } = useAuth();

  const [screen, setScreen] = useState('menu');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Sign out confirmation
  const confirm = () => {
    Alert.alert(
      'Sign out',
      'Sign out of the admin app?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign out',
          style: 'destructive',
          onPress: signOut,
        },
      ]
    );
  };

  // Load settings
  const loadSettings = async () => {
    try {
      setLoading(true);

      const data = await apiGet('/settings');

      setSettings(
        mergeSettings(data.settings || data)
      );
    } catch (error) {
      Alert.alert(
        'Error',
        error.message || 'Settings load nahi ho sakin.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  // Update business information
  const updateBusiness = (key, value) => {
    setSettings(prev => ({
      ...prev,
      business: {
        ...prev.business,
        [key]: value,
      },
    }));
  };

  // Update receipt information
  const updateReceipt = (key, value) => {
    setSettings(prev => ({
      ...prev,
      receipt: {
        ...prev.receipt,
        [key]: value,
      },
    }));
  };

  // Choose business logo
  const chooseLogo = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permission required',
          'Gallery access allow karein.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.4,
        base64: true,
      });

      if (
        result.canceled ||
        !result.assets?.[0]?.base64
      ) {
        return;
      }

      const asset = result.assets[0];
      const mime = asset.mimeType || 'image/jpeg';

      if (
        !['image/jpeg', 'image/png', 'image/webp'].includes(mime)
      ) {
        Alert.alert(
          'Invalid image',
          'JPG, PNG ya WEBP image select karein.'
        );
        return;
      }

      const logo = `data:${mime};base64,${asset.base64}`;

      if (logo.length > 1800000) {
        Alert.alert(
          'Image too large',
          'Please chhoti logo image select karein.'
        );
        return;
      }

      updateBusiness('logo', logo);
    } catch {
      Alert.alert(
        'Error',
        'Logo select nahi ho saka.'
      );
    }
  };

  // Save settings
  const saveSettings = async () => {
    try {
      setSaving(true);

      const result = await apiPut('/settings', settings);

      if (!result.success) {
        throw new Error(
          result.error || 'Settings save nahi ho sakin.'
        );
      }

      setSettings(
        mergeSettings(result.settings || settings)
      );

      Alert.alert(
        'Saved',
        'Settings successfully save ho gayi hain. POS par bhi apply hongi.'
      );
    } catch (error) {
      Alert.alert(
        'Save failed',
        error.message || 'Server se connection nahi ho saka.'
      );
    } finally {
      setSaving(false);
    }
  };

  // Reusable input field
  const Field = ({
    label,
    value,
    onChangeText,
    placeholder,
    keyboardType,
  }) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>

      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder || label}
        placeholderTextColor={colors.muted}
        keyboardType={keyboardType || 'default'}
        style={styles.input}
      />
    </View>
  );

  // Reusable toggle
  const Toggle = ({ label, value, onValueChange }) => (
    <View style={styles.toggleRow}>
      <Text style={styles.toggleText}>{label}</Text>

      <Switch
        value={Boolean(value)}
        onValueChange={onValueChange}
        trackColor={{
          false: '#D8DEE5',
          true: '#A7D9B8',
        }}
        thumbColor={value ? '#16834A' : '#F4F4F5'}
      />
    </View>
  );

  // Professional Back Button
  const backButton = (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={() => setScreen('menu')}
      style={styles.backButton}
    >
      <View style={styles.backIcon}>
        <Text style={styles.backArrow}>‹</Text>
      </View>

      <View style={{ flex: 1 }}>
        <Text style={styles.backTitle}>
          Back to More
        </Text>

        <Text style={styles.backSubtitle}>
          Return to settings menu
        </Text>
      </View>

      <Text style={styles.backChevron}>›</Text>
    </TouchableOpacity>
  );

  // Loading screen
  if (loading) {
    return (
      <Page title="More">
        <View style={styles.loading}>
          <ActivityIndicator
            size="large"
            color={colors.primary || '#16834A'}
          />

          <Text style={styles.muted}>
            Loading settings...
          </Text>
        </View>
      </Page>
    );
  }

  return (
    <Page title="More">
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >

        {/* MORE MENU */}
        {screen === 'menu' && (
          <>
            <View style={[styles.headerCard, shadow]}>
              <Text style={styles.name}>
                Munafa POS
              </Text>

              <Text style={styles.sub}>
                Admin settings
              </Text>
            </View>

            {/* Business Profile */}
            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.menuCard, shadow]}
              onPress={() => setScreen('business')}
            >
              <View style={styles.menuIcon}>
                <Text style={styles.iconText}>B</Text>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.menuTitle}>
                  Business Profile
                </Text>

                <Text style={styles.menuSub}>
                  Name, logo and contact details
                </Text>
              </View>

              <Text style={styles.arrow}>›</Text>
            </TouchableOpacity>

            {/* Receipt Settings */}
            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.menuCard, shadow]}
              onPress={() => setScreen('receipt')}
            >
              <View style={styles.menuIcon}>
                <Text style={styles.iconText}>R</Text>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.menuTitle}>
                  Receipt Settings
                </Text>

                <Text style={styles.menuSub}>
                  Paper size and printed details
                </Text>
              </View>

              <Text style={styles.arrow}>›</Text>
            </TouchableOpacity>

            {/* Sign Out */}
            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.logout, shadow]}
              onPress={confirm}
            >
              <Text style={styles.logoutText}>
                Sign out
              </Text>
            </TouchableOpacity>
          </>
        )}

        {/* BUSINESS PROFILE */}
        {screen === 'business' && (
          <>
            {backButton}

            <Text style={styles.heading}>
              Business Profile
            </Text>

            <Text style={styles.description}>
              Ye details POS login, dashboard aur receipt par show hongi.
            </Text>

            {/* Logo */}
            <View style={styles.card}>
              <Text style={styles.label}>
                Business Logo
              </Text>

              <View style={styles.logoArea}>
                {settings.business.logo ? (
                  <Image
                    source={{
                      uri: settings.business.logo,
                    }}
                    style={styles.logo}
                  />
                ) : (
                  <View style={styles.logoPlaceholder}>
                    <Text style={styles.muted}>
                      No logo selected
                    </Text>
                  </View>
                )}
              </View>

              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.secondaryButton}
                onPress={chooseLogo}
              >
                <Text style={styles.secondaryText}>
                  Choose Logo
                </Text>
              </TouchableOpacity>

              {settings.business.logo ? (
                <TouchableOpacity
                  onPress={() => updateBusiness('logo', '')}
                  style={styles.removeLogo}
                >
                  <Text style={styles.removeText}>
                    Remove logo
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Business Details */}
            <View style={styles.card}>
              <Field
                label="Business Name"
                value={settings.business.name}
                onChangeText={v => updateBusiness('name', v)}
                placeholder="Enter business name"
              />

              <Field
                label="Address"
                value={settings.business.address}
                onChangeText={v => updateBusiness('address', v)}
                placeholder="Business address"
              />

              <Field
                label="Phone"
                value={settings.business.phone}
                onChangeText={v => updateBusiness('phone', v)}
                keyboardType="phone-pad"
                placeholder="Phone number"
              />

              <Field
                label="Email (optional)"
                value={settings.business.email}
                onChangeText={v => updateBusiness('email', v)}
                keyboardType="email-address"
                placeholder="Business email"
              />
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.saveButton}
              onPress={saveSettings}
              disabled={saving}
            >
              <Text style={styles.saveText}>
                {saving ? 'Saving...' : 'Save Business Profile'}
              </Text>
            </TouchableOpacity>
          </>
        )}

        {/* RECEIPT SETTINGS */}
        {screen === 'receipt' && (
          <>
            {backButton}

            <Text style={styles.heading}>
              Receipt Settings
            </Text>

            <Text style={styles.description}>
              Select karein ke customer receipt par kya print hona chahiye.
            </Text>

            {/* Paper Size */}
            <View style={styles.card}>
              <Text style={styles.label}>
                Paper Size
              </Text>

              <View style={styles.sizeRow}>
                {['58mm', '80mm'].map(size => (
                  <TouchableOpacity
                    key={size}
                    activeOpacity={0.8}
                    onPress={() => updateReceipt('paperSize', size)}
                    style={[
                      styles.sizeButton,
                      settings.receipt.paperSize === size &&
                        styles.sizeActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.sizeText,
                        settings.receipt.paperSize === size &&
                          styles.sizeTextActive,
                      ]}
                    >
                      {size}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Receipt Information */}
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>
                Receipt Information
              </Text>

              {receiptOptions.map(([key, label]) => (
                <Toggle
                  key={key}
                  label={label}
                  value={settings.receipt[key]}
                  onValueChange={v => updateReceipt(key, v)}
                />
              ))}
            </View>

            {/* Footer */}
            <View style={styles.card}>
              <Text style={styles.label}>
                Receipt Footer Message
              </Text>

              <TextInput
                value={settings.receipt.footer}
                onChangeText={v => updateReceipt('footer', v)}
                placeholder="Thank you for visiting!"
                placeholderTextColor={colors.muted}
                multiline
                style={[
                  styles.input,
                  styles.footerInput,
                ]}
              />
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.saveButton}
              onPress={saveSettings}
              disabled={saving}
            >
              <Text style={styles.saveText}>
                {saving ? 'Saving...' : 'Save Receipt Settings'}
              </Text>
            </TouchableOpacity>
          </>
        )}

      </ScrollView>
    </Page>
  );
}

// STYLES
const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingTop: 4,
    paddingBottom: 35,
  },

  headerCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
  },

  name: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.ink,
  },

  sub: {
    color: colors.muted,
    marginTop: 4,
  },

  menuCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  menuIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#E8F5EC',
    alignItems: 'center',
    justifyContent: 'center',
  },

  iconText: {
    color: '#16834A',
    fontWeight: '900',
    fontSize: 18,
  },

  menuTitle: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '800',
  },

  menuSub: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 3,
  },

  arrow: {
    color: colors.muted,
    fontSize: 27,
  },

  logout: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },

  logoutText: {
    color: colors.bad,
    fontWeight: '800',
    fontSize: 15,
  },

  // Professional Back Button
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAF5EE',
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 11,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#D7EBDD',
  },

  backIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#D8EDDF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  backArrow: {
    color: '#16834A',
    fontSize: 29,
    lineHeight: 32,
    fontWeight: '600',
  },

  backTitle: {
    color: '#16834A',
    fontSize: 14,
    fontWeight: '800',
  },

  backSubtitle: {
    color: '#718579',
    fontSize: 11,
    marginTop: 3,
  },

  backChevron: {
    color: '#16834A',
    fontSize: 25,
    marginLeft: 8,
  },

  heading: {
    color: colors.ink,
    fontSize: 21,
    fontWeight: '900',
    marginBottom: 5,
  },

  description: {
    color: colors.muted,
    fontSize: 12,
    marginBottom: 15,
    lineHeight: 18,
  },

  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 13,
  },

  label: {
    color: colors.ink,
    fontWeight: '800',
    fontSize: 13,
    marginBottom: 8,
  },

  field: {
    marginBottom: 14,
  },

  input: {
    borderWidth: 1,
    borderColor: '#E1E7E3',
    backgroundColor: '#FAFCFA',
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 11,
    color: colors.ink,
    fontSize: 14,
  },

  logoArea: {
    alignItems: 'center',
    marginVertical: 12,
  },

  logo: {
    width: 110,
    height: 110,
    borderRadius: 16,
    resizeMode: 'contain',
  },

  logoPlaceholder: {
    width: 110,
    height: 110,
    borderRadius: 16,
    backgroundColor: '#F1F5F2',
    alignItems: 'center',
    justifyContent: 'center',
  },

  secondaryButton: {
    borderWidth: 1,
    borderColor: '#16834A',
    borderRadius: 11,
    padding: 12,
    alignItems: 'center',
  },

  secondaryText: {
    color: '#16834A',
    fontWeight: '800',
  },

  removeLogo: {
    alignItems: 'center',
    paddingTop: 12,
  },

  removeText: {
    color: colors.bad,
    fontWeight: '700',
    fontSize: 12,
  },

  saveButton: {
    backgroundColor: '#16834A',
    padding: 15,
    borderRadius: 13,
    alignItems: 'center',
    marginTop: 2,
  },

  saveText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 14,
  },

  sizeRow: {
    flexDirection: 'row',
    gap: 10,
  },

  sizeButton: {
    flex: 1,
    padding: 13,
    borderWidth: 1,
    borderColor: '#DDE5DF',
    borderRadius: 11,
    alignItems: 'center',
  },

  sizeActive: {
    backgroundColor: '#E8F5EC',
    borderColor: '#16834A',
  },

  sizeText: {
    color: colors.ink,
    fontWeight: '800',
  },

  sizeTextActive: {
    color: '#16834A',
  },

  sectionTitle: {
    fontSize: 14,
    color: colors.ink,
    fontWeight: '900',
    marginBottom: 8,
  },

  toggleRow: {
    minHeight: 49,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E8ECE9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  toggleText: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '600',
  },

  footerInput: {
    minHeight: 85,
    textAlignVertical: 'top',
  },

  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },

  muted: {
    color: colors.muted,
    marginTop: 8,
  },
});
