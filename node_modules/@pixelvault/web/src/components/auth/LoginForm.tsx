import { useState } from 'react';
import { useAuthStore } from '../../store/authStore.js';
import { api, setAuthToken } from '../../utils/api.js';
import type { AuthUser } from '@pixelvault/shared';

interface Props {
  onSuccess: () => void;
  onRegister: () => void;
}

export function LoginForm({ onSuccess, onRegister }: Props) {
  const { setUser, setError, error } = useAuthStore();
  const [walletAddress, setWalletAddress] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleLogin() {
    if (!walletAddress || !password) {
      setError('Please fill in all fields');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.post<{ user: AuthUser; token: string }>(
        '/auth/login',
        { walletAddress, password }
      );
      console.log('[login] response:', data);
      console.log('[login] token:', data.token);
      setAuthToken(data.token);
      console.log('[login] saved:', sessionStorage.getItem('pv_token'));
      setUser(data.user);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>
        Sign in to Pixel<span style={{ color: '#c9a84c' }}>Vault</span>
      </h2>
      {error && <div style={styles.error}>{error}</div>}
      <div style={styles.field}>
        <label style={styles.label}>Wallet Address</label>
        <input
          style={styles.input}
          type="text"
          placeholder="0x..."
          value={walletAddress}
          onChange={(e) => setWalletAddress(e.target.value)}
        />
      </div>
      <div style={styles.field}>
        <label style={styles.label}>Password</label>
        <input
          style={styles.input}
          type="password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
        />
      </div>
      <button
        style={isLoading ? styles.buttonDisabled : styles.button}
        onClick={handleLogin}
        disabled={isLoading}
      >
        {isLoading ? 'Signing in...' : 'Sign In'}
      </button>
      <p style={styles.link}>
        No account?{' '}
        <span style={styles.linkText} onClick={onRegister}>
          Register
        </span>
      </p>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
    width: '100%',
    maxWidth: '400px',
  },
  title: {
    fontSize: '1.5rem',
    fontWeight: 600,
    color: '#f0f0f0',
    margin: 0,
  },
  error: {
    backgroundColor: '#2a1515',
    border: '1px solid #c0392b',
    color: '#e74c3c',
    padding: '0.75rem',
    fontSize: '0.875rem',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  label: {
    fontSize: '0.875rem',
    color: '#a0a0a0',
  },
  input: {
    backgroundColor: '#1c1c1c',
    border: '1px solid #2e2e2e',
    color: '#f0f0f0',
    padding: '0.75rem',
    fontSize: '0.875rem',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
  },
  button: {
    backgroundColor: '#c9a84c',
    color: '#0d0d0d',
    border: 'none',
    padding: '0.875rem',
    fontSize: '0.875rem',
    fontWeight: 600,
    cursor: 'pointer',
    width: '100%',
  },
  buttonDisabled: {
    backgroundColor: '#6b5a2a',
    color: '#0d0d0d',
    border: 'none',
    padding: '0.875rem',
    fontSize: '0.875rem',
    fontWeight: 600,
    cursor: 'not-allowed',
    width: '100%',
  },
  link: {
    color: '#a0a0a0',
    fontSize: '0.875rem',
    textAlign: 'center',
    margin: 0,
  },
  linkText: {
    color: '#c9a84c',
    cursor: 'pointer',
  },
};