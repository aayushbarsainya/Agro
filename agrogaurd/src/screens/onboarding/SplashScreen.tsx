
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { colors, typography } from '../../theme';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');


export default function SplashScreen({ route }: any) {
    const { t } = useTranslation();
    const navigation = useNavigation<any>();
    const fadeAnim = new Animated.Value(0);
    const scaleAnim = new Animated.Value(0.8);

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 1000,
                useNativeDriver: true,
            }),
            Animated.spring(scaleAnim, {
                toValue: 1,
                friction: 4,
                useNativeDriver: true,
            }),
        ]).start();

        const timer = setTimeout(() => {
            const nextScreen = route.params?.nextScreen || 'Intro';
            navigation.replace(nextScreen);
        }, 2500);

        return () => clearTimeout(timer);
    }, []);

    return (
        <View style={styles.container}>
            <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
                <Ionicons name="leaf" size={80} color={colors.primary.main} />
                <Text style={styles.title}>AgroGuard</Text>
                <Text style={styles.subtitle}>{t('protecting_harvest')}</Text>
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        alignItems: 'center',
    },
    title: {
        fontSize: 40,
        fontWeight: 'bold',
        color: colors.primary.main,
        marginTop: 20,
    },
    subtitle: {
        fontSize: 18,
        color: colors.neutral.textSecondary,
        marginTop: 10,
        letterSpacing: 1,
    },
});
