
import React, { useState, useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './types';
import OnboardingScreen from '../screens/onboarding/OnboardingScreen';
import SplashScreen from '../screens/onboarding/SplashScreen';
import IntroSlidesScreen from '../screens/onboarding/IntroSlidesScreen';
import LanguageSelectionScreen from '../screens/onboarding/LanguageSelectionScreen';
import MainTabNavigator from './MainTabNavigator';
import CameraScreen from '../screens/camera/CameraScreen';
import ResultScreen from '../screens/result/ResultScreen';
import CreatePostScreen from '../screens/history/CreatePostScreen';
import PostDetailScreen from '../screens/history/PostDetailScreen';
import MarketplaceScreen from '../screens/marketplace/MarketplaceScreen';
import PestsDiseasesScreen from '../screens/pests/PestsDiseasesScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
    const [isLoading, setIsLoading] = useState(true);
    const [hasOnboarded, setHasOnboarded] = useState(false);

    useEffect(() => {
        checkOnboarding();
    }, []);

    const checkOnboarding = async () => {
        try {
            const value = await AsyncStorage.getItem('has_onboarded');
            if (value === 'true') {
                setHasOnboarded(true);
            }
        } catch (error) {
            console.error('Error checking onboarding status:', error);
        } finally {
            setIsLoading(false);
        }
    };

    if (isLoading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color="#2E7D32" />
            </View>
        );
    }


    return (
        <NavigationContainer>
            <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName="Splash">
                <Stack.Screen
                    name="Splash"
                    component={SplashScreen}
                    initialParams={{ nextScreen: hasOnboarded ? 'Main' : 'LanguageSelection' }}
                />
                <Stack.Screen name="LanguageSelection" component={LanguageSelectionScreen} />
                <Stack.Screen name="Intro" component={IntroSlidesScreen} />
                <Stack.Screen name="UserSetup" component={OnboardingScreen} />
                <Stack.Screen name="Main" component={MainTabNavigator} />
                <Stack.Screen name="Camera" component={CameraScreen} />
                <Stack.Screen name="Result" component={ResultScreen} />
                <Stack.Screen name="CreatePost" component={CreatePostScreen} options={{ presentation: 'modal' }} />
                <Stack.Screen name="PostDetail" component={PostDetailScreen} />
                <Stack.Screen name="Marketplace" component={MarketplaceScreen} />
                <Stack.Screen name="PestsDiseases" component={PestsDiseasesScreen} />
            </Stack.Navigator>
        </NavigationContainer>
    );
}
