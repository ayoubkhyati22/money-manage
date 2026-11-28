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
  Menu,
  X,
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

export function Layout({ children }: LayoutProps) {
  const { user, signOut } = useAuth()
  const { isDark: isDarkMode, toggleTheme: toggleDarkMode } = useDarkMode()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview')
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false)
  const [mobileFloatMenuOpen, setMobileFloatMenuOpen] = useState(false)
  const sidebarRef = useRef<HTMLDivElement>(null)
  const avatarMenuRef = useRef<HTMLDivElement>(null)
  const floatMenuRef = useRef<HTMLDivElement>(null)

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

  useEffect(() => {
    if (!mobileFloatMenuOpen) return
    const handler = (e: MouseEvent) => {
      if (floatMenuRef.current && !floatMenuRef.current.contains(e.target as Node)) {
        setMobileFloatMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [mobileFloatMenuOpen])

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
            <div className="w-9 h-9 rounded-xl bg-stone-900 dark:bg-[#161924] border border-amber-500/30 flex items-center justify-center text-amber-400 font-mono font-bold text-xs shadow-sm flex-shrink-0">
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
      <header className="lg:hidden fixed top-0 left-0 right-0 h-14 bg-white/95 dark:bg-[#0f121b]/95 backdrop-blur-md border-b border-stone-200/90 dark:border-white/[0.08] z-40 flex items-center justify-between px-4">
        <button
          onClick={toggleDarkMode}
          className="p-2 rounded-lg hover:bg-stone-100 dark:hover:bg-white/[0.05] transition-colors"
        >
          {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-stone-600" />}
        </button>

        <h1 className="font-display font-semibold text-stone-900 dark:text-white text-sm">
          {activeTab === 'overview' ? 'Terminal' : navigationItems.find(item => item.id === activeTab)?.label}
        </h1>

        <div className="relative" ref={avatarMenuRef}>
          <div
            onClick={() => setAvatarMenuOpen(v => !v)}
            className="w-8 h-8 rounded-lg bg-stone-900 dark:bg-[#161924] border border-amber-500/30 flex items-center justify-center text-amber-400 font-mono font-semibold text-xs cursor-pointer"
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
                className="absolute right-0 top-10 w-52 bg-white dark:bg-[#11131a] rounded-xl shadow-xl border border-stone-200 dark:border-white/[0.08] overflow-hidden z-50 font-mono"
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
      <main className={`min-h-screen transition-all duration-300 ${sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-72'} pt-16 lg:pt-0 pb-24 lg:pb-0`}>
        {/* Desktop Top Bar */}
        <div className="hidden lg:flex h-14 items-center px-6 border-b border-stone-200/90 dark:border-white/[0.08] bg-white/90 dark:bg-[#0f121b]/90 backdrop-blur-md sticky top-0 z-30">
          <div className="flex-1" />

          <div className="flex-1 flex items-center justify-end gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-400" />
              <input
                type="text"
                placeholder="Search assets, banks, goals..."
                className="pl-9 pr-4 py-1.5 w-64 bg-stone-100/80 dark:bg-[#14161f] border border-stone-200/80 dark:border-white/[0.08] rounded-xl text-xs text-stone-900 dark:text-white placeholder:text-stone-400 focus:outline-none focus:border-amber-500/50 font-mono transition-all"
              />
            </div>

            {/* Notifications */}
            <button className="relative p-2 rounded-xl text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-white/[0.05] transition-colors">
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-amber-500 rounded-full"></span>
            </button>

            {/* Settings */}
            <button className="p-2 rounded-xl text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-white/[0.05] transition-colors">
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
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 pointer-events-none">
        <div className="flex items-end justify-between px-4 pb-5 gap-3 pointer-events-none">

          {/* Left glass pill */}
          <div className="pointer-events-auto flex items-center gap-0.5 px-1.5 py-1.5 rounded-2xl backdrop-blur-xl bg-white/70 dark:bg-slate-800/70 border border-white/50 dark:border-slate-700/50 shadow-glass dark:shadow-glass-dark">
            {navigationItems.slice(0, 3).map((item) => {
              const Icon = item.icon
              const isActive = activeTab === item.id
              return (
                <motion.button
                  key={item.id}
                  onClick={() => handleTabChange(item.id)}
                  className={`relative flex flex-col items-center gap-1 py-2 px-3 rounded-xl transition-all ${isActive
                      ? 'text-primary-600 dark:text-primary-400'
                      : 'text-slate-500 dark:text-slate-400'
                    }`}
                  whileTap={{ scale: 0.93 }}
                >
                  {isActive && (
                    <motion.div
                      layoutId="mobileActiveTab"
                      className="absolute inset-0 bg-primary-100 dark:bg-primary-900/40 rounded-xl"
                      transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                    />
                  )}
                  <Icon className={`w-5 h-5 relative z-10 ${isActive ? 'text-primary-500' : ''}`} />
                  <span className={`text-[10px] font-medium relative z-10 leading-none ${isActive ? 'text-primary-600 dark:text-primary-400' : ''}`}>
                    {item.label}
                  </span>
                </motion.button>
              )
            })}
          </div>

          {/* Center — active secondary tab badge (Withdraw or History) */}
          <AnimatePresence mode="wait">
            {(activeTab === 'transactions' || activeTab === 'history') && (() => {
              const item = navigationItems.find(n => n.id === activeTab)!
              const Icon = item.icon
              return (
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, scale: 0.7, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.7, y: 10 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                  className="pointer-events-auto flex flex-col items-center gap-1 px-4 py-2.5 rounded-2xl backdrop-blur-xl bg-primary-500/90 dark:bg-primary-600/90 border border-primary-400/50 shadow-[0_0_20px_rgba(99,102,241,0.35)] text-white"
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-semibold leading-none">{item.label}</span>
                </motion.div>
              )
            })()}
          </AnimatePresence>

          {/* Right — premium circular Menu button with popup */}
          <div ref={floatMenuRef} className="pointer-events-auto relative flex-shrink-0">

            {/* Popup: Withdraw & History */}
            <AnimatePresence>
              {mobileFloatMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8, y: 16 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.8, y: 16 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  className="absolute bottom-full right-0 mb-3 flex flex-col gap-2"
                >
                  {navigationItems.slice(3).map((item, i) => {
                    const Icon = item.icon
                    const isActive = activeTab === item.id
                    return (
                      <motion.button
                        key={item.id}
                        initial={{ opacity: 0, x: 12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.06 }}
                        onClick={() => { handleTabChange(item.id); setMobileFloatMenuOpen(false) }}
                        className={`flex items-center gap-2.5 pl-3 pr-4 py-2.5 rounded-xl backdrop-blur-xl border transition-all ${isActive
                            ? 'bg-stone-900 border-amber-500/50 text-amber-400 shadow-lg'
                            : 'bg-white/90 dark:bg-[#11131a]/90 border-stone-200 dark:border-white/[0.08] text-stone-700 dark:text-stone-200 shadow-sm'
                          }`}
                        whileTap={{ scale: 0.92 }}
                      >
                        <Icon className="w-4 h-4 flex-shrink-0" />
                        <span className="text-xs font-mono font-medium">{item.label}</span>
                      </motion.button>
                    )
                  })}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Sovereign circle button */}
            <motion.button
              onClick={() => setMobileFloatMenuOpen(prev => !prev)}
              className="relative w-13 h-13 sm:w-14 sm:h-14 rounded-full flex items-center justify-center text-amber-400 overflow-hidden border border-amber-500/30"
              style={{
                background: 'linear-gradient(135deg, #181b24 0%, #0d0f15 100%)',
                boxShadow: mobileFloatMenuOpen
                  ? '0 0 0 2px rgba(197,160,89,0.5), 0 8px 24px rgba(0,0,0,0.6)'
                  : '0 0 0 1px rgba(197,160,89,0.2), 0 6px 18px rgba(0,0,0,0.5)',
              }}
              whileTap={{ scale: 0.88 }}
              animate={{ rotate: mobileFloatMenuOpen ? 90 : 0 }}
              transition={{ type: 'spring', stiffness: 350, damping: 22 }}
            >
              <span className="absolute inset-0 rounded-full border border-white/5 pointer-events-none" />
              <AnimatePresence mode="wait">
                {mobileFloatMenuOpen ? (
                  <motion.span key="x" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }}>
                    <X className="w-5 h-5 text-amber-400" />
                  </motion.span>
                ) : (
                  <motion.span key="menu" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }}>
                    <Menu className="w-5 h-5 text-amber-400" />
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </div>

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
