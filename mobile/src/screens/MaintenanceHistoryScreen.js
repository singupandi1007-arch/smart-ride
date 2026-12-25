import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/colors';

export default function MaintenanceHistoryScreen() {
  const { activeBike } = useAuth();
  const [rides, setRides] = useState([]);
  const [oilRecords, setOilRecords] = useState([]);

  useFocusEffect(
    useCallback(() => {
      if (!activeBike) return;
      Promise.all([
        api.get(`/rides/bike/${activeBike.id}`),
        api.get(`/oil/bike/${activeBike.id}`),
      ])
        .then(([rRes, oRes]) => {
          setRides(rRes.data.rides || []);
          setOilRecords(oRes.data.records || []);
        })
        .catch(() => {});
    }, [activeBike])
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <View style={styles.card}>
        <Text style={styles.title}>GPS Ride History</Text>
        {rides.length === 0 ? (
          <Text style={styles.empty}>No GPS rides recorded yet.</Text>
        ) : (
          rides.map((r) => (
            <View key={r.id} style={styles.row}>
              <Text style={styles.rowTitle}>{Number(r.total_distance_km).toFixed(2)} km • {r.status}</Text>
              <Text style={styles.rowSub}>
                Valid pts: {r.valid_points_count} | Filtered drift: {r.filtered_points_count} •{' '}
                {new Date(r.started_at).toLocaleString()}
              </Text>
            </View>
          ))
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Oil Change History</Text>
        {oilRecords.length === 0 ? (
          <Text style={styles.empty}>No oil changes recorded yet.</Text>
        ) : (
          oilRecords.map((o) => (
            <View key={o.id} style={styles.row}>
              <Text style={styles.rowTitle}>{o.odometer_reading} km • {o.oil_grade || 'Engine Oil'}</Text>
              <Text style={styles.rowSub}>{new Date(o.changed_at).toLocaleDateString()}</Text>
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
  title: { fontSize: 17, fontWeight: '700', color: COLORS.navy, marginBottom: 8 },
  empty: { color: COLORS.textMuted, fontSize: 13 },
  row: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: COLORS.border },
  rowTitle: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  rowSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
});
