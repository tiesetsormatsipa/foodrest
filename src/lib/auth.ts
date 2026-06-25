import { NextAuthOptions, getServerSession } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from 'next-auth/providers/google';
import bcrypt from 'bcryptjs';
import { prisma } from './prisma';
import { placeholderEmailForPhone } from './phone';

// UserRole enum - defined as strings for pre-generate compatibility
const UserRole = {
  SUPERADMIN: 'SUPERADMIN',
  CUSTOMER: 'CUSTOMER',
  VENDOR: 'VENDOR',
  DRIVER: 'DRIVER',
  ADMIN: 'ADMIN',
} as const;
type UserRole = typeof UserRole[keyof typeof UserRole];
const ADMIN_ROLES: UserRole[] = [UserRole.ADMIN, UserRole.SUPERADMIN];

// Google OAuth is only registered when credentials are present, so the app
// doesn't crash in environments where it hasn't been configured yet. See
// /admin/settings/integrations for setup status and instructions.
const googleProvider =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? GoogleProvider({
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      })
    : null;

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('Email and password are required');
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email.toLowerCase().trim() },
        });

        if (!user || !user.password) {
          throw new Error('Invalid email or password');
        }

        if (!user.isActive || user.deletedAt) {
          throw new Error('This account has been deactivated');
        }

        const isValid = await bcrypt.compare(credentials.password, user.password);
        if (!isValid) {
          throw new Error('Invalid email or password');
        }

        // Update last login
        await prisma.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        }).catch(() => {}); // non-critical

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.avatar,
          role: user.role,
        };
      },
    }),

    // Phone OTP sign-in. The actual code is verified beforehand by
    // /api/auth/otp/verify, which issues a short-lived single-use "ticket" —
    // that ticket (not the raw code) is what's passed in here, so the OTP
    // verification logic stays in one place.
    CredentialsProvider({
      id: 'phone-otp',
      name: 'Phone',
      credentials: {
        phone: { label: 'Phone', type: 'text' },
        ticket: { label: 'Ticket', type: 'text' },
      },
      async authorize(credentials) {
        if (!credentials?.phone || !credentials?.ticket) {
          throw new Error('Missing phone verification ticket');
        }

        const otp = await prisma.otpVerification.findUnique({ where: { ticket: credentials.ticket } });

        if (!otp || otp.phone !== credentials.phone) {
          throw new Error('Invalid or expired verification ticket');
        }
        if (otp.ticketUsedAt) {
          throw new Error('This verification ticket has already been used');
        }
        // Tickets are single-use and short-lived — reject if more than 10
        // minutes have passed since the code was verified.
        if (!otp.verifiedAt || Date.now() - otp.verifiedAt.getTime() > 10 * 60 * 1000) {
          throw new Error('Verification has expired. Please request a new code.');
        }

        // Consume the ticket immediately to prevent replay
        await prisma.otpVerification.update({ where: { id: otp.id }, data: { ticketUsedAt: new Date() } });

        let user = await prisma.user.findUnique({ where: { phone: credentials.phone } });

        if (!user) {
          user = await prisma.user.create({
            data: {
              phone: credentials.phone,
              phoneVerifiedAt: new Date(),
              email: placeholderEmailForPhone(credentials.phone),
              role: 'CUSTOMER',
            },
          });
        } else {
          if (!user.isActive || user.deletedAt) {
            throw new Error('This account has been deactivated');
          }
          await prisma.user.update({
            where: { id: user.id },
            data: { phoneVerifiedAt: user.phoneVerifiedAt || new Date(), lastLoginAt: new Date() },
          });
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.avatar,
          role: user.role,
        };
      },
    }),

    ...(googleProvider ? [googleProvider] : []),
  ],

  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },

  jwt: {
    maxAge: 30 * 24 * 60 * 60,
  },

  callbacks: {
    // Handles Google OAuth sign-in — since there's no database adapter
    // configured (JWT-only strategy), we manually find-or-create the user
    // record here so Google sign-ins get a normal Foodrest account.
    async signIn({ account, profile }) {
      if (account?.provider === 'google' && profile?.email) {
        const existing = await prisma.user.findUnique({ where: { email: profile.email.toLowerCase() } });
        if (!existing) {
          await prisma.user.create({
            data: {
              email: profile.email.toLowerCase(),
              name: profile.name || null,
              avatar: (profile as any).picture || null,
              role: 'CUSTOMER',
              emailVerified: new Date(), // Google has already verified this email
            },
          });
        } else if (!existing.isActive || existing.deletedAt) {
          return false; // block deactivated accounts
        }
      }
      return true;
    },

    async jwt({ token, user, account }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role as UserRole;
      }
      // For OAuth sign-ins, `user` from the provider doesn't carry our DB id/role —
      // look the account up by email so the JWT has accurate Foodrest user data.
      if (account?.provider === 'google' && token.email && !token.id) {
        const dbUser = await prisma.user.findUnique({ where: { email: (token.email as string).toLowerCase() } });
        if (dbUser) {
          token.id = dbUser.id;
          token.role = dbUser.role as UserRole;
        }
      }
      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as UserRole;
      }
      return session;
    },
  },

  pages: {
    signIn: '/login',
    error: '/login',
  },

  secret: process.env.NEXTAUTH_SECRET,
  debug: process.env.NODE_ENV === 'development',
};

// ===== Server helpers =====

export async function getSession() {
  return getServerSession(authOptions);
}

export async function requireAuth() {
  const session = await getSession();
  if (!session?.user) return null;
  return session.user;
}

export async function requireRole(role: UserRole | UserRole[]) {
  const session = await getSession();
  if (!session?.user) return null;

  const roles = Array.isArray(role) ? role : [role];
  if (!roles.includes(session.user.role as UserRole)) return null;

  return session.user;
}

export async function requireAdmin() {
  return requireRole(ADMIN_ROLES);
}

export async function requireSuperAdmin() {
  return requireRole(UserRole.SUPERADMIN);
}

export async function requireVendor() {
  return requireRole([UserRole.VENDOR, ...ADMIN_ROLES]);
}

export async function requireDriver() {
  return requireRole([UserRole.DRIVER, ...ADMIN_ROLES]);
}

// ===== Type augmentation =====
declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      role: UserRole;
    };
  }

  interface User {
    role: UserRole;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    role: UserRole;
  }
}
