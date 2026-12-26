import { useCallback, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export function useAuth() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (isMounted) {
          setSession(data?.session ?? null);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (isMounted) {
        setSession(nextSession ?? null);
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email, password, name) => {
    if (!supabase) {
      return {
        data: null,
        error: new Error(
          'Supabase environment variables are missing. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
        ),
      };
    }

    const result = await supabase.auth.signInWithPassword({ email, password });
    const trimmedName = name?.trim();

    if (!result.error && result.data?.session && trimmedName) {
      const existingName = result.data.user?.user_metadata?.name?.trim();
      if (existingName !== trimmedName) {
        const { data: updatedData, error: updateError } = await supabase.auth.updateUser({
          data: { name: trimmedName },
        });
        if (!updateError && updatedData?.user) {
          setSession((prev) =>
            prev
              ? { ...prev, user: updatedData.user }
              : { ...result.data.session, user: updatedData.user }
          );
          return {
            data: {
              ...result.data,
              user: updatedData.user,
              session: { ...result.data.session, user: updatedData.user },
            },
            error: null,
          };
        }
      }
    }

    return result;
  }, []);

  const signUp = useCallback(async (email, password, name) => {
    if (!supabase) {
      return {
        data: null,
        error: new Error(
          'Supabase environment variables are missing. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
        ),
      };
    }
    const trimmedName = name?.trim();
    return supabase.auth.signUp({
      email,
      password,
      ...(trimmedName ? { options: { data: { name: trimmedName } } } : {}),
    });
  }, []);

  const resendConfirmation = useCallback(async (email) => {
    if (!supabase) {
      return {
        data: null,
        error: new Error(
          'Supabase environment variables are missing. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
        ),
      };
    }
    return supabase.auth.resend({
      type: 'signup',
      email,
    });
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return { error: null };
    return supabase.auth.signOut();
  }, []);

  return {
    session,
    user: session?.user ?? null,
    loading,
    isSupabaseConfigured,
    signIn,
    signUp,
    resendConfirmation,
    signOut,
  };
}
