
import React from 'react';
import { View, StyleSheet, ViewProps } from 'react-native';
import { theme } from '../theme';

export default function Card({ style, children, ...props }: ViewProps) {
    return (
        <View style={[styles.card, style]} {...props}>
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: theme.colors.neutral.card,
        borderRadius: theme.borderRadius.md,
        padding: theme.spacing.md,
        // iOS Shadow
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        // Android Shadow
        elevation: 3,
        borderWidth: 1,
        borderColor: theme.colors.neutral.border,
    },
});
