import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  useColorScheme,
  Dimensions,
  Button,
  TextInput
} from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  FadeInDown,
  FadeInUp
} from 'react-native-reanimated';
import NativeLocalStorage from '../../libs';
import pixlogsdk from '../../utils/pixlogsdk';

const { width } = Dimensions.get('window');

console.log('turbo enable?: ', global.__turboModuleProxy != null)
console.log('bridgles enable?: ', global.RN$Bridgless === true)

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

const AnimatedBar = ({ value, index, colors }: { value: number; index: number; colors: any }) => {
  const heightProgress = useSharedValue(0);

  useEffect(() => {
    heightProgress.value = withDelay(
      index * 60,
      withSpring((value / 12) * 100, { damping: 15, stiffness: 90 })
    );
  }, [value, index]);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      height: `${heightProgress.value}%`,
    };
  });

  return (
    <Animated.View
      style={[
        styles.barFill,
        animatedStyle,
        {
          backgroundColor: index === 5 ? colors.accent : colors.primary,
        },
      ]}
    />
  );
};

interface AnimatedActionButtonProps {
  action: QuickAction;
  activeAction: string;
  setActiveAction: (label: string) => void;
  colors: any;
  index: number;
}

const AnimatedActionButton = ({
  action,
  activeAction,
  setActiveAction,
  colors,
  index
}: AnimatedActionButtonProps) => {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
    };
  });

  const handlePressIn = () => {
    scale.value = withSpring(0.92, { damping: 12, stiffness: 150 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 12, stiffness: 150 });
  };

  return (
    <Animated.View
      entering={FadeInDown.delay(150 + index * 80).duration(500)}
      style={[styles.actionButtonContainer, animatedStyle]}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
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
    </Animated.View>
  );
};

const HomeScreen = () => {
  const isDarkMode = useColorScheme() === 'dark';
  const [activeAction, setActiveAction] = useState<string>('');

  // State untuk NativeLocalStorage
  const [greeting, setGreeting] = useState('');
  const [inputValue, setInputValue] = useState('');
  const [getValueSDK, setGetValueSDK] = useState('')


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

  useEffect(() => {
    setGetValueSDK(pixlogsdk.greetings("ABANGK GANTENGK RAWR"))

    // 1. Coba ambil data 'greeting' dari NativeLocalStorage (yang tersimpan di DataStore Android)
    const savedGreeting = NativeLocalStorage.getItem('my_greeting');

    if (savedGreeting) {
      // 2. Jika ada, set state dengan data tersebut
      setGreeting(savedGreeting);
      console.log('Loaded from NativeLocalStorage:', savedGreeting);
    } else {
      // 3. Jika belum ada (pertama kali buka), simpan data default ke NativeLocalStorage
      const defaultGreeting = 'Hello from TurboModule DataStore!';
      NativeLocalStorage.setItem(defaultGreeting, 'my_greeting');
      setGreeting(defaultGreeting);
      console.log('Saved default to NativeLocalStorage:', defaultGreeting);
    }
  }, [])

  return (
    <Animated.ScrollView style={[styles.container, { backgroundColor: colors.background }]} showsVerticalScrollIndicator={false}>

      {/* NATIVE LOCAL STORAGE DEMO */}
      <View style={{ padding: 20, backgroundColor: colors.card, margin: 20, borderRadius: 12, borderWidth: 1, borderColor: colors.border }}>
        <Text style={{ color: colors.primary, fontSize: 18, fontWeight: 'bold', marginBottom: 10 }}>TurboModule Storage Demo</Text>
        <Text style={{ color: colors.primary, fontSize: 18, fontWeight: 'bold', marginBottom: 10 }}>DATA DARI NATIVE ADALAH {getValueSDK}</Text>

        <Text style={{ color: colors.textSecondary, marginBottom: 5 }}>Current Value in Storage:</Text>
        <Text style={{ color: colors.text, fontSize: 24, fontWeight: 'bold', marginBottom: 20 }}>{greeting || "Empty (null)"}</Text>

        <TextInput
          style={{ height: 50, borderColor: colors.border, borderWidth: 1, borderRadius: 8, paddingHorizontal: 15, color: colors.text, marginBottom: 10 }}
          placeholder="Type something to save..."
          placeholderTextColor={colors.textSecondary}
          value={inputValue}
          onChangeText={setInputValue}
        />

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity
            onPress={() => {
              NativeLocalStorage.setItem(inputValue, 'my_greeting');
              setGreeting(inputValue);
              setInputValue('');
            }}
            style={{ flex: 1, padding: 12, backgroundColor: colors.primary, borderRadius: 8, alignItems: 'center' }}>
            <Text style={{ color: 'white', fontWeight: 'bold' }}>SAVE</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              const val = NativeLocalStorage.getItem('my_greeting');
              setGreeting(val || '');
            }}
            style={{ flex: 1, padding: 12, backgroundColor: colors.accent, borderRadius: 8, alignItems: 'center' }}>
            <Text style={{ color: 'black', fontWeight: 'bold' }}>LOAD</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              NativeLocalStorage.removeItem('my_greeting');
              setGreeting('');
            }}
            style={{ flex: 1, padding: 12, backgroundColor: '#f44336', borderRadius: 8, alignItems: 'center' }}>
            <Text style={{ color: 'white', fontWeight: 'bold' }}>CLEAR</Text>
          </TouchableOpacity>
        </View>
      </View>
      
      <View style={{ paddingHorizontal: 20, paddingBottom: 20 }}>
        <TouchableOpacity
          onPress={() => pixlogsdk.navigate('PokemonScreen1')}
          style={{ padding: 16, backgroundColor: colors.primary, borderRadius: 12, alignItems: 'center' }}>
          <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 16 }}>Go to Pokemon Screens</Text>
        </TouchableOpacity>
      </View>

      {/* Profile Header */}
      <Animated.View entering={FadeInDown.duration(600)} style={styles.header}>
        <View style={styles.welcomeInfo}>
          <Text style={[styles.greeting, { color: colors.textSecondary }]}>Hello, Creator</Text>
          <Text style={[styles.profileName, { color: colors.text }]}>Richard Kareem</Text>
        </View>
        <Image
          source={{ uri: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80' }}
          style={styles.avatar}
        />
      </Animated.View>

      {/* Quick Stats Banner */}
      <Animated.View entering={FadeInDown.delay(100).duration(600)} style={[styles.statsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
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
      </Animated.View>

      {/* Quick Action Grid */}
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Quick Actions</Text>
      <View style={styles.actionGrid}>
        {QUICK_ACTIONS.map((action, index) => (
          <AnimatedActionButton
            key={action.id}
            action={action}
            activeAction={activeAction}
            setActiveAction={setActiveAction}
            colors={colors}
            index={index}
          />
        ))}
      </View>

      {/* Weekly Logs Activity (Custom Chart) */}
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Weekly Logs Activity</Text>
      <Animated.View entering={FadeInDown.delay(200).duration(600)} style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.chartBars}>
          {chartData.map((item, index) => (
            <View key={item.day} style={styles.barColumn}>
              <View style={styles.barBackground}>
                <AnimatedBar value={item.value} index={index} colors={colors} />
              </View>
              <Text style={[styles.barLabel, { color: colors.textSecondary }]}>{item.day}</Text>
            </View>
          ))}
        </View>
      </Animated.View>

      {/* Recent Highlights Scroll */}
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Highlights</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
        {MINI_LOGS.map((item, index) => (
          <Animated.View
            entering={FadeInDown.delay(300 + index * 100).duration(600)}
            key={item.id}
          >
            <TouchableOpacity 
              activeOpacity={0.8}
              onPress={() => pixlogsdk.navigate('HighlightDetailScreen', item)}
              style={[styles.miniCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <Image source={{ uri: item.imageUrl }} style={styles.miniCardImage} />
              <View style={styles.miniCardBody}>
                <Text style={[styles.miniCategory, { color: colors.primary }]}>{item.category.toUpperCase()}</Text>
                <Text numberOfLines={1} style={[styles.miniTitle, { color: colors.text }]}>
                  {item.title}
                </Text>
              </View>
            </TouchableOpacity>
          </Animated.View>
        ))}
        <View style={{ width: 24 }} />
      </ScrollView>
    </Animated.ScrollView>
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
  actionButtonContainer: {
    width: (width - 44) / 2,
    marginBottom: 12,
  },
  actionButton: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    alignItems: 'center',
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