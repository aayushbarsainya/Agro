import React from 'react';
import { TextInput, View, Text, StyleSheet, TextInputProps } from 'react-native';
import { colors, typography, spacing, borderRadius } from '../../theme';

interface InputFieldProps extends TextInputProps {
    label?: string;
    error?: string;
}

export const InputField: React.FC<InputFieldProps> = ({
    label,
    error,
    style,
    ...props
}) => {
    return (
        <View style={styles.container}>
            {label && <Text style={styles.label}>{label}</Text>}
            <TextInput
                style={[
                    styles.input,
                    error ? styles.inputError : null,
                    style
                ]}
                placeholderTextColor={colors.neutral.textSecondary}
                {...props}
            />
            {error && <Text style={styles.errorText}>{error}</Text>}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: spacing.md,
    },
    label: {
        marginBottom: spacing.xs,
        fontSize: typography.size.body,
        color: colors.neutral.textPrimary,
        fontWeight: typography.weight.semibold,
    },
    input: {
        borderWidth: 1,
        borderColor: colors.neutral.border,
        borderRadius: borderRadius.md,
        padding: spacing.md,
        fontSize: typography.size.body,
        backgroundColor: colors.neutral.surface,
        color: colors.neutral.textPrimary,
    },
    inputError: {
        borderColor: colors.status.error,
    },
    errorText: {
        marginTop: spacing.xs,
        color: colors.status.error,
        fontSize: typography.size.caption,
    },
});
