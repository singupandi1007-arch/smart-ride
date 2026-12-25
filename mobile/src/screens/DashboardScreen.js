import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { BarChart } from 'react-native-chart-kit';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/colors';

const screenWidth = Dimensions.get('window').width;

export default function DashboardScreen({ navigation }) {
  const { activeBike, bikes } = useAuth();
  const [data, setData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboard = useCallback(async () => {
    if (!activeBike) return;
    try {
      const res = await api.get(`/bikes/${activeBike.id}/dashboard`);
      setData(res.data);
    } catch (err) {
      console.warn('Dashboard load error:', err.message);
    }
  }, [activeBike]);

  useFocusEffect(
    useCallback(() => {
      fetchDashboard();
    }, [fetchDashboard])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDashboard();
    setRefreshing(false);
  };

  if (!activeBike || bikes.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="bicycle-outline" size={64} color={COLORS.blue} />
        <Text style={styles.emptyTitle}>No Bike Added Yet</Text>
        <Text style={styles.emptyText}>Add your motorcycle to start GPS ride tracking and maintenance monitoring.</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={() => navigation.navigate('AddBike')}>
          <Text style={styles.primaryBtnText}>+ Add Your Bike</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const oil = data?.oilSummary || {
    travelledSinceOil: 0,
    remainingOilKm: activeBike.oil_change_interval_km,
    oilProgressPct: 0,
    oilStatus: 'Normal',
  };

  const getStatusColor = (status) => {
    if (status === 'Oil Change Due' || status === 'High Temperature Warning') return COLORS.critical;
    if (status === 'Warning' || status === 'Low Pressure' || status === 'High Pressure' || status === 'Upcoming')
      return COLORS.warning;
    return COLORS.normal;
  };

  const rides = data?.recentRides || [];
  const chartLabels = rides.length > 0 ? rides.slice(0, 5).reverse().map((_, i) => `R${i + 1}`) : ['R1'];
  const chartValues =
    rides.length > 0 ? rides.slice(0, 5).reverse().map((r) => Number(r.total_distance_km) || 0) : [0];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scroll}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Bike Header Card */}
      <View style={styles.heroCard}>
        <View style={styles.heroTop}>
          <View>
            <Text style={styles.bikeName}>{activeBike.bike_name}</Text>
            <Text style={styles.bikeModel}>
              {activeBike.brand} {activeBike.model}{' '}
              {activeBike.registration_number ? `• ${activeBike.registration_number}` : ''}
            </Text>
          </View>
          <TouchableOpacity style={styles.rideCta} onPress={() => navigation.navigate('Ride')}>
            <Ionicons name="navigate" size={18} color={COLORS.white} />
            <Text style={styles.rideCtaText}>Start Ride</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.heroStats}>
          <View>
            <Text style={styles.heroStatLabel}>Total Odometer</Text>
            <Text style={styles.heroStatValue}>{Number(activeBike.current_odometer).toFixed(1)} km</Text>
          </View>
          <View>
            <Text style={styles.heroStatLabel}>GPS Tracked</Text>
            <Text style={styles.heroStatValue}>
              {Number(data?.rideTotals?.total_tracked_km || 0).toFixed(1)} km
            </Text>
          </View>
          <View>
            <Text style={styles.heroStatLabel}>Rides</Text>
            <Text style={styles.heroStatValue}>{data?.rideTotals?.total_rides || 0}</Text>
          </View>
        </View>
      </View>

      {/* Oil Change Progress Card */}
      <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('OilChange')}>
        <View style={styles.cardHeader}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="water" size={20} color={COLORS.blue} />
            <Text style={styles.cardTitle}>Engine Oil Change</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: getStatusColor(oil.oilStatus) }]}>
            <Text style={styles.badgeText}>{oil.oilStatus}</Text>
          </View>
        </View>

        <View style={styles.progressBg}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.min(100, oil.oilProgressPct)}%`,
                backgroundColor: getStatusColor(oil.oilStatus),
              },
            ]}
          />
        </View>

        <View style={styles.rowBetween}>
          <Text style={styles.metaText}>Travelled: {oil.travelledSinceOil} km</Text>
          <Text style={styles.metaBold}>Remaining: {oil.remainingOilKm} km</Text>
        </View>
      </TouchableOpacity>

      {/* Tyre Pressure & Engine Temp Row */}
      <View style={styles.gridRow}>
        <TouchableOpacity style={[styles.card, styles.halfCard]} onPress={() => navigation.navigate('Tyre')}>
          <Ionicons name="speedometer-outline" size={22} color={COLORS.blue} />
          <Text style={styles.smallTitle}>Tyre Pressure</Text>
          {data?.latestTyre ? (
            <>
              <Text style={styles.metricText}>
                F: {data.latestTyre.front_psi} | R: {data.latestTyre.rear_psi} PSI
              </Text>
              <Text style={[styles.statusLabel, { color: getStatusColor(data.latestTyre.front_status) }]}>
                {data.latestTyre.front_status} / {data.latestTyre.rear_status}
              </Text>
            </>
          ) : (
            <Text style={styles.metaText}>No entry yet</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={[styles.card, styles.halfCard]} onPress={() => navigation.navigate('Temp')}>
          <Ionicons name="thermometer-outline" size={22} color={COLORS.warning} />
          <Text style={styles.smallTitle}>Engine Temp</Text>
          {data?.latestTemp ? (
            <>
              <Text style={styles.metricText}>{data.latestTemp.temperature_c}°C</Text>
              <Text style={[styles.statusLabel, { color: getStatusColor(data.latestTemp.status) }]}>
                {data.latestTemp.status}
                {data.latestTemp.is_sample_data ? ' (Sample)' : ''}
              </Text>
            </>
          ) : (
            <Text style={styles.metaText}>No entry yet</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Recent Rides Chart */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Recent Ride Distances (km)</Text>
        <BarChart
          data={{
            labels: chartLabels,
            datasets: [{ data: chartValues }],
          }}
          width={screenWidth - 64}
          height={180}
          yAxisSuffix=" km"
          chartConfig={{
            backgroundColor: COLORS.card,
            backgroundGradientFrom: COLORS.card,
            backgroundGradientTo: COLORS.card,
            decimalPlaces: 1,
            color: (opacity = 1) => `rgba(29, 78, 216, ${opacity})`,
            labelColor: () => COLORS.textSecondary,
          }}
          style={{ marginTop: 10, borderRadius: 10 }}
        />
      </View>

      {/* Recent Alerts */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Recent Alerts</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Notifications')}>
            <Text style={styles.linkText}>View All</Text>
          </TouchableOpacity>
        </View>
        {(data?.recentAlerts || []).length === 0 ? (
          <Text style={styles.metaText}>No recent alerts. Your bike is in good shape!</Text>
        ) : (
          data.recentAlerts.map((alert) => (
            <View key={alert.id} style={styles.alertRow}>
              <Ionicons
                name="alert-circle"
                size={18}
                color={alert.severity === 'critical' ? COLORS.critical : COLORS.warning}
              />
              <View style={{ flex: 1, marginLeft: 8 }}>
                <Text style={styles.alertTitle}>{alert.title}</Text>
                <Text style={styles.alertMsg}>{alert.message}</Text>
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16, paddingBottom: 32 },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: COLORS.background },
  emptyTitle: { fontSize: 22, fontWeight: '700', color: COLORS.navy, marginTop: 14 },
  emptyText: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', marginTop: 8, marginBottom: 20 },
  primaryBtn: { backgroundColor: COLORS.blue, paddingHorizontal: 24, paddingVertical: 13, borderRadius: 10 },
  primaryBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 15 },
  heroCard: { backgroundColor: COLORS.navy, borderRadius: 16, padding: 18, marginBottom: 14 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bikeName: { fontSize: 20, fontWeight: '800', color: COLORS.white },
  bikeModel: { fontSize: 13, color: '#CBD5E1', marginTop: 2 },
  rideCta: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.blue, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, gap: 6 },
  rideCtaText: { color: COLORS.white, fontWeight: '700', fontSize: 13 },
  heroStats: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#1E293B' },
  heroStatLabel: { fontSize: 11, color: '#94A3B8' },
  heroStatValue: { fontSize: 16, fontWeight: '700', color: COLORS.white, marginTop: 2 },
  card: { backgroundColor: COLORS.card, borderRadius: 14, padding: 16, marginBottom: 14, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.navy },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: COLORS.white, fontSize: 11, fontWeight: '700' },
  progressBg: { height: 10, backgroundColor: COLORS.border, borderRadius: 6, overflow: 'hidden', marginVertical: 8 },
  progressFill: { height: '100%', borderRadius: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  metaText: { fontSize: 13, color: COLORS.textSecondary },
  metaBold: { fontSize: 13, fontWeight: '700', color: COLORS.navy },
  gridRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  halfCard: { flex: 1 },
  smallTitle: { fontSize: 14, fontWeight: '700', color: COLORS.navy, marginTop: 8 },
  metricText: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, marginTop: 4 },
  statusLabel: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  linkText: { color: COLORS.blue, fontWeight: '600', fontSize: 13 },
  alertRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 8, borderTopWidth: 1, borderTopColor: COLORS.border },
  alertTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  alertMsg: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
});
