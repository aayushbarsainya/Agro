import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography, spacing, borderRadius } from '../../theme';

export type RiskLevel = 'Low' | 'Moderate' | 'High' | 'Unknown';

interface RiskBadgeProps {
    level: RiskLevel;
}

export const RiskBadge: React.FC<RiskBadgeProps> = ({ level }) => {
    let backgroundColor;

    switch (level) {
        case 'Low':
            backgroundColor = colors.risk.low;
            break;
        case 'Moderate':
            backgroundColor = colors.risk.moderate;
            break;
        case 'High':
            backgroundColor = colors.risk.high;
            break;
        case 'Unknown':
        default:
            backgroundColor = colors.risk.unknown;
            break;
    }

    return (
        <View style={[styles.badge, { backgroundColor }]}>
            <Text style={styles.text}>{level} Risk</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    badge: {
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        borderRadius: borderRadius.md,
        alignSelf: 'flex-start',
    },
    text: {
        color: '#fff',
        fontSize: typography.size.caption,
        fontWeight: typography.weight.bold,
        fontFamily: typography.fontFamily.primary,
        textTransform: 'uppercase',
    },
});
