import { ReactNode, useState, useEffect, useRef } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useDarkMode } from '../hooks/useDarkMode'

import {
  LayoutDashboard,
  Target,
  Building2,
  ArrowDownCircle,
  History,
  LogOut,
  Moon,
  Sun,
  ChevronLeft,
  Settings,
  Bell,
  Search,
  Wallet,
  ArrowRight,
  Zap,
  Award
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

interface LayoutProps {
  children: ReactNode
}

type ActiveTab = 'overview' | 'goals' | 'banks' | 'transactions' | 'history'

const navigationItems = [
  { id: 'overview' as const, label: 'Overview', icon: LayoutDashboard },
  { id: 'goals' as const, label: 'Goals', icon: Target },
  { id: 'banks' as const, label: 'Banks', icon: Building2 },
  { id: 'transactions' as const, label: 'Withdraw', icon: ArrowDownCircle },
  { id: 'history' as const, label: 'History', icon: History },
]

const mobileNavigationItems = [
  { id: 'overview' as const, label: 'Overview', icon: LayoutDashboard },
  { id: 'banks' as const, label: 'Banks', icon: Building2 },
  { id: 'goals' as const, label: 'Goals', icon: Target },
  { id: 'transactions' as const, label: 'Withdraw', icon: ArrowDownCircle },
  { id: 'history' as const, label: 'History', icon: History },
]

export function Layout({ children }: LayoutProps) {
  const { user, signOut } = useAuth()
  const { isDark: isDarkMode, toggleTheme: toggleDarkMode } = useDarkMode()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview')
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false)
  const sidebarRef = useRef<HTMLDivElement>(null)
  const avatarMenuRef = useRef<HTMLDivElement>(null)

  // Scroll to top on tab change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [activeTab])

  // Dispatch tab change event
  const handleTabChange = (tabId: ActiveTab) => {
    setActiveTab(tabId)
    window.dispatchEvent(new CustomEvent('tabChange', { detail: tabId }))
    setMobileMenuOpen(false)
  }

  // Close mobile menu on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (sidebarRef.current && !sidebarRef.current.contains(event.target as Node)) {
        setMobileMenuOpen(false)
      }
    }
    if (mobileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [mobileMenuOpen])

  // Close avatar menu on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (avatarMenuRef.current && !avatarMenuRef.current.contains(event.target as Node)) {
        setAvatarMenuOpen(false)
      }
    }
    if (avatarMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [avatarMenuOpen])

  // Listen for external tab change requests
  useEffect(() => {
    const handleNavigateToDCA = () => handleTabChange('overview')
    const handleNavigateToSTOCKS = () => handleTabChange('overview')

    window.addEventListener('navigateToDCA', handleNavigateToDCA)
    window.addEventListener('navigateToSTOCKS', handleNavigateToSTOCKS)
    return () => {
      window.removeEventListener('navigateToDCA', handleNavigateToDCA)
      window.removeEventListener('navigateToSTOCKS', handleNavigateToSTOCKS)
    }
  }, [])

  const userInitials = user?.email?.split('@')[0]?.slice(0, 2)?.toUpperCase() || 'U'
  const userName = user?.email?.split('@')[0] || 'User'

  return (
    <div className="min-h-screen bg-[#eaecf0] dark:bg-[#0b0d14]">
      {/* Desktop Sidebar */}
      <aside
        ref={sidebarRef}
        className={`fixed left-0 top-0 h-full z-40 hidden lg:flex flex-col transition-all duration-300 ease-out
          ${sidebarCollapsed ? 'w-20' : 'w-72'}
          bg-white dark:bg-[#0f121b] border-r border-stone-200/90 dark:border-white/[0.08] shadow-sm`}
      >
        {/* Logo Area */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-stone-200/80 dark:border-white/[0.06]">
          <motion.div
            className="flex items-center gap-3"
            initial={false}
            animate={{ opacity: sidebarCollapsed ? 0 : 1 }}
          >
            <div className="w-10 h-10 rounded-xl bg-stone-900 dark:bg-[#12141c] border border-amber-500/30 flex items-center justify-center shadow-md">
              <Wallet className="w-5 h-5 text-amber-400" />
            </div>
            {!sidebarCollapsed && (
              <div className="flex flex-col">
                <span className="font-display font-bold text-base text-stone-900 dark:text-white leading-tight">
                  FinanceFlow
                </span>
                <span className="text-[10px] font-mono tracking-widest text-amber-600 dark:text-amber-400 uppercase">
                  Private Ledger
                </span>
              </div>
            )}
          </motion.div>
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-2 rounded-lg hover:bg-stone-100 dark:hover:bg-white/[0.05] transition-colors"
          >
            <ChevronLeft className={`w-5 h-5 text-stone-400 transition-transform duration-300 ${sidebarCollapsed ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
          {navigationItems.map((item) => {
            const Icon = item.icon
            const isActive = activeTab === item.id
            return (
              <motion.button
                key={item.id}
                onClick={() => handleTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative
                  ${isActive
                    ? 'bg-stone-900 dark:bg-[#141620] text-amber-400 border border-amber-500/20 shadow-sm'
                    : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-white/[0.04] hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.98 }}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeIndicator"
                    className="absolute left-0 w-1 h-6 bg-amber-400 rounded-r-full"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-amber-400' : 'text-stone-400'}`} />
                {!sidebarCollapsed && (
                  <span className="font-medium text-xs truncate">{item.label}</span>
                )}
                {sidebarCollapsed && (
                  <div className="absolute left-full ml-2 px-2.5 py-1 bg-stone-900 dark:bg-stone-800 text-white text-xs rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all whitespace-nowrap z-50 shadow-lg border border-white/10 font-mono">
                    {item.label}
                  </div>
                )}
              </motion.button>
            )
          })}
        </nav>

        {/* User Section */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">

          {/* --- NOVANTEK POWERED BANNER --- */}
          <motion.a
            href="https://www.novaytek.com/"
            target="_blank"
            rel="noopener noreferrer"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`group relative overflow-hidden flex items-center bg-gradient-to-br from-[#1a1a2e] to-[#16213e] dark:from-indigo-950 dark:to-slate-950 rounded-2xl p-3 shadow-lg shadow-indigo-500/10 transition-all ${sidebarCollapsed ? 'justify-center h-12' : 'justify-between min-h-[64px]'
              }`}
          >
            {/* Decorative Glowing Pulse */}
            <div className="absolute top-0 right-0 w-24 h-24 bg-primary-500/10 blur-[40px] -mr-10 -mt-10 group-hover:bg-primary-500/20 transition-all duration-500" />

            <div className="flex items-center gap-3">
              {/* Tiny icon-only version for Collapsed state */}
              <div className="flex-shrink-0 w-6 flex items-center justify-center">
                <Zap className="w-4 h-4 text-primary-400 group-hover:animate-pulse" />
              </div>

              {!sidebarCollapsed && (
                <div className="flex flex-col">
                  <span className="text-[9px] uppercase tracking-[0.2em] font-bold text-slate-500 leading-tight">
                    Powered By
                  </span>
                  <span>NOVAYTEK</span>

                </div>
              )}
            </div>

            {!sidebarCollapsed && (
              <div className="bg-white/10 p-1.5 rounded-lg backdrop-blur-md border border-white/5 opacity-0 group-hover:opacity-100 transform translate-x-2 group-hover:translate-x-0 transition-all duration-300">
                <ArrowRight size={14} className="text-white" />
              </div>
            )}
          </motion.a>

          {/* Visa Solvency Document Quick Action */}
          <button
            onClick={() => {
              handleTabChange('overview')
              setTimeout(() => window.dispatchEvent(new CustomEvent('openVisaModal')), 80)
            }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-amber-600 dark:text-amber-400 bg-amber-500/5 hover:bg-amber-500/15 border border-amber-500/20 transition-all ${sidebarCollapsed ? 'justify-center' : ''}`}
            title="Visa Proof of Funds & Solvency Declaration"
          >
            <div className="p-1 rounded-lg bg-amber-500/20 text-amber-500">
              <Award className="w-4 h-4" />
            </div>
            {!sidebarCollapsed && (
              <span className="font-semibold text-xs tracking-wide">Visa Statement PDF</span>
            )}
          </button>

          {/* Theme Toggle */}
          <button
            onClick={toggleDarkMode}
            className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
          >
            {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            {!sidebarCollapsed && (
              <span className="font-medium text-sm">{isDarkMode ? 'Light Mode' : 'Dark Mode'}</span>
            )}
          </button>

          {/* User Info Container */}
          <div className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border border-stone-200/70 dark:border-white/[0.06] bg-stone-50/50 dark:bg-[#12141c]/50 ${sidebarCollapsed ? 'justify-center' : ''}`}>
            <div className="w-9 h-9 rounded-full bg-stone-900 dark:bg-[#161924] border border-amber-500/30 flex items-center justify-center text-amber-400 font-mono font-bold text-xs shadow-sm flex-shrink-0">
              {userInitials}
            </div>
            {!sidebarCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-stone-900 dark:text-stone-100 text-xs truncate leading-tight font-mono">
                  {userName}
                </p>
                <p className="text-[10px] text-stone-400 dark:text-stone-500 truncate mt-0.5">
                  {user?.email}
                </p>
              </div>
            )}
          </div>

          {/* Sign Out */}
          <button
            onClick={signOut}
            className="w-full group flex items-center gap-3 px-3 py-3 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-red-50 dark:hover:bg-red-950/20 hover:text-red-600 dark:hover:text-red-400 transition-all"
          >
            <div className="p-1 rounded-lg group-hover:bg-red-100 dark:group-hover:bg-red-900/30 transition-colors">
              <LogOut className="w-4 h-4" />
            </div>
            {!sidebarCollapsed && <span className="font-semibold text-sm">Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 h-20 rounded-b-3xl bg-gradient-to-br from-[#B8D41E] via-[#AECC14] to-[#8AA30D] text-white border-b border-[#8AA30D]/40 shadow-md shadow-[#AECC14]/20 z-40 flex items-center justify-between px-5">
        <button
          onClick={toggleDarkMode}
          className="p-2 rounded-full text-white hover:bg-white/15 transition-colors"
        >
          {isDarkMode ? <Sun className="w-4 h-4 text-white" /> : <Moon className="w-4 h-4 text-white" />}
        </button>

        <h1 className="font-display font-semibold text-white text-sm">
          {activeTab === 'overview' ? 'Terminal' : navigationItems.find(item => item.id === activeTab)?.label}
        </h1>

        <div className="relative" ref={avatarMenuRef}>
          <div
            onClick={() => setAvatarMenuOpen(v => !v)}
            className="w-9 h-9 rounded-full bg-white/20 border-2 border-white/60 flex items-center justify-center text-white font-mono font-semibold text-xs cursor-pointer shadow-sm hover:bg-white/30 transition-colors"
          >
            {userInitials}
          </div>

          <AnimatePresence>
            {avatarMenuOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.92, y: -6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92, y: -6 }}
                transition={{ duration: 0.15, ease: 'easeOut' }}
                className="absolute right-0 top-11 w-52 bg-white dark:bg-[#11131a] rounded-xl shadow-xl border border-stone-200 dark:border-white/[0.08] overflow-hidden z-50 font-mono"
              >
                {/* User info */}
                <div className="px-4 py-3 border-b border-stone-100 dark:border-white/[0.06]">
                  <p className="text-xs font-bold text-stone-900 dark:text-white truncate">{userName}</p>
                  <p className="text-[10px] text-stone-400 truncate mt-0.5">{user?.email}</p>
                </div>
                {/* Visa Statement */}
                <button
                  onClick={() => {
                    setAvatarMenuOpen(false)
                    handleTabChange('overview')
                    setTimeout(() => window.dispatchEvent(new CustomEvent('openVisaModal')), 80)
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/20 transition-colors border-b border-stone-100 dark:border-white/[0.06]"
                >
                  <Award className="w-3.5 h-3.5" />
                  Visa Statement (PDF)
                </button>
                {/* Log out */}
                <button
                  onClick={() => { setAvatarMenuOpen(false); signOut() }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Log out
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Main Content Area */}
      <main className={`min-h-screen transition-all duration-300 ${sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-72'} pt-20 lg:pt-0 pb-24 lg:pb-0`}>
        {/* Desktop Top Bar */}
        <div className="hidden lg:flex h-20 rounded-b-3xl items-center px-6 border-b border-[#8AA30D]/40 bg-gradient-to-br from-[#B8D41E] via-[#AECC14] to-[#8AA30D] text-white shadow-md shadow-[#AECC14]/20 sticky top-0 z-30">
          <div className="flex-1" />

          <div className="flex-1 flex items-center justify-end gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/80" />
              <input
                type="text"
                placeholder="Search assets, banks, goals..."
                className="pl-9 pr-4 py-1.5 w-64 bg-white/20 border border-white/30 rounded-xl text-xs text-white placeholder:text-white/75 focus:outline-none focus:bg-white/25 focus:border-white/60 font-mono transition-all"
              />
            </div>

            {/* Notifications */}
            <button className="relative p-2 rounded-xl text-white hover:bg-white/15 transition-colors">
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-white rounded-full"></span>
            </button>

            {/* Settings */}
            <button className="p-2 rounded-xl text-white hover:bg-white/15 transition-colors">
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Page Content */}
        <div className="p-4 lg:p-6">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 rounded-t-2xl bg-white dark:bg-[#0f121b] border-t border-stone-200/90 dark:border-white/[0.08] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.35)]">
        <div className="grid grid-cols-5 items-end h-[68px] px-1 pb-2.5">
          {mobileNavigationItems.map((item) => {
            const Icon = item.icon
            const isActive = activeTab === item.id
            const isGoal = item.id === 'goals'

            if (isGoal) {
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabChange(item.id)}
                  className="flex flex-col items-center justify-end gap-1.5 focus:outline-none"
                >
                  <motion.div
                    whileTap={{ scale: 0.92 }}
                    className={`w-14 h-14 -mt-7 rounded-full flex items-center justify-center text-white border-4 border-white dark:border-[#0f121b] transition-all ${
                      isActive ? 'ring-2 ring-[#E7332A]/40 scale-105' : ''
                    }`}
                    style={{
                      backgroundColor: '#E7332A',
                      boxShadow: '0 8px 20px rgba(231, 51, 42, 0.4)',
                    }}
                  >
                    <Icon className="w-6 h-6" />
                  </motion.div>
                  <span
                    className={`text-[10px] leading-none font-semibold ${
                      isActive ? 'text-[#E7332A]' : 'text-stone-500 dark:text-stone-400'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              )
            }

            return (
              <motion.button
                key={item.id}
                onClick={() => handleTabChange(item.id)}
                whileTap={{ scale: 0.92 }}
                className={`flex flex-col items-center justify-end gap-1.5 focus:outline-none transition-colors ${
                  isActive
                    ? 'text-[#8AA30D] dark:text-[#AECC14]'
                    : 'text-stone-400 dark:text-stone-500 hover:text-stone-600 dark:hover:text-stone-300'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium leading-none">{item.label}</span>
              </motion.button>
            )
          })}
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="lg:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="lg:hidden fixed left-0 top-0 h-full w-72 bg-white dark:bg-slate-800 shadow-xl z-50"
            >
              {/* Mobile sidebar content */}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
