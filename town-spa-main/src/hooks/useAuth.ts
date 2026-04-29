import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signUp = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({ email, password });
    return { data, error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return { user, session, loading, signIn, signUp, signOut };
}

export function useIsAdmin() {
  const { user, loading: authLoading } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [isFrontDesk, setIsFrontDesk] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setIsAdmin(false);
      setIsSuperAdmin(false);
      setIsFrontDesk(false);
      setLoading(false);
      return;
    }

    Promise.all([
      supabase.rpc("has_role", { _user_id: user.id, _role: "admin" }),
      supabase.rpc("has_role", { _user_id: user.id, _role: "super_admin" }),
      supabase.rpc("has_role", { _user_id: user.id, _role: "store_admin" }),
      supabase.rpc("has_role", { _user_id: user.id, _role: "front_desk" }),
    ]).then(([adminRes, superRes, storeRes, frontDeskRes]) => {
      const isAnyAdmin = !!adminRes.data || !!superRes.data || !!storeRes.data || !!frontDeskRes.data;
      setIsAdmin(isAnyAdmin);
      setIsSuperAdmin(!!superRes.data || !!adminRes.data);
      setIsFrontDesk(!!frontDeskRes.data);
      setLoading(false);
    });
  }, [user, authLoading]);

  return { isAdmin, isSuperAdmin, isFrontDesk, loading: loading || authLoading, user };
}
