import { Plus, X, Building2 } from 'lucide-react'
import { motion } from 'framer-motion'

interface BankHeaderProps {
  onAddClick: () => void
  isFormOpen?: boolean
}

export function BankHeader({ onAddClick, isFormOpen = false }: BankHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white dark:bg-[#121520] border border-stone-200/90 dark:border-white/[0.08] shadow-sm"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-[#AECC14]/15 dark:bg-[#AECC14]/15 text-[#8AA30D] dark:text-[#AECC14] flex items-center justify-center flex-shrink-0">
          <Building2 className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-display font-bold text-stone-900 dark:text-white leading-tight truncate">
            Bank Accounts
          </h2>
          <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-tight truncate mt-0.5">
            Add or manage your banks
          </p>
        </div>
      </div>

      <motion.button
        type="button"
        onClick={onAddClick}
        whileTap={{ scale: 0.95 }}
        className={`flex items-center gap-2 pl-2 pr-3.5 py-1.5 rounded-full text-xs font-semibold flex-shrink-0 transition-all ${
          isFormOpen
            ? 'bg-stone-100 dark:bg-white/10 text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-white/10 hover:bg-stone-200/80 dark:hover:bg-white/15'
            : 'bg-stone-900 dark:bg-white text-white dark:text-stone-900 shadow-sm hover:bg-stone-800 dark:hover:bg-stone-100'
        }`}
      >
        {isFormOpen ? (
          <>
            <span className="w-5 h-5 rounded-full bg-stone-200 dark:bg-white/15 flex items-center justify-center">
              <X className="w-3 h-3" />
            </span>
            <span>Close</span>
          </>
        ) : (
          <>
            <span className="w-5 h-5 rounded-full bg-[#AECC14] text-stone-950 flex items-center justify-center">
              <Plus className="w-3 h-3 stroke-[2.75]" />
            </span>
            <span>Add Bank</span>
          </>
        )}
      </motion.button>
    </motion.div>
  )
}
