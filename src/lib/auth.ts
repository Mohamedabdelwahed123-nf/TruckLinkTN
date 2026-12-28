import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { createRateLimiter } from "@/server/rate-limit";
import { isSessionCurrent, verifyCredentials } from "@/server/services/accounts";

const FAILED_LOGIN_LIMIT = 8;
const FAILED_LOGIN_WINDOW_MS = 10 * 60_000;

export const LOGIN_BLOCKED = "TooManyAttempts";

/** Per email and address, so nobody can lock the owner out by failing from elsewhere. */
const attempts = createRateLimiter({ limit: FAILED_LOGIN_LIMIT, windowMs: FAILED_LOGIN_WINDOW_MS });
/** Per email from everywhere: stops guesses spread over many addresses. */
const attemptsOnEmail = createRateLimiter({ limit: FAILED_LOGIN_LIMIT * 10, windowMs: FAILED_LOGIN_WINDOW_MS });

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: "jwt" },
  pages: { signIn: "/auth/login" },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Mot de passe", type: "password" },
      },
      async authorize(credentials, request) {
        if (!credentials?.email || !credentials.password) return null;

        const email = credentials.email.trim().toLowerCase();
        const key = `${String(request.headers?.["x-forwarded-for"] ?? "")}|${email}`;
        if (attempts.isBlocked(key) || attemptsOnEmail.isBlocked(email)) throw new Error(LOGIN_BLOCKED);

        // Counted before the slow password check, so parallel guesses are counted too.
        attempts.record(key);
        attemptsOnEmail.record(email);
        const user = await verifyCredentials(credentials.email, credentials.password);
        if (user) {
          attempts.reset(key);
          attemptsOnEmail.reset(email);
        }
        return user;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) return { ...token, id: user.id, role: user.role, stamp: user.stamp };
      // An empty token means signed out: the password has changed since this session began.
      return token.id && (await isSessionCurrent(token.id, token.stamp)) ? token : ({} as typeof token);
    },
    session: ({ session, token }) => ({ ...session, user: { ...session.user, id: token.id, role: token.role } }),
  },
};
