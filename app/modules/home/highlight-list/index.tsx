import React from 'react';
import {
    StyleSheet,
    Text,
    View,
    ScrollView,
    Image,
    useColorScheme,
    TouchableOpacity,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import pixlogsdk from '../../../utils/pixlogsdk';

const MINI_LOGS = [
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

const HighlightListScreen = () => {
    const isDarkMode = useColorScheme() === 'dark';

    const colors = {
        background: isDarkMode ? '#141218' : '#FAF8FF',
        card: isDarkMode ? '#211F26' : '#FFFFFF',
        text: isDarkMode ? '#E6E1E5' : '#1C1B1F',
        textSecondary: isDarkMode ? '#CAC4D0' : '#49454F',
        border: isDarkMode ? '#49454F' : '#E7E0EC',
        primary: '#6750A4',
    };

    return (
        <ScrollView
            style={[styles.container, { backgroundColor: colors.background }]}
            showsVerticalScrollIndicator={false}
        >
            <View style={styles.header}>
                <TouchableOpacity
                    onPress={() => pixlogsdk.pop()}
                    style={styles.backButton}
                >
                    <Text style={[styles.backButtonText, { color: colors.text }]}>← Back</Text>
                </TouchableOpacity>
                <Text style={[styles.headerTitle, { color: colors.text }]}>Highlights</Text>
            </View>

            <View style={styles.listContainer}>
                {MINI_LOGS.map((item, index) => (
                    <Animated.View
                        entering={FadeInDown.delay(index * 100).duration(600)}
                        key={item.id}
                    >
                        <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() => pixlogsdk.navigate('HighlightDetailScreen', item)}
                            style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
                        >
                            <Image source={{ uri: item.imageUrl }} style={styles.cardImage} />
                            <View style={styles.cardBody}>
                                <Text style={[styles.category, { color: colors.primary }]}>{item.category.toUpperCase()}</Text>
                                <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
                                    {item.title}
                                </Text>
                            </View>
                        </TouchableOpacity>
                    </Animated.View>
                ))}
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 20,
        paddingTop: 60,
    },
    backButton: {
        padding: 8,
        marginRight: 16,
    },
    backButtonText: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
    },
    listContainer: {
        paddingHorizontal: 20,
        paddingBottom: 40,
    },
    card: {
        borderRadius: 16,
        borderWidth: 1,
        overflow: 'hidden',
        marginBottom: 16,
        flexDirection: 'row',
        alignItems: 'center',
    },
    cardImage: {
        width: 100,
        height: 100,
    },
    cardBody: {
        flex: 1,
        padding: 16,
    },
    category: {
        fontSize: 10,
        fontWeight: '800',
        marginBottom: 4,
    },
    title: {
        fontSize: 16,
        fontWeight: '700',
    },
});

export default HighlightListScreen;
