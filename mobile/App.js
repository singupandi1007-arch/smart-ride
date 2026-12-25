import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { registerForNotificationsAsync } from './src/services/notifications';
import { COLORS } from './src/theme/colors';

import SplashScreen from './src/screens/SplashScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import AddBikeScreen from './src/screens/AddBikeScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import StartRideScreen from './src/screens/StartRideScreen';
import OilChangeScreen from './src/screens/OilChangeScreen';
import TyrePressureScreen from './src/screens/TyrePressureScreen';
import EngineTempScreen from './src/screens/EngineTempScreen';
import MaintenanceHistoryScreen from './src/screens/MaintenanceHistoryScreen';
import NotificationsScreen from './src/screens/NotificationsScreen';
import ProfileSettingsScreen from './src/screens/ProfileSettingsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: COLORS.navy },
        headerTintColor: COLORS.white,
        tabBarActiveTintColor: COLORS.blue,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarIcon: ({ color, size }) => {
          const icons = {
            Dashboard: 'speedometer',
            Ride: 'navigate',
            History: 'time',
            Notifications: 'notifications',
            Profile: 'person',
          };
          return <Ionicons name={icons[route.name] || 'ellipse'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'SmartRide' }} />
      <Tab.Screen name="Ride" component={StartRideScreen} options={{ title: 'Start Ride' }} />
      <Tab.Screen name="History" component={MaintenanceHistoryScreen} options={{ title: 'History' }} />
      <Tab.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Alerts' }} />
      <Tab.Screen name="Profile" component={ProfileSettingsScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return <SplashScreen />;
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.navy },
        headerTintColor: COLORS.white,
      }}
    >
      {!user ? (
        <>
          <Stack.Screen name="Splash" component={SplashScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Register' }} />
        </>
      ) : (
        <>
          <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
          <Stack.Screen name="AddBike" component={AddBikeScreen} options={{ title: 'Add Motorcycle' }} />
          <Stack.Screen name="OilChange" component={OilChangeScreen} options={{ title: 'Oil Change Details' }} />
          <Stack.Screen name="Tyre" component={TyrePressureScreen} options={{ title: 'Tyre Pressure' }} />
          <Stack.Screen name="Temp" component={EngineTempScreen} options={{ title: 'Engine Temperature' }} />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  useEffect(() => {
    registerForNotificationsAsync();
  }, []);

  return (
    <AuthProvider>
      <NavigationContainer>
        <StatusBar style="light" />
        <RootNavigator />
      </NavigationContainer>
    </AuthProvider>
  );
}
