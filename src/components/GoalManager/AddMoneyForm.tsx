import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Goal, Bank } from '../../lib/supabase'
import { Building2, X, Check } from 'lucide-react'
import { motion } from 'framer-motion'

interface AddMoneyFormProps {
  selectedObjective: Goal
  banks: Bank[]
  formData: {
    bank_id: string
    amount: string
    description: string
  }
  loading: boolean
  onSubmit: (e: React.FormEvent) => void
  onChange: (data: {
    bank_id: string
    amount: string
    description: string
  }) => void
  onCancel: () => void
}

const PRESET_AMOUNTS = ['500', '1000', '2500', '5000', '10000']

export function AddMoneyForm({
  selectedObjective,
  banks,
  formData,
  loading,
  onSubmit,
  onChange,
  onCancel,
}: AddMoneyFormProps) {
  const selectedBank = banks.find(b => b.id === formData.bank_id)
  const availableBalance = selectedBank ? Number(selectedBank.balance) : 0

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
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm sm:p-6"
    >
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-money-title"
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.2 }}
          className="my-4 max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-stone-200/90 bg-white shadow-2xl dark:border-white/[0.08] dark:bg-[#121520]"
        >
          <div className="flex items-center justify-between border-b border-stone-100 p-5 dark:border-white/[0.06] sm:p-6">
            <div>
              <h3 id="add-money-title" className="text-lg font-semibold text-stone-900 dark:text-white">
                Add money to {selectedObjective.name}
              </h3>
              <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">Choose an account and amount.</p>
            </div>

            <button
              onClick={onCancel}
              aria-label="Close"
              className="flex h-9 w-9 items-center justify-center rounded-full text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-white/[0.05] dark:hover:text-stone-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Form Content */}
          <form onSubmit={onSubmit} className="p-5 sm:p-6 space-y-4">
            <div>
              <label className="mb-1.5 flex items-center gap-1 text-sm font-medium text-stone-700 dark:text-stone-300">
                <Building2 className="w-3 h-3 text-stone-400" />
                <span>Bank account *</span>
              </label>

              <select
                value={formData.bank_id}
                onChange={e => onChange({ ...formData, bank_id: e.target.value })}
                required
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 transition-colors focus:border-emerald-500/60 focus:outline-none dark:border-white/[0.08] dark:bg-[#14161f] dark:text-white"
              >
                <option value="">Choose an account</option>
                {banks.map(bank => (
                  <option key={bank.id} value={bank.id}>
                    {bank.name} — {Number(bank.balance).toLocaleString('en-US', { minimumFractionDigits: 2 })} MAD
                  </option>
                ))}
              </select>

              {selectedBank && (
                <div className="mt-2 flex items-center justify-between rounded-lg border border-stone-200/60 bg-stone-100 px-3 py-1.5 text-sm dark:border-white/[0.06] dark:bg-[#161922]">
                  <span className="text-stone-500 dark:text-stone-400">Available balance:</span>
                  <span className="font-bold text-stone-800 dark:text-white tabular-num">
                    {availableBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })} MAD
                  </span>
                </div>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                  Amount (MAD) *
                </label>
              </div>

              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={availableBalance > 0 ? availableBalance : undefined}
                  value={formData.amount}
                  onChange={e => onChange({ ...formData, amount: e.target.value })}
                  placeholder="0.00"
                  required
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-3.5 pr-14 text-sm tabular-nums text-stone-900 transition-colors placeholder:text-stone-400 focus:border-emerald-500/60 focus:outline-none dark:border-white/[0.08] dark:bg-[#14161f] dark:text-white"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-stone-400">
                  MAD
                </span>
              </div>

              {/* Quick Presets */}
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs text-stone-400">Quick amounts:</span>
                {PRESET_AMOUNTS.map(preset => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onChange({ ...formData, amount: preset })}
                    className="rounded-full border border-stone-200/60 bg-stone-100 px-2.5 py-1 text-xs text-stone-600 transition-colors hover:bg-stone-200 dark:border-white/[0.06] dark:bg-[#181b24] dark:text-stone-300 dark:hover:bg-white/[0.1]"
                  >
                    +{Number(preset).toLocaleString('en-US')}
                  </button>
                ))}
                {availableBalance > 0 && (
                  <button
                    type="button"
                    onClick={() => onChange({ ...formData, amount: String(availableBalance) })}
                    className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-700 transition-colors hover:bg-emerald-500/20 dark:text-emerald-400"
                  >
                    Max ({availableBalance.toFixed(0)})
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">
                Description (optional)
              </label>
              <input
                type="text"
                value={formData.description}
                onChange={e => onChange({ ...formData, description: e.target.value })}
                placeholder="e.g. Monthly savings"
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 transition-colors placeholder:text-stone-400 focus:border-emerald-500/60 focus:outline-none dark:border-white/[0.08] dark:bg-[#14161f] dark:text-white"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100 dark:border-white/[0.06]">
              <button
                type="button"
                onClick={onCancel}
                className="bank-button-secondary min-h-0 px-4 py-2.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !formData.bank_id || !formData.amount}
                className="bank-button-primary gap-2"
              >
                {loading ? (
                  <div className="w-3 h-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
                ) : (
                  <span className="bank-button-icon">
                    <Check className="h-3 w-3" />
                  </span>
                )}
                <span>Add money</span>
              </button>
            </div>
          </form>
        </motion.div>
    </motion.div>,
    document.body
  )
}
