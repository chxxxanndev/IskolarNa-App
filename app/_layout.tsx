import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';

import { BottomNav } from '@/components/bottom-nav';
import { AppStateProvider } from '@/context/app-state';
import { CatalogProvider } from '@/context/catalog';
import { NavVisibilityProvider } from '@/context/nav-visibility';

// Navigation lives in the bottom bar now, so signed-in screens just get a title.
const withTitle = (title: string) => ({ title });

// Switching tabs cross-fades (the screens are siblings), while drilling into a detail
// page slides in from the right and swipes/backs out, like a native Android app.
const tabScreen = (title: string) => ({ title, animation: 'fade' as const, animationDuration: 200 });

export default function RootLayout() {
  return (
    <AppStateProvider>
      <CatalogProvider>
      <NavVisibilityProvider>
      <View style={{ flex: 1, backgroundColor: '#F8FAFF' }}>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            animation: 'slide_from_right',
            animationDuration: 260,
            headerShadowVisible: false,
            headerStyle: { backgroundColor: '#F8FAFF' },
            headerTintColor: '#1E3A8A',
            headerTitleStyle: { fontWeight: '800', fontSize: 18 },
            contentStyle: { backgroundColor: '#F8FAFF' },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false, animation: 'fade' }} />
          <Stack.Screen name="login" options={{ headerShown: false, animation: 'fade' }} />
          <Stack.Screen name="signup" options={{ headerShown: false }} />
          <Stack.Screen name="forgot-password" options={{ title: 'Reset password' }} />
          <Stack.Screen name="welcome" options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }} />
          <Stack.Screen name="admin" options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }} />
          <Stack.Screen name="dashboard" options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }} />
          <Stack.Screen name="course-match" options={withTitle('Course Match')} />
          <Stack.Screen name="colleges" options={tabScreen('Colleges')} />
          <Stack.Screen name="scholarships" options={tabScreen('Scholarships')} />
          <Stack.Screen name="compare" options={tabScreen('Compare')} />
          <Stack.Screen name="profile" options={tabScreen('My profile')} />
          <Stack.Screen name="saved" options={withTitle('Saved')} />
          <Stack.Screen name="course/[id]" options={withTitle('Course')} />
          <Stack.Screen name="college/[id]" options={withTitle('College')} />
          <Stack.Screen name="scholarship/[id]" options={withTitle('Scholarship')} />
        </Stack>

        {/* Floating bottom dock, hides on scroll (signed-in screens only) */}
        <BottomNav />
      </View>
      </NavVisibilityProvider>
      </CatalogProvider>
    </AppStateProvider>
  );
}
