import React from 'react';
import {
    StyleSheet,
    Text,
    View,
    ScrollView,
    Image,
    useColorScheme,
    TouchableOpacity,
    Dimensions,
} from 'react-native';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import pixlogsdk from '../../../utils/pixlogsdk';

const { width } = Dimensions.get('window');

const HighlightDetailScreen = (props) => {
    console.log(props)
    const isDarkMode = useColorScheme() === 'dark';

    const colors = {
        background: isDarkMode ? '#141218' : '#FAF8FF',
        card: isDarkMode ? '#211F26' : '#FFFFFF',
        text: isDarkMode ? '#E6E1E5' : '#1C1B1F',
        textSecondary: isDarkMode ? '#CAC4D0' : '#49454F',
        border: isDarkMode ? '#49454F' : '#E7E0EC',
        primary: '#6750A4',
        accent: '#03DAC6',
    };

    return (
        <ScrollView
            style={[styles.container, { backgroundColor: colors.background }]}
            showsVerticalScrollIndicator={false}
        >
            <Animated.View entering={FadeIn.duration(800)}>
                <Image
                    source={{ uri: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop' }}
                    style={styles.heroImage}
                />

                {/* Back Button */}
                <TouchableOpacity
                    onPress={() => pixlogsdk.pop()}
                    style={styles.backButton}
                >
                    <Text style={styles.backButtonText}>← Back</Text>
                </TouchableOpacity>
            </Animated.View>

            <View style={styles.contentContainer}>
                <Animated.View entering={FadeInDown.delay(200).duration(600)}>
                    <Text style={[styles.tag, { color: colors.primary, backgroundColor: `${colors.primary}15` }]}>
                        FEATURED HIGHLIGHT
                    </Text>
                    <Text style={[styles.title, { color: colors.text }]}>
                        The Beauty of Abstract Photography
                    </Text>
                    <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                        Captured on August 6, 2026 • 12K Views
                    </Text>
                </Animated.View>

                <Animated.View entering={FadeInDown.delay(400).duration(600)} style={styles.separator} />

                <Animated.View entering={FadeInDown.delay(500).duration(600)}>
                    <Text style={[styles.paragraph, { color: colors.text }]}>
                        Photography is the art of capturing light with a camera, usually via a digital sensor or film, to create an image. With the right camera equipment, you can even photograph wavelengths of light invisible to the human eye, including UV, infrared, and radio.
                    </Text>
                    <Text style={[styles.paragraph, { color: colors.text }]}>
                        This highlight explores the profound impact of abstract patterns and how they manipulate human perception. The combination of vivid colors and sharp contrast brings out a unique emotion that words cannot easily describe.
                    </Text>
                </Animated.View>

                <Animated.View entering={FadeInDown.delay(700).duration(600)} style={styles.actionContainer}>
                    <TouchableOpacity 
                        style={[styles.primaryButton, { backgroundColor: colors.primary }]}
                        onPress={() => pixlogsdk.navigate('HighlightListScreen')}
                    >
                        <Text style={styles.primaryButtonText}>View All Highlights</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.secondaryButton, { borderColor: colors.border }]}>
                        <Text style={[styles.secondaryButtonText, { color: colors.text }]}>Share Highlight</Text>
                    </TouchableOpacity>
                </Animated.View>
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    heroImage: {
        width: width,
        height: 350,
        resizeMode: 'cover',
    },
    contentContainer: {
        padding: 24,
        paddingBottom: 40,
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        marginTop: -30,
        backgroundColor: 'transparent',
    },
    tag: {
        fontSize: 12,
        fontWeight: '700',
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 16,
        alignSelf: 'flex-start',
        marginBottom: 16,
        letterSpacing: 1,
    },
    title: {
        fontSize: 28,
        fontWeight: '800',
        marginBottom: 8,
        lineHeight: 34,
    },
    subtitle: {
        fontSize: 14,
        fontWeight: '500',
        marginBottom: 24,
    },
    separator: {
        height: 1,
        backgroundColor: '#E7E0EC',
        opacity: 0.2,
        marginBottom: 24,
    },
    paragraph: {
        fontSize: 16,
        lineHeight: 26,
        marginBottom: 20,
        opacity: 0.9,
    },
    actionContainer: {
        marginTop: 10,
        gap: 12,
    },
    primaryButton: {
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    primaryButtonText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '700',
    },
    secondaryButton: {
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
        borderWidth: 1,
    },
    secondaryButtonText: {
        fontSize: 16,
        fontWeight: '600',
    },
    backButton: {
        position: 'absolute',
        top: 50,
        left: 20,
        backgroundColor: 'rgba(0,0,0,0.5)',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
    },
    backButtonText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 16,
    }
});

export default HighlightDetailScreen;

