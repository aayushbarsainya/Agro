
import React from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, ScrollView, Image } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, spacing, typography, borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';

interface CropSelectionModalProps {
    visible: boolean;
    onClose: () => void;
    onSelectCrop: (cropName: string) => void;
    existingCrops: string[];
}

const AVAILABLE_CROPS = [
    { name: 'Rice', icon: 'https://cdn-icons-png.flaticon.com/512/2933/2933861.png' },
    { name: 'Wheat', icon: 'https://cdn-icons-png.flaticon.com/512/575/575435.png' },
    { name: 'Sugarcane', icon: 'https://cdn-icons-png.flaticon.com/512/6844/6844530.png' },
];

export const CropSelectionModal: React.FC<CropSelectionModalProps> = ({ visible, onClose, onSelectCrop, existingCrops }) => {
    const { t } = useTranslation();
    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <View style={styles.header}>
                        <Text style={styles.title}>{t('add_crop')}</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close" size={24} color={colors.neutral.textPrimary} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView contentContainerStyle={styles.grid}>
                        {AVAILABLE_CROPS.map((crop) => {
                            const isSelected = existingCrops.includes(crop.name);
                            return (
                                <TouchableOpacity
                                    key={crop.name}
                                    style={[styles.cropItem, isSelected && styles.disabledItem]}
                                    onPress={() => {
                                        if (!isSelected) {
                                            onSelectCrop(crop.name);
                                            onClose();
                                        }
                                    }}
                                    disabled={isSelected}
                                >
                                    <Image source={{ uri: crop.icon }} style={styles.cropIcon} />
                                    <Text style={styles.cropName}>{t(crop.name.toLowerCase())}</Text>
                                    {isSelected && (
                                        <View style={styles.checkmark}>
                                            <Ionicons name="checkmark-circle" size={20} color={colors.primary.main} />
                                        </View>
                                    )}
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: colors.neutral.surface,
        borderTopLeftRadius: borderRadius.lg,
        borderTopRightRadius: borderRadius.lg,
        padding: spacing.lg,
        height: '60%',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    title: {
        fontSize: typography.size.h3,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    cropItem: {
        width: '30%',
        alignItems: 'center',
        marginBottom: spacing.lg,
        padding: spacing.sm,
        borderWidth: 1,
        borderColor: colors.neutral.border,
        borderRadius: borderRadius.md,
    },
    disabledItem: {
        opacity: 0.5,
        backgroundColor: colors.neutral.background,
    },
    cropIcon: {
        width: 40,
        height: 40,
        marginBottom: spacing.xs,
    },
    cropName: {
        fontSize: typography.size.caption,
        color: colors.neutral.textPrimary,
        fontWeight: typography.weight.medium,
    },
    checkmark: {
        position: 'absolute',
        top: 4,
        right: 4,
    },
});
