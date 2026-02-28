
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '../theme';

type RiskLevel = 'Low' | 'Moderate' | 'High';

interface RiskBadgeProps {
    level: RiskLevel;
}

export default function RiskBadge({ level }: RiskBadgeProps) {
    let backgroundColor;

    switch (level) {
        case 'Low':
            backgroundColor = theme.colors.risk.low;
            break;
        case 'Moderate':
            backgroundColor = theme.colors.risk.moderate;
            break;
        case 'High':
            backgroundColor = theme.colors.risk.high;
            break;
    }

    return (
        <View style={[styles.badge, { backgroundColor }]}>
            <Text style={styles.text}>{level} Risk</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    badge: {
        paddingVertical: theme.spacing.xs,
        paddingHorizontal: theme.spacing.md,
        borderRadius: theme.borderRadius.lg, // Pills usually fully rounded
        alignSelf: 'flex-start',
    },
    text: {
        color: '#FFFFFF',
        fontSize: theme.typography.size.caption,
        fontWeight: theme.typography.weight.body,
        fontFamily: theme.typography.fontFamily.primary,
    },
});
