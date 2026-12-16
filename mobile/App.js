import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { API_BASE_URL } from './src/config';

const TOKEN_KEY = 'trikego_auth_token';
const USER_KEY = 'trikego_auth_user';
const DEFAULT_API_BASE_URL = 'http://192.168.100.5/bernaleskimri-system/api';

const TEST_ACCOUNTS = [
  {
    label: 'Passenger (Maria)',
    email: 'maria@trikego.test',
    password: 'password',
  },
  {
    label: 'Driver (Pedro)',
    email: 'pedro@trikego.test',
    password: 'password',
  },
  {
    label: 'Dispatcher (Dina)',
    email: 'dispatcher@trikego.test',
    password: 'password',
  },
];


const STATUS_STYLES = {
  pending: { bg: '#FEF3C7', border: '#F59E0B', text: '#92400E' },
  accepted: { bg: '#E0F2FE', border: '#0284C7', text: '#075985' },
  arriving: { bg: '#CCFBF1', border: '#0D9488', text: '#115E59' },
  on_trip: { bg: '#DBEAFE', border: '#2563EB', text: '#1E40AF' },
  completed: { bg: '#DCFCE7', border: '#16A34A', text: '#166534' },
  cancelled: { bg: '#FEE2E2', border: '#EF4444', text: '#991B1B' },
  rejected: { bg: '#F1F5F9', border: '#94A3B8', text: '#334155' },
};

