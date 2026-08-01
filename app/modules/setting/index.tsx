import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Switch,
  TouchableOpacity,
  Image,
  useColorScheme,
  Alert,
} from 'react-native';
// import NativeLocalStorage from '../../libs';


interface SettingRowProps {
  icon: string;
  title: string;
  description?: string;
  hasSwitch?: boolean;
  switchValue?: boolean;
  onSwitchChange?: (val: boolean) => void;
  onPress?: () => void;
  textColor?: string;
}

const SettingScreen = () => {
  const isDarkMode = useColorScheme() === 'dark';

  // Settings States
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [offlineSyncEnabled, setOfflineSyncEnabled] = useState(false);
  const [gpsTrackingEnabled, setGpsTrackingEnabled] = useState(true);
  const [cacheCleared, setCacheCleared] = useState(false);
  const [name, setName] = useState('')

  const colors = {
    background: isDarkMode ? '#141218' : '#FAF8FF',
    card: isDarkMode ? '#211F26' : '#FFFFFF',
    text: isDarkMode ? '#E6E1E5' : '#1C1B1F',
    textSecondary: isDarkMode ? '#CAC4D0' : '#49454F',
    border: isDarkMode ? '#49454F' : '#E7E0EC',
    primary: '#6750A4',
    danger: '#FF6B6B',
    success: '#4CAF50',
  };

  //   useEffect(() => {
  //     console.log(NativeLocalStorage.getItem("token"))
  //   },[])

  const handleClearCache = () => {
    Alert.alert(
      'Clear Storage Cache',
      'Are you sure you want to clear the local image cache and temp files?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            setCacheCleared(true);
            setTimeout(() => setCacheCleared(false), 2000);
          }
        }
      ]
    );
  };

  const SettingRow = ({
    icon,
    title,
    description,
    hasSwitch,
    switchValue,
    onSwitchChange,
    onPress,
    textColor,
  }: SettingRowProps) => (
    <TouchableOpacity
      activeOpacity={onPress ? 0.7 : 1}
      onPress={onPress}
      style={[styles.row, { borderColor: colors.border }]}
    >
      <View style={styles.rowLeft}>
        <View style={[styles.iconBox, { backgroundColor: `${colors.primary}10` }]}>
          <Text style={styles.rowIcon}>{icon}</Text>
        </View>
        <View style={styles.rowTexts}>
          <Text style={[styles.rowTitle, { color: textColor || colors.text }]}>{title}</Text>
          {description && <Text style={[styles.rowDesc, { color: colors.textSecondary }]}>{description}</Text>}
        </View>
      </View>
      {hasSwitch ? (
        <Switch
          value={switchValue}
          onValueChange={onSwitchChange}
          trackColor={{ false: colors.border, true: `${colors.primary}60` }}
          thumbColor={switchValue ? colors.primary : '#888'}
        />
      ) : onPress ? (
        <Text style={[styles.rowChevron, { color: colors.textSecondary }]}>❯</Text>
      ) : null}
    </TouchableOpacity>
  );

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Manage your app configurations</Text>
      </View>

      {/* Profile Card */}
      <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Image
          source={{ uri: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80' }}
          style={styles.profileAvatar}
        />
        <View style={styles.profileDetails}>
          <Text style={[styles.profileName, { color: colors.text }]}>Richard Kareem</Text>
          <Text style={[styles.profileEmail, { color: colors.textSecondary }]}>richard@pixlog.com</Text>
          <View style={[styles.badge, { backgroundColor: `${colors.primary}20` }]}>
            <Text style={[styles.badgeText, { color: colors.primary }]}>PRO CREATOR</Text>
          </View>
        </View>
      </View>

      {/* Settings Group 1 */}
      <Text style={[styles.groupLabel, { color: colors.primary }]}>Preferences</Text>
      <View style={[styles.groupCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <SettingRow
          icon="🔔"
          title="Push Notifications"
          description="Instant alert on new story reactions"
          hasSwitch
          switchValue={notificationsEnabled}
          onSwitchChange={setNotificationsEnabled}
        />
        <SettingRow
          icon="📶"
          title="Offline Sync"
          description="Queue log posts when offline"
          hasSwitch
          switchValue={offlineSyncEnabled}
          onSwitchChange={setOfflineSyncEnabled}
        />
        <SettingRow
          icon="📍"
          title="Auto GPS Stamping"
          description="Stamp current coordinates to logs"
          hasSwitch
          switchValue={gpsTrackingEnabled}
          onSwitchChange={setGpsTrackingEnabled}
        />
      </View>

      {/* Settings Group 2 */}
      <Text style={[styles.groupLabel, { color: colors.primary }]}>Data & Storage</Text>
      <View style={[styles.groupCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <SettingRow
          icon="🧹"
          title="Clear Temporary Storage"
          description={cacheCleared ? 'Cleared successfully! ✨' : 'Clear image caches and logs metadata'}
          onPress={handleClearCache}
          textColor={cacheCleared ? colors.success : undefined}
        />
        <SettingRow
          icon="⚙️"
          title="API Configurations"
          description="Dicoding Story API settings"
          onPress={() => { }}
        />
      </View>

      {/* Settings Group 3 */}
      <Text style={[styles.groupLabel, { color: colors.primary }]}>Account</Text>
      <View style={[styles.groupCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <SettingRow
          icon="👤"
          title="Edit Profile"
          onPress={() => { }}
        />
        <SettingRow
          icon="🔒"
          title="Security & Password"
          onPress={() => { }}
        />
        <SettingRow
          icon="🚪"
          title="Sign Out"
          onPress={() => {
            Alert.alert('Sign Out', 'Are you sure you want to sign out from Pixlog?', [
              {
                text: 'Cancel', style: 'cancel', onPress: () => {
                  // setName(NativeLocalStorage.getItem("name") ?? "")
                }
              },
              {
                text: 'Sign Out', style: 'destructive', onPress: () => {
                  // NativeLocalStorage.setItem("Richard Gantenk!!!!", "name")
                }
              }
            ]);
          }}
          textColor={colors.danger}
        />
      </View>
      <Text>NAMA: {name}</Text>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
};

export default SettingScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  header: {
    marginTop: 24,
    marginBottom: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    marginTop: 4,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
  profileAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  profileDetails: {
    marginLeft: 16,
    flex: 1,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '800',
  },
  profileEmail: {
    fontSize: 12,
    marginTop: 2,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  groupLabel: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
    marginLeft: 4,
  },
  groupCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 1,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowIcon: {
    fontSize: 16,
  },
  rowTexts: {
    marginLeft: 12,
    flex: 1,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  rowDesc: {
    fontSize: 11,
    marginTop: 2,
  },
  rowChevron: {
    fontSize: 12,
    marginRight: 4,
  },
});