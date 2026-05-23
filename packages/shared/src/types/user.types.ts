 
 // Full user record — never includes password_hash
export interface User {
  id: string;
  walletAddress: string;
  username: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  avatarUrl: string | null;
  creditBalance: number;
  isBanned: boolean;
  createdAt: string;
}

// Smaller version returned on login — only what the frontend needs
export interface AuthUser {
  id: string;
  walletAddress: string;
  username: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  creditBalance: number;
}

// What gets stored inside the JWT token
export interface AuthSession {
  userId: string;
  walletAddress: string;
}

// Registration form fields
export interface RegistrationFields {
  walletAddress: string;
  username: string;
  password: string;
  confirmPassword: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  termsAccepted: boolean;
}

export type PasswordStrength = 'weak' | 'medium' | 'strong';
export type UsernameStatus = 'idle' | 'checking' | 'taken' | 'available';
