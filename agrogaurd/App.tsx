import React from 'react';
import './src/i18n';
import { StatusBar } from 'expo-status-bar';
import RootNavigator from './src/navigation/RootNavigator';
import { OfflineBanner } from './src/components/common';

export default function App() {
  return (
    <>
      <StatusBar style="auto" />
      <OfflineBanner />
      <RootNavigator />
    </>
  );
}
