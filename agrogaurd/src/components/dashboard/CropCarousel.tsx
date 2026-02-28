import React from 'react';
import { View, Text, ScrollView, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing, borderRadius } from '../../theme';

export interface Crop {
    id: string;
    name: string;
    image: any;
}

interface CropCarouselProps {
    userCrops?: string[];
    onAddCrop?: () => void;
    onRemoveCrop?: (cropName: string) => void;
}

const CROP_IMAGES: Record<string, string> = {
    'Rice': 'https://cdn-icons-png.flaticon.com/512/2933/2933861.png',
    'Wheat': 'https://cdn-icons-png.flaticon.com/512/575/575435.png',
    'Sugarcane': 'https://cdn-icons-png.flaticon.com/512/6844/6844530.png',
};

const DEFAULT_CROPS: Crop[] = [
    { id: '1', name: 'Apple', image: CROP_IMAGES['Apple'] },
    { id: '2', name: 'Millet', image: CROP_IMAGES['Millet'] },
    { id: '3', name: 'Olive', image: CROP_IMAGES['Olive'] },
    { id: '4', name: 'Onion', image: CROP_IMAGES['Onion'] },
];

export const CropCarousel: React.FC<CropCarouselProps> = ({ userCrops, onAddCrop }) => {
    const { t } = useTranslation();

    const activeCropName = userCrops && userCrops.length > 0 ? userCrops[0] : null;

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>{t('active_crop', 'Active Crop')}</Text>
                {activeCropName && (
                    <TouchableOpacity onPress={onAddCrop}>
                        <Text style={styles.switchText}>{t('switch_crop', 'Change')}</Text>
                    </TouchableOpacity>
                )}
            </View>
            <View style={styles.scrollContent}>
                {activeCropName ? (
                    <View style={styles.itemContainer}>
                        <View style={styles.imageContainer}>
                            <Image
                                source={{ uri: CROP_IMAGES[activeCropName] || 'https://cdn-icons-png.flaticon.com/512/6068/6068038.png' }}
                                style={styles.image}
                                resizeMode="contain"
                            />
                        </View>
                        <Text style={styles.label}>{t(activeCropName.toLowerCase())}</Text>
                    </View>
                ) : (
                    <TouchableOpacity style={styles.itemContainer} onPress={onAddCrop}>
                        <View style={[styles.imageContainer, styles.addContainer]}>
                            <Text style={styles.addIcon}>+</Text>
                        </View>
                        <Text style={styles.label}>{t('add')}</Text>
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: spacing.lg,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.md,
        marginBottom: spacing.sm,
    },
    title: {
        fontSize: typography.size.h3,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
    },
    switchText: {
        color: colors.primary.main,
        fontWeight: typography.weight.bold,
        fontSize: typography.size.body,
    },
    scrollContent: {
        paddingHorizontal: spacing.md,
        flexDirection: 'row',
    },
    itemContainer: {
        alignItems: 'center',
        marginRight: spacing.lg,
    },
    imageContainer: {
        width: 60,
        height: 60,
        borderRadius: 30,
        borderWidth: 1,
        borderColor: colors.primary.light,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.neutral.surface,
        marginBottom: spacing.xs,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3.84,
        elevation: 3,
    },
    addContainer: {
        backgroundColor: colors.primary.main,
        borderColor: colors.primary.main,
    },
    image: {
        width: 40,
        height: 40,
    },
    addIcon: {
        fontSize: 30,
        color: '#fff',
        fontWeight: 'bold',
        marginTop: -2,
    },
    label: {
        fontSize: typography.size.caption,
        color: colors.neutral.textPrimary,
        fontWeight: typography.weight.medium,
    },
});
