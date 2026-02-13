"use client"

import { useState, useEffect, Suspense } from "react"
import { signIn } from "next-auth/react"
import { useRouter, useSearchParams } from "next/navigation"
import { cn } from "@/lib/utils"

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [emailOrPhone, setEmailOrPhone] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [sessionTimeout, setSessionTimeout] = useState(false)

  useEffect(() => {
    // Check if redirected due to session timeout
    if (searchParams.get('timeout') === 'true') {
      setSessionTimeout(true)
      // Clear the timeout message after 10 seconds
      const timer = setTimeout(() => setSessionTimeout(false), 10000)
      return () => clearTimeout(timer)
    }
  }, [searchParams])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      // Detect if input is a phone number (starts with + or contains only digits)
      const isPhoneNumber = /^[\d+]/.test(emailOrPhone.trim()) && !emailOrPhone.includes('@')
      
      if (isPhoneNumber) {
        // Phone number detected - try member login first
        const memberResult = await fetch("/api/member-auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: emailOrPhone.trim(), password }),
        })

        if (memberResult.ok) {
          const memberData = await memberResult.json()
          
          // Store member session data in localStorage
          localStorage.setItem("memberToken", memberData.token)
          localStorage.setItem("memberId", memberData.member.id)
          localStorage.setItem("memberName", memberData.member.fullName)
          localStorage.setItem("memberPhone", memberData.member.phone)
          localStorage.setItem("ikiminaId", memberData.member.ikiminaId)
          localStorage.setItem("ikiminaName", memberData.member.ikiminaName)
          
          // Redirect to member portal
          router.push("/member-account/dashboard")
          return
        }

        // Member login failed
        const memberError = await memberResult.json().catch(() => ({}))
        setError(memberError.error || "Invalid phone number or password")
        setIsLoading(false)
      } else {
        // Email detected - try admin/staff login (NextAuth)
        const result = await signIn("credentials", {
          emailOrPhone: emailOrPhone.trim(),
          password,
          redirect: false,
        })

        if (result?.ok && !result.error) {
          // Admin login successful - get session to determine redirect
          const session = await fetch("/api/auth/session").then((res) => res.json())
          
          if (session?.user) {
            if (session.user.scope === "PACE") {
              router.push("/pace/dashboard")
            } else {
              router.push("/ikimina/dashboard")
            }
            return
          }
        }

        // Admin login failed
        setError("Invalid email or password")
        setIsLoading(false)
      }
    } catch (error) {
      setError("An error occurred. Please try again.")
      setIsLoading(false)
    }
  }

  const isFormValid = emailOrPhone.length > 0 && password.length > 0

  return (
    <div className="min-h-screen flex">
      {/* LEFT SIDE - IKIMINA DESCRIPTION */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-[#0B2C4D] via-[#1e5a8e] to-[#3b82f6] text-white p-8 lg:p-12 flex-col justify-center">
        <div className="max-w-2xl">
          <h1 className="text-4xl xl:text-5xl font-bold mb-6">IKIMINA</h1>
          <p className="text-lg mb-6 leading-relaxed">
            IKIMINA System ni sisitemu imwe ikomatanya ibikorwa byose by'Ikimina ku rubuga rumwe, ikora kuri <strong>Web na Telephone</strong>. Sisitemu icunga:
          </p>
          
          <ul className="space-y-4 text-base">
            <li className="flex items-start">
              <svg className="w-6 h-6 mr-3 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <span>Kwiyandikisha kw'abanyamuryango</span>
            </li>
            
            <li className="flex items-start">
              <svg className="w-6 h-6 mr-3 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Gutanga umusanzu, kugaragaza ibirarane</span>
            </li>
            
            <li className="flex items-start">
              <svg className="w-6 h-6 mr-3 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>Guhemba abanyamuryango mu byiciro (rotation)</span>
            </li>
            
            <li className="flex items-start">
              <svg className="w-6 h-6 mr-3 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
              <span>Kugurizanya amafaranga no kwishyura amadeni</span>
            </li>
            
            <li className="flex items-start">
              <svg className="w-6 h-6 mr-3 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Kugura double (guhembwa mbere y'igihe)</span>
            </li>
            
            <li className="flex items-start">
              <svg className="w-6 h-6 mr-3 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Kubara ibihano by'ubukererwe cyangwa ibirarane mu misanzu</span>
            </li>
            
            <li className="flex items-start">
              <svg className="w-6 h-6 mr-3 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>Gushyigikira imigabane myinshi ku munyamuryango umwe</span>
            </li>
            
            <li className="flex items-start">
              <svg className="w-6 h-6 mr-3 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <span>Gucunga raporo z'imari zose z'Ikimina</span>
            </li>
          </ul>
          
          <p className="text-lg mt-6 leading-relaxed">
            Iyi sisitemu ihuza ibikorwa byose mu mucyo, ikagabanya amakosa, ikanorohereza imicungire y'imari n'amafaranga y'Ikimina.
          </p>
        </div>
      </div>

      {/* RIGHT SIDE - LOGIN FORM */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-4 sm:p-6 md:p-8 bg-gray-50">
        <div className="w-full max-w-md">
          {/* Login Card */}
          <div className="bg-white rounded-lg shadow-2xl p-6 sm:p-8">
            {/* Logo & Branding */}
            <div className="text-center mb-6 sm:mb-8">
              <div className="w-20 h-20 sm:w-24 sm:h-24 bg-[#0B2C4D] rounded-full mx-auto mb-3 sm:mb-4 flex items-center justify-center">
                <span className="text-white text-2xl sm:text-3xl font-bold">IP</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#0B2C4D]">IKIMINA PACE SYSTEM</h1>
              <p className="text-sm sm:text-base text-gray-600 mt-2">Sign in to your account</p>
            </div>

          {/* Session Timeout Message */}
          {sessionTimeout && (
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-l-4 border-orange-500 text-orange-800 px-4 py-3 rounded-lg mb-4 flex items-center gap-3 shadow-md">
              <svg className="w-6 h-6 text-orange-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <p className="font-semibold text-sm">Session Expired</p>
                <p className="text-sm">Your session has expired due to 30 minutes of inactivity. Please login again.</p>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-3 sm:px-4 py-2 sm:py-3 rounded mb-4 text-sm">
              {error}
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email or Phone */}
            <div>
              <label htmlFor="emailOrPhone" className="block text-sm font-medium text-gray-700 mb-2">
                Email or Phone Number
              </label>
              <input
                id="emailOrPhone"
                type="text"
                value={emailOrPhone}
                onChange={(e) => setEmailOrPhone(e.target.value)}
                placeholder="Email (admin) or Phone (member)"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] focus:border-transparent outline-none transition text-gray-900 bg-white"
                required
              />
              <p className="mt-1 text-xs text-gray-500">
                Members: Use phone number • Admins: Use email address
              </p>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0B2C4D] focus:border-transparent outline-none transition text-gray-900 bg-white pr-12"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 2025 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
              <p className="mt-1 text-xs text-gray-500">
                Members: Default password is <span className="font-mono font-semibold">Pace1234</span> (first login)
              </p>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={!isFormValid || isLoading}
              className={cn(
                "w-full py-3 rounded-lg font-semibold text-white transition-colors",
                isFormValid && !isLoading
                  ? "bg-[#0B2C4D] hover:bg-[#1e5a8e]"
                  : "bg-gray-300 cursor-not-allowed"
              )}
            >
              {isLoading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Signing in...
                </span>
              ) : (
                "Sign In"
              )}
            </button>

            {/* Info for members */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
              <p className="flex items-center gap-2">
                <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Members: Use your phone number and default password <strong>Pace1234</strong></span>
              </p>
            </div>

            {/* Forgot Password */}
            <div className="text-center">
              <a href="/forgot-password" className="text-sm text-[#0B2C4D] hover:underline">
                Forgot Password?
              </a>
            </div>
          </form>
          </div>

          {/* Footer */}
          <div className="text-center mt-6 text-gray-600 text-sm">
            <p>&copy; {new Date().getFullYear()} IKIMINA PACE SYSTEM</p>
            <div className="mt-2 space-x-4">
              <a href="#" className="hover:underline hover:text-[#0B2C4D]">Privacy Policy</a>
              <span>•</span>
              <a href="#" className="hover:underline hover:text-[#0B2C4D]">Terms of Use</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gradient-to-br from-[#0B2C4D] via-[#0D3A5F] to-[#0E4B7A] flex items-center justify-center">
      <div className="text-white">Loading...</div>
    </div>}>
      <LoginForm />
    </Suspense>
  )
}
