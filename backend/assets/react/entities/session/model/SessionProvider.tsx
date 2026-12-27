import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import {createContext, useContext, type ReactNode} from 'react';
import {
  fetchCurrentUser,
  login,
  logout,
  switchUser,
  type CurrentUser,
} from '../api/sessionApi';
import {SESSION_KEY, SWITCHABLE_USERS_KEY} from './keys';

interface Session {
  user: CurrentUser | null;
  loading: boolean;
  /** Signs in with the query string of the emailed link. */
  login: (linkQuery: string) => Promise<CurrentUser>;
  logout: () => Promise<void>;
  /** "Ver como": an email to view the app as that user, or '_exit' to go back. */
  switchUser: (identifier: string) => Promise<CurrentUser>;
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({children}: {children: ReactNode}) {
  const queryClient = useQueryClient();
  const me = useQuery({
    queryKey: SESSION_KEY,
    queryFn: fetchCurrentUser,
    staleTime: Infinity,
  });

  const loginMutation = useMutation({
    mutationFn: login,
    onSuccess: (user) => queryClient.setQueryData(SESSION_KEY, user),
  });
  const logoutMutation = useMutation({
    mutationFn: logout,
    onSettled: () => {
      queryClient.clear();
      queryClient.setQueryData(SESSION_KEY, null);
    },
  });
  const switchMutation = useMutation({
    mutationFn: switchUser,
    onSuccess: (user) => {
      // Everything cached belongs to the previous identity.
      queryClient.removeQueries({
        predicate: (q) => q.queryKey[0] !== SWITCHABLE_USERS_KEY[0],
      });
      queryClient.setQueryData(SESSION_KEY, user);
    },
  });

  const value: Session = {
    user: me.data ?? null,
    loading: me.isPending,
    login: (linkQuery) => loginMutation.mutateAsync(linkQuery),
    logout: () => logoutMutation.mutateAsync(),
    switchUser: (identifier) => switchMutation.mutateAsync(identifier),
  };

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession(): Session {
  const value = useContext(SessionContext);
  if (!value) {
    throw new Error('useSession must be used inside SessionProvider');
  }

  return value;
}
