import React, { useState, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { sendLocalNotification } from '../services/notifications';
import { COLORS } from '../theme/colors';

export default function TyrePressureScreen() {
  const { activeBike } = useAuth();
  const [frontPsi, setFrontPsi] = useState('');
  const [rearPsi, setRearPsi] = useState('');
  const [notes, setNotes] = useState('');
  const [records, setRecords] = useState([]);

  const fetchTyre = useCallback(async () => {
    if (!activeBike) return;
    try {
      const res = await api.get(`/tyre/bike/${activeBike.id}`);
      setRecords(res.data.records || []);
    } catch (err) {
      console.warn('Tyre fetch error:', err.message);
    }
  }, [activeBike]);

  useFocusEffect(
    useCallback(() => {
      fetchTyre();
    }, [fetchTyre])
  );

  const handleSave = async () => {
    if (!frontPsi || !rearPsi) {
      Alert.alert('Validation Error', 'Enter both front and rear tyre pressure (PSI).');
      return;
    }
    try {
      const res = await api.post('/tyre', {
        bike_id: activeBike.id,
        front_psi: Number(frontPsi),
        rear_psi: Number(rearPsi),
        notes: notes.trim(),
      });
      const rec = res.data.record;
      if (rec.front_status !== 'Normal' || rec.rear_status !== 'Normal') {
        await sendLocalNotification(
          'Tyre Pressure Alert',
          `Front: ${rec.front_status} (${rec.front_psi} PSI), Rear: ${rec.rear_status} (${rec.rear_psi} PSI)`
        );
      }
      setFrontPsi('');
      setRearPsi('');
      setNotes('');
      await fetchTyre();
      Alert.alert('Saved', `Front: ${rec.front_status} | Rear: ${rec.rear_status}`);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to save tyre pressure.');
    }
  };

  const statusColor = (status) =>
    status === 'Normal' ? COLORS.normal : COLORS.warning;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <View style={styles.card}>
        <Text style={styles.title}>Manual Tyre Pressure Entry</Text>
        <Text style={styles.subtitle}>
          Recommended: Front {activeBike?.recommended_front_psi} PSI • Rear {activeBike?.recommended_rear_psi} PSI
        </Text>

        <Text style={styles.label}>Front Tyre Pressure (PSI)</Text>
        <TextInput style={styles.input} keyboardType="numeric" placeholder="29" value={frontPsi} onChangeText={setFrontPsi} />

        <Text style={styles.label}>Rear Tyre Pressure (PSI)</Text>
        <TextInput style={styles.input} keyboardType="numeric" placeholder="33" value={rearPsi} onChangeText={setRearPsi} />

        <Text style={styles.label}>Notes (Optional)</Text>
        <TextInput style={styles.input} placeholder="Checked with digital gauge" value={notes} onChangeText={setNotes} />

        <TouchableOpacity style={styles.button} onPress={handleSave}>
          <Text style={styles.buttonText}>Save Tyre Pressure</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Pressure History</Text>
        {records.length === 0 ? (
          <Text style={styles.empty}>No tyre pressure readings recorded yet.</Text>
        ) : (
          records.map((r) => (
            <View key={r.id} style={styles.historyRow}>
              <Text style={styles.histTitle}>
                Front: {r.front_psi} PSI (
                <Text style={{ color: statusColor(r.front_status) }}>{r.front_status}</Text>) • Rear:{' '}
                {r.rear_psi} PSI (
                <Text style={{ color: statusColor(r.rear_status) }}>{r.rear_status}</Text>)
              </Text>
              <Text style={styles.histSub}>{new Date(r.recorded_at).toLocaleString()}</Text>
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
  subtitle: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4, marginBottom: 10 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginTop: 10, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 10, backgroundColor: '#F8FAFC' },
  button: { backgroundColor: COLORS.blue, borderRadius: 10, paddingVertical: 13, alignItems: 'center', marginTop: 16 },
  buttonText: { color: COLORS.white, fontWeight: '700', fontSize: 15 },
  empty: { color: COLORS.textMuted, fontSize: 13, marginTop: 8 },
  historyRow: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: COLORS.border },
  histTitle: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary },
  histSub: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
});
