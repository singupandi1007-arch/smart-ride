import React, { useState, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, Switch } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { sendLocalNotification } from '../services/notifications';
import { COLORS } from '../theme/colors';

export default function EngineTempScreen() {
  const { activeBike } = useAuth();
  const [temperature, setTemperature] = useState('');
  const [notes, setNotes] = useState('');
  const [demoMode, setDemoMode] = useState(false);
  const [records, setRecords] = useState([]);

  const fetchTemp = useCallback(async () => {
    if (!activeBike) return;
    try {
      const res = await api.get(`/temperature/bike/${activeBike.id}`);
      setRecords(res.data.records || []);
    } catch (err) {
      console.warn('Temp fetch error:', err.message);
    }
  }, [activeBike]);

  useFocusEffect(
    useCallback(() => {
      fetchTemp();
    }, [fetchTemp])
  );

  const handleSave = async (customTemp = null, isSample = false) => {
    const val = customTemp !== null ? customTemp : Number(temperature);
    if (isNaN(val) || (customTemp === null && !temperature.trim())) {
      Alert.alert('Validation Error', 'Enter a valid engine temperature in °C.');
      return;
    }

    try {
      const res = await api.post('/temperature', {
        bike_id: activeBike.id,
        temperature_c: val,
        is_sample_data: isSample,
        notes: isSample ? 'Demo Sample Mode entry' : notes.trim(),
      });
      const rec = res.data.record;
      if (rec.status === 'High Temperature Warning') {
        await sendLocalNotification(
          'High Engine Temperature Alert',
          `${rec.temperature_c}°C exceeds threshold (${rec.threshold_c}°C).`
        );
      }
      setTemperature('');
      setNotes('');
      await fetchTemp();
      Alert.alert('Recorded', `Temperature: ${rec.temperature_c}°C — ${rec.status}`);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to save temperature.');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <View style={styles.card}>
        <Text style={styles.title}>Manual Engine Temperature Entry</Text>
        <Text style={styles.subtitle}>
          Threshold: {activeBike?.max_engine_temp_c || 105}°C • Enter reading from external thermometer/IR gun
        </Text>

        <Text style={styles.label}>Engine Temperature (°C)</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          placeholder="88"
          value={temperature}
          onChangeText={setTemperature}
        />

        <Text style={styles.label}>Notes (Optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="Measured after 20 km city ride"
          value={notes}
          onChangeText={setNotes}
        />

        <TouchableOpacity style={styles.button} onPress={() => handleSave(null, false)}>
          <Text style={styles.buttonText}>Save Temperature Reading</Text>
        </TouchableOpacity>
      </View>

      {/* Optional Demo Sample-Data Mode */}
      <View style={styles.demoCard}>
        <View style={styles.demoHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.demoTitle}>Demo Sample-Data Mode</Text>
            <Text style={styles.demoSub}>
              For demonstration only. Sample values are clearly labelled and never shown as live sensor readings.
            </Text>
          </View>
          <Switch value={demoMode} onValueChange={setDemoMode} />
        </View>
        {demoMode && (
          <View style={styles.demoBtns}>
            <TouchableOpacity
              style={[styles.demoBtn, { backgroundColor: COLORS.normal }]}
              onPress={() => handleSave(86, true)}
            >
              <Text style={styles.demoBtnText}>Sample Normal (86°C)</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.demoBtn, { backgroundColor: COLORS.critical }]}
              onPress={() => handleSave(114, true)}
            >
              <Text style={styles.demoBtnText}>Sample High (114°C)</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Temperature History</Text>
        {records.length === 0 ? (
          <Text style={styles.empty}>No temperature readings yet.</Text>
        ) : (
          records.map((r) => (
            <View key={r.id} style={styles.historyRow}>
              <Text style={styles.histTitle}>
                {r.temperature_c}°C —{' '}
                <Text style={{ color: r.status === 'Normal' ? COLORS.normal : COLORS.critical }}>
                  {r.status}
                </Text>
                {r.is_sample_data ? ' [DEMO SAMPLE]' : ''}
              </Text>
              <Text style={styles.histSub}>
                Source: {r.measurement_source} • {new Date(r.recorded_at).toLocaleString()}
              </Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16 },
  card: { backgroundColor: COLORS.card, borderRadius: 14, padding: 16, marginBottom: 14 },
  title: { fontSize: 17, fontWeight: '700', color: COLORS.navy },
  subtitle: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4, marginBottom: 10 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginTop: 10, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 10, backgroundColor: '#F8FAFC' },
  button: { backgroundColor: COLORS.blue, borderRadius: 10, paddingVertical: 13, alignItems: 'center', marginTop: 16 },
  buttonText: { color: COLORS.white, fontWeight: '700', fontSize: 15 },
  demoCard: { backgroundColor: '#EFF6FF', borderRadius: 14, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: '#BFDBFE' },
  demoHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  demoTitle: { fontSize: 14, fontWeight: '700', color: COLORS.navy },
  demoSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  demoBtns: { flexDirection: 'row', gap: 10, marginTop: 12 },
  demoBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  demoBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 12 },
  empty: { color: COLORS.textMuted, fontSize: 13, marginTop: 8 },
  historyRow: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: COLORS.border },
  histTitle: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  histSub: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
});
