import { format, differenceInDays } from 'date-fns'
import { motion } from 'framer-motion'
import { Calendar, Check, Plus } from 'lucide-react'
import { Goal } from '../../lib/supabase'

interface GoalCardProps {
  goal: Goal
  index: number
  currentAmount: number
  showAmounts: boolean
  onEdit: () => void
  onDelete: () => void
  onAddMoney: () => void
  onManageAllocations: () => void
  onViewDetails?: () => void
}

function getDaysLeft(date: string | null | undefined): number | null {
  if (!date) return null
  const parsedDate = new Date(date)
  return Number.isNaN(parsedDate.getTime()) ? null : differenceInDays(parsedDate, new Date())
}

function formatTargetDate(date: string): string {
  const parsedDate = new Date(date)
  return Number.isNaN(parsedDate.getTime()) ? '' : format(parsedDate, 'MMM d, yyyy')
}

export function GoalCard({
  goal,
  index,
  currentAmount,
  showAmounts: globalShow,
  onAddMoney,
  onViewDetails,
}: GoalCardProps) {
  const showAmount = globalShow
  const amount = Number.isFinite(currentAmount) ? currentAmount : 0
  const target = Number(goal.target_amount || 0)
  const progress = target > 0 ? Math.max(0, Math.min((amount / target) * 100, 100)) : 0
  const isCompleted = target > 0 && amount >= target
  const daysLeft = getDaysLeft(goal.target_date)
  const targetDate = goal.target_date ? formatTargetDate(goal.target_date) : ''

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03, duration: 0.2 }}
      onClick={onViewDetails}
      className="cursor-pointer rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition-colors hover:border-emerald-500/40 dark:border-white/[0.08] dark:bg-[#121520]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <span className="text-xs text-stone-500 dark:text-stone-400">
              {goal.category || 'General'}
            </span>
            {isCompleted && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                <Check className="h-3 w-3" />
                Complete
              </span>
            )}
          </div>
          <h3 className="truncate text-base font-semibold text-stone-900 dark:text-white">
            {goal.name}
          </h3>
        </div>
      </div>

      <div className="mt-5 flex items-end justify-between gap-3">
        <div>
          <p className="text-xs text-stone-500 dark:text-stone-400">Saved</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-stone-900 dark:text-white">
            {showAmount ? amount.toLocaleString('en-US') : '••••••'}
            <span className="ml-1 text-xs font-normal text-stone-500">MAD</span>
          </p>
        </div>
        {target > 0 && (
          <div className="text-right">
            <p className="text-xs text-stone-500 dark:text-stone-400">Target</p>
            <p className="mt-1 text-sm font-medium tabular-nums text-stone-700 dark:text-stone-200">
              {showAmount ? `${target.toLocaleString('en-US')} MAD` : '••••••'}
            </p>
          </div>
        )}
      </div>

      {target > 0 ? (
        <div className="mt-4">
          <div className="mb-1.5 flex justify-between text-xs text-stone-500 dark:text-stone-400">
            <span>Progress</span>
            <span>{progress.toFixed(0)}%</span>
          </div>
          <div
            role="progressbar"
            aria-label={`${goal.name} progress`}
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 overflow-hidden rounded-full bg-stone-100 dark:bg-white/10"
          >
            <div
              className="h-full rounded-full bg-emerald-500 transition-[width]"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      ) : (
        <p className="mt-4 text-xs text-stone-500 dark:text-stone-400">No target set</p>
      )}

      <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 dark:border-white/[0.06]">
        {targetDate ? (
          <span className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
            <Calendar className="h-3.5 w-3.5" />
            {daysLeft !== null && daysLeft < 0 ? 'Past due' : targetDate}
          </span>
        ) : (
          <span className="text-xs text-stone-400">No deadline</span>
        )}
        <button
          type="button"
          onClick={event => {
            event.stopPropagation()
            onAddMoney()
          }}
          className="bank-button-secondary min-h-0 gap-1.5 px-2.5 py-1.5 text-xs"
        >
          <span className="bank-button-icon">
            <Plus className="h-3 w-3 stroke-[2.75]" />
          </span>
          Add money
        </button>
      </div>
    </motion.div>
  )
}
