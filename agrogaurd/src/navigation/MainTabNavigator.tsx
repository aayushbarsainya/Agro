import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from './types';
import DashboardScreen from '../screens/dashboard/DashboardScreen';
import HistoryScreen from '../screens/history/HistoryScreen';
import SettingsScreen from '../screens/settings/SettingsScreen';
import InsightsScreen from '../screens/analysis/InsightsScreen';
import AssistantScreen from '../screens/analysis/AnalysisScreen';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { Platform } from 'react-native';
import { useTranslation } from 'react-i18next';

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function MainTabNavigator() {
    const { t } = useTranslation();

    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarActiveTintColor: colors.primary.main,
                tabBarInactiveTintColor: colors.neutral.textSecondary,
                tabBarStyle: {
                    borderTopWidth: 0,
                    elevation: 10,
                    shadowColor: '#000',
                    shadowOpacity: 0.1,
                    shadowRadius: 10,
                    height: Platform.OS === 'ios' ? 85 : 62,
                    paddingBottom: Platform.OS === 'ios' ? 20 : 8,
                    paddingTop: 8,
                    backgroundColor: colors.neutral.surface,
                },
                tabBarLabelStyle: {
                    fontSize: 9,
                    fontWeight: '600',
                },
                tabBarIcon: ({ focused, color, size }) => {
                    let iconName: keyof typeof Ionicons.glyphMap;

                    if (route.name === 'Dashboard') {
                        iconName = focused ? 'leaf' : 'leaf-outline';
                    } else if (route.name === 'History') {
                        iconName = focused ? 'people' : 'people-outline';
                    } else if (route.name === 'Analysis') {
                        iconName = focused ? 'analytics' : 'analytics-outline';
                    } else if (route.name === 'Assistant') {
                        iconName = focused ? 'sparkles' : 'sparkles-outline';
                    } else if (route.name === 'Settings') {
                        iconName = focused ? 'person' : 'person-outline';
                    } else {
                        iconName = 'alert-circle';
                    }

                    return <Ionicons name={iconName} size={size} color={color} />;
                },
            })}
        >
            <Tab.Screen
                name="Dashboard"
                component={DashboardScreen}
                options={{ tabBarLabel: t('my_crops') }}
            />
            <Tab.Screen
                name="History"
                component={HistoryScreen}
                options={{ tabBarLabel: t('community') }}
            />
            <Tab.Screen
                name="Analysis"
                component={InsightsScreen}
                options={{ tabBarLabel: t('analysis') }}
            />
            <Tab.Screen
                name="Assistant"
                component={AssistantScreen}
                options={{ tabBarLabel: 'AI Assistant' }}
            />
            <Tab.Screen
                name="Settings"
                component={SettingsScreen}
                options={{ tabBarLabel: t('profile') }}
            />
        </Tab.Navigator>
    );
}
