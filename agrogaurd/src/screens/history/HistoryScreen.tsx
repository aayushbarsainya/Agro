
import React, { useState, useEffect, useCallback } from 'react';
import {
    View, Text, StyleSheet, FlatList, TouchableOpacity,
    RefreshControl, ActivityIndicator, Share, Alert
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors, spacing, typography, borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../../components/common';
import { BACKEND_URL } from '../../services/api/ApiClient';

export default function CommunityScreen() {
    const { t } = useTranslation();
    const navigation = useNavigation<any>();

    const [posts, setPosts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [uid, setUid] = useState<number>(0);

    useFocusEffect(
        useCallback(() => {
            loadUidAndPosts();
        }, [])
    );

    const loadUidAndPosts = async () => {
        const uidStr = await AsyncStorage.getItem('uid');
        const parsedUid = uidStr ? parseInt(uidStr) : 0;
        setUid(parsedUid);
        await fetchPosts(parsedUid);
    };

    const fetchPosts = async (currentUid: number) => {
        try {
            const resp = await fetch(`${BACKEND_URL}/api/community/posts?uid=${currentUid}`);
            if (resp.ok) {
                const data = await resp.json();
                setPosts(data);
            }
        } catch (e) {
            console.log('Error fetching posts:', e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleLike = async (postId: number) => {
        // Optimistic update
        setPosts(prev => prev.map(p => {
            if (p.id !== postId) return p;
            const newLiked = !p.liked_by_me;
            return { ...p, liked_by_me: newLiked, likes_count: p.likes_count + (newLiked ? 1 : -1) };
        }));
        try {
            await fetch(`${BACKEND_URL}/api/community/posts/${postId}/like?uid=${uid}`, { method: 'POST' });
        } catch (e) {
            console.log('Like error:', e);
        }
    };

    const handleShare = async (post: any) => {
        try {
            await Share.share({
                message: `${post.author_name} on AgroGuard:\n\n"${post.content}"`,
                title: 'AgroGuard Community Post',
            });
        } catch (e) {
            console.log('Share error:', e);
        }
    };

    const formatTime = (iso: string) => {
        const diff = (Date.now() - new Date(iso).getTime()) / 1000;
        if (diff < 60) return `${Math.round(diff)}s ago`;
        if (diff < 3600) return `${Math.round(diff / 60)}m ago`;
        if (diff < 86400) return `${Math.round(diff / 3600)}h ago`;
        return `${Math.round(diff / 86400)}d ago`;
    };

    const getInitials = (name: string) =>
        name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

    const renderPost = ({ item }: { item: any }) => (
        <Card style={styles.postCard}>
            <View style={styles.postHeader}>
                <View style={styles.avatarCircle}>
                    <Text style={styles.avatarText}>{getInitials(item.author_name)}</Text>
                </View>
                <View style={styles.headerText}>
                    <Text style={styles.author}>{item.author_name}</Text>
                    <Text style={styles.time}>{formatTime(item.created_at)}</Text>
                </View>
            </View>

            <Text style={styles.content}>{item.content}</Text>

            <View style={styles.actions}>
                <TouchableOpacity style={styles.actionButton} onPress={() => handleLike(item.id)}>
                    <Ionicons
                        name={item.liked_by_me ? 'heart' : 'heart-outline'}
                        size={20}
                        color={item.liked_by_me ? '#E53935' : colors.neutral.textSecondary}
                    />
                    <Text style={[styles.actionText, item.liked_by_me && { color: '#E53935' }]}>
                        {item.likes_count}
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => navigation.navigate('PostDetail', { post: item, uid })}
                >
                    <Ionicons name="chatbubble-outline" size={20} color={colors.neutral.textSecondary} />
                    <Text style={styles.actionText}>{item.comments_count}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.actionButton} onPress={() => handleShare(item)}>
                    <Ionicons name="share-social-outline" size={20} color={colors.neutral.textSecondary} />
                    <Text style={styles.actionText}>{t('share', 'Share')}</Text>
                </TouchableOpacity>
            </View>
        </Card>
    );

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#1B5E20', '#2E7D32']} style={styles.header}>
                <Ionicons name="people" size={28} color="#fff" style={{ marginRight: spacing.sm }} />
                <Text style={styles.headerTitle}>{t('community_hub', 'Community')}</Text>
            </LinearGradient>

            {loading ? (
                <View style={styles.centered}>
                    <ActivityIndicator size="large" color={colors.primary.main} />
                </View>
            ) : (
                <FlatList
                    data={posts}
                    keyExtractor={(item) => item.id.toString()}
                    renderItem={renderPost}
                    contentContainerStyle={styles.list}
                    showsVerticalScrollIndicator={false}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => {
                        setRefreshing(true);
                        loadUidAndPosts();
                    }} />}
                    ListEmptyComponent={
                        <View style={styles.centered}>
                            <Ionicons name="leaf-outline" size={48} color={colors.neutral.textSecondary} />
                            <Text style={styles.emptyText}>No posts yet. Be the first!</Text>
                        </View>
                    }
                />
            )}

            <TouchableOpacity
                style={styles.fab}
                onPress={() => navigation.navigate('CreatePost', { uid })}
            >
                <Ionicons name="add" size={30} color="#fff" />
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.neutral.background },
    header: {
        paddingHorizontal: spacing.md,
        paddingTop: 60,
        paddingBottom: spacing.md,
        flexDirection: 'row',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: typography.size.h1,
        fontWeight: typography.weight.bold,
        color: '#fff',
    },
    list: { padding: spacing.md, paddingBottom: 100 },
    postCard: { marginBottom: spacing.md, padding: spacing.md },
    postHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
    avatarCircle: {
        width: 42, height: 42, borderRadius: 21,
        backgroundColor: colors.primary.main,
        justifyContent: 'center', alignItems: 'center',
    },
    avatarText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
    headerText: { flex: 1, marginLeft: spacing.sm },
    author: {
        fontSize: typography.size.body,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
    },
    time: { fontSize: typography.size.caption, color: colors.neutral.textSecondary },
    content: {
        fontSize: typography.size.body,
        color: colors.neutral.textPrimary,
        marginBottom: spacing.md,
        lineHeight: 22,
    },
    actions: {
        flexDirection: 'row',
        borderTopWidth: 1,
        borderTopColor: colors.neutral.border,
        paddingTop: spacing.sm,
        marginTop: spacing.xs,
    },
    actionButton: { flexDirection: 'row', alignItems: 'center', marginRight: spacing.xl },
    actionText: { marginLeft: 4, fontSize: typography.size.small, color: colors.neutral.textSecondary },
    fab: {
        position: 'absolute', bottom: 20, right: 20,
        width: 56, height: 56, borderRadius: 28,
        backgroundColor: colors.primary.main,
        justifyContent: 'center', alignItems: 'center',
        elevation: 5,
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25, shadowRadius: 3.84,
    },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 80 },
    emptyText: { marginTop: spacing.md, color: colors.neutral.textSecondary, fontSize: typography.size.body },
});
