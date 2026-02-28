
import React, { useState, useEffect, useRef } from 'react';
import {
    View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity,
    KeyboardAvoidingView, Platform, ActivityIndicator, Share
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { colors, spacing, typography, borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';
import { BACKEND_URL } from '../../services/api/ApiClient';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function PostDetailScreen() {
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const { post: initialPost, uid } = route.params;

    const [post, setPost] = useState(initialPost);
    const [comments, setComments] = useState<any[]>([]);
    const [commentText, setCommentText] = useState('');
    const [sending, setSending] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchComments();
    }, []);

    const fetchComments = async () => {
        try {
            const resp = await fetch(`${BACKEND_URL}/api/community/posts/${post.id}/comments`);
            if (resp.ok) setComments(await resp.json());
        } finally {
            setLoading(false);
        }
    };

    const handleLike = async () => {
        const newLiked = !post.liked_by_me;
        setPost((p: any) => ({
            ...p,
            liked_by_me: newLiked,
            likes_count: p.likes_count + (newLiked ? 1 : -1)
        }));
        await fetch(`${BACKEND_URL}/api/community/posts/${post.id}/like?uid=${uid}`, { method: 'POST' });
    };

    const handleSendComment = async () => {
        if (!commentText.trim()) return;
        setSending(true);
        try {
            const settingsStr = await AsyncStorage.getItem('user_settings');
            const parsed = settingsStr ? JSON.parse(settingsStr) : {};
            const authorName = parsed.name || 'Farmer';

            const resp = await fetch(`${BACKEND_URL}/api/community/posts/${post.id}/comments`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ uid, author_name: authorName, content: commentText.trim() })
            });

            if (resp.ok) {
                setCommentText('');
                await fetchComments();
                setPost((p: any) => ({ ...p, comments_count: p.comments_count + 1 }));
            }
        } finally {
            setSending(false);
        }
    };

    const handleShare = async () => {
        await Share.share({
            message: `${post.author_name} on AgroGuard:\n\n"${post.content}"`,
            title: 'AgroGuard Community Post',
        });
    };

    const formatTime = (iso: string) => {
        const diff = (Date.now() - new Date(iso).getTime()) / 1000;
        if (diff < 60) return `${Math.round(diff)}s ago`;
        if (diff < 3600) return `${Math.round(diff / 60)}m ago`;
        if (diff < 86400) return `${Math.round(diff / 3600)}h ago`;
        return `${Math.round(diff / 86400)}d ago`;
    };

    const getInitials = (name: string) =>
        name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);

    const PostHeader = () => (
        <View>
            {/* Original Post */}
            <View style={styles.postCard}>
                <View style={styles.postHeader}>
                    <View style={styles.avatarCircle}>
                        <Text style={styles.avatarText}>{getInitials(post.author_name)}</Text>
                    </View>
                    <View style={styles.headerText}>
                        <Text style={styles.author}>{post.author_name}</Text>
                        <Text style={styles.time}>{formatTime(post.created_at)}</Text>
                    </View>
                </View>
                <Text style={styles.content}>{post.content}</Text>
                <View style={styles.actions}>
                    <TouchableOpacity style={styles.actionBtn} onPress={handleLike}>
                        <Ionicons
                            name={post.liked_by_me ? 'heart' : 'heart-outline'}
                            size={22}
                            color={post.liked_by_me ? '#E53935' : colors.neutral.textSecondary}
                        />
                        <Text style={[styles.actionText, post.liked_by_me && { color: '#E53935' }]}>
                            {post.likes_count} {post.likes_count === 1 ? 'Like' : 'Likes'}
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
                        <Ionicons name="share-social-outline" size={22} color={colors.neutral.textSecondary} />
                        <Text style={styles.actionText}>Share</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Comments Header */}
            <View style={styles.commentsHeader}>
                <Text style={styles.commentsTitle}>
                    {post.comments_count} {post.comments_count === 1 ? 'Comment' : 'Comments'}
                </Text>
            </View>
        </View>
    );

    return (
        <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={24} color={colors.neutral.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Post</Text>
                <View style={{ width: 24 }} />
            </View>

            {loading ? (
                <ActivityIndicator style={{ flex: 1 }} color={colors.primary.main} />
            ) : (
                <FlatList
                    data={comments}
                    keyExtractor={(item) => item.id.toString()}
                    ListHeaderComponent={<PostHeader />}
                    renderItem={({ item }) => (
                        <View style={styles.commentItem}>
                            <View style={[styles.avatarCircle, styles.smallAvatar]}>
                                <Text style={[styles.avatarText, { fontSize: 12 }]}>{getInitials(item.author_name)}</Text>
                            </View>
                            <View style={styles.commentBubble}>
                                <Text style={styles.commentAuthor}>{item.author_name}</Text>
                                <Text style={styles.commentContent}>{item.content}</Text>
                                <Text style={styles.commentTime}>{formatTime(item.created_at)}</Text>
                            </View>
                        </View>
                    )}
                    ListEmptyComponent={
                        <View style={styles.emptyComments}>
                            <Text style={styles.emptyText}>No comments yet. Add one!</Text>
                        </View>
                    }
                    contentContainerStyle={{ paddingBottom: 90 }}
                />
            )}

            {/* Comment Input */}
            <View style={styles.inputRow}>
                <TextInput
                    style={styles.commentInput}
                    placeholder="Write a comment..."
                    placeholderTextColor={colors.neutral.textSecondary}
                    value={commentText}
                    onChangeText={setCommentText}
                    multiline
                />
                <TouchableOpacity
                    style={[styles.sendBtn, !commentText.trim() && styles.sendBtnDisabled]}
                    onPress={handleSendComment}
                    disabled={sending || !commentText.trim()}
                >
                    {sending ? (
                        <ActivityIndicator size="small" color="#fff" />
                    ) : (
                        <Ionicons name="send" size={20} color="#fff" />
                    )}
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.neutral.background },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.md,
        paddingTop: 56,
        paddingBottom: spacing.md,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: colors.neutral.border,
    },
    headerTitle: {
        fontSize: typography.size.h3,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
    },
    postCard: {
        backgroundColor: '#fff',
        padding: spacing.md,
        marginBottom: spacing.xs,
    },
    postHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
    avatarCircle: {
        width: 42, height: 42, borderRadius: 21,
        backgroundColor: colors.primary.main,
        justifyContent: 'center', alignItems: 'center',
    },
    smallAvatar: { width: 32, height: 32, borderRadius: 16 },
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
        lineHeight: 24,
        marginBottom: spacing.md,
    },
    actions: {
        flexDirection: 'row',
        borderTopWidth: 1,
        borderTopColor: colors.neutral.border,
        paddingTop: spacing.sm,
        gap: spacing.lg,
    },
    actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    actionText: { color: colors.neutral.textSecondary, fontSize: typography.size.small },
    commentsHeader: {
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        backgroundColor: colors.neutral.background,
    },
    commentsTitle: {
        fontSize: typography.size.body,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
    },
    commentItem: {
        flexDirection: 'row',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        alignItems: 'flex-start',
        gap: spacing.sm,
    },
    commentBubble: {
        flex: 1,
        backgroundColor: '#fff',
        borderRadius: borderRadius.md,
        padding: spacing.sm,
        elevation: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
    },
    commentAuthor: {
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
        fontSize: typography.size.small,
        marginBottom: 2,
    },
    commentContent: { color: colors.neutral.textPrimary, fontSize: typography.size.body, lineHeight: 20 },
    commentTime: { color: colors.neutral.textSecondary, fontSize: typography.size.caption, marginTop: 4 },
    emptyComments: { padding: spacing.xl, alignItems: 'center' },
    emptyText: { color: colors.neutral.textSecondary },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        padding: spacing.sm,
        paddingHorizontal: spacing.md,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: colors.neutral.border,
        gap: spacing.sm,
    },
    commentInput: {
        flex: 1,
        backgroundColor: colors.neutral.background,
        borderRadius: 20,
        paddingHorizontal: spacing.md,
        paddingVertical: 10,
        fontSize: typography.size.body,
        color: colors.neutral.textPrimary,
        maxHeight: 100,
    },
    sendBtn: {
        width: 42, height: 42, borderRadius: 21,
        backgroundColor: colors.primary.main,
        justifyContent: 'center', alignItems: 'center',
    },
    sendBtnDisabled: { backgroundColor: colors.neutral.border },
});
