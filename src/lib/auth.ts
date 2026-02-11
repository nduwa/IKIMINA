import type { NextAuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { compare } from "bcryptjs"
import { prisma } from "@/lib/prisma"
import type { UserRole, UserScope } from "@prisma/client"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      email: string
      name: string
      role: UserRole
      scope: UserScope
      ikiminaId?: string
    }
  }

  interface User {
    id: string
    email: string
    name: string
    role: UserRole
    scope: UserScope
    ikiminaId?: string
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string
    email: string
    name: string
    role: UserRole
    scope: UserScope
    ikiminaId?: string
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        emailOrPhone: { label: "Email or Phone", type: "text" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.emailOrPhone || !credentials?.password) {
          console.log('❌ Missing credentials')
          throw new Error("Missing credentials")
        }

        console.log('🔍 Looking for user:', credentials.emailOrPhone)

        // Find user by email or phone
        const user = await prisma.user.findFirst({
          where: {
            OR: [
              { email: credentials.emailOrPhone },
              { phone: credentials.emailOrPhone }
            ],
            isActive: true
          }
        })

        console.log('📊 Query result:', user ? 'User found' : 'User not found')
        console.log('📧 Email in DB:', user?.email)
        console.log('🔐 Has password hash:', !!user?.passwordHash)

        if (!user) {
          console.log('❌ User not found')
          throw new Error("Invalid credentials")
        }

        console.log('✅ User found:', user.email)
        console.log('🔑 Comparing password...')

        // Verify password
        const isPasswordValid = await compare(
          credentials.password,
          user.passwordHash
        )

        console.log('🔑 Password valid:', isPasswordValid)

        if (!isPasswordValid) {
          console.log('❌ Invalid password')
          throw new Error("Invalid credentials")
        }

        // Update last login
        await prisma.user.update({
          where: { id: user.id },
          data: { lastLogin: new Date() }
        })

        return {
          id: user.id,
          email: user.email,
          name: user.fullName,
          role: user.role,
          scope: user.scope,
          ikiminaId: user.ikiminaId || undefined
        }
      }
    })
  ],
  callbacks: {
    async jwt({ token, user, trigger }) {
      if (user) {
        token.id = user.id
        token.email = user.email
        token.name = user.name
        token.role = user.role
        token.scope = user.scope
        token.ikiminaId = user.ikiminaId
        token.iat = Math.floor(Date.now() / 1000) // Set issued at time
      }
      
      // Check if token has expired (30 minutes)
      const now = Math.floor(Date.now() / 1000)
      const tokenAge = token.iat ? now - (token.iat as number) : 0
      
      if (tokenAge > 30 * 60) {
        // Token expired, return null to force re-authentication
        return null as any
      }
      
      // Update token timestamp on activity (trigger: 'update')
      if (trigger === 'update') {
        token.iat = now
      }
      
      return token
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id
        session.user.email = token.email
        session.user.name = token.name
        session.user.role = token.role
        session.user.scope = token.scope
        session.user.ikiminaId = token.ikiminaId
      }
      return session
    }
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 60, // 30 minutes in seconds
    updateAge: 5 * 60, // Update session every 5 minutes if user is active
  },
  secret: process.env.NEXTAUTH_SECRET,
}
