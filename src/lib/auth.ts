import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { verifyTwoFactorToken } from "@/lib/two-factor";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  pages: {
    signIn: "/sign-in"
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        otp: { label: "Authenticator code", type: "text" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        // Keyed by the email being targeted, not just the caller's IP — this is what
        // actually stops a brute-force attempt against one account, since an attacker
        // rotating IPs is common but the target account stays fixed.
        const allowed = await checkRateLimit(`signin:${credentials.email.toLowerCase()}`, 10, 15 * 60);
        if (!allowed) return null;

        const user = await prisma.user.findUnique({
          where: { email: credentials.email }
        });
        if (!user || !user.passwordHash) return null;

        const isValid = await bcrypt.compare(credentials.password, user.passwordHash);
        if (!isValid) return null;
        if (user.isSuspended) return null;

        if (user.twoFactorEnabled && user.twoFactorSecret) {
          if (!credentials.otp) {
            // A distinct thrown error (rather than returning null) lets the sign-in
            // page tell "wrong password" apart from "now show the code field".
            throw new Error("2FA_REQUIRED");
          }
          if (!verifyTwoFactorToken(user.twoFactorSecret, credentials.otp)) {
            throw new Error("2FA_INVALID");
          }
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          isAdmin: user.isAdmin,
          role: user.role
        };
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.isAdmin = (user as any).isAdmin;
        token.role = (user as any).role;
      } else if (token.id) {
        const account = await prisma.user.findUnique({
          where: { id: String(token.id) },
          select: { role: true, isAdmin: true, isSuspended: true }
        });
        if (!account || account.isSuspended) {
          delete token.id;
          delete token.isAdmin;
          delete token.role;
        } else {
          token.role = account.role;
          token.isAdmin = account.isAdmin;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (!token.id) {
        session.user = undefined;
        return session;
      }
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).isAdmin = token.isAdmin;
        (session.user as any).role = token.role;
      }
      return session;
    }
  },
  secret: process.env.NEXTAUTH_SECRET
};
