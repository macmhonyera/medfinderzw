import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from '@/types';

const STORAGE_TOKEN    = 'auth_token';
const STORAGE_USER     = 'auth_user';
const STORAGE_ONBOARD  = 'onboarding_complete';

interface AuthState {
  user:                  User | null;
  token:                 string | null;
  isLoading:             boolean;
  hasSeenOnboarding:     boolean;
  signIn:                (user: User, token: string) => Promise<void>;
  signOut:               () => Promise<void>;
  markOnboardingComplete: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({} as AuthState);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user,              setUser]              = useState<User | null>(null);
  const [token,             setToken]             = useState<string | null>(null);
  const [isLoading,         setIsLoading]         = useState(true);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);

  // Rehydrate persisted auth state and onboarding flag on mount
  useEffect(() => {
    (async () => {
      try {
        const [storedToken, storedUser, onboarded] = await Promise.all([
          AsyncStorage.getItem(STORAGE_TOKEN),
          AsyncStorage.getItem(STORAGE_USER),
          AsyncStorage.getItem(STORAGE_ONBOARD),
        ]);

        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser) as User);
        }

        setHasSeenOnboarding(onboarded === 'true');
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const signIn = useCallback(async (newUser: User, newToken: string) => {
    await Promise.all([
      AsyncStorage.setItem(STORAGE_TOKEN, newToken),
      AsyncStorage.setItem(STORAGE_USER, JSON.stringify(newUser)),
    ]);
    setToken(newToken);
    setUser(newUser);
  }, []);

  const signOut = useCallback(async () => {
    await Promise.all([
      AsyncStorage.removeItem(STORAGE_TOKEN),
      AsyncStorage.removeItem(STORAGE_USER),
    ]);
    setToken(null);
    setUser(null);
  }, []);

  const markOnboardingComplete = useCallback(async () => {
    await AsyncStorage.setItem(STORAGE_ONBOARD, 'true');
    setHasSeenOnboarding(true);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, token, isLoading, hasSeenOnboarding, signIn, signOut, markOnboardingComplete }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
