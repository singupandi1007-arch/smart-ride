import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { sendLocalNotification } from '../services/notifications';
import { COLORS } from '../theme/colors';

export default function StartRideScreen() {
  const { activeBike, loadBikes } = useAuth();
  const [ride, setRide] = useState(null);
  const [distanceKm, setDistanceKm] = useState(0);
  const [validPoints, setValidPoints] = useState(0);
  const [filteredPoints, setFilteredPoints] = useState(0);
  const [lastAccuracy, setLastAccuracy] = useState(null);
  const [lastFilterNote, setLastFilterNote] = useState('Ready to start GPS tracking');
  const watcherRef = useRef(null);
  const rideRef = useRef(null);

  useEffect(() => {
    return () => {
      if (watcherRef.current) {
        watcherRef.current.remove();
      }
    };
  }, []);

  const startLocationWatcher = async (rideId) => {
    watcherRef.current = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: 3000,
        distanceInterval: 5,
      },
      async (loc) => {
        if (!rideRef.current || rideRef.current.status !== 'active') return;
        const { latitude, longitude, accuracy } = loc.coords;
        setLastAccuracy(accuracy ? accuracy.toFixed(1) : null);

        try {
          const res = await api.post(`/rides/${rideId}/gps`, {
            latitude,
            longitude,
            accuracy_m: accuracy,
            timestamp_ms: loc.timestamp || Date.now(),
          });
          const { evaluation, ride: updatedRide } = res.data;
          setDistanceKm(Number(updatedRide.total_distance_km));
          setValidPoints(updatedRide.valid_points_count);
          setFilteredPoints(updatedRide.filtered_points_count);
          setLastFilterNote(
            evaluation.isValid
              ? `Valid GPS point (+${(evaluation.segmentDistanceKm * 1000).toFixed(1)}m)`
              : `Filtered: ${evaluation.filterReason}`
          );
        } catch (err) {
          console.warn('GPS upload error:', err.message);
        }
      }
    );
  };

  const handleStartRide = async () => {
    if (!activeBike) {
      Alert.alert('No Bike Selected', 'Please add or select a bike first.');
      return;
    }

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Location Permission Required',
        'SmartRide requires GPS location permission to calculate ride distance.'
      );
      return;
    }

    try {
      const res = await api.post('/rides/start', { bike_id: activeBike.id });
      const newRide = res.data.ride;
      setRide(newRide);
      rideRef.current = newRide;
      setDistanceKm(0);
      setValidPoints(0);
      setFilteredPoints(0);
      setLastFilterNote('Tracking active...');
      await startLocationWatcher(newRide.id);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Could not start ride.');
    }
  };

  const handlePauseRide = async () => {
    if (!ride) return;
    try {
      await api.post(`/rides/${ride.id}/pause`);
      const updated = { ...ride, status: 'paused' };
      setRide(updated);
      rideRef.current = updated;
      setLastFilterNote('Ride paused — distance accumulation stopped.');
    } catch (err) {
      Alert.alert('Error', 'Failed to pause ride.');
    }
  };

  const handleResumeRide = async () => {
    if (!ride) return;
    try {
      await api.post(`/rides/${ride.id}/resume`);
      const updated = { ...ride, status: 'active' };
      setRide(updated);
      rideRef.current = updated;
      setLastFilterNote('Ride resumed — tracking GPS.');
    } catch (err) {
      Alert.alert('Error', 'Failed to resume ride.');
    }
  };

  const handleEndRide = async () => {
    if (!ride) return;
    if (watcherRef.current) {
      watcherRef.current.remove();
      watcherRef.current = null;
    }
    try {
      const res = await api.post(`/rides/${ride.id}/end`);
      await loadBikes();
      const remaining = res.data.oilCheck?.remainingKm;
      if (remaining !== undefined && remaining <= 200) {
        await sendLocalNotification(
          'SmartRide Oil Change Alert',
          `Only ${Math.max(0, remaining).toFixed(1)} km remaining for your next oil change.`
        );
      }
      Alert.alert('Ride Completed', `Total distance saved: ${distanceKm.toFixed(2)} km`);
      setRide(null);
      rideRef.current = null;
    } catch (err) {
      Alert.alert('Error', 'Failed to end ride.');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <View style={styles.card}>
        <Text style={styles.title}>GPS Ride Tracker</Text>
        <Text style={styles.subtitle}>
          {activeBike ? `${activeBike.bike_name} (${activeBike.brand} ${activeBike.model})` : 'No bike selected'}
        </Text>

        <View style={styles.distanceBox}>
          <Text style={styles.distanceValue}>{distanceKm.toFixed(2)}</Text>
          <Text style={styles.distanceUnit}>km travelled</Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Valid Points</Text>
            <Text style={styles.statVal}>{validPoints}</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Filtered Drift</Text>
            <Text style={styles.statVal}>{filteredPoints}</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>GPS Accuracy</Text>
            <Text style={styles.statVal}>{lastAccuracy ? `${lastAccuracy}m` : '--'}</Text>
          </View>
        </View>

        <Text style={styles.filterNote}>{lastFilterNote}</Text>

        {/* Controls */}
        {!ride ? (
          <TouchableOpacity style={[styles.btn, styles.startBtn]} onPress={handleStartRide}>
            <Ionicons name="play" size={20} color={COLORS.white} />
            <Text style={styles.btnText}>Start Ride</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.controlsRow}>
            {ride.status === 'active' ? (
              <TouchableOpacity style={[styles.btn, styles.pauseBtn]} onPress={handlePauseRide}>
                <Ionicons name="pause" size={20} color={COLORS.white} />
                <Text style={styles.btnText}>Pause Ride</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={[styles.btn, styles.startBtn]} onPress={handleResumeRide}>
                <Ionicons name="play" size={20} color={COLORS.white} />
                <Text style={styles.btnText}>Resume Ride</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={[styles.btn, styles.endBtn]} onPress={handleEndRide}>
              <Ionicons name="stop" size={20} color={COLORS.white} />
              <Text style={styles.btnText}>End Ride</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>GPS Accuracy & Filtering Notice</Text>
        <Text style={styles.infoText}>
          • GPS tracking requires location permissions and may be affected by poor satellite reception (tunnels, dense buildings).{'\n'}
          • SmartRide uses the Haversine formula with accuracy validation (&lt; 35m), minimum movement threshold (8m), stationary drift filtering, duplicate filtering, and max speed validation (180 km/h).
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16 },
  card: { backgroundColor: COLORS.card, borderRadius: 16, padding: 20, marginBottom: 14 },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.navy, textAlign: 'center' },
  subtitle: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', marginTop: 4 },
  distanceBox: { alignItems: 'center', marginVertical: 24 },
  distanceValue: { fontSize: 52, fontWeight: '800', color: COLORS.blue },
  distanceUnit: { fontSize: 14, color: COLORS.textSecondary, fontWeight: '600' },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: COLORS.border },
  statItem: { alignItems: 'center' },
  statLabel: { fontSize: 11, color: COLORS.textMuted },
  statVal: { fontSize: 16, fontWeight: '700', color: COLORS.navy, marginTop: 2 },
  filterNote: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'center', marginVertical: 14 },
  controlsRow: { flexDirection: 'row', gap: 12 },
  btn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 12, gap: 8 },
  startBtn: { backgroundColor: COLORS.normal },
  pauseBtn: { backgroundColor: COLORS.warning },
  endBtn: { backgroundColor: COLORS.critical },
  btnText: { color: COLORS.white, fontWeight: '700', fontSize: 15 },
  infoCard: { backgroundColor: COLORS.navyLight, borderRadius: 14, padding: 16 },
  infoTitle: { color: COLORS.white, fontWeight: '700', fontSize: 14, marginBottom: 6 },
  infoText: { color: '#CBD5E1', fontSize: 12, lineHeight: 18 },
});
