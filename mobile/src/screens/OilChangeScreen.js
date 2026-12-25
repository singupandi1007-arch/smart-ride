import React, { useState, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/colors';

export default function OilChangeScreen() {
  const { activeBike, loadBikes } = useAuth();
  const [summary, setSummary] = useState(null);
  const [records, setRecords] = useState([]);
  const [odometer, setOdometer] = useState('');
  const [oilGrade, setOilGrade] = useState('10W-40');
  const [notes, setNotes] = useState('');

  const fetchOil = useCallback(async () => {
    if (!activeBike) return;
    try {
      const res = await api.get(`/oil/bike/${activeBike.id}`);
      setSummary(res.data.summary);
      setRecords(res.data.records || []);
      setOdometer(String(res.data.summary.currentOdometer));
    } catch (err) {
      console.warn('Oil fetch error:', err.message);
    }
  }, [activeBike]);

  useFocusEffect(
    useCallback(() => {
      fetchOil();
    }, [fetchOil])
  );

  const handleLogOilChange = async () => {
    if (!odometer || isNaN(Number(odometer))) {
      Alert.alert('Validation Error', 'Enter a valid odometer reading.');
      return;
    }
    try {
      await api.post('/oil', {
        bike_id: activeBike.id,
        odometer_reading: Number(odometer),
        oil_grade: oilGrade.trim(),
        notes: notes.trim(),
      });
      await loadBikes();
      await fetchOil();
      setNotes('');
      Alert.alert('Success', 'Oil change recorded and interval reset!');
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to record oil change.');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      {summary && (
        <View style={styles.card}>
          <Text style={styles.title}>Oil Change Status</Text>
          <Text style={styles.rowText}>Last Oil Change: {summary.lastOilChangeOdometer} km</Text>
          <Text style={styles.rowText}>Current Odometer: {summary.currentOdometer} km</Text>
          <Text style={styles.rowText}>Interval: {summary.intervalKm} km</Text>
          <Text style={styles.highlight}>Remaining: {summary.remainingKm} km</Text>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.title}>Log New Oil Change</Text>
        <Text style={styles.label}>Odometer Reading (km)</Text>
        <TextInput style={styles.input} keyboardType="numeric" value={odometer} onChangeText={setOdometer} />
        <Text style={styles.label}>Oil Grade</Text>
        <TextInput style={styles.input} value={oilGrade} onChangeText={setOilGrade} />
        <Text style={styles.label}>Notes (Optional)</Text>
        <TextInput style={styles.input} placeholder="Motul 7100 + filter" value={notes} onChangeText={setNotes} />
        <TouchableOpacity style={styles.button} onPress={handleLogOilChange}>
          <Text style={styles.buttonText}>Record Oil Change</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Oil Change History</Text>
        {records.length === 0 ? (
          <Text style={styles.empty}>No oil change records yet.</Text>
        ) : (
          records.map((r) => (
            <View key={r.id} style={styles.historyRow}>
              <Text style={styles.histTitle}>{r.odometer_reading} km • {r.oil_grade || 'Standard'}</Text>
              <Text style={styles.histSub}>{new Date(r.changed_at).toLocaleDateString()}</Text>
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
  title: { fontSize: 17, fontWeight: '700', color: COLORS.navy, marginBottom: 10 },
  rowText: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 4 },
  highlight: { fontSize: 16, fontWeight: '800', color: COLORS.blue, marginTop: 6 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginTop: 10, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 10, backgroundColor: '#F8FAFC' },
  button: { backgroundColor: COLORS.blue, borderRadius: 10, paddingVertical: 13, alignItems: 'center', marginTop: 16 },
  buttonText: { color: COLORS.white, fontWeight: '700', fontSize: 15 },
  empty: { color: COLORS.textMuted, fontSize: 13 },
  historyRow: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: COLORS.border },
  histTitle: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  histSub: { fontSize: 12, color: COLORS.textMuted },
});
