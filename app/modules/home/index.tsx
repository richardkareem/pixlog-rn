import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  useColorScheme,
  Dimensions,
  Button
} from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';

const { width } = Dimensions.get('window');

interface QuickAction {
  id: string;
  label: string;
  icon: string;
  color: string;
}

interface MiniLog {
  id: string;
  title: string;
  imageUrl: string;
  category: string;
}

const QUICK_ACTIONS: QuickAction[] = [
  { id: '1', label: 'Write Log', icon: '📝', color: '#6750A4' },
  { id: '2', label: 'Location', icon: '📍', color: '#388E3C' },
  { id: '3', label: 'Analytics', icon: '📊', color: '#0288D1' },
  { id: '4', label: 'Sync Data', icon: '⚡', color: '#F57C00' },
];

const MINI_LOGS: MiniLog[] = [
  {
    id: '1',
    title: 'Quiet forest hike',
    imageUrl: 'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?w=300&auto=format&fit=crop&q=80',
    category: 'Nature',
  },
  {
    id: '2',
    title: 'Cafe hopping',
    imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=300&auto=format&fit=crop&q=80',
    category: 'Food',
  },
  {
    id: '3',
    title: 'Metropolis night',
    imageUrl: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=300&auto=format&fit=crop&q=80',
    category: 'City',
  },
];

const HomeScreen = () => {
  const isDarkMode = useColorScheme() === 'dark';
  const [activeAction, setActiveAction] = useState<string>('');

  const colors = {
    background: isDarkMode ? '#141218' : '#FAF8FF',
    card: isDarkMode ? '#211F26' : '#FFFFFF',
    text: isDarkMode ? '#E6E1E5' : '#1C1B1F',
    textSecondary: isDarkMode ? '#CAC4D0' : '#49454F',
    border: isDarkMode ? '#49454F' : '#E7E0EC',
    primary: '#6750A4',
    accent: '#03DAC6',
    primaryLight: '#E8DEF8',
  };

  const chartData = [
    { day: 'Mon', value: 4 },
    { day: 'Tue', value: 7 },
    { day: 'Wed', value: 5 },
    { day: 'Thu', value: 9 },
    { day: 'Fri', value: 6 },
    { day: 'Sat', value: 12 },
    { day: 'Sun', value: 8 },
  ];

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} showsVerticalScrollIndicator={false}>
      <View>
        <TouchableOpacity onPress={()=> Clipboard.setString('Hello, World!')} style={{ padding: 10, backgroundColor: colors.primary, borderRadius: 8, marginBottom: 20 }}>
          <Text>CLIPBOARD</Text>
        </TouchableOpacity>
      </View>
      {/* Profile Header */}
      <View style={styles.header}>
        <View style={styles.welcomeInfo}>
          <Text style={[styles.greeting, { color: colors.textSecondary }]}>Hello, Creator</Text>
          <Text style={[styles.profileName, { color: colors.text }]}>Richard Kareem</Text>
        </View>
        <Image
          source={{ uri: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80' }}
          style={styles.avatar}
        />
      </View>

      {/* Quick Stats Banner */}
      <View style={[styles.statsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>48</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total Logs</Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>14</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Active Days</Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>1.2k</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Likes Received</Text>
        </View>
      </View>

      {/* Quick Action Grid */}
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Quick Actions</Text>
      <View style={styles.actionGrid}>
        {QUICK_ACTIONS.map((action) => (
          <TouchableOpacity
            key={action.id}
            onPress={() => setActiveAction(action.label)}
            style={[
              styles.actionButton,
              {
                backgroundColor: colors.card,
                borderColor: activeAction === action.label ? colors.primary : colors.border,
              },
            ]}
          >
            <View style={[styles.actionIconContainer, { backgroundColor: `${action.color}15` }]}>
              <Text style={styles.actionIcon}>{action.icon}</Text>
            </View>
            <Text style={[styles.actionLabel, { color: colors.text }]}>{action.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Weekly Logs Activity (Custom Chart) */}
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Weekly Logs Activity</Text>
      <View style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.chartBars}>
          {chartData.map((item, index) => {
            const barHeight = (item.value / 12) * 100;
            return (
              <View key={item.day} style={styles.barColumn}>
                <View style={styles.barBackground}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        height: `${barHeight}%`,
                        backgroundColor: index === 5 ? colors.accent : colors.primary,
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.barLabel, { color: colors.textSecondary }]}>{item.day}</Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Recent Highlights Scroll */}
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Highlights</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
        {MINI_LOGS.map((item) => (
          <View key={item.id} style={[styles.miniCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Image source={{ uri: item.imageUrl }} style={styles.miniCardImage} />
            <View style={styles.miniCardBody}>
              <Text style={[styles.miniCategory, { color: colors.primary }]}>{item.category.toUpperCase()}</Text>
              <Text numberOfLines={1} style={[styles.miniTitle, { color: colors.text }]}>
                {item.title}
              </Text>
            </View>
          </View>
        ))}
        <View style={{ width: 24 }} />
      </ScrollView>
    </ScrollView>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 20,
  },
  welcomeInfo: {
    flex: 1,
  },
  greeting: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  profileName: {
    fontSize: 22,
    fontWeight: '900',
    marginTop: 2,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  statsCard: {
    flexDirection: 'row',
    borderRadius: 16,
    paddingVertical: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'space-around',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    marginBottom: 24,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '900',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
    textTransform: 'uppercase',
  },
  divider: {
    width: 1,
    height: 30,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 14,
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  actionButton: {
    width: (width - 44) / 2,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  actionIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  actionIcon: {
    fontSize: 20,
  },
  actionLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  chartCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 24,
  },
  chartBars: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 120,
    paddingTop: 10,
  },
  barColumn: {
    alignItems: 'center',
    flex: 1,
  },
  barBackground: {
    width: 10,
    height: 90,
    backgroundColor: '#00000008',
    borderRadius: 5,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 5,
  },
  barLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 6,
  },
  horizontalScroll: {
    marginHorizontal: -16,
    paddingLeft: 16,
    marginBottom: 32,
  },
  miniCard: {
    width: 160,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    marginRight: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  miniCardImage: {
    width: '100%',
    height: 100,
  },
  miniCardBody: {
    padding: 10,
  },
  miniCategory: {
    fontSize: 9,
    fontWeight: '800',
  },
  miniTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
});