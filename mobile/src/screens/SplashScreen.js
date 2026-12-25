import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';

export default function SplashScreen({ navigation }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      if (navigation && navigation.replace) {
        navigation.replace('Login');
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={styles.container}>
      <View style={styles.iconCircle}>
        <Ionicons name="bicycle" size={56} color={COLORS.white} />
      </View>
      <Text style={styles.title}>SmartRide</Text>
      <Text style={styles.subtitle}>Smart Bike Maintenance & GPS Monitoring</Text>
      <Text style={styles.tagline}>No External Sensors Required</Text>
      <ActivityIndicator size="large" color={COLORS.blueLight} style={{ marginTop: 32 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  iconCircle: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: COLORS.blue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 15,
    color: '#CBD5E1',
    marginTop: 8,
    textAlign: 'center',
  },
  tagline: {
    fontSize: 12,
    color: COLORS.blueLight,
    marginTop: 6,
    fontWeight: '600',
  },
});
