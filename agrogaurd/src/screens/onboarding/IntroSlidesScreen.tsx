
import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, Dimensions, TouchableOpacity, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { colors, spacing, typography, borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';
import { PrimaryButton } from '../../components/common';

const { width, height } = Dimensions.get('window');

const getSlides = (t: any) => [
    {
        id: '1',
        title: t('slide1_title'),
        description: t('slide1_desc'),
        icon: 'analytics-outline' as const,
        color: '#E8F5E9',
        iconColor: '#2E7D32'
    },
    {
        id: '2',
        title: t('slide2_title'),
        description: t('slide2_desc'),
        icon: 'scan-circle-outline' as const,
        color: '#E3F2FD',
        iconColor: '#1565C0'
    },
    {
        id: '3',
        title: t('slide3_title'),
        description: t('slide3_desc'),
        icon: 'bug-outline' as const,
        color: '#FFF3E0',
        iconColor: '#EF6C00'
    },
    {
        id: '4',
        title: t('slide4_title'),
        description: t('slide4_desc'),
        icon: 'people-circle-outline' as const,
        color: '#F3E5F5',
        iconColor: '#8E24AA'
    },
    {
        id: '5',
        title: t('slide5_title'),
        description: t('slide5_desc'),
        icon: 'warning-outline' as const,
        color: '#FFEBEE',
        iconColor: '#C62828'
    },
];

export default function IntroSlidesScreen() {
    const { t } = useTranslation();
    const SLIDES = getSlides(t);
    const navigation = useNavigation<any>();
    const [currentIndex, setCurrentIndex] = useState(0);
    const slidesRef = useRef<FlatList>(null);

    const handleScroll = (event: any) => {
        const index = Math.round(event.nativeEvent.contentOffset.x / width);
        setCurrentIndex(index);
    };

    const handleNext = () => {
        if (currentIndex < SLIDES.length - 1) {
            slidesRef.current?.scrollToIndex({ index: currentIndex + 1 });
        } else {
            navigation.replace('UserSetup');
        }
    };

    const skip = () => {
        navigation.replace('UserSetup');
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={skip}>
                    <Text style={styles.skipText}>{t('skip')}</Text>
                </TouchableOpacity>
            </View>

            <FlatList
                ref={slidesRef}
                data={SLIDES}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onScroll={handleScroll}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <View style={styles.slide}>
                        <View style={[styles.imageContainer, { backgroundColor: item.color }]}>
                            <Ionicons name={item.icon} size={120} color={item.iconColor} />
                        </View>
                        <Text style={styles.title}>{item.title}</Text>
                        <Text style={styles.description}>{item.description}</Text>
                    </View>
                )}
            />

            <View style={styles.footer}>
                <View style={styles.indicatorContainer}>
                    {SLIDES.map((_, index) => (
                        <View
                            key={index}
                            style={[
                                styles.indicator,
                                currentIndex === index && styles.activeIndicator,
                            ]}
                        />
                    ))}
                </View>

                <PrimaryButton
                    title={currentIndex === SLIDES.length - 1 ? t('get_started') : t('next')}
                    onPress={handleNext}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.neutral.background,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        padding: spacing.lg,
        paddingTop: 60,
    },
    skipText: {
        fontSize: typography.size.body,
        color: colors.neutral.textSecondary,
        fontWeight: typography.weight.semibold,
    },
    slide: {
        width,
        alignItems: 'center',
        paddingHorizontal: spacing.xl,
        paddingTop: spacing.xl,
    },
    imageContainer: {
        width: width * 0.8,
        height: width * 0.8,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: width * 0.4,
        marginBottom: spacing.xxl,
    },
    title: {
        fontSize: typography.size.h1,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
        textAlign: 'center',
        marginBottom: spacing.md,
    },
    description: {
        fontSize: typography.size.body,
        color: colors.neutral.textSecondary,
        textAlign: 'center',
        lineHeight: 24,
    },
    footer: {
        padding: spacing.xl,
        paddingBottom: 40,
    },
    indicatorContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginBottom: spacing.xl,
        gap: 8,
    },
    indicator: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: colors.neutral.border,
    },
    activeIndicator: {
        width: 24,
        backgroundColor: colors.primary.main,
    },
});
