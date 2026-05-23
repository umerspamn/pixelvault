import { useState } from 'react';
import { useAuthStore } from '../../store/authStore.js';
import { api, setAuthToken } from '../../utils/api.js';
import type { AuthUser, UsernameStatus } from '@pixelvault/shared';

interface Props {
  onSuccess: () => void;
  onLogin: () => void;
}

export function RegistrationForm({ onSuccess, onLogin }: Props) {
  const { setUser, setError, error } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>('idle');

  const [form, setForm] = useState({
    walletAddress: '',
    username: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    email: '',
  });

  function updateField(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  let usernameTimer: ReturnType<typeof setTimeout>;
  function handleUsernameChange(value: string) {
    updateField('username', value);
    clearTimeout(usernameTimer);
    if (!value) {
      setUsernameStatus('idle');
      return;
    }
    setUsernameStatus('checking');
    usernameTimer = setTimeout(async () => {
      try {
        const data = await api.get<{ available: boolean }>(
          `/auth/username-check?username=${value}`
        );
        setUsernameStatus(data.available ? 'available' : 'taken');
      } catch {
        setUsernameStatus('idle');
      }
    }, 400);
  }

  async function handleRegister() {
    setError(null);

    if (!form.walletAddress || !form.username || !form.password ||
        !form.firstName || !form.lastName) {
      setError('Please fill in all required fields');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    if (usernameStatus === 'taken') {
      setError('Username is already taken');
      return;
    }

    setIsLoading(true);

    try {
      const data = await api.post<{ user: AuthUser; token: string }>(
        '/auth/register',
        {
          walletAddress: form.walletAddress,
          username: form.username,
          password: form.password,
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email || undefined,
        }
      );
      setAuthToken(data.token);
      setUser(data.user);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  }

  function getUsernameColor() {
    if (usernameStatus === 'available') return '#27ae60';
    if (usernameStatus === 'taken') return '#e74c3c';
    if (usernameStatus === 'checking') return '#a0a0a0';
    return 'transparent';
  }

  function getUsernameHint() {
    if (usernameStatus === 'available') return '✓ Available';
    if (usernameStatus === 'taken') return '✗ Already taken';
    if (usernameStatus === 'checking') return 'Checking...';
    return '';
  }

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>
        Join Pixel<span style={{ color: '#c9a84c' }}>Vault</span>
      </h2>

      {error && <div style={styles.error}>{error}</div>}

      <div style={styles.row}>
        <div style={styles.field}>
          <label style={styles.label}>First Name *</label>
          <input
            style={styles.input}
            type="text"
            value={form.firstName}
            onChange={(e) => updateField('firstName', e.target.value)}
          />
        </div>
        <div style={styles.field}>
          <label style={styles.label}>Last Name *</label>
          <input
            style={styles.input}
            type="text"
            value={form.lastName}
            onChange={(e) => updateField('lastName', e.target.value)}
          />
        </div>
      </div>

      <div style={styles.field}>
        <label style={styles.label}>
          Username *
          <span style={{ color: getUsernameColor(), marginLeft: '0.5rem', fontSize: '0.75rem' }}>
            {getUsernameHint()}
          </span>
        </label>
        <input
          style={styles.input}
          type="text"
          value={form.username}
          onChange={(e) => handleUsernameChange(e.target.value)}
        />
      </div>

      <div style={styles.field}>
        <label style={styles.label}>Wallet Address *</label>
        <input
          style={styles.input}
          type="text"
          placeholder="0x..."
          value={form.walletAddress}
          onChange={(e) => updateField('walletAddress', e.target.value)}
        />
      </div>

      <div style={styles.field}>
        <label style={styles.label}>Email (optional)</label>
        <input
          style={styles.input}
          type="email"
          value={form.email}
          onChange={(e) => updateField('email', e.target.value)}
        />
      </div>

      <div style={styles.field}>
        <label style={styles.label}>Password *</label>
        <input
          style={styles.input}
          type="password"
          value={form.password}
          onChange={(e) => updateField('password', e.target.value)}
        />
      </div>

      <div style={styles.field}>
        <label style={styles.label}>Confirm Password *</label>
        <input
          style={styles.input}
          type="password"
          value={form.confirmPassword}
          onChange={(e) => updateField('confirmPassword', e.target.value)}
        />
      </div>

      <button
        style={isLoading ? styles.buttonDisabled : styles.button}
        onClick={handleRegister}
        disabled={isLoading}
      >
        {isLoading ? 'Creating account...' : 'Create Account'}
      </button>

      <p style={styles.link}>
        Already have an account?{' '}
        <span style={styles.linkText} onClick={onLogin}>
          Sign in
        </span>
      </p>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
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
  row: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '0.75rem',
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