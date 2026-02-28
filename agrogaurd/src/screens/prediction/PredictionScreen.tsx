import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, spacing, typography } from '../../theme';

export default function PredictionScreen() {
    const { t } = useTranslation();
    return (
        <View style={styles.container}>
            <Text style={styles.title}>{t('predictions')}</Text>
            <Text style={styles.subtitle}>{t('crop_predictions_subtitle')}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.neutral.surface,
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.md,
    },
    title: {
        fontSize: typography.size.h1,
        color: colors.primary.main,
        marginBottom: spacing.sm,
    },
    subtitle: {
        fontSize: typography.size.body,
        color: colors.neutral.textSecondary,
    },
});
