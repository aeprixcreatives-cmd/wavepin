import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "PasaHero Credentials",
      credentials: {
        email: { label: "Email", type: "email", placeholder: "operator@pasahero.ph" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        // Demo fallback authentication
        if (credentials.email.includes("admin")) {
          return {
            id: "1",
            name: "Admin User",
            email: credentials.email,
            role: "admin",
          };
        }

        return {
          id: "2",
          name: "Fleet Operator",
          email: credentials.email,
          role: "operator",
        };
      },
    }),
  ],
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as any).role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).role = token.role;
      }
      return session;
    },
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET || "pasahero-secret-token",
};
