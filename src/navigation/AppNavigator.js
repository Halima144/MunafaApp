import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import RootNavigator from './RootNavigator';
import { AuthContext } from './AuthContext';
import { loadToken, logoutUser, setAuthExpiredHandler } from '../../api';
import { colors } from '../theme';

export default function AppNavigator() {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    setAuthExpiredHandler(() => setSignedIn(false));
    loadToken()
      .then((t) => setSignedIn(!!t))
      .catch(() => setSignedIn(false))
      .finally(() => setReady(true));
  }, []);

  const auth = useMemo(
    () => ({
      signedIn,
      signIn: () => setSignedIn(true),
      signOut: async () => {
        await logoutUser();
        setSignedIn(false);
      },
    }),
    [signedIn]
  );

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AuthContext.Provider value={auth}>
        <NavigationContainer>
          <RootNavigator />
        </NavigationContainer>
      </AuthContext.Provider>
    </SafeAreaProvider>
  );
}