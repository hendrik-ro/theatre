// Session state for the whole app. The server keeps tokens in
// httpOnly cookies, so "logged in" simply means the last API call
// proved a valid session; nothing sensitive lives in React state.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  fetchSelf,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
  type ApiUser,
} from "../../api/users";

type AuthStatus = "loading" | "authenticated" | "anonymous";

interface AuthContextValue {
  status: AuthStatus;
  user: ApiUser | null;
  login: (input: unknown) => Promise<void>;
  register: (input: unknown) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  // Bootstrap: a valid cookie pair restores the session. fetchSelf
  // already refreshed an expired access token once before this fails,
  // so a failure here reliably means "not logged in".
  useEffect(() => {
    fetchSelf()
      .then((self) => {
        setUser(self);
        setStatus("authenticated");
      })
      .catch(() => {
        setUser(null);
        setStatus("anonymous");
      });
  }, []);

  const login = useCallback(async (input: unknown) => {
    setUser(await loginRequest(input));
    setStatus("authenticated");
  }, []);

  const register = useCallback(async (input: unknown) => {
    setUser(await registerRequest(input));
    setStatus("authenticated");
  }, []);

  // The logout endpoint needs a valid access token (authFetch refreshes
  // if it expired), but the local session is cleared no matter what —
  // a failed server call should not trap the user in a logged-in UI.
  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      setUser(null);
      setStatus("anonymous");
    }
  }, []);

  const value = useMemo(
    () => ({ status, user, login, register, logout }),
    [status, user, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
