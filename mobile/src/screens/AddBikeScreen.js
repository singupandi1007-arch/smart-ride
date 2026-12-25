import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
} from 'react-native';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/colors';

export default function AddBikeScreen({ navigation }) {
  const { loadBikes, setActiveBike } = useAuth();
  const [bikeName, setBikeName] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [regNumber, setRegNumber] = useState('');
  const [lastOilOdo, setLastOilOdo] = useState('');
  const [oilInterval, setOilInterval] = useState('3000');
  const [frontPsi, setFrontPsi] = useState('29');
  const [rearPsi, setRearPsi] = useState('33');
  const [maxTemp, setMaxTemp] = useState('105');
  const [submitting, setSubmitting] = useState(false);

  const handleSave = async () => {
    if (!bikeName.trim() || !brand.trim() || !model.trim() || lastOilOdo === '' || oilInterval === '') {
      Alert.alert('Validation Error', 'Please fill in all required bike and oil change fields.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/bikes', {
        bike_name: bikeName.trim(),
        brand: brand.trim(),
        model: model.trim(),
        registration_number: regNumber.trim() || null,
        last_oil_change_odometer: Number(lastOilOdo),
        oil_change_interval_km: Number(oilInterval),
        recommended_front_psi: Number(frontPsi) || 29,
        recommended_rear_psi: Number(rearPsi) || 33,
        max_engine_temp_c: Number(maxTemp) || 105,
      });
      await loadBikes();
      setActiveBike(res.data.bike);
      Alert.alert('Success', 'Bike added successfully!');
      if (navigation.canGoBack()) {
        navigation.goBack();
      }
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to add bike.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Bike Details</Text>

        <Text style={styles.label}>Bike Name *</Text>
        <TextInput style={styles.input} placeholder="My Daily Commuter" value={bikeName} onChangeText={setBikeName} />

        <Text style={styles.label}>Brand *</Text>
        <TextInput style={styles.input} placeholder="Yamaha / Royal Enfield / Honda" value={brand} onChangeText={setBrand} />

        <Text style={styles.label}>Model *</Text>
        <TextInput style={styles.input} placeholder="FZ-S V3 / Classic 350" value={model} onChangeText={setModel} />

        <Text style={styles.label}>Registration Number (Optional)</Text>
        <TextInput style={styles.input} placeholder="TN 59 AB 1234" value={regNumber} onChangeText={setRegNumber} />

        <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Maintenance Thresholds</Text>

        <Text style={styles.label}>Last Oil Change Odometer (km) *</Text>
        <TextInput style={styles.input} keyboardType="numeric" placeholder="5000" value={lastOilOdo} onChangeText={setLastOilOdo} />

        <Text style={styles.label}>Oil Change Interval (km) *</Text>
        <TextInput style={styles.input} keyboardType="numeric" placeholder="3000" value={oilInterval} onChangeText={setOilInterval} />

        <View style={styles.row}>
          <View style={styles.half}>
            <Text style={styles.label}>Front Tyre (PSI)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={frontPsi} onChangeText={setFrontPsi} />
          </View>
          <View style={styles.half}>
            <Text style={styles.label}>Rear Tyre (PSI)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={rearPsi} onChangeText={setRearPsi} />
          </View>
        </View>

        <Text style={styles.label}>Max Engine Temp Threshold (°C)</Text>
        <TextInput style={styles.input} keyboardType="numeric" value={maxTemp} onChangeText={setMaxTemp} />

        <TouchableOpacity
          style={[styles.button, submitting && { opacity: 0.6 }]}
          onPress={handleSave}
          disabled={submitting}
        >
          <Text style={styles.buttonText}>{submitting ? 'Saving...' : 'Save Bike'}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16 },
  card: { backgroundColor: COLORS.card, borderRadius: 14, padding: 18 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.navy, marginBottom: 8 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginTop: 10, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 11,
    fontSize: 15,
    color: COLORS.textPrimary,
    backgroundColor: '#F8FAFC',
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  half: { flex: 1 },
  button: {
    backgroundColor: COLORS.blue,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 22,
  },
  buttonText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
});
