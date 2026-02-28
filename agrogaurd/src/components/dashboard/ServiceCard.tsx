import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';

interface ServiceCardProps {
    title: string;
    subtitle?: string;
    value?: string;
    iconName?: keyof typeof Ionicons.glyphMap;
    color?: string; // Background tint
    onPress?: () => void;
}

export const ServiceCard: React.FC<ServiceCardProps> = ({
    title,
    subtitle,
    value,
    iconName,
    color = colors.primary.light,
    onPress
}) => {
    return (
        <TouchableOpacity
            style={[styles.container, { backgroundColor: color }]}
            onPress={onPress}
            activeOpacity={0.8}
        >
            <View style={styles.header}>
                {iconName && (
                    <Ionicons name={iconName} size={20} color={colors.neutral.textPrimary} style={styles.icon} />
                )}
                <Text style={styles.title}>{title}</Text>
            </View>

            {value && <Text style={styles.value}>{value}</Text>}
            {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    container: {
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        flex: 1, // Allow equal width in rows
        minHeight: 100,
        justifyContent: 'space-between',
        marginHorizontal: spacing.xs,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.05)',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.xs,
    },
    icon: {
        marginRight: spacing.xs,
        opacity: 0.7,
    },
    title: {
        fontSize: typography.size.caption,
        color: colors.neutral.textPrimary,
        fontWeight: typography.weight.medium,
    },
    value: {
        fontSize: typography.size.h1,
        color: colors.neutral.textPrimary,
        fontWeight: typography.weight.bold,
        marginTop: spacing.xs,
    },
    subtitle: {
        fontSize: typography.size.small,
        color: colors.neutral.textSecondary,
        marginTop: spacing.xs,
        fontWeight: typography.weight.medium,
    },
});
