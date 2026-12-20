import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Goal } from '../../lib/supabase'
import { categories } from '../../types/goal'
import { Check, Plus, X } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'

interface GoalFormProps {
  formData: {
    name: string
    category: string
    target_amount: string
    target_date: string
    notes: string
  }
  editingGoal: Goal | null
  loading: boolean
  onSubmit: (e: React.FormEvent) => void
  onChange: (data: {
    name: string
    category: string
    target_amount: string
    target_date: string
    notes: string
  }) => void
  onCancel: () => void
}

const PRESET_AMOUNTS = ['10000', '25000', '50000', '100000', '250000']

export function GoalForm({
  formData,
  editingGoal,
  loading,
  onSubmit,
  onChange,
  onCancel,
}: GoalFormProps) {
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
      className="fixed inset-0 z-[60] flex items-end md:items-stretch md:justify-end bg-black/60 backdrop-blur-sm overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <AnimatePresence propagate>
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="goal-form-title"
          initial={isMobile ? { y: '100%' } : { x: '100%' }}
          animate={{ x: 0, y: 0 }}
          exit={isMobile ? { y: '100%' } : { x: '100%' }}
          transition={{ type: 'spring', stiffness: 340, damping: 34 }}
          className="w-full max-h-[90dvh] md:max-h-none md:h-full md:max-w-xl bg-white dark:bg-[#121520] border border-stone-200/90 dark:border-white/[0.08] rounded-t-2xl md:rounded-none md:rounded-l-2xl shadow-2xl overflow-y-auto"
        >
          <div className="flex items-center justify-between border-b border-stone-100 p-5 dark:border-white/[0.06] sm:p-6">
            <div>
              <h3 id="goal-form-title" className="text-lg font-semibold text-stone-900 dark:text-white">
                {editingGoal ? 'Edit goal' : 'New goal'}
              </h3>
              <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                Add a name, target, and optional deadline.
              </p>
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
            {/* Goal Name */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">
                Goal name *
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={formData.name}
                  onChange={e => onChange({ ...formData, name: e.target.value })}
                  placeholder="e.g. New car"
                  required
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm font-medium text-stone-900 transition-colors placeholder:text-stone-400 focus:border-emerald-500/60 focus:outline-none dark:border-white/[0.08] dark:bg-[#14161f] dark:text-white"
                />
              </div>
            </div>

            {/* Category & Target Date (2 columns) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">
                  Category
                </label>
                <select
                  value={formData.category}
                  onChange={e => onChange({ ...formData, category: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 transition-colors focus:border-emerald-500/60 focus:outline-none dark:border-white/[0.08] dark:bg-[#14161f] dark:text-white"
                >
                  <option value="">Select a category</option>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">
                  Target date
                </label>
                <input
                  type="date"
                  value={formData.target_date}
                  onChange={e => onChange({ ...formData, target_date: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 transition-colors focus:border-emerald-500/60 focus:outline-none dark:border-white/[0.08] dark:bg-[#14161f] dark:text-white"
                />
              </div>
            </div>

            {/* Target Amount */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300">
                  Target amount (MAD)
                </label>
              </div>

              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.target_amount}
                  onChange={e => onChange({ ...formData, target_amount: e.target.value })}
                  placeholder="0.00"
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
                    onClick={() => onChange({ ...formData, target_amount: preset })}
                    className="rounded-full border border-stone-200/60 bg-stone-100 px-2.5 py-1 text-xs text-stone-600 transition-colors hover:bg-stone-200 dark:border-white/[0.06] dark:bg-[#181b24] dark:text-stone-300 dark:hover:bg-white/[0.1]"
                  >
                    +{Number(preset).toLocaleString('en-US')}
                  </button>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300">
                Notes (optional)
              </label>
              <textarea
                value={formData.notes}
                onChange={e => onChange({ ...formData, notes: e.target.value })}
                rows={2}
                placeholder="Add any details about this goal"
                className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 transition-colors placeholder:text-stone-400 focus:border-emerald-500/60 focus:outline-none dark:border-white/[0.08] dark:bg-[#14161f] dark:text-white"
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
                disabled={loading}
                className="bank-button-primary"
              >
                {loading && <div className="w-3 h-3 rounded-full border-2 border-current border-t-transparent animate-spin" />}
                {!loading && (
                  <span className="bank-button-icon">
                    {editingGoal ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3 stroke-[2.75]" />}
                  </span>
                )}
                <span>{editingGoal ? 'Save changes' : 'Create goal'}</span>
              </button>
            </div>
          </form>
        </motion.div>
      </AnimatePresence>
    </motion.div>,
    document.body
  )
}
