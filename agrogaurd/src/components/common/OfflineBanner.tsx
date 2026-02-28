import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useNetInfo } from '@react-native-community/netinfo';
import { colors, typography, spacing } from '../../theme';

export const OfflineBanner: React.FC = () => {
    const netInfo = useNetInfo();

    if (netInfo.isConnected !== false) {
        return null;
    }

    return (
        <View style={styles.container}>
            <Text style={styles.text}>Offline Mode Active</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: colors.status.warning,
        paddingVertical: spacing.xs,
        paddingHorizontal: spacing.md,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 999,
    },
    text: {
        color: '#fff', // Warning background usually needs white or dark text. White on Orange (#FB8C00) is okay-ish contrast, but dark might be better. Stick to white per guidelines or adjust.
        fontSize: typography.size.caption,
        fontWeight: typography.weight.bold,
    },
});
