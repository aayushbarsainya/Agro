
import React, { useState } from 'react';
import {
    View, Text, StyleSheet, TextInput, TouchableOpacity,
    ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors, spacing, typography, borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';
import { BACKEND_URL } from '../../services/api/ApiClient';

export default function CreatePostScreen() {
    const navigation = useNavigation<any>();
    const route = useRoute<any>();

    const [content, setContent] = useState('');
    const [isPosting, setIsPosting] = useState(false);

    const handlePost = async () => {
        if (!content.trim()) {
            Alert.alert('Empty Post', 'Please write something before posting.');
            return;
        }
        setIsPosting(true);
        try {
            const uidStr = await AsyncStorage.getItem('uid');
            const settingsStr = await AsyncStorage.getItem('user_settings');
            const uid = uidStr ? parseInt(uidStr) : 0;
            const parsed = settingsStr ? JSON.parse(settingsStr) : {};
            const authorName = parsed.name || 'Farmer';

            const resp = await fetch(`${BACKEND_URL}/api/community/posts`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ uid, author_name: authorName, content: content.trim() })
            });

            if (resp.ok) {
                navigation.goBack();
            } else {
                throw new Error('Failed to post');
            }
        } catch (e) {
            Alert.alert('Error', 'Could not create post. Please try again.');
        } finally {
            setIsPosting(false);
        }
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeBtn}>
                    <Ionicons name="close" size={26} color={colors.neutral.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>New Post</Text>
                <TouchableOpacity
                    style={[styles.postBtn, !content.trim() && styles.postBtnDisabled]}
                    onPress={handlePost}
                    disabled={isPosting || !content.trim()}
                >
                    {isPosting ? (
                        <ActivityIndicator size="small" color="#fff" />
                    ) : (
                        <Text style={styles.postBtnText}>Post</Text>
                    )}
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.body}>
                <Text style={styles.label}>Share with the AgroGuard community</Text>
                <TextInput
                    style={styles.input}
                    placeholder="What's happening in your farm? Share a tip, ask about a disease..."
                    placeholderTextColor={colors.neutral.textSecondary}
                    multiline
                    autoFocus
                    value={content}
                    onChangeText={setContent}
                    maxLength={500}
                />
                <Text style={styles.charCount}>{content.length}/500</Text>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.md,
        paddingTop: 60,
        paddingBottom: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.neutral.border,
    },
    closeBtn: { padding: 4 },
    headerTitle: {
        fontSize: typography.size.h3,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
    },
    postBtn: {
        backgroundColor: colors.primary.main,
        paddingHorizontal: spacing.md,
        paddingVertical: 7,
        borderRadius: borderRadius.full,
    },
    postBtnDisabled: { backgroundColor: colors.neutral.border },
    postBtnText: { color: '#fff', fontWeight: typography.weight.bold, fontSize: typography.size.body },
    body: { padding: spacing.lg },
    label: {
        fontSize: typography.size.caption,
        color: colors.neutral.textSecondary,
        marginBottom: spacing.md,
    },
    input: {
        fontSize: typography.size.h3,
        color: colors.neutral.textPrimary,
        lineHeight: 28,
        minHeight: 160,
        textAlignVertical: 'top',
    },
    charCount: {
        textAlign: 'right',
        color: colors.neutral.textSecondary,
        fontSize: typography.size.caption,
        marginTop: spacing.sm,
    },
});
