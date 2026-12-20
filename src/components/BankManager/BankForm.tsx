import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Plus, X, Building2 } from 'lucide-react'
import { Bank, BankFormData } from '../../types/bank'
import { AnimatePresence, motion } from 'framer-motion'

interface BankFormProps {
  formData: BankFormData
  editingBank: Bank | null
  loading: boolean
  onSubmit: (e: React.FormEvent) => void
  onChange: (data: BankFormData) => void
  onCancel: () => void
}

export function BankForm({
  formData,
  editingBank,
  loading,
  onSubmit,
  onChange,
  onCancel
}: BankFormProps) {
  const isMobile = window.matchMedia('(max-width: 767px)').matches

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end bg-black/60 backdrop-blur-sm overflow-hidden"
    >
      <AnimatePresence propagate>
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bank-form-title"
          initial={isMobile ? { y: '100%' } : { x: '100%' }}
          animate={{ x: 0, y: 0 }}
          exit={isMobile ? { y: '100%' } : { x: '100%' }}
          transition={{ type: 'spring', stiffness: 340, damping: 34 }}
          className="w-full max-h-[90dvh] md:max-h-none md:h-full md:max-w-lg bg-white dark:bg-[#121520] border border-stone-200/90 dark:border-white/[0.08] rounded-t-2xl md:rounded-none md:rounded-l-2xl shadow-2xl overflow-y-auto"
        >
      {/* Header */}
      <div className="px-4 py-3 border-b border-stone-100 dark:border-white/[0.06] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#AECC14]/15 text-[#8AA30D] dark:text-[#AECC14] flex items-center justify-center">
            {editingBank ? (
              <Building2 className="w-4 h-4" />
            ) : (
              <Plus className="w-4 h-4 stroke-[2.5]" />
            )}
          </div>
          <div>
            <h3 id="bank-form-title" className="text-sm font-display font-bold text-stone-900 dark:text-white leading-tight">
              {editingBank ? 'Edit Bank' : 'New Bank'}
            </h3>
            <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-tight">
              {editingBank ? 'Update bank details' : 'Enter bank details below'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="p-1.5 rounded-lg text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-white/[0.06] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Form */}
      <form onSubmit={onSubmit} className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Bank Name */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
              Bank Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => onChange({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl text-xs bg-stone-50 dark:bg-[#181c2a] border border-stone-200 dark:border-white/[0.08] text-stone-900 dark:text-white placeholder:text-stone-400 focus:outline-none focus:border-[#AECC14] transition-colors"
              placeholder="e.g. CIH Bank"
              required
            />
          </div>

          {/* Balance */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
              Initial Balance (MAD) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={formData.balance}
              onChange={(e) => onChange({ ...formData, balance: parseFloat(e.target.value) || 0 })}
              className="w-full px-3 py-2 rounded-xl text-xs font-mono bg-stone-50 dark:bg-[#181c2a] border border-stone-200 dark:border-white/[0.08] text-stone-900 dark:text-white placeholder:text-stone-400 focus:outline-none focus:border-[#AECC14] transition-colors"
              placeholder="0.00"
              required
            />
          </div>
        </div>

        {/* Logo URL */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1.5">
            Logo URL <span className="font-normal lowercase text-stone-400">(optional)</span>
          </label>
          <input
            type="url"
            value={formData.logo}
            onChange={(e) => onChange({ ...formData, logo: e.target.value })}
            className="w-full px-3 py-2 rounded-xl text-xs bg-stone-50 dark:bg-[#181c2a] border border-stone-200 dark:border-white/[0.08] text-stone-900 dark:text-white placeholder:text-stone-400 focus:outline-none focus:border-[#AECC14] transition-colors"
            placeholder="https://example.com/logo.png"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-1">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold bg-stone-900 dark:bg-white text-white dark:text-stone-900 shadow-sm hover:bg-stone-800 dark:hover:bg-stone-100 active:scale-95 disabled:opacity-60 transition-all"
          >
            {loading ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                <span>Saving...</span>
              </>
            ) : (
              <span>{editingBank ? 'Update Bank' : 'Add Bank'}</span>
            )}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-full text-xs font-semibold bg-stone-100 dark:bg-white/[0.06] text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-white/[0.1] transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>
        </motion.div>
      </AnimatePresence>
    </motion.div>,
    document.body
  )
}