function StatusPill({ status }) {
  const palette = STATUS_STYLES[status] || {
    bg: '#F1F5F9',
    border: '#CBD5E1',
    text: '#334155',
  };
  return (
    <View
      style={[
        styles.statusPill,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
    >
      <Text style={[styles.statusPillText, { color: palette.text }]}>
        {String(status || 'unknown').replace('_', ' ')}
      </Text>
    </View>
  );
}

function getApiBaseUrl() {
  const raw =
    typeof API_BASE_URL === 'string' && API_BASE_URL.trim() !== ''
      ? API_BASE_URL.trim()
      : DEFAULT_API_BASE_URL;
  return raw.replace(/\/+$/, '');
}

function buildApiUrl(endpoint) {
  const cleanEndpoint = String(endpoint || '').replace(/^\/+/, '');
  return `${getApiBaseUrl()}/${cleanEndpoint}`;
}

async function parseJsonSafe(res) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Invalid server response (${res.status}): ${text.slice(0, 120)}`);
  }
}

export default function App() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);

  // Auth / Register state
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('passenger'); // 'passenger' | 'driver'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');

  // Shared & role data
  const [rides, setRides] = useState([]);
  const [trips, setTrips] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [pendingApplications, setPendingApplications] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  // Passenger form state
  const [pickupLat, setPickupLat] = useState('8.4542000');
  const [pickupLng, setPickupLng] = useState('124.6319000');
  const [bookingRide, setBookingRide] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  // Driver action state
  const [acceptingRideId, setAcceptingRideId] = useState(null);
  const [updatingTripKey, setUpdatingTripKey] = useState('');

  // Dispatcher driver-registration form state
  const [driverUserId, setDriverUserId] = useState('3');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [tricyclePlate, setTricyclePlate] = useState('');
  const [allowRolePromotion, setAllowRolePromotion] = useState(false);
  const [registeringDriver, setRegisteringDriver] = useState(false);
  const [rejectingAppId, setRejectingAppId] = useState(null);

  const selectedUser = usersList.find((u) => String(u.id) === String(driverUserId));
  const isProtectedSelectedUser =
    Number(driverUserId) === 1 || (selectedUser && selectedUser.role === 'dispatcher');
  const needsRolePromotion = Boolean(
    selectedUser && selectedUser.role !== 'driver' && !isProtectedSelectedUser
  );

  const loadRoleData = useCallback(
    async (authToken = token, currentUser = user) => {
      if (!authToken || !currentUser) return;
      setLoadingData(true);
      try {
        const ridesRes = await fetch(buildApiUrl('rides.php'), {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        const ridesData = await parseJsonSafe(ridesRes);
        if (!ridesRes.ok) {
          throw new Error(
            ridesData.error || ridesData.message || `Failed to load rides (${ridesRes.status})`
          );
        }
        setRides(Array.isArray(ridesData) ? ridesData : ridesData.rides || []);

        if (currentUser.role === 'driver' || currentUser.role === 'dispatcher') {
          const tripsRes = await fetch(buildApiUrl('trips.php'), {
            headers: { Authorization: `Bearer ${authToken}` },
          });
          const tripsData = await parseJsonSafe(tripsRes);
          if (!tripsRes.ok) {
            throw new Error(
              tripsData.error || tripsData.message || `Failed to load trips (${tripsRes.status})`
            );
          }
          setTrips(Array.isArray(tripsData) ? tripsData : tripsData.trips || []);
        } else {
          setTrips([]);
        }

        if (currentUser.role === 'dispatcher') {
          const driversRes = await fetch(buildApiUrl('drivers.php?include_applications=1'), {
            headers: { Authorization: `Bearer ${authToken}` },
          });
          const driversData = await parseJsonSafe(driversRes);
          if (!driversRes.ok) {
            throw new Error(
              driversData.error ||
                driversData.message ||
                `Failed to load drivers (${driversRes.status})`
            );
          }
          if (Array.isArray(driversData)) {
            setDrivers(driversData);
            setPendingApplications([]);
            setUsersList([]);
          } else {
            setDrivers(driversData.drivers || []);
            setPendingApplications(driversData.pending_applications || []);
            setUsersList(driversData.users || []);
          }
        } else {
          setDrivers([]);
          setPendingApplications([]);
          setUsersList([]);
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Could not load data.');
      } finally {
        setLoadingData(false);
      }
    },
    [token, user]
  );

  useEffect(() => {
    (async () => {
      try {
        const savedToken = await AsyncStorage.getItem(TOKEN_KEY);
        if (!savedToken) {
          setCheckingSession(false);
          return;
        }

        const res = await fetch(buildApiUrl('me.php'), {
          headers: { Authorization: `Bearer ${savedToken}` },
        });
        const data = await parseJsonSafe(res);

        if (res.ok && data.success && data.user) {
          setToken(savedToken);
          setUser(data.user);
        } else {
          await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
        }
      } catch {
        // Keep user on login screen if backend isn't reachable
      } finally {
        setCheckingSession(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (token && user) {
      loadRoleData(token, user);
    } else {
      setRides([]);
      setTrips([]);
      setDrivers([]);
      setPendingApplications([]);
      setUsersList([]);
    }
  }, [token, user, loadRoleData]);

  async function submitCredentials(targetEmail, targetPassword) {
    setErrorMsg('');
    setNoticeMsg('');
    if (!targetEmail.trim() || !targetPassword) {
      setErrorMsg('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const loginUrl = buildApiUrl('mobile_login.php');
      const res = await fetch(loginUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail.trim(), password: targetPassword }),
      });
      const data = await parseJsonSafe(res);

      if (!res.ok || !data.success || !data.token) {
        setErrorMsg(data.message || data.error || 'Login failed.');
        return;
      }

      await AsyncStorage.setItem(TOKEN_KEY, data.token);
      if (data.user) {
        await AsyncStorage.setItem(USER_KEY, JSON.stringify(data.user));
      }
      setToken(data.token);
      setUser(data.user || null);
      setPassword('');
    } catch (err) {
      const detail = err instanceof Error && err.message ? ` (${err.message})` : '';
      setErrorMsg(`Cannot reach server. Check Apache/XAMPP and your IPv4 address.${detail}`);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogin() {
    await submitCredentials(email, password);
  }

  function handleQuickFill(account) {
    setAuthMode('login');
    setErrorMsg('');
    setNoticeMsg('');
    setEmail(account.email);
    setPassword(account.password);
  }

  async function handleRegister() {
    setErrorMsg('');
    setNoticeMsg('');
    if (!fullName.trim() || !email.trim() || !password) {
      setErrorMsg('Please enter your full name, email, and password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(buildApiUrl('auth.php'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'register',
          full_name: fullName.trim(),
          email: email.trim(),
          password,
          role,
        }),
      });
      const data = await parseJsonSafe(res);

      if (!res.ok || data.error || data.success === false) {
        throw new Error(data.error || data.message || `Registration failed (${res.status})`);
      }

      const registeredUser = data.user || (data.role ? data : null);
      if (data.token && registeredUser) {
        await AsyncStorage.setItem(TOKEN_KEY, data.token);
        await AsyncStorage.setItem(USER_KEY, JSON.stringify(registeredUser));
        setToken(data.token);
        setUser(registeredUser);
        setFullName('');
        setEmail('');
        setPassword('');
        setNoticeMsg(
          `Registered and logged in as ${registeredUser.full_name || registeredUser.email} (${registeredUser.role})`
        );
      } else {
        setFullName('');
        setPassword('');
        setAuthMode('login');
        setNoticeMsg(data.message || 'Account registered. You can now log in.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleBookRide() {
    if (!token || bookingRide) return;
    setErrorMsg('');
    setNoticeMsg('');

    const latNum = Number(pickupLat);
    const lngNum = Number(pickupLng);
    if (!pickupLat.trim() || !pickupLng.trim() || Number.isNaN(latNum) || Number.isNaN(lngNum)) {
      setErrorMsg('Please enter valid numbers for latitude and longitude.');
      return;
    }

    setBookingRide(true);
    try {
      const res = await fetch(buildApiUrl('rides.php'), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          pickup_lat: latNum,
          pickup_lng: lngNum,
        }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        throw new Error(data.error || data.message || `Could not book ride (${res.status})`);
      }
      setNoticeMsg('Ride request submitted.');
      await loadRoleData(token, user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to request ride.');
    } finally {
      setBookingRide(false);
    }
  }

  async function handleCancelRide(rideId) {
    if (!token || cancellingId) return;
    setErrorMsg('');
    setNoticeMsg('');
    setCancellingId(rideId);

    try {
      const res = await fetch(buildApiUrl('rides.php'), {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: rideId,
          status: 'cancelled',
        }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        throw new Error(data.error || data.message || `Could not cancel ride (${res.status})`);
      }
      setNoticeMsg(`Ride #${rideId} cancelled.`);
      await loadRoleData(token, user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to cancel ride.');
    } finally {
      setCancellingId(null);
    }
  }

  async function handleAcceptRide(rideId) {
    if (!token || acceptingRideId) return;
    setErrorMsg('');
    setNoticeMsg('');
    setAcceptingRideId(rideId);

    try {
      const res = await fetch(buildApiUrl('trips.php'), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ride_id: rideId }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        throw new Error(data.error || data.message || `Could not accept ride (${res.status})`);
      }
      setNoticeMsg(`Accepted ride #${rideId}.`);
      await loadRoleData(token, user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to accept ride.');
    } finally {
      setAcceptingRideId(null);
    }
  }

  async function handleTripStatus(tripId, status) {
    if (!token || updatingTripKey) return;
    setErrorMsg('');
    setNoticeMsg('');
    const key = `${tripId}-${status}`;
    setUpdatingTripKey(key);

    try {
      const res = await fetch(buildApiUrl('trips.php'), {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ trip_id: tripId, status }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        throw new Error(data.error || data.message || `Could not update trip (${res.status})`);
      }
      setNoticeMsg(`Trip #${tripId} marked as ${status}.`);
      await loadRoleData(token, user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update trip status.');
    } finally {
      setUpdatingTripKey('');
    }
  }

  async function handleRegisterDriver() {
    if (!token || registeringDriver) return;
    setErrorMsg('');
    setNoticeMsg('');

    const userIdNum = Number(driverUserId);
    if (
      !driverUserId.trim() ||
      Number.isNaN(userIdNum) ||
      !licenseNumber.trim() ||
      !tricyclePlate.trim()
    ) {
      setErrorMsg('Please enter User ID, License Number, and Tricycle Plate.');
      return;
    }

    setRegisteringDriver(true);
    try {
      const res = await fetch(buildApiUrl('drivers.php'), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: userIdNum,
          license_number: licenseNumber.trim(),
          tricycle_plate: tricyclePlate.trim(),
          allow_role_promotion: needsRolePromotion ? allowRolePromotion : false,
        }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        throw new Error(data.error || data.message || `Could not register driver (${res.status})`);
      }
      setLicenseNumber('');
      setTricyclePlate('');
      setAllowRolePromotion(false);
      setNoticeMsg('Driver verified and registered.');
      await loadRoleData(token, user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to register driver.');
    } finally {
      setRegisteringDriver(false);
    }
  }

  async function handleRejectApplication(applicationId) {
    if (!token || rejectingAppId) return;
    setErrorMsg('');
    setNoticeMsg('');
    setRejectingAppId(applicationId);

    try {
      const res = await fetch(buildApiUrl('drivers.php'), {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'reject_application',
          application_id: applicationId,
        }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        throw new Error(
          data.error || data.message || `Could not reject application (${res.status})`
        );
      }
      setNoticeMsg(`Application #${applicationId} rejected.`);
      await loadRoleData(token, user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to reject application.');
    } finally {
      setRejectingAppId(null);
    }
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setErrorMsg('');
    setNoticeMsg('');

    const currentToken = token;

    setToken(null);
    setUser(null);
    setRides([]);
    setTrips([]);
    setDrivers([]);
    setPendingApplications([]);
    setUsersList([]);

    try {
      await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
    } catch (storageErr) {
      console.warn('Failed to clear AsyncStorage on logout:', storageErr);
    }

    if (currentToken) {
      try {
        await fetch(buildApiUrl('logout.php'), {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${currentToken}`,
            'Content-Type': 'application/json',
          },
        });
      } catch (apiErr) {
        console.warn('Logout API request failed (local session still cleared):', apiErr);
      }
    }

    setLoggingOut(false);
  }

  if (checkingSession) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0D9488" />
        <Text style={styles.subtext}>Checking session...</Text>
        <StatusBar style="light" />
      </View>
    );
  }

  if (token && user) {
    const latestRide = rides[0];
    const hasActiveRide = latestRide
      ? ['pending', 'accepted', 'arriving', 'on_trip'].includes(latestRide.status)
      : false;

    return (
      <View style={styles.screenRoot}>
        <StatusBar style="light" />
        <View style={styles.topHeader}>
          <View style={styles.brandRow}>
            <View style={styles.brandBadge}>
              <Text style={styles.brandBadgeText}>TG</Text>
            </View>
            <View>
              <Text style={styles.headerTitle}>TrikeGo</Text>
              <Text style={styles.headerSubtitle}>
                {user.full_name} • {String(user.role || '').toUpperCase()}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.logoutChip, loggingOut && styles.disabledBtn]}
            onPress={handleLogout}
            disabled={loggingOut}
          >
            <Text style={styles.logoutChipText}>{loggingOut ? '...' : 'Log Out'}</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollBody}
          refreshControl={
            <RefreshControl
              refreshing={loadingData}
              onRefresh={() => loadRoleData(token, user)}
              tintColor="#0D9488"
            />
          }
        >
          <View style={styles.profileCard}>
            <Text style={styles.welcome}>Hi, {user.full_name}</Text>
            <Text style={styles.meta}>
              {user.email} • Role: <Text style={styles.boldText}>{user.role}</Text>
            </Text>
          </View>

          {errorMsg ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {noticeMsg ? (
            <View style={styles.noticeBanner}>
              <Text style={styles.noticeText}>{noticeMsg}</Text>
            </View>
          ) : null}

          {user.role === 'passenger' && (
            <>
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Book a Tricycle</Text>
                {hasActiveRide ? (
                  <View style={styles.infoBox}>
                    <Text style={styles.infoText}>
                      Active ride in progress ({latestRide.status}). Finish or cancel it before
                      requesting another trike.
                    </Text>
                  </View>
                ) : (
                  <View>
                    <Text style={styles.fieldLabel}>Pickup Latitude</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Pickup Latitude"
                      placeholderTextColor="#94A3B8"
                      keyboardType="decimal-pad"
                      value={pickupLat}
                      onChangeText={setPickupLat}
                    />
                    <Text style={styles.fieldLabel}>Pickup Longitude</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Pickup Longitude"
                      placeholderTextColor="#94A3B8"
                      keyboardType="decimal-pad"
                      value={pickupLng}
                      onChangeText={setPickupLng}
                    />
                    <TouchableOpacity
                      style={[styles.tealBtn, bookingRide && styles.disabledBtn]}
                      onPress={handleBookRide}
                      disabled={bookingRide}
                    >
                      <Text style={styles.btnText}>
                        {bookingRide ? 'Finding Trike...' : 'Request Trike'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Your Rides ({rides.length})</Text>
                {loadingData && rides.length === 0 ? (
                  <Text style={styles.subtext}>Loading rides...</Text>
                ) : rides.length === 0 ? (
                  <Text style={styles.subtext}>No ride requests yet.</Text>
                ) : (
                  rides.map((r) => (
                    <View key={String(r.id)} style={styles.itemCard}>
                      <View style={styles.itemTopRow}>
                        <Text style={styles.itemTitle}>Ride #{r.id}</Text>
                        <StatusPill status={r.status} />
                      </View>
                      <Text style={styles.itemSub}>
                        Pickup: {r.pickup_lat}, {r.pickup_lng}
                      </Text>
                      {r.status === 'pending' && (
                        <TouchableOpacity
                          style={[
                            styles.cancelBtn,
                            cancellingId === r.id && styles.disabledBtn,
                          ]}
                          onPress={() => handleCancelRide(r.id)}
                          disabled={cancellingId === r.id}
                        >
                          <Text style={styles.cancelBtnText}>
                            {cancellingId === r.id ? 'Cancelling...' : 'Cancel Ride'}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  ))
                )}
              </View>
            </>
          )}

          {user.role === 'driver' && (
            <>
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Active &amp; Past Trips ({trips.length})</Text>
                {loadingData && trips.length === 0 ? (
                  <Text style={styles.subtext}>Loading trips...</Text>
                ) : trips.length === 0 ? (
                  <Text style={styles.subtext}>No trips assigned yet.</Text>
                ) : (
                  trips.map((t) => (
                    <View key={String(t.id)} style={styles.itemCard}>
                      <View style={styles.itemTopRow}>
                        <Text style={styles.itemTitle}>
                          Trip #{t.id} • Ride #{t.ride_id}
                        </Text>
                        <StatusPill status={t.status} />
                      </View>
                      {!['completed', 'cancelled'].includes(t.status) && (
                        <View style={styles.actionRow}>
                          {t.status === 'accepted' && (
                            <TouchableOpacity
                              style={[
                                styles.outlineTealBtn,
                                updatingTripKey === `${t.id}-arriving` && styles.disabledBtn,
                              ]}
                              onPress={() => handleTripStatus(t.id, 'arriving')}
                              disabled={Boolean(updatingTripKey)}
                            >
                              <Text style={styles.outlineTealText}>Arriving</Text>
                            </TouchableOpacity>
                          )}
                          <TouchableOpacity
                            style={[
                              styles.tealBtnSmall,
                              updatingTripKey === `${t.id}-on_trip` && styles.disabledBtn,
                            ]}
                            onPress={() => handleTripStatus(t.id, 'on_trip')}
                            disabled={Boolean(updatingTripKey)}
                          >
                            <Text style={styles.smallBtnText}>On Trip</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[
                              styles.darkBtnSmall,
                              updatingTripKey === `${t.id}-completed` && styles.disabledBtn,
                            ]}
                            onPress={() => handleTripStatus(t.id, 'completed')}
                            disabled={Boolean(updatingTripKey)}
                          >
                            <Text style={styles.smallBtnText}>Complete</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  ))
                )}
              </View>

              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Ride Requests ({rides.length})</Text>
                {loadingData && rides.length === 0 ? (
                  <Text style={styles.subtext}>Loading ride requests...</Text>
                ) : rides.length === 0 ? (
                  <Text style={styles.subtext}>No ride requests available.</Text>
                ) : (
                  rides.map((r) => (
                    <View key={String(r.id)} style={styles.itemCard}>
                      <View style={styles.itemTopRow}>
                        <Text style={styles.itemTitle}>Ride #{r.id}</Text>
                        <StatusPill status={r.status} />
                      </View>
                      <Text style={styles.itemSub}>
                        Pickup: {r.pickup_lat}, {r.pickup_lng}
                      </Text>
                      {r.status === 'pending' && (
                        <TouchableOpacity
                          style={[
                            styles.tealBtnSmall,
                            { alignSelf: 'flex-start', marginTop: 10 },
                            acceptingRideId === r.id && styles.disabledBtn,
                          ]}
                          onPress={() => handleAcceptRide(r.id)}
                          disabled={acceptingRideId === r.id}
                        >
                          <Text style={styles.smallBtnText}>
                            {acceptingRideId === r.id ? 'Accepting...' : 'Accept Ride'}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  ))
                )}
              </View>
            </>
          )}

          {user.role === 'dispatcher' && (
            <>
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>
                  Pending Verifications ({pendingApplications.length})
                </Text>
                {pendingApplications.length === 0 ? (
                  <Text style={styles.subtext}>No pending driver verifications.</Text>
                ) : (
                  pendingApplications.map((app) => (
                    <View key={String(app.application_id)} style={styles.itemCard}>
                      <View style={styles.itemTopRow}>
                        <Text style={styles.itemTitle}>
                          {app.full_name} (User #{app.user_id})
                        </Text>
                        <StatusPill status={app.status} />
                      </View>
                      <Text style={styles.itemSub}>
                        {app.email}
                        {app.phone ? ` • ${app.phone}` : ''}
                      </Text>
                      <View style={styles.actionRow}>
                        <TouchableOpacity
                          style={styles.tealBtnSmall}
                          onPress={() => {
                            setDriverUserId(String(app.user_id));
                            setAllowRolePromotion(false);
                            setNoticeMsg(
                              `Selected User #${app.user_id} (${app.full_name})—enter license & plate.`
                            );
                          }}
                        >
                          <Text style={styles.smallBtnText}>Verify</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[
                            styles.cancelBtn,
                            { marginTop: 0 },
                            rejectingAppId === app.application_id && styles.disabledBtn,
                          ]}
                          onPress={() => handleRejectApplication(app.application_id)}
                          disabled={rejectingAppId === app.application_id}
                        >
                          <Text style={styles.cancelBtnText}>
                            {rejectingAppId === app.application_id ? 'Rejecting...' : 'Reject'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))
                )}
              </View>

              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Register Driver</Text>
                <TextInput
                  style={styles.input}
                  placeholder="User ID"
                  placeholderTextColor="#94A3B8"
                  keyboardType="number-pad"
                  value={driverUserId}
                  onChangeText={(val) => {
                    setDriverUserId(val);
                    setAllowRolePromotion(false);
                  }}
                />
                <TextInput
                  style={styles.input}
                  placeholder="License Number"
                  placeholderTextColor="#94A3B8"
                  value={licenseNumber}
                  onChangeText={setLicenseNumber}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Tricycle Plate"
                  placeholderTextColor="#94A3B8"
                  value={tricyclePlate}
                  onChangeText={setTricyclePlate}
                />

                <View style={styles.infoBox}>
                  {selectedUser ? (
                    <Text style={styles.infoText}>
                      Selected: #{selectedUser.id} {selectedUser.full_name} ({selectedUser.role})
                      {selectedUser.is_driver ? ' • Already a driver' : ''}
                    </Text>
                  ) : (
                    <Text style={styles.infoText}>
                      No user matches User ID #{driverUserId || '?'}.
                    </Text>
                  )}

                  {isProtectedSelectedUser && selectedUser && selectedUser.role !== 'driver' && (
                    <Text style={styles.errorText}>
                      User #{selectedUser.id} ({selectedUser.role}) is protected—role cannot be
                      changed.
                    </Text>
                  )}

                  {needsRolePromotion && (
                    <View style={styles.switchRow}>
                      <Switch
                        value={allowRolePromotion}
                        onValueChange={setAllowRolePromotion}
                        trackColor={{ false: '#CBD5E1', true: '#5EEAD4' }}
                        thumbColor={allowRolePromotion ? '#0D9488' : '#F8FAFC'}
                      />
                      <Text style={styles.switchLabel}>
                        Promote {selectedUser.role} account to &ldquo;driver&rdquo;
                      </Text>
                    </View>
                  )}
                </View>

                <TouchableOpacity
                  style={[styles.tealBtn, registeringDriver && styles.disabledBtn]}
                  onPress={handleRegisterDriver}
                  disabled={registeringDriver}
                >
                  <Text style={styles.btnText}>
                    {registeringDriver ? 'Registering...' : 'Register Driver'}
                  </Text>
                </TouchableOpacity>
              </View>

              {usersList.length > 0 && (
                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>Users ({usersList.length})</Text>
                  {usersList.map((u) => {
                    const isSelected = String(u.id) === String(driverUserId);
                    return (
                      <TouchableOpacity
                        key={String(u.id)}
                        style={[styles.itemCard, isSelected && styles.selectedCard]}
                        onPress={() => {
                          setDriverUserId(String(u.id));
                          setAllowRolePromotion(false);
                        }}
                      >
                        <View style={styles.itemTopRow}>
                          <Text style={styles.itemTitle}>
                            #{u.id} • {u.full_name}
                          </Text>
                          <StatusPill status={u.role} />
                        </View>
                        <Text style={styles.itemSub}>
                          {u.email}
                          {u.is_driver ? ' • Verified Driver' : ''}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Drivers ({drivers.length})</Text>
                {drivers.length === 0 ? (
                  <Text style={styles.subtext}>No registered drivers yet.</Text>
                ) : (
                  drivers.map((d) => (
                    <View key={String(d.id)} style={styles.itemCard}>
                      <Text style={styles.itemTitle}>
                        Driver #{d.id} (User #{d.user_id}) • {d.tricycle_plate}
                      </Text>
                      <Text style={styles.itemSub}>License: {d.license_number}</Text>
                    </View>
                  ))
                )}
              </View>

              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Trips ({trips.length})</Text>
                {trips.length === 0 ? (
                  <Text style={styles.subtext}>No trips yet.</Text>
                ) : (
                  trips.map((t) => (
                    <View key={String(t.id)} style={styles.itemCard}>
                      <View style={styles.itemTopRow}>
                        <Text style={styles.itemTitle}>
                          Trip #{t.id} • Ride #{t.ride_id}
                        </Text>
                        <StatusPill status={t.status} />
                      </View>
                      <Text style={styles.itemSub}>Driver #{t.driver_id}</Text>
                      {['accepted', 'arriving'].includes(t.status) && (
                        <TouchableOpacity
                          style={[
                            styles.cancelBtn,
                            updatingTripKey === `${t.id}-cancelled` && styles.disabledBtn,
                          ]}
                          onPress={() => handleTripStatus(t.id, 'cancelled')}
                          disabled={Boolean(updatingTripKey)}
                        >
                          <Text style={styles.cancelBtnText}>Cancel Trip</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  ))
                )}
              </View>

              <View style={styles.card}>
                <Text style={styles.sectionTitle}>Rides ({rides.length})</Text>
                {rides.length === 0 ? (
                  <Text style={styles.subtext}>No rides yet.</Text>
                ) : (
                  rides.map((r) => (
                    <View key={String(r.id)} style={styles.itemCard}>
                      <View style={styles.itemTopRow}>
                        <Text style={styles.itemTitle}>Ride #{r.id}</Text>
                        <StatusPill status={r.status} />
                      </View>
                    </View>
                  ))
                )}
              </View>
            </>
          )}
        </ScrollView>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.loginScrollRoot}>
      <StatusBar style="light" />
      <View style={styles.loginHero}>
        <View style={styles.brandBadgeLarge}>
          <Text style={styles.brandBadgeLargeText}>TG</Text>
        </View>
        <Text style={styles.heroTitle}>TrikeGo</Text>
        <Text style={styles.heroTagline}>Fast street tricycle booking &amp; dispatch</Text>
      </View>

      <View style={styles.loginCard}>
        <View style={styles.modeSwitchRow}>
          <TouchableOpacity
            style={[styles.modeTab, authMode === 'login' && styles.modeTabActive]}
            onPress={() => {
              setErrorMsg('');
              setNoticeMsg('');
              setAuthMode('login');
            }}
          >
            <Text style={[styles.modeTabText, authMode === 'login' && styles.modeTabTextActive]}>
              Sign In
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeTab, authMode === 'register' && styles.modeTabActive]}
            onPress={() => {
              setErrorMsg('');
              setNoticeMsg('');
              setAuthMode('register');
            }}
          >
            <Text style={[styles.modeTabText, authMode === 'register' && styles.modeTabTextActive]}>
              Register
            </Text>
          </TouchableOpacity>
        </View>

        {noticeMsg ? (
          <View style={styles.noticeBanner}>
            <Text style={styles.noticeText}>{noticeMsg}</Text>
          </View>
        ) : null}

        {errorMsg ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        {authMode === 'login' ? (
          <View>
            <Text style={styles.fieldLabel}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="you@trikego.test"
              placeholderTextColor="#94A3B8"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />

            <Text style={styles.fieldLabel}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your password"
              placeholderTextColor="#94A3B8"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            <TouchableOpacity
              style={[styles.tealBtn, submitting && styles.disabledBtn]}
              onPress={handleLogin}
              disabled={submitting}
            >
              <Text style={styles.btnText}>{submitting ? 'Signing in...' : 'Sign In'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.linkRow}
              onPress={() => {
                setErrorMsg('');
                setNoticeMsg('');
                setAuthMode('register');
              }}
            >
              <Text style={styles.linkText}>Don&apos;t have an account? Create one</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View>
            <Text style={styles.fieldLabel}>Full Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Juan Dela Cruz"
              placeholderTextColor="#94A3B8"
              value={fullName}
              onChangeText={setFullName}
            />

            <Text style={styles.fieldLabel}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="you@trikego.test"
              placeholderTextColor="#94A3B8"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />

            <Text style={styles.fieldLabel}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="Create a password"
              placeholderTextColor="#94A3B8"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            <Text style={styles.fieldLabel}>Account Role</Text>
            <View style={styles.rolePickerRow}>
              <TouchableOpacity
                style={[styles.roleChip, role === 'passenger' && styles.roleChipActive]}
                onPress={() => setRole('passenger')}
              >
                <Text
                  style={[styles.roleChipText, role === 'passenger' && styles.roleChipTextActive]}
                >
                  Passenger
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.roleChip, role === 'driver' && styles.roleChipActive]}
                onPress={() => setRole('driver')}
              >
                <Text
                  style={[styles.roleChipText, role === 'driver' && styles.roleChipTextActive]}
                >
                  Driver
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.tealBtn, submitting && styles.disabledBtn]}
              onPress={handleRegister}
              disabled={submitting}
            >
              <Text style={styles.btnText}>
                {submitting ? 'Creating Account...' : 'Create Account'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.linkRow}
              onPress={() => {
                setErrorMsg('');
                setNoticeMsg('');
                setAuthMode('login');
              }}
            >
              <Text style={styles.linkText}>Already have an account? Sign In</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {__DEV__ && (
        <View style={styles.testAccountsCard}>
          <Text style={styles.testAccountsTitle}>Test Accounts (Tap to Fill)</Text>
          <View style={styles.testAccountsList}>
            {TEST_ACCOUNTS.map((acct) => (
              <TouchableOpacity
                key={acct.email}
                style={styles.testAccountRow}
                onPress={() => handleQuickFill(acct)}
                disabled={submitting}
              >
                <View style={styles.testAccountMeta}>
                  <Text style={styles.testAccountRole}>{acct.label}</Text>
                  <Text style={styles.testAccountEmail}>{acct.email}</Text>
                </View>
                <Text style={styles.testAccountAction}>Fill</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#0F172A',
  },
  loginScrollRoot: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 22,
    paddingVertical: 44,
    backgroundColor: '#0F172A',
  },
  loginHero: {
    alignItems: 'center',
    marginBottom: 20,
  },
  brandBadgeLarge: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: '#0D9488',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  brandBadgeLargeText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 1,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  heroTagline: {
    color: '#94A3B8',
    fontSize: 14,
    marginTop: 4,
  },
  loginCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  testAccountsCard: {
    marginTop: 14,
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  testAccountsTitle: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  testAccountsList: {
    gap: 8,
  },
  testAccountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0F172A',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  testAccountMeta: {
    flex: 1,
    paddingRight: 10,
  },
  testAccountRole: {
    color: '#5EEAD4',
    fontSize: 13,
    fontWeight: '700',
  },
  testAccountEmail: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 1,
  },
  testAccountAction: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    backgroundColor: '#0D9488',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    overflow: 'hidden',
  },
  modeSwitchRow: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  modeTabActive: {
    backgroundColor: '#0F172A',
  },
  modeTabText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
  },
  modeTabTextActive: {
    color: '#FFFFFF',
  },
  rolePickerRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  roleChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
  },
  roleChipActive: {
    backgroundColor: '#F0FDFA',
    borderColor: '#0D9488',
  },
  roleChipText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
  },
  roleChipTextActive: {
    color: '#0F766E',
  },
  linkRow: {
    marginTop: 14,
    alignItems: 'center',
  },
  linkText: {
    color: '#0D9488',
    fontSize: 13,
    fontWeight: '700',
  },
  topHeader: {
    backgroundColor: '#0F172A',
    paddingTop: 52,
    paddingBottom: 16,
    paddingHorizontal: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    paddingRight: 8,
  },
  brandBadge: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: '#0D9488',
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandBadgeText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 1,
  },
  logoutChip: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  logoutChipText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '700',
  },
  scrollBody: {
    padding: 16,
    paddingBottom: 36,
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  welcome: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  meta: {
    fontSize: 13,
    color: '#475569',
    marginTop: 4,
  },
  boldText: {
    fontWeight: '700',
    color: '#0D9488',
  },
  subtext: {
    color: '#64748B',
    fontSize: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 5,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 13,
    marginBottom: 12,
    fontSize: 15,
    color: '#0F172A',
  },
  infoBox: {
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
  },
  infoText: {
    color: '#115E59',
    fontSize: 13,
    lineHeight: 18,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
  },
  switchLabel: {
    color: '#991B1B',
    fontWeight: '600',
    fontSize: 13,
    flex: 1,
  },
  errorBanner: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  errorText: {
    color: '#991B1B',
    fontSize: 13,
    fontWeight: '600',
  },
  noticeBanner: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  noticeText: {
    color: '#166534',
    fontSize: 13,
    fontWeight: '600',
  },
  tealBtn: {
    backgroundColor: '#0D9488',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  btnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  itemCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  selectedCard: {
    borderColor: '#0D9488',
    backgroundColor: '#F0FDFA',
  },
  itemTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
  },
  itemSub: {
    fontSize: 13,
    color: '#475569',
    marginTop: 4,
  },
  statusPill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 3,
    paddingHorizontal: 9,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  tealBtnSmall: {
    backgroundColor: '#0D9488',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  darkBtnSmall: {
    backgroundColor: '#0F172A',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  outlineTealBtn: {
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#0D9488',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  outlineTealText: {
    color: '#0F766E',
    fontWeight: '700',
    fontSize: 13,
  },
  smallBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  cancelBtn: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 10,
  },
  cancelBtnText: {
    color: '#991B1B',
    fontWeight: '700',
    fontSize: 13,
  },
  disabledBtn: {
    opacity: 0.6,
  },
});
