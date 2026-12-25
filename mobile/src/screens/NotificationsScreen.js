import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import api from '../services/api';
import { COLORS } from '../theme/colors';

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState([]);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications || []);
    } catch (err) {
      console.warn('Notifications error:', err.message);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchNotifications();
    }, [fetchNotifications])
  );

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    fetchNotifications();
  };

  const severityColor = (sev) => {
    if (sev === 'critical') return COLORS.critical;
    if (sev === 'warning') return COLORS.warning;
    return COLORS.blue;
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <View style={styles.header}>
        <Text style={styles.title}>Maintenance Alerts</Text>
        <TouchableOpacity onPress={markAllRead}>
          <Text style={styles.markAll}>Mark All Read</Text>
        </TouchableOpacity>
      </View>

      {notifications.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.empty}>No notifications yet.</Text>
        </View>
      ) : (
        notifications.map((n) => (
          <View key={n.id} style={[styles.card, !n.is_read && styles.unreadCard]}>
            <View style={styles.row}>
              <Ionicons name="notifications" size={20} color={severityColor(n.severity)} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.notifTitle}>{n.title}</Text>
                <Text style={styles.notifMsg}>{n.message}</Text>
                <Text style={styles.notifTime}>{new Date(n.created_at).toLocaleString()}</Text>
              </View>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 18, fontWeight: '700', color: COLORS.navy },
  markAll: { color: COLORS.blue, fontWeight: '600', fontSize: 13 },
  card: { backgroundColor: COLORS.card, borderRadius: 12, padding: 14, marginBottom: 10 },
  unreadCard: { borderLeftWidth: 4, borderLeftColor: COLORS.blue },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  notifTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  notifMsg: { fontSize: 13, color: COLORS.textSecondary, marginTop: 3 },
  notifTime: { fontSize: 11, color: COLORS.textMuted, marginTop: 4 },
  empty: { color: COLORS.textMuted, textAlign: 'center' },
});
