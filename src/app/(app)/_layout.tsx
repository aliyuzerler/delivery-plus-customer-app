import { Redirect, Stack, useRouter } from 'expo-router';
import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';

import { BrandColors } from '@/constants/theme';
import { useAuthSession } from '@/services/session';

export default function AppLayout() {
  const { hydrated, session } = useAuthSession();
  const router = useRouter();

  // Faz 5.5 (#229): a tapped push opens the notifications screen. The response is consumed
  // once per tap, so a re-render does not re-navigate.
  const lastResponse = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (lastResponse) router.push('/notifications');
  }, [lastResponse, router]);

  if (!hydrated) {
    return null;
  }

  if (!session) {
    return <Redirect href="/welcome" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: BrandColors.background } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="restaurant/[id]" />
      <Stack.Screen name="cart" />
      <Stack.Screen name="checkout" />
      <Stack.Screen name="order/[id]" />
    </Stack>
  );
}
