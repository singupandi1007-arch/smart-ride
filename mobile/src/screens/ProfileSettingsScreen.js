import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/colors';

export default function ProfileSettingsScreen({ navigation }) {
  const { user, bikes, activeBike, setActiveBike, logout } = useAuth();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <View style={styles.card}>
        <Text style={styles.title}>Rider Profile</Text>
        <Text style={styles.info}>Name: {user?.name}</Text>
        <Text style={styles.info}>Email: {user?.email}</Text>
        {user?.phone ? <Text style={styles.info}>Phone: {user.phone}</Text> : null}
      </View>

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.title}>My Motorcycles</Text>
          <TouchableOpacity onPress={() => navigation.navigate('AddBike')}>
            <Text style={styles.addLink}>+ Add Bike</Text>
          </TouchableOpacity>
        </View>
        {bikes.map((b) => (
          <TouchableOpacity
            key={b.id}
            style={[styles.bikeItem, activeBike?.id === b.id && styles.bikeItemActive]}
            onPress={() => setActiveBike(b)}
          >
            <Text style={styles.bikeName}>{b.bike_name}</Text>
            <Text style={styles.bikeSub}>
              {b.brand} {b.model} • {Number(b.current_odometer).toFixed(1)} km
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16 },
  card: { backgroundColor: COLORS.card, borderRadius: 14, padding: 16, marginBottom: 14 },
  title: { fontSize: 17, fontWeight: '700', color: COLORS.navy, marginBottom: 8 },
  info: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  addLink: { color: COLORS.blue, fontWeight: '700', fontSize: 14 },
  bikeItem: { padding: 12, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border, marginTop: 8 },
  bikeItemActive: { borderColor: COLORS.blue, backgroundColor: '#EFF6FF' },
  bikeName: { fontSize: 15, fontWeight: '700', color: COLORS.navy },
  bikeSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  logoutBtn: { backgroundColor: COLORS.critical, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  logoutText: { color: COLORS.white, fontWeight: '700', fontSize: 15 },
});
