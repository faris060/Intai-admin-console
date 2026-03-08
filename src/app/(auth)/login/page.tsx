"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { useToast } from "@/components/ui/toast"
import { useTheme } from "@/lib/theme-client"
import { useAuth } from "@/lib/auth-client"
import {
  Shield,
  Eye,
  EyeOff,
  User,
  Lock,
  CheckCircle,
  AlertCircle,
  Moon,
  Sun,
  Languages,
} from "lucide-react"

export default function LoginPage() {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  const router = useRouter()
  const { toast } = useToast()
  const { theme, toggleTheme, language, setLanguage, t } = useTheme()
  const { user, setUser, isLoading: authLoading } = useAuth() // Rename to avoid conflict with local isLoading

  // Redirect if already logged in
  useEffect(() => {
    if (user && !authLoading) {
      router.push('/dashboard')
    }
  }, [user, authLoading, router])

  // Show logout success message
  useEffect(() => {
    // Check if we have the logged_out param
    const params = new URLSearchParams(window.location.search)
    if (params.get('logged_out') === 'true') {
      // Show success toast
      setTimeout(() => {
        toast({
          type: "success", // Use "default" or "foreground" if "success" isn't a valid variant in your sonner/toast setup, but based on Login page it seems "success" or similar might be handled or just default title/desc. 
          // Wait, the existing login usage is: toast({ type: "success", title: ..., description: ... })
          // So "type" prop implies a custom toast component or wrapper.
          title: t('auth.logout'),
          description: t('auth.logoutSuccess') || "You have been logged out successfully",
        })

        // Clean up URL
        router.replace('/login')
      }, 100)
    }
  }, [toast, router, t])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    try {
      // Call endpoint to authenticate and get token/user
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          username,
          password,
          rememberMe
        })
      })

      const data = await res.json()

      if (res.ok && data.success) {
        // User from token/response
        // Ensure role is typed correctly
        const userObj = {
          ...data.user,
          isActive: true,
          lastLogin: new Date().toISOString()
        }

        // Update Auth Context
        setUser(userObj, rememberMe)

        toast({
          type: "success",
          title: t('auth.welcome'),
          description: `${t('auth.loginSuccess')} ${username}`,
        })

        // Redirect to dashboard
        router.push('/dashboard')
      } else {
        setError(data.error || t('auth.invalidCredentials'))
      }
    } catch (error) {
      console.error('Login error:', error)
      setError(t('auth.loginError'))
    } finally {
      setIsLoading(false)
    }
  }

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'ms' : 'en')
  }

  return (
    <div className={`min-h-screen flex items-center justify-center transition-all duration-500 ${theme === 'dark'
      ? 'bg-gradient-to-br from-slate-900 via-gray-900 to-slate-800'
      : 'bg-gradient-to-br from-gray-50 via-white to-gray-100'
      }`}>
      {/* Minimalistic Login Container */}
      <div className="w-full max-w-md p-8">
        {/* Header Controls */}
        <div className="flex justify-between items-center mb-12">
          <div className="flex items-center">
            <Shield className={`h-8 w-8 mr-3 ${theme === 'dark' ? 'text-emerald-400' : 'text-emerald-600'}`} />
            <span className={`font-bold text-xl ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              INTAi
            </span>
          </div>

          <div className="flex space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleTheme}
              className={`p-2 rounded-full transition-all duration-300 ${theme === 'dark'
                ? 'bg-slate-800 text-yellow-400 hover:bg-slate-700'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={toggleLanguage}
              className={`p-2 rounded-full transition-all duration-300 ${theme === 'dark'
                ? 'bg-slate-800 text-blue-400 hover:bg-slate-700'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
            >
              <div className="flex items-center space-x-1">
                <Languages className="h-5 w-5" />
                <span className="text-xs font-medium">
                  {language === 'en' ? 'MS' : 'EN'}
                </span>
              </div>
            </Button>
          </div>
        </div>

        {/* Login Card */}
        <div className={`rounded-2xl shadow-2xl border backdrop-blur-sm transition-all duration-300 ${theme === 'dark'
          ? 'bg-slate-800/90 border-slate-700 shadow-xl'
          : 'bg-white/90 border-gray-200 shadow-xl'
          }`}>
          <div className="p-8">
            {/* Welcome Section */}
            <div className="text-center mb-8">
              <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 ${theme === 'dark' ? 'bg-emerald-500/20' : 'bg-emerald-100'
                }`}>
                <User className={`h-8 w-8 ${theme === 'dark' ? 'text-emerald-400' : 'text-emerald-600'}`} />
              </div>

              <h2 className={`text-2xl font-bold mb-2 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                {t('auth.welcome')}
              </h2>
              <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                {language === 'en'
                  ? 'Access your INTAi Admin Console'
                  : 'Akses Konsol Admin INTAi anda'
                }
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg flex items-center">
                <AlertCircle className="h-5 w-5 text-red-500 mr-3 flex-shrink-0" />
                <span className="text-sm text-red-700 dark:text-red-300">{error}</span>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="username" className={theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}>
                  {t('auth.username')}
                </Label>
                <div className="relative">
                  <User className={`absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-400'
                    }`} />
                  <Input
                    id="username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={t('auth.enterUsername')}
                    className={`pl-10 transition-all duration-200 ${theme === 'dark'
                      ? 'bg-slate-700 border-slate-600 text-white placeholder-gray-400 focus:border-emerald-500'
                      : 'bg-white border-gray-300 focus:border-emerald-500'
                      }`}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className={theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}>
                  {t('auth.password')}
                </Label>
                <div className="relative">
                  <Lock className={`absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-400'
                    }`} />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('auth.enterPassword')}
                    className={`pl-10 pr-10 transition-all duration-200 ${theme === 'dark'
                      ? 'bg-slate-700 border-slate-600 text-white placeholder-gray-400 focus:border-emerald-500'
                      : 'bg-white border-gray-300 focus:border-emerald-500'
                      }`}
                    required
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 text-gray-400" />
                    ) : (
                      <Eye className="h-4 w-4 text-gray-400" />
                    )}
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="remember"
                    checked={rememberMe}
                    onCheckedChange={(checked) => setRememberMe(checked === true)}
                    className="data-[state=checked]:bg-emerald-500 data-[state=checked]:border-emerald-500"
                  />
                  <Label htmlFor="remember" className={`text-sm ${theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                    {t('auth.rememberMe')}
                  </Label>
                </div>

                <div className="text-sm">
                  <a href="/forgot-password" className={`font-medium ${theme === 'dark' ? 'text-emerald-400 hover:text-emerald-300' : 'text-emerald-600 hover:text-emerald-500'}`}>
                    {language === 'en' ? 'Forgot password?' : 'Lupa kata laluan?'}
                  </a>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-emerald-500 to-blue-600 hover:from-emerald-600 hover:to-blue-700 text-white font-medium py-3 transition-all duration-300 transform hover:scale-105"
              >
                {isLoading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    {language === 'en' ? 'Signing in...' : 'Memasuki...'}
                  </div>
                ) : (
                  <div className="flex items-center justify-center">
                    <CheckCircle className="h-5 w-5 mr-2" />
                    {t('auth.signIn')}
                  </div>
                )}
              </Button>
            </form>



          </div>
        </div>
      </div>
    </div>
  )
}