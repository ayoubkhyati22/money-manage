import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Eye,
  EyeOff,
  Edit2,
  Trash2,
  Building2,
  Check,
  AlertTriangle,
  ArrowUpCircle,
  ArrowDownCircle,
  History,
} from 'lucide-react'
import { Goal, Bank } from '../../lib/supabase'
import { format, differenceInDays } from 'date-fns'
import type { Allocation, GoalTransaction } from '../../types/goal'
import { categories } from '../../types/goal'
import { goalService } from '../../services/goalService'
import { toast } from '../../lib/toast'

function safeFormatDate(dateStr: string | null | undefined, fmt: string = 'MMMM dd, yyyy'): string {
  if (!dateStr) return ''
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return ''
    return format(d, fmt)
  } catch {
    return ''
  }
}

function safeDaysLeft(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return null
    return differenceInDays(d, new Date())
  } catch {
    return null
  }
}

type View = 'detail' | 'add-money' | 'edit' | 'allocations' | 'transactions' | 'confirm-delete'

interface GoalDetailPageProps {
  goal: Goal
  currentAmount: number
  showAmounts: boolean
  allocations: Allocation[]
  loadingAllocations: boolean
  banks: Bank[]
  submitting: boolean
  onBack: () => void
  onAddMoney: (bankId: string, amount: number, description: string) => Promise<void>
  onSaveEdit: (data: {
    name: string
    category: string | null
    target_amount: number | null
    target_date: string | null
    notes: string
  }) => Promise<void>
  onConfirmDelete: () => Promise<void>
  onDeleteAllocation: (allocation: Allocation) => Promise<void>
}

const inputCls =
  'w-full rounded-xl border border-stone-200 dark:border-white/[0.08] bg-stone-50 dark:bg-[#14161f] px-3.5 py-2.5 text-sm text-stone-900 dark:text-white placeholder:text-stone-400 focus:outline-none focus:border-emerald-500/60 transition-colors'
const labelCls = 'mb-1.5 block text-sm font-medium text-stone-700 dark:text-stone-300'

const slide = {
  enter: (d: number) => ({ x: d > 0 ? 40 : -40, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (d: number) => ({ x: d > 0 ? -40 : 40, opacity: 0 }),
}

export function GoalDetailPage({
  goal,
  currentAmount,
  showAmounts,
  allocations,
  loadingAllocations,
  banks,
  submitting,
  onBack,
  onAddMoney,
  onSaveEdit,
  onConfirmDelete,
  onDeleteAllocation,
}: GoalDetailPageProps) {
  const [view, setView] = useState<View>('detail')
  const [dir, setDir] = useState(1)

  // Form states
  const [addForm, setAddForm] = useState({ bank_id: '', amount: '', description: '' })
  const [editForm, setEditForm] = useState({
    name: '',
    category: '',
    target_amount: '',
    target_date: '',
    notes: '',
  })
  const [confirmDeleteAlloc, setConfirmDeleteAlloc] = useState<string | null>(null)
  const [localShow, setLocalShow] = useState(showAmounts)
  const [transactions, setTransactions] = useState<GoalTransaction[]>([])
  const [loadingTransactions, setLoadingTransactions] = useState(false)

  // Reset to detail when goal changes
  useEffect(() => {
    setView('detail')
    setDir(1)
  }, [goal.id])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [view, goal.id])

  // Load transactions when navigating to that view
  useEffect(() => {
    if (view !== 'transactions') return
    setLoadingTransactions(true)
    goalService
      .loadGoalTransactions(goal.id)
      .then(setTransactions)
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : String(err)
        toast.error(msg)
      })
      .finally(() => setLoadingTransactions(false))
  }, [view, goal.id])

  // Pre-fill edit form
  useEffect(() => {
    if (view !== 'edit') return
    setEditForm({
      name: goal.name,
      category: goal.category || '',
      target_amount: goal.target_amount ? String(goal.target_amount) : '',
      target_date: safeFormatDate(goal.target_date, 'yyyy-MM-dd'),
      notes: goal.notes || '',
    })
  }, [view, goal])

  const goTo = (next: View) => {
    setDir(1)
    setView(next)
  }

  const back = () => {
    setDir(-1)
    setView('detail')
  }

  // Calculations
  const safeCurrent = typeof currentAmount === 'number' && !isNaN(currentAmount) ? currentAmount : 0
  const target = goal.target_amount ? Number(goal.target_amount) : 0
  const progress = target > 0 ? Math.max(0, Math.min((safeCurrent / target) * 100, 100)) : 0
  const isCompleted = progress >= 100
  const remaining = target > 0 ? Math.max(target - safeCurrent, 0) : null
  const daysLeft = safeDaysLeft(goal.target_date)

  const formatMAD = (amount: number, digits = 0) => {
    if (!localShow) return '••••••'
    return amount.toLocaleString('en-US', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    })
  }

  const submitAddMoney = async (e: React.FormEvent) => {
    e.preventDefault()
    const amt = parseFloat(addForm.amount)
    if (!addForm.bank_id || isNaN(amt) || amt <= 0) {
      toast.error('Please specify a valid bank and amount')
      return
    }
    try {
      await onAddMoney(addForm.bank_id, amt, addForm.description)
      toast.success(`${amt.toFixed(2)} MAD allocated to ${goal.name}!`)
      setAddForm({ bank_id: '', amount: '', description: '' })
      back()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      toast.error(msg)
    }
  }

  const submitEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editForm.name.trim()) {
      toast.error('Goal name is required')
      return
    }
    try {
      await onSaveEdit({
        name: editForm.name.trim(),
        category: editForm.category || null,
        target_amount: editForm.target_amount ? parseFloat(editForm.target_amount) : null,
        target_date: editForm.target_date || null,
        notes: editForm.notes,
      })
      toast.success('Goal updated successfully!')
      back()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      toast.error(msg)
    }
  }

  const submitDelete = async () => {
    try {
      await onConfirmDelete()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      toast.error(msg)
    }
  }

  const deleteAlloc = async (a: Allocation) => {
    try {
      await onDeleteAllocation(a)
      toast.success('Allocation removed!')
      setConfirmDeleteAlloc(null)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      toast.error(msg)
    }
  }

  // Sub-view header
  const SubHeader = ({ title, subtitle }: { title: string; subtitle?: string }) => (
    <div className="flex items-center gap-3 px-1 mb-6">
      <button
        onClick={back}
        className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-stone-200/80 bg-stone-100 transition-colors hover:bg-stone-200 dark:border-white/[0.08] dark:bg-[#161a24] dark:hover:bg-white/[0.05]"
      >
        <ChevronLeft className="w-4 h-4 text-stone-600 dark:text-stone-300" />
      </button>
      <div className="min-w-0">
        <p className="text-base font-display font-bold text-stone-900 dark:text-white leading-tight">
          {title}
        </p>
        {subtitle && <p className="mt-0.5 truncate text-sm text-stone-500 dark:text-stone-400">{subtitle}</p>}
      </div>
    </div>
  )

  const renderView = () => {
    switch (view) {
      // ── DETAIL ────────────────────────────────────────────────────────────
      case 'detail':
        return (
          <div className="space-y-5">
            {/* Navigation Header */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200/90 bg-white p-3 shadow-sm dark:border-white/[0.08] dark:bg-[#121520] sm:p-4">
              <button
                onClick={onBack}
                className="flex items-center gap-2 text-sm text-stone-500 transition-colors hover:text-stone-900 dark:hover:text-stone-100"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-200/80 bg-stone-100 dark:border-white/[0.08] dark:bg-[#161a24]">
                  <ChevronLeft className="w-4 h-4 text-stone-600 dark:text-stone-300" />
                </div>
                <span>Back to goals</span>
              </button>

              <button
                onClick={() => setLocalShow(v => !v)}
                className="bank-button-secondary min-h-0 gap-1.5 px-3 py-1.5 text-xs"
              >
                {localShow ? <EyeOff className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Eye className="w-3.5 h-3.5 text-stone-400" />}
                <span>{localShow ? 'Mask' : 'Reveal'}</span>
              </button>
            </div>

            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#121520]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs text-stone-600 dark:bg-white/[0.06] dark:text-stone-300">
                      {goal.category || 'General'}
                    </span>
                    {isCompleted && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                        <Check className="h-3 w-3" />
                        Complete
                      </span>
                    )}
                  </div>
                  <h2 className="mt-3 break-words text-3xl font-semibold text-stone-900 dark:text-white sm:text-4xl">{goal.name}</h2>
                  {goal.target_date && safeFormatDate(goal.target_date) && (
                    <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                      {daysLeft !== null && daysLeft < 0 ? 'Past due · ' : 'Due '}
                      {safeFormatDate(goal.target_date)}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-sm text-stone-500 dark:text-stone-400">Saved</p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums text-stone-900 dark:text-white">
                    {formatMAD(currentAmount)} <span className="text-sm font-normal text-stone-500">MAD</span>
                  </p>
                </div>
                <div>
                  <p className="text-sm text-stone-500 dark:text-stone-400">Target</p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums text-stone-900 dark:text-white">
                    {target > 0 ? formatMAD(target) : 'Not set'}
                    {target > 0 && <span className="ml-1 text-sm font-normal text-stone-500">MAD</span>}
                  </p>
                </div>
              </div>

              {target > 0 && (
                <div className="mt-5">
                  <div className="mb-1.5 flex justify-between text-sm text-stone-500 dark:text-stone-400">
                    <span>Progress</span>
                    <span>{progress.toFixed(0)}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-stone-100 dark:bg-white/10">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${progress}%` }} />
                  </div>
                  <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
                    {remaining !== null && remaining > 0
                      ? `${formatMAD(remaining)} MAD left to reach your goal`
                      : 'You reached your goal.'}
                  </p>
                </div>
              )}
            </section>

            {/* Notes Section (if any) */}
            {goal.notes && (
              <div className="p-4 rounded-2xl bg-white dark:bg-[#121520] border border-stone-200/90 dark:border-white/[0.08] shadow-sm">
                <span className={labelCls}>Notes</span>
                <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed mt-1 whitespace-pre-wrap">
                  {goal.notes}
                </p>
              </div>
            )}

            {/* Goal actions */}
            <div className="p-4 rounded-2xl bg-white dark:bg-[#121520] border border-stone-200/90 dark:border-white/[0.08] shadow-sm">
              <span className={labelCls}>Actions</span>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <button
                  onClick={() => goTo('add-money')}
                  className="bank-action-button text-stone-700 dark:text-stone-200"
                >
                  <span className="bank-action-icon bg-[#AECC14] text-stone-950">
                    <Plus className="h-5 w-5" />
                  </span>
                  <span>Add money</span>
                </button>

                <button
                  onClick={() => goTo('transactions')}
                  className="bank-action-button text-stone-700 dark:text-stone-200"
                >
                  <span className="bank-action-icon bg-stone-900 dark:bg-white">
                    <History className="h-5 w-5 text-white dark:text-stone-900" />
                  </span>
                  <span>Transactions</span>
                </button>

                <button
                  onClick={() => goTo('edit')}
                  className="bank-action-button text-stone-700 dark:text-stone-200"
                >
                  <span className="bank-action-icon bg-stone-200 text-stone-700 dark:bg-white/[0.12] dark:text-stone-200">
                    <Edit2 className="h-5 w-5" />
                  </span>
                  <span>Edit goal</span>
                </button>

                <button
                  onClick={() => goTo('confirm-delete')}
                  className="bank-action-button text-rose-600 dark:text-rose-400"
                >
                  <span className="bank-action-icon bg-rose-600">
                    <Trash2 className="h-5 w-5" />
                  </span>
                  <span>Delete</span>
                </button>
              </div>
            </div>

            {/* Bank Allocations Breakdown */}
            <div className="p-5 rounded-2xl bg-white dark:bg-[#121520] border border-stone-200/90 dark:border-white/[0.08] shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-display font-bold text-stone-900 dark:text-white">
                    Bank accounts
                  </h3>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    Money saved in each account
                  </p>
                </div>
                {allocations.length > 0 && (
                  <button
                    onClick={() => goTo('allocations')}
                    className="bank-button-secondary min-h-0 gap-1 px-3 py-1.5 text-xs"
                  >
                    <span>Manage</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {loadingAllocations ? (
                <div className="space-y-2">
                  {[1, 2].map(i => (
                    <div key={i} className="h-14 rounded-xl bg-stone-100 dark:bg-[#161a24] animate-pulse" />
                  ))}
                </div>
              ) : allocations.length === 0 ? (
                <div className="py-8 text-center border border-dashed border-stone-200 dark:border-white/10 rounded-xl">
                  <Building2 className="w-6 h-6 mx-auto text-stone-400 mb-1 opacity-50" />
                  <p className="text-sm text-stone-500 dark:text-stone-400">No bank accounts yet</p>
                  <button
                    onClick={() => goTo('add-money')}
                    className="bank-button-primary mt-3 gap-1.5 text-xs"
                  >
                    <span className="bank-button-icon"><Plus className="h-3 w-3 stroke-[2.75]" /></span>
                    Add money
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {allocations.map(a => {
                    const proportion = currentAmount > 0 ? (Number(a.amount) / currentAmount) * 100 : 0
                    return (
                      <div
                        key={a.id}
                        className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#14161f] border border-stone-200/60 dark:border-white/[0.06] flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-stone-200 dark:bg-[#1e2230] flex items-center justify-center flex-shrink-0 text-stone-600 dark:text-stone-300 font-mono font-bold text-xs">
                            {(a.bank_name || 'Bank').slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-stone-900 dark:text-white leading-tight">
                              {a.bank_name}
                            </p>
                            <p className="text-[10px] font-mono text-stone-400 mt-0.5">
                              {proportion.toFixed(0)}% of saved amount
                            </p>
                          </div>
                        </div>

                        <div className="text-right">
                          <p className="text-sm font-mono font-bold text-stone-900 dark:text-white tabular-num">
                            {formatMAD(Number(a.amount))}
                          </p>
                          <p className="text-[10px] font-mono text-stone-400">MAD</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )

      // ── ADD MONEY ─────────────────────────────────────────────────────────
      case 'add-money':
        return (
          <div className="max-w-xl mx-auto">
            <SubHeader title="Add money" subtitle={goal.name} />
            <form onSubmit={submitAddMoney} className="space-y-4">
              <div>
                <label className={labelCls}>Choose a bank account</label>
                {banks.length === 0 ? (
                  <p className="text-xs text-stone-400 font-mono py-4">No banks linked</p>
                ) : (
                  <div className="space-y-2">
                    {banks.map(bank => {
                      const isSelected = addForm.bank_id === bank.id
                      return (
                        <div
                          key={bank.id}
                          onClick={() => setAddForm(f => ({ ...f, bank_id: bank.id }))}
                          className={`flex items-center justify-between p-3.5 rounded-xl border transition-all cursor-pointer ${
                            isSelected
                              ? 'border-emerald-500/60 bg-emerald-500/5'
                              : 'border-stone-200/90 dark:border-white/[0.08] bg-white dark:bg-[#121520] hover:border-stone-300 shadow-sm'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-stone-100 dark:bg-[#161a24] flex items-center justify-center text-xs font-bold text-emerald-600 dark:text-emerald-400">
                              {(bank.name || 'Bank').slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-stone-900 dark:text-white">
                                {bank.name}
                              </p>
                              <p className="text-[10px] font-mono text-stone-400">
                                Balance: {formatMAD(Number(bank.balance), 2)} MAD
                              </p>
                            </div>
                          </div>

                          <div className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                            isSelected ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-stone-300 dark:border-stone-700'
                          }`}>
                            {isSelected && <Check className="w-3 h-3 text-white" />}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className={labelCls}>Amount (MAD)</label>
                <div className="relative">
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={addForm.amount}
                    onChange={e => setAddForm(f => ({ ...f, amount: e.target.value }))}
                    placeholder="0.00"
                    required
                    className={inputCls}
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-mono text-stone-400 font-semibold pointer-events-none">
                    MAD
                  </span>
                </div>
              </div>

              <div>
                <label className={labelCls}>Description (optional)</label>
                <input
                  type="text"
                  value={addForm.description}
                  onChange={e => setAddForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="e.g. Monthly allocation, bonus split"
                  className={inputCls}
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={!addForm.bank_id || !addForm.amount || submitting}
                  className="bank-button-primary w-full"
                >
                  {submitting ? 'Saving...' : <><span className="bank-button-icon"><Plus className="h-3 w-3 stroke-[2.75]" /></span>Add money</>}
                </button>
              </div>
            </form>
          </div>
        )

      // ── EDIT GOAL ─────────────────────────────────────────────────────────
      case 'edit':
        return (
          <div className="max-w-xl mx-auto">
            <SubHeader title="Edit goal" subtitle={goal.name} />
            <form onSubmit={submitEdit} className="space-y-4">
              <div>
                <label className={labelCls}>Goal name *</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Category</label>
                <div className="flex flex-wrap gap-1.5">
                  {['', ...categories].map(cat => (
                    <button
                      type="button"
                      key={cat || 'none'}
                      onClick={() => setEditForm(f => ({ ...f, category: cat }))}
                      className={`px-3 py-1 rounded-lg text-xs font-mono transition-all ${
                        editForm.category === cat
                          ? 'bg-stone-900 text-white font-medium dark:bg-white dark:text-stone-900'
                          : 'bg-stone-100 dark:bg-[#161a24] text-stone-600 dark:text-stone-400 border border-stone-200/80 dark:border-white/[0.06]'
                      }`}
                    >
                      {cat || 'General'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={labelCls}>Target Amount (MAD)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editForm.target_amount}
                  onChange={e => setEditForm(f => ({ ...f, target_amount: e.target.value }))}
                  placeholder="0.00"
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Target date</label>
                <input
                  type="date"
                  value={editForm.target_date}
                  onChange={e => setEditForm(f => ({ ...f, target_date: e.target.value }))}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Notes</label>
                <textarea
                  rows={3}
                  value={editForm.notes}
                  onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))}
                  className={inputCls + ' resize-none'}
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={!editForm.name.trim() || submitting}
                  className="bank-button-primary w-full"
                >
                  {submitting ? 'Saving...' : <><span className="bank-button-icon"><Check className="h-3 w-3" /></span>Save changes</>}
                </button>
              </div>
            </form>
          </div>
        )

      // ── ALLOCATIONS ───────────────────────────────────────────────────────
      case 'allocations':
        return (
          <div className="max-w-xl mx-auto">
            <SubHeader title="Bank accounts" subtitle={goal.name} />
            {loadingAllocations ? (
              <div className="space-y-2">
                {[1, 2].map(i => (
                  <div key={i} className="h-16 rounded-xl bg-stone-100 dark:bg-[#161a24] animate-pulse" />
                ))}
              </div>
            ) : allocations.length === 0 ? (
              <div className="py-12 text-center border border-dashed border-stone-200 dark:border-white/10 rounded-xl">
                <Building2 className="w-8 h-8 mx-auto text-stone-400 mb-2 opacity-50" />
                <p className="text-sm text-stone-500 dark:text-stone-400">No bank accounts yet</p>
                <button
                  onClick={() => goTo('add-money')}
                  className="bank-button-primary mt-3 gap-1.5 text-xs"
                >
                  <span className="bank-button-icon"><Plus className="h-3 w-3 stroke-[2.75]" /></span>
                  Add money
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {allocations.map(a => (
                  <div key={a.id}>
                    {confirmDeleteAlloc === a.id ? (
                      <div className="p-4 rounded-xl border border-rose-500/40 bg-rose-500/5 space-y-3">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-rose-500 flex-shrink-0" />
                          <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                            Remove allocation from {a.bank_name}?
                          </p>
                        </div>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400 font-mono">
                          {formatMAD(Number(a.amount))} MAD will be returned directly to {a.bank_name}.
                        </p>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setConfirmDeleteAlloc(null)}
                            className="bank-button-secondary min-h-0 flex-1 py-2 text-xs"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => deleteAlloc(a)}
                            className="bank-button-danger min-h-0 flex-1 py-2 text-xs"
                          >
                            {submitting ? 'Removing...' : 'Confirm Return'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="p-3.5 rounded-xl bg-white dark:bg-[#121520] border border-stone-200/90 dark:border-white/[0.08] shadow-sm flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-stone-100 dark:bg-[#161a24] flex items-center justify-center font-mono text-xs font-bold text-stone-700 dark:text-stone-300">
                            {(a.bank_name || 'Bank').slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-stone-900 dark:text-white">
                              {a.bank_name}
                            </p>
                            <p className="text-[11px] font-mono text-stone-400">
                              {formatMAD(Number(a.amount))} MAD allocated
                            </p>
                          </div>
                        </div>

                        <button
                          onClick={() => setConfirmDeleteAlloc(a.id)}
                          className="flex h-9 w-9 items-center justify-center rounded-full text-stone-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/20 dark:hover:text-rose-400"
                          title="Return allocation to bank"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}

                <button
                  onClick={() => goTo('add-money')}
                  className="bank-button-secondary w-full"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Allocate from another account</span>
                </button>
              </div>
            )}
          </div>
        )

      // ── TRANSACTIONS ─────────────────────────────────────────────────────
      case 'transactions':
        return (
          <div className="max-w-xl mx-auto">
            <SubHeader title="Transactions" subtitle={goal.name} />
            {loadingTransactions ? (
              <div className="space-y-2">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-16 rounded-xl bg-stone-100 dark:bg-[#161a24] animate-pulse" />
                ))}
              </div>
            ) : transactions.length === 0 ? (
              <div className="py-12 text-center border border-dashed border-stone-200 dark:border-white/10 rounded-xl">
                <History className="w-8 h-8 mx-auto text-stone-400 mb-2 opacity-50" />
                <p className="text-sm text-stone-500 dark:text-stone-400">No transactions yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {transactions.map(tx => {
                  const isPositive = Number(tx.amount) > 0
                  return (
                    <div
                      key={tx.id}
                      className="p-3.5 rounded-xl bg-white dark:bg-[#121520] border border-stone-200/90 dark:border-white/[0.08] shadow-sm flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          isPositive ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                        }`}>
                          {isPositive ? <ArrowUpCircle className="w-4 h-4" /> : <ArrowDownCircle className="w-4 h-4" />}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-stone-900 dark:text-white">
                            {tx.description || tx.bank_name || 'Transaction'}
                          </p>
                          <p className="text-[10px] font-mono text-stone-400">
                            {tx.bank_name || 'Bank'} • {safeFormatDate(tx.created_at, 'MMM dd, yyyy')}
                          </p>
                        </div>
                      </div>

                      <div className="text-right font-mono">
                        <p className={`text-xs font-bold tabular-num ${
                          isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                        }`}>
                          {isPositive ? '+' : ''}{formatMAD(Number(tx.amount), 2)} MAD
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )

      // ── CONFIRM DELETE ────────────────────────────────────────────────────
      case 'confirm-delete':
        return (
          <div className="max-w-md mx-auto py-6">
            <SubHeader title="Delete goal" />
            <div className="p-6 rounded-2xl bg-white dark:bg-[#121520] border border-rose-500/30 text-center space-y-4 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-rose-500/10 text-rose-500 mx-auto flex items-center justify-center">
                <Trash2 className="w-6 h-6" />
              </div>

              <div>
                <h3 className="text-base font-display font-bold text-stone-900 dark:text-white">
                  Delete this goal?
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                  "{goal.name}" will be closed and removed from your active targets.
                </p>
              </div>

              {currentAmount > 0 && (
                <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400">
                  <p>
                    {formatMAD(currentAmount)} MAD will be returned to the bank accounts.
                  </p>
                </div>
              )}

              <div className="space-y-2 pt-2">
                <button
                  onClick={submitDelete}
                  disabled={submitting}
                  className="bank-button-danger w-full"
                >
                  {submitting ? 'Deleting...' : 'Delete goal'}
                </button>
                <button
                  onClick={back}
                  className="bank-button-secondary w-full"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )
    }
  }

  return (
    <div className="mx-auto max-w-5xl overflow-hidden">
      <AnimatePresence mode="wait" custom={dir}>
        <motion.div
          key={view}
          custom={dir}
          variants={slide}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ type: 'spring', stiffness: 360, damping: 36 }}
        >
          {renderView()}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
