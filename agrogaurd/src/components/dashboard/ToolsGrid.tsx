import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';

interface Tool {
    id: string;
    name: string;
    icon: keyof typeof Ionicons.glyphMap;
    badge?: string;
    onPress?: () => void;
}

interface ToolsGridProps {
    onCultivationTipsPress?: () => void;
    onCommunityPress?: () => void;
    onMarketplacePress?: () => void;
    onPestsDiseasesPress?: () => void;
}

const getTools = (t: any, props: ToolsGridProps): Tool[] => [
    { id: '1', name: t('marketplace', 'Marketplace'), icon: 'storefront-outline', onPress: props.onMarketplacePress },
    { id: '2', name: t('pests_diseases'), icon: 'bug-outline', onPress: props.onPestsDiseasesPress },
    { id: '3', name: t('cultivation_tips'), icon: 'leaf-outline', onPress: props.onCultivationTipsPress },
    { id: '4', name: t('community'), icon: 'people-outline', onPress: props.onCommunityPress },
];

export const ToolsGrid: React.FC<ToolsGridProps> = (props) => {
    const { t } = useTranslation();
    const TOOLS = getTools(t, props);

    return (
        <View style={styles.container}>
            <Text style={styles.sectionTitle}>{t('tools')}</Text>
            <View style={styles.grid}>
                {TOOLS.map((tool) => (
                    <TouchableOpacity
                        key={tool.id}
                        style={styles.card}
                        activeOpacity={0.7}
                        onPress={tool.onPress}
                    >
                        <View style={styles.iconContainer}>
                            <Ionicons name={tool.icon} size={24} color={colors.primary.main} />
                        </View>
                        <Text style={styles.toolName}>{tool.name}</Text>
                        {tool.badge && (
                            <View style={styles.badge}>
                                <Text style={styles.badgeText}>{tool.badge}</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                ))}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginTop: spacing.xl,
        paddingHorizontal: spacing.md,
    },
    sectionTitle: {
        fontSize: typography.size.h2,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
        marginBottom: spacing.md,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    card: {
        width: '48%',
        backgroundColor: colors.neutral.surface,
        borderRadius: borderRadius.xl,
        padding: spacing.lg,
        marginBottom: spacing.md,
        alignItems: 'center',
        elevation: 4,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.02)',
    },
    iconContainer: {
        backgroundColor: '#F0F4F8',
        padding: 14,
        borderRadius: 40,
        marginBottom: spacing.md,
    },
    toolName: {
        fontSize: typography.size.body,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
        textAlign: 'center',
    },
    badge: {
        position: 'absolute',
        top: 8,
        right: 8,
        backgroundColor: colors.secondary.light,
        paddingHorizontal: 6,
        paddingVertical: 3,
        borderRadius: 8,
    },
    badgeText: {
        fontSize: 10,
        color: colors.secondary.main,
        fontWeight: typography.weight.bold,
    },
});
