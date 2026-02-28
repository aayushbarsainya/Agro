import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, TouchableOpacityProps, StyleProp, TextStyle } from 'react-native';
import { colors, typography, spacing, borderRadius } from '../../theme';

interface PrimaryButtonProps extends TouchableOpacityProps {
    title: string;
    loading?: boolean;
    variant?: 'solid' | 'outline';
    textStyle?: StyleProp<TextStyle>;
}

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
    title,
    loading = false,
    variant = 'solid',
    style,
    textStyle,
    disabled,
    ...props
}) => {
    const isSolid = variant === 'solid';

    return (
        <TouchableOpacity
            style={[
                styles.button,
                isSolid ? styles.solid : styles.outline,
                disabled && styles.disabled,
                style
            ]}
            disabled={disabled || loading}
            activeOpacity={0.8}
            {...props}
        >
            {loading ? (
                <ActivityIndicator color={isSolid ? '#fff' : colors.primary.main} />
            ) : (
                <Text style={[styles.text, isSolid ? styles.textSolid : styles.textOutline, textStyle]}>
                    {title}
                </Text>
            )}
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    button: {
        height: 48,
        borderRadius: borderRadius.lg,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
    },
    solid: {
        backgroundColor: colors.primary.main,
    },
    outline: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: colors.primary.main,
    },
    disabled: {
        opacity: 0.6,
    },
    text: {
        fontSize: typography.size.button,
        fontWeight: typography.weight.semibold,
        fontFamily: typography.fontFamily.primary,
    },
    textSolid: {
        color: '#fff',
    },
    textOutline: {
        color: colors.primary.main,
    },
});
