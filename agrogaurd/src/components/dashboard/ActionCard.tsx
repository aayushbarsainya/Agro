import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { useTranslation } from 'react-i18next';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';

interface ActionCardProps {
    onPress: () => void;
}

export const ActionCard: React.FC<ActionCardProps> = ({ onPress }) => {
    const { t } = useTranslation();
    return (
        <View style={styles.container}>
            <LinearGradient
                colors={['#E0F7FA', '#B2EBF2']} // Soft cyan gradient
                style={styles.gradient}
            >
                {/* Illustration Placeholder */}
                <View style={styles.iconContainer}>
                    <Ionicons name="scan-outline" size={60} color={colors.primary.main} />
                    <View style={styles.sparkle1}><Ionicons name="star" size={15} color="#4DD0E1" /></View>
                    <View style={styles.sparkle2}><Ionicons name="star" size={10} color="#4DD0E1" /></View>
                </View>

                <Text style={styles.title}>{t('see_diagnosis')}</Text>

                <TouchableOpacity style={styles.button} onPress={onPress} activeOpacity={0.9}>
                    <Text style={styles.buttonText}>{t('take_picture')}</Text>
                </TouchableOpacity>
            </LinearGradient>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginHorizontal: spacing.md,
        borderRadius: borderRadius.xl,
        overflow: 'hidden',
        marginTop: spacing.lg,
        elevation: 2, // Soft shadow
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
    },
    gradient: {
        padding: spacing.xl,
        alignItems: 'center',
        justifyContent: 'center',
    },
    iconContainer: {
        width: 120,
        height: 120,
        backgroundColor: 'rgba(255,255,255,0.6)',
        borderRadius: 60,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.md,
        position: 'relative',
    },
    sparkle1: {
        position: 'absolute',
        top: 20,
        right: 20,
    },
    sparkle2: {
        position: 'absolute',
        bottom: 25,
        left: 20,
    },
    title: {
        fontSize: typography.size.h2,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
        marginBottom: spacing.lg,
    },
    button: {
        backgroundColor: '#1976D2', // Strong blue for CTA
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xl * 2,
        borderRadius: 30,
        width: '80%',
        alignItems: 'center',
    },
    buttonText: {
        color: '#FFFFFF',
        fontSize: typography.size.h3,
        fontWeight: typography.weight.bold,
    },
});
