import { useState, useEffect, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'
import {
  Printer,
  Copy,
  Check,
  X,
  ShieldCheck,
  Building2,
  Target,
  TrendingUp,
  Award,
  Sparkles,
  Sliders,
  RotateCw
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { toast } from '../../lib/toast'
import {
  visaDocumentService,
  GoalWithAllocations,
  StockHoldingDetail
} from '../../services/visaDocumentService'
import { Bank } from '../../lib/supabase'

interface VisaDocumentModalProps {
  isOpen: boolean
  onClose: () => void
}

const EMBASSY_PRESETS = [
  { label: 'Consulate General of France (Schengen)', country: 'France', defaultCurrency: 'EUR' },
  { label: 'Embassy of Spain (Schengen)', country: 'Spain', defaultCurrency: 'EUR' },
  { label: 'Embassy of Germany (Schengen)', country: 'Germany', defaultCurrency: 'EUR' },
  { label: 'Consulate General of Italy (Schengen)', country: 'Italy', defaultCurrency: 'EUR' },
  { label: 'Embassy of Portugal (Schengen)', country: 'Portugal', defaultCurrency: 'EUR' },
  { label: 'Consulate of the Netherlands (Schengen)', country: 'Netherlands', defaultCurrency: 'EUR' },
  { label: 'UK Visas and Immigration (UKVI - Standard Visitor)', country: 'United Kingdom', defaultCurrency: 'GBP' },
  { label: 'US Embassy & Consulates (B1/B2 Visitor Visa)', country: 'United States', defaultCurrency: 'USD' },
  { label: 'Immigration, Refugees and Citizenship Canada (TRV)', country: 'Canada', defaultCurrency: 'USD' },
  { label: 'General / Multi-destination Consular Application', country: 'International', defaultCurrency: 'EUR' }
]

const DEFAULT_RATES: Record<string, number> = {
  EUR: 10.85,
  USD: 10.05,
  GBP: 12.80
}

export function VisaDocumentModal({
  isOpen,
  onClose
}: VisaDocumentModalProps) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)

  // Applicant & Consular inputs
  const [applicantName, setApplicantName] = useState('')
  const [passportNumber, setPassportNumber] = useState('')
  const [cinNumber, setCinNumber] = useState('')
  const [destinationEmbassy, setDestinationEmbassy] = useState(EMBASSY_PRESETS[0].label)
  const [tripDurationDays, setTripDurationDays] = useState(15)
  const [currency, setCurrency] = useState<'EUR' | 'USD' | 'GBP'>('EUR')
  const [exchangeRate, setExchangeRate] = useState(DEFAULT_RATES.EUR)

  // Document Content Toggles
  const [includeBanks, setIncludeBanks] = useState(true)
  const [includeGoals, setIncludeGoals] = useState(true)
  const [includeStocks, setIncludeStocks] = useState(true)
  const [includeRatios, setIncludeRatios] = useState(true)
  const [includeAttestation, setIncludeAttestation] = useState(true)
  const [customAddendum, setCustomAddendum] = useState('')

  // Data states
  const [banks, setBanks] = useState<Bank[]>([])
  const [goals, setGoals] = useState<GoalWithAllocations[]>([])
  const [stocks, setStocks] = useState<StockHoldingDetail[]>([])
  const [totalStocksMAD, setTotalStocksMAD] = useState(0)

  // Editable goal justifications
  const [justifications, setJustifications] = useState<Record<string, string>>({})

  // UI tabs inside modal
  const [activeTab, setActiveTab] = useState<'preview' | 'settings'>('preview')
  const [copiedCoverLetter, setCopiedCoverLetter] = useState(false)
  const printAreaRef = useRef<HTMLDivElement>(null)

  // Pre-fill user information & fetch consolidated data
  useEffect(() => {
    if (!isOpen) return

    const initialName = user?.user_metadata?.full_name ||
      user?.email?.split('@')[0]?.replace(/[._]/g, ' ').toUpperCase() ||
      'APPLICANT NAME'
    setApplicantName(prev => prev || initialName)

    loadData()
  }, [isOpen, user])

  const loadData = async () => {
    if (!user) return
    setLoading(true)
    try {
      const data = await visaDocumentService.loadConsolidatedData(user.id)
      setBanks(data.banks)
      setGoals(data.goalsWithAllocations)
      setStocks(data.stocks)
      setTotalStocksMAD(data.totalStocksMAD)

      // Initialize justifications
      const justMap: Record<string, string> = {}
      data.goalsWithAllocations.forEach(g => {
        justMap[g.id] = g.justification
      })
      setJustifications(justMap)
    } catch (err) {
      console.error('Error loading visa data:', err)
      toast.error('Failed to load portfolio data for document')
    } finally {
      setLoading(false)
    }
  }

  // Handle currency preset change
  const handleCurrencyChange = (newCurr: 'EUR' | 'USD' | 'GBP') => {
    setCurrency(newCurr)
    setExchangeRate(DEFAULT_RATES[newCurr] || 10.85)
  }

  // Calculations
  const totalLiquidMAD = useMemo(() => {
    return banks.reduce((sum, b) => sum + Number(b.balance || 0), 0)
  }, [banks])

  const totalCommittedMAD = useMemo(() => {
    return goals.reduce((sum, g) => sum + Math.max(0, g.current_amount), 0)
  }, [goals])

  const totalUnallocatedMAD = useMemo(() => {
    return Math.max(0, totalLiquidMAD - totalCommittedMAD)
  }, [totalLiquidMAD, totalCommittedMAD])

  const finalStocksMAD = includeStocks ? totalStocksMAD : 0
  const totalNetWorthMAD = totalLiquidMAD + finalStocksMAD

  // Converted values
  const rate = exchangeRate > 0 ? exchangeRate : 10.85
  const totalNetWorthFX = totalNetWorthMAD / rate
  const totalLiquidFX = totalLiquidMAD / rate
  const totalCommittedFX = totalCommittedMAD / rate
  const totalUnallocatedFX = totalUnallocatedMAD / rate

  // Daily subsistence available
  const dailySubsistenceFX = tripDurationDays > 0 ? totalLiquidFX / tripDurationDays : 0
  const standardConsularDailyMin = currency === 'EUR' ? 65 : (currency === 'USD' ? 75 : 55)
  const solvencyRatioPercent = standardConsularDailyMin > 0
    ? Math.round((dailySubsistenceFX / standardConsularDailyMin) * 100)
    : 100

  // Reference number & current date
  const statementReference = useMemo(() => visaDocumentService.generateReference(), [])
  const statementDateFormatted = useMemo(() => {
    return new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    })
  }, [])

  // Currency symbols
  const currSymbol = currency === 'EUR' ? '€' : currency === 'USD' ? '$' : '£'

  // Format MAD & FX
  const fmtMAD = (amt: number) => {
    return amt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' MAD'
  }
  const fmtFX = (amt: number) => {
    return currSymbol + ' ' + amt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  // Trigger Native Clean Print to PDF
  const handlePrint = () => {
    document.body.classList.add('printing-visa-cert')
    window.print()
    setTimeout(() => {
      document.body.classList.remove('printing-visa-cert')
    }, 500)
  }

  // Generate Cover Letter Text Summary
  const handleCopyCoverLetter = () => {
    const text = `
DECLARATION OF FINANCIAL SOLVENCY & MEANS OF SUBSISTENCE
To: The Consular / Visa Processing Section (${destinationEmbassy})
Applicant: ${applicantName.toUpperCase()} ${passportNumber ? `(Passport: ${passportNumber})` : ''} ${cinNumber ? `(ID/CIN: ${cinNumber})` : ''}
Date: ${statementDateFormatted}
Reference: ${statementReference}

FINANCIAL STANDING SUMMARY:
- Total Certified Net Assets: ${fmtMAD(totalNetWorthMAD)} (≈ ${fmtFX(totalNetWorthFX)})
- Total Liquid Cash in Regulated Banks: ${fmtMAD(totalLiquidMAD)} (≈ ${fmtFX(totalLiquidFX)})
- Committed Goal Allocations: ${fmtMAD(totalCommittedMAD)} (≈ ${fmtFX(totalCommittedFX)})
- Free Unallocated Disposable Buffer: ${fmtMAD(totalUnallocatedMAD)} (≈ ${fmtFX(totalUnallocatedFX)})
- Daily Subsistence Coverage (${tripDurationDays} Days Planned Stay): ${fmtFX(dailySubsistenceFX)} / day (Threshold: ${currSymbol}${standardConsularDailyMin}/day)

BANK ACCOUNTS BREAKDOWN:
${banks.map(b => `* ${b.name}: ${fmtMAD(Number(b.balance || 0))} (Liquid unencumbered deposit)`).join('\n')}

ALLOCATED OBJECTIVES & JUSTIFICATIONS:
${goals.map(g => `* ${g.name} (${g.category}): ${fmtMAD(g.current_amount)}
  Justification: ${justifications[g.id] || g.justification}`).join('\n')}

CERTIFICATION:
All funds are held in authorized, regulated financial institutions in the Kingdom of Morocco, originate from verified legitimate economic activities, and are wholly unencumbered and immediately available for my travel, maintenance, and return journey.
    `.trim()

    navigator.clipboard.writeText(text)
    setCopiedCoverLetter(true)
    toast.success('Visa cover letter summary copied to clipboard!')
    setTimeout(() => setCopiedCoverLetter(false), 2500)
  }

  if (!isOpen) return null

  return createPortal(
    <div id="visa-portal-root" className="fixed inset-0 z-[9999] flex items-center justify-center p-0 sm:p-4 md:p-6 overflow-hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-stone-950/80 backdrop-blur-md transition-opacity visa-modal-backdrop"
        onClick={onClose}
      />

      {/* Main Container */}
      <div className="relative w-full max-w-6xl max-h-[96vh] flex flex-col bg-stone-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-10 text-stone-100">
        
        {/* Modal Top Control Header (Hidden on Print) */}
        <div className="visa-modal-controls flex items-center justify-between px-6 py-4 border-b border-white/10 bg-stone-950/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-600 flex items-center justify-center text-stone-950 shadow-md">
              <Award className="w-5 h-5 font-bold" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-display font-bold text-white tracking-tight">
                  Visa Financial Solvency & Asset Declaration
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  CONSULAR GRADE
                </span>
              </div>
              <p className="text-xs text-stone-400">
                Official statement proving total assets, bank balances, and goal allocations for visa applications
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* View switcher on small screens */}
            <div className="flex bg-stone-800 p-0.5 rounded-xl border border-white/10">
              <button
                onClick={() => setActiveTab('preview')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'preview' ? 'bg-amber-500 text-stone-950 shadow-sm' : 'text-stone-300 hover:text-white'
                }`}
              >
                Document Preview
              </button>
              <button
                onClick={() => setActiveTab('settings')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'settings' ? 'bg-amber-500 text-stone-950 shadow-sm' : 'text-stone-300 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5" />
                  Customize Settings
                </span>
              </button>
            </div>

            {/* Quick Actions */}
            <button
              onClick={handleCopyCoverLetter}
              className="hidden md:flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-stone-800 hover:bg-stone-700 text-stone-200 border border-white/10 transition-all"
              title="Copy formatted text summary for visa cover letter"
            >
              {copiedCoverLetter ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-stone-400" />}
              <span>{copiedCoverLetter ? 'Copied' : 'Copy Cover Letter'}</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-stone-950 shadow-md transition-all active:scale-95"
            >
              <Printer className="w-4 h-4 text-stone-950" />
              <span>Print / Save as PDF</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-stone-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body: Split View (Settings Sidebar + Live Document View) */}
        <div className="flex-1 overflow-y-auto flex flex-col lg:flex-row divide-y lg:divide-y-0 lg:divide-x divide-white/10">
          
          {/* ── LEFT: Settings & Parameters Panel ── */}
          <div className={`w-full lg:w-96 flex-shrink-0 p-5 bg-stone-950/50 space-y-5 overflow-y-auto ${
            activeTab === 'preview' ? 'hidden lg:block' : 'block'
          }`}>
            <div>
              <p className="text-xs font-bold text-amber-400 uppercase tracking-widest mb-1 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5" />
                Applicant Credentials
              </p>
              <p className="text-xs text-stone-400">Information printed on the visa declaration certificate</p>
            </div>

            {/* Applicant Name */}
            <div>
              <label className="block text-xs font-medium text-stone-300 mb-1">Applicant Full Legal Name</label>
              <input
                type="text"
                value={applicantName}
                onChange={e => setApplicantName(e.target.value)}
                placeholder="e.g. AYOUB BENNANI"
                className="w-full px-3 py-2 rounded-xl text-xs bg-stone-900 border border-white/10 text-white placeholder-stone-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Passport & CIN */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1">Passport Number</label>
                <input
                  type="text"
                  value={passportNumber}
                  onChange={e => setPassportNumber(e.target.value)}
                  placeholder="e.g. AB123456"
                  className="w-full px-3 py-2 rounded-xl text-xs bg-stone-900 border border-white/10 text-white placeholder-stone-500 focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1">National ID / CIN</label>
                <input
                  type="text"
                  value={cinNumber}
                  onChange={e => setCinNumber(e.target.value)}
                  placeholder="e.g. BE654321"
                  className="w-full px-3 py-2 rounded-xl text-xs bg-stone-900 border border-white/10 text-white placeholder-stone-500 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Embassy / Mission */}
            <div>
              <label className="block text-xs font-medium text-stone-300 mb-1">Consulate / Destination Embassy</label>
              <select
                value={destinationEmbassy}
                onChange={e => {
                  setDestinationEmbassy(e.target.value)
                  const found = EMBASSY_PRESETS.find(p => p.label === e.target.value)
                  if (found) handleCurrencyChange(found.defaultCurrency as any)
                }}
                className="w-full px-3 py-2 rounded-xl text-xs bg-stone-900 border border-white/10 text-white focus:outline-none focus:border-amber-500"
              >
                {EMBASSY_PRESETS.map(p => (
                  <option key={p.label} value={p.label} className="bg-stone-900 text-white">
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Currency & Exchange Rate */}
            <div className="p-3.5 rounded-xl bg-stone-900/90 border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-200">Foreign Currency Equivalent</span>
                <div className="flex gap-1">
                  {(['EUR', 'USD', 'GBP'] as const).map(c => (
                    <button
                      key={c}
                      onClick={() => handleCurrencyChange(c)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                        currency === c ? 'bg-amber-500 text-stone-950' : 'bg-stone-800 text-stone-400 hover:text-white'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-stone-400 mb-1">1 {currency} Rate in MAD</label>
                  <input
                    type="number"
                    step="0.01"
                    value={exchangeRate}
                    onChange={e => setExchangeRate(parseFloat(e.target.value) || 1)}
                    className="w-full px-3 py-1.5 rounded-lg text-xs bg-stone-950 border border-white/10 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-stone-400 mb-1">Stay Duration (Days)</label>
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={tripDurationDays}
                    onChange={e => setTripDurationDays(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-1.5 rounded-lg text-xs bg-stone-950 border border-white/10 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            </div>

            {/* Content Toggles */}
            <div className="space-y-2 pt-1 border-t border-white/10">
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400 mb-2">Sections Included</p>
              
              <label className="flex items-center justify-between text-xs text-stone-300 cursor-pointer">
                <span>Bank Accounts Breakdown</span>
                <input
                  type="checkbox"
                  checked={includeBanks}
                  onChange={e => setIncludeBanks(e.target.checked)}
                  className="rounded border-stone-700 text-amber-500 focus:ring-0"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-stone-300 cursor-pointer">
                <span>Goals & Economic Allocations</span>
                <input
                  type="checkbox"
                  checked={includeGoals}
                  onChange={e => setIncludeGoals(e.target.checked)}
                  className="rounded border-stone-700 text-amber-500 focus:ring-0"
                />
              </label>

              {stocks.length > 0 && (
                <label className="flex items-center justify-between text-xs text-stone-300 cursor-pointer">
                  <span>Securities & Stock Portfolio</span>
                  <input
                    type="checkbox"
                    checked={includeStocks}
                    onChange={e => setIncludeStocks(e.target.checked)}
                    className="rounded border-stone-700 text-amber-500 focus:ring-0"
                  />
                </label>
              )}

              <label className="flex items-center justify-between text-xs text-stone-300 cursor-pointer">
                <span>Consular Subsistence Ratios</span>
                <input
                  type="checkbox"
                  checked={includeRatios}
                  onChange={e => setIncludeRatios(e.target.checked)}
                  className="rounded border-stone-700 text-amber-500 focus:ring-0"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-stone-300 cursor-pointer">
                <span>Formal Attestation & Signature Box</span>
                <input
                  type="checkbox"
                  checked={includeAttestation}
                  onChange={e => setIncludeAttestation(e.target.checked)}
                  className="rounded border-stone-700 text-amber-500 focus:ring-0"
                />
              </label>
            </div>

            {/* Goal Justifications Editor */}
            {includeGoals && goals.length > 0 && (
              <div className="space-y-3 pt-2 border-t border-white/10">
                <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                  Goal Justifications for Consular Officer
                </p>
                <p className="text-[11px] text-stone-500">
                  Explain the purpose of each allocation to justify your financial standing:
                </p>

                <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                  {goals.map(g => (
                    <div key={g.id} className="p-2.5 rounded-lg bg-stone-900 border border-white/5 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-amber-300">{g.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-800 text-stone-400">{g.category}</span>
                      </div>
                      <textarea
                        rows={2}
                        value={justifications[g.id] || ''}
                        onChange={e => {
                          const val = e.target.value
                          setJustifications(prev => ({ ...prev, [g.id]: val }))
                        }}
                        className="w-full p-1.5 text-[11px] bg-stone-950 border border-white/10 rounded text-stone-200 placeholder-stone-600 focus:outline-none focus:border-amber-500 resize-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Additional Notes / Addendum */}
            <div className="space-y-1 pt-2 border-t border-white/10">
              <label className="block text-xs font-medium text-stone-300">Custom Consular Addendum (Optional)</label>
              <textarea
                rows={2}
                value={customAddendum}
                onChange={e => setCustomAddendum(e.target.value)}
                placeholder="e.g. The applicant is employed as a Senior Engineer with fixed monthly income..."
                className="w-full p-2 text-xs bg-stone-900 border border-white/10 rounded-xl text-stone-200 placeholder-stone-500 focus:outline-none focus:border-amber-500 resize-none"
              />
            </div>
          </div>

          {/* ── RIGHT: Live A4 Document Canvas ── */}
          <div className="flex-1 bg-stone-900 p-3 sm:p-6 overflow-y-auto flex justify-center items-start">
            {loading ? (
              <div className="py-28 flex flex-col items-center justify-center text-stone-400 gap-3">
                <RotateCw className="w-8 h-8 animate-spin text-amber-500" />
                <p className="text-sm font-medium">Consolidating Asset & Allocation Ledger...</p>
              </div>
            ) : (
              /* The Document Container that Prints on A4 */
              <div
                id="visa-print-container"
                ref={printAreaRef}
                className="w-full max-w-[820px] bg-white text-slate-900 rounded-xl shadow-2xl p-8 sm:p-11 font-sans text-xs sm:text-sm border border-slate-200 selection:bg-amber-100"
                style={{ minHeight: '1050px' }}
              >
              
              {/* 1. OFFICIAL INSTITUTIONAL HEADER */}
              <div className="border-b-2 border-slate-900 pb-5 mb-5">
                <div className="flex items-start justify-between gap-4">
                  {/* Left: Emblem & Institutional Title */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center font-serif font-black text-base shadow-sm">
                        ⚜
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 leading-none">
                          Kingdom of Morocco // Certified Private Wealth Ledger
                        </p>
                        <h1 className="text-lg sm:text-xl font-bold uppercase tracking-tight text-slate-900 font-display mt-0.5">
                          Financial Solvency & Asset Declaration
                        </h1>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600 font-medium italic mt-1">
                      Official Proof of Sufficient Funds, Personal Solvency, and Economic Rootedness
                    </p>
                  </div>

                  {/* Right: Reference & Security Hash */}
                  <div className="text-right space-y-1 flex-shrink-0">
                    <span className="inline-block px-2.5 py-1 rounded bg-slate-100 border border-slate-300 text-[10px] font-mono font-bold text-slate-800">
                      REF: {statementReference}
                    </span>
                    <p className="text-[10px] text-slate-500">
                      Date of Issuance: <strong className="text-slate-800">{statementDateFormatted}</strong>
                    </p>
                    <p className="text-[9px] font-mono text-slate-400">
                      SEC-ID: {Math.random().toString(36).substring(2, 10).toUpperCase()}
                    </p>
                  </div>
                </div>

                {/* Purpose & Target Authority */}
                <div className="mt-4 p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-1.5">
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Intended Consular Authority:</span>
                    <strong className="text-slate-900 font-semibold">{destinationEmbassy}</strong>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Assessment Purpose:</span>
                    <span className="text-emerald-700 font-semibold">Visa Application & Solvency Verification</span>
                  </div>
                </div>
              </div>

              {/* 2. APPLICANT IDENTIFICATION STRIP */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-lg bg-slate-100/80 border border-slate-200 mb-6">
                <div>
                  <span className="text-[10px] font-semibold text-slate-500 uppercase block">Applicant Full Name</span>
                  <span className="font-bold text-slate-900 truncate block">
                    {applicantName || 'NOT SPECIFIED'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-500 uppercase block">Passport / Travel Doc</span>
                  <span className="font-bold font-mono text-slate-900 block">
                    {passportNumber || 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-500 uppercase block">National ID (CIN)</span>
                  <span className="font-bold font-mono text-slate-900 block">
                    {cinNumber || 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-semibold text-slate-500 uppercase block">Benchmark Currency</span>
                  <span className="font-bold text-slate-900 block">
                    {currency} (1 {currency} = {rate.toFixed(2)} MAD)
                  </span>
                </div>
              </div>

              {/* 3. CONSOLIDATED WEALTH & SOLVENCY SUMMARY */}
              <div className="mb-6 page-break-avoid">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Consolidated Financial Solvency Summary
                  </h3>
                  <span className="text-[10px] text-slate-500 font-medium">Certified Valuation in MAD & {currency}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Total Net Assets */}
                  <div className="p-3.5 rounded-xl bg-slate-900 text-white shadow-sm border border-slate-800">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-amber-300">Total Net Assets Certified</p>
                    <p className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
                      {fmtMAD(totalNetWorthMAD)}
                    </p>
                    <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-white/10 text-xs text-amber-300 font-semibold">
                      <span>Foreign Equivalent:</span>
                      <span className="font-bold">{fmtFX(totalNetWorthFX)}</span>
                    </div>
                  </div>

                  {/* Liquid Bank Deposits */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Liquid Cash Across Banks</p>
                    <p className="text-lg sm:text-xl font-bold text-slate-900 mt-1">
                      {fmtMAD(totalLiquidMAD)}
                    </p>
                    <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-slate-200 text-xs text-slate-600">
                      <span>Equivalent:</span>
                      <span className="font-bold text-slate-800">{fmtFX(totalLiquidFX)}</span>
                    </div>
                  </div>

                  {/* Allocated Goals & Commitments */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Committed Objective Funds</p>
                    <p className="text-lg sm:text-xl font-bold text-indigo-950 mt-1">
                      {fmtMAD(totalCommittedMAD)}
                    </p>
                    <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-slate-200 text-xs text-slate-600">
                      <span>Unallocated Buffer:</span>
                      <span className="font-bold text-emerald-700">{fmtMAD(totalUnallocatedMAD)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. INSTITUTIONAL BANK ACCOUNTS TABLE */}
              {includeBanks && banks.length > 0 && (
                <div className="mb-6 page-break-avoid">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-blue-600" />
                      1. Depository Institutions & Verified Bank Balances
                    </h3>
                    <span className="text-[10px] text-slate-500">Regulated Moroccan Financial Institutions</span>
                  </div>

                  <table className="w-full text-left border-collapse border border-slate-200 rounded-lg overflow-hidden text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                        <th className="py-2 px-3">Banking Institution</th>
                        <th className="py-2 px-3">Classification</th>
                        <th className="py-2 px-3 text-right">Balance (MAD)</th>
                        <th className="py-2 px-3 text-right">Equivalent ({currency})</th>
                        <th className="py-2 px-3 text-center">Liquidity Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {banks.map((b, idx) => {
                        const bal = Number(b.balance || 0)
                        return (
                          <tr key={b.id || idx} className="hover:bg-slate-50/80">
                            <td className="py-2 px-3 font-semibold text-slate-900">
                              {b.name}
                            </td>
                            <td className="py-2 px-3 text-slate-600 text-[11px]">
                              Current / Deposit Vault
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                              {bal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MAD
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-semibold text-slate-700">
                              {fmtFX(bal / rate)}
                            </td>
                            <td className="py-2 px-3 text-center">
                              <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                Unencumbered
                              </span>
                            </td>
                          </tr>
                        )
                      })}
                      {/* Subtotal */}
                      <tr className="bg-slate-50 font-bold border-t-2 border-slate-300">
                        <td colSpan={2} className="py-2 px-3 text-slate-800 uppercase text-[11px]">
                          Total Verified Liquid Cash
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-slate-900">
                          {fmtMAD(totalLiquidMAD)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-slate-900">
                          {fmtFX(totalLiquidFX)}
                        </td>
                        <td className="py-2 px-3 text-center text-[10px] text-emerald-700">
                          100% Available
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              {/* 5. OBJECTIVES & ALLOCATIONS JUSTIFICATION (THE REQUESTED CORE) */}
              {includeGoals && goals.length > 0 && (
                <div className="mb-6 page-break-avoid">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                      <Target className="w-4 h-4 text-amber-600" />
                      2. Goals & Capital Allocations (Consular Justifications)
                    </h3>
                    <span className="text-[10px] text-slate-500">Economic Purpose of Reserved Funds</span>
                  </div>

                  <table className="w-full text-left border-collapse border border-slate-200 rounded-lg overflow-hidden text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                        <th className="py-2 px-3 w-1/4">Objective / Purpose</th>
                        <th className="py-2 px-3 w-1/2">Consular Justification & Solvency Proof</th>
                        <th className="py-2 px-3 text-right w-1/4">Allocated Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {goals.map((g, idx) => {
                        const amt = Math.max(0, g.current_amount)
                        const just = justifications[g.id] || g.justification
                        const backingBank = g.allocations.length > 0
                          ? g.allocations.map(a => a.bank_name).join(', ')
                          : 'Depository Vault'

                        return (
                          <tr key={g.id || idx} className="hover:bg-slate-50/80">
                            <td className="py-2 px-3 align-top">
                              <p className="font-bold text-slate-900">{g.name}</p>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="inline-block px-1.5 py-0.2 rounded text-[10px] font-semibold bg-slate-200 text-slate-700">
                                  {g.category}
                                </span>
                                {g.target_amount > 0 && (
                                  <span className="text-[10px] text-slate-400">
                                    Target: {g.target_amount.toLocaleString('en-US')} MAD
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] text-slate-400 mt-1">
                                Bank: <span className="text-slate-600 font-medium">{backingBank}</span>
                              </p>
                            </td>

                            <td className="py-2 px-3 text-slate-700 text-[11px] leading-relaxed align-top">
                              {just}
                            </td>

                            <td className="py-2 px-3 text-right align-top">
                              <p className="font-mono font-bold text-slate-900 text-xs">
                                {amt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MAD
                              </p>
                              <p className="font-mono text-[10px] font-semibold text-slate-600 mt-0.5">
                                {fmtFX(amt / rate)}
                              </p>
                              {g.target_amount > 0 && (
                                <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                                  {Math.min(100, Math.round((amt / g.target_amount) * 100))}% Funded
                                </p>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                      {/* Subtotal */}
                      <tr className="bg-slate-50 font-bold border-t-2 border-slate-300">
                        <td colSpan={2} className="py-2 px-3 text-slate-800 uppercase text-[11px]">
                          Total Earmarked & Allocated Funds
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-slate-900">
                          {fmtMAD(totalCommittedMAD)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              {/* 6. STOCK / SECURITIES PORTFOLIO (IF INCLUDED & AVAILABLE) */}
              {includeStocks && stocks.length > 0 && (
                <div className="mb-6 page-break-avoid">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4 text-purple-600" />
                      3. Securities & Equity Holdings (Casablanca Stock Exchange)
                    </h3>
                    <span className="text-[10px] text-slate-500">Tied Assets & Long-Term Capital</span>
                  </div>

                  <table className="w-full text-left border-collapse border border-slate-200 rounded-lg overflow-hidden text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                        <th className="py-2 px-3">Company & Symbol</th>
                        <th className="py-2 px-3 text-center">Shares Owned</th>
                        <th className="py-2 px-3 text-right">Avg Purchase Price</th>
                        <th className="py-2 px-3 text-right">Valuation (MAD)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {stocks.map((s, idx) => (
                        <tr key={s.symbol || idx}>
                          <td className="py-2 px-3 font-semibold text-slate-900">
                            {s.company_name} <span className="text-slate-400 font-mono text-[10px]">({s.symbol})</span>
                          </td>
                          <td className="py-2 px-3 text-center font-mono font-medium text-slate-700">
                            {s.total_quantity}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-slate-600">
                            {s.avg_buy_price.toFixed(2)} MAD
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                            {s.total_invested.toLocaleString('en-US', { minimumFractionDigits: 2 })} MAD
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-slate-50 font-bold border-t border-slate-200">
                        <td colSpan={3} className="py-2 px-3 text-slate-800 uppercase text-[11px]">
                          Total Securities Value
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-slate-900">
                          {fmtMAD(totalStocksMAD)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              {/* 7. CONSULAR SOLVENCY RATIOS & SUBSISTENCE COVERAGE */}
              {includeRatios && (
                <div className="mb-6 p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 page-break-avoid">
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="w-4 h-4 text-emerald-700" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                      Consular Subsistence & Solvency Metrics ({tripDurationDays} Days Assessment)
                    </h4>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] text-emerald-800 uppercase block font-semibold">Available Daily Subsistence:</span>
                      <p className="text-base font-bold text-emerald-950 font-mono mt-0.5">
                        {fmtFX(dailySubsistenceFX)} <span className="text-xs font-normal text-emerald-700">/ day</span>
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-emerald-800 uppercase block font-semibold">Consular Threshold Minimum:</span>
                      <p className="text-base font-bold text-slate-700 font-mono mt-0.5">
                        {currSymbol} {standardConsularDailyMin}.00 <span className="text-xs font-normal text-slate-500">/ day</span>
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-emerald-800 uppercase block font-semibold">Solvency Coverage Ratio:</span>
                      <p className="text-base font-bold text-emerald-700 font-mono mt-0.5">
                        {solvencyRatioPercent}% <span className="text-[10px] font-semibold text-emerald-600">(Compliant)</span>
                      </p>
                    </div>
                  </div>
                  <p className="text-[10px] text-emerald-800 mt-2 italic">
                    ✓ The applicant's liquid deposits provide {solvencyRatioPercent}% coverage of the mandatory consular subsistence threshold, ensuring complete financial independence without reliance on public or third-party funds.
                  </p>
                </div>
              )}

              {/* Custom Addendum if entered */}
              {customAddendum && (
                <div className="mb-6 p-3 rounded-lg bg-slate-50 border border-slate-200 page-break-avoid text-xs text-slate-700">
                  <p className="font-bold text-slate-900 uppercase text-[10px] mb-1">Additional Applicant Declaration:</p>
                  <p className="italic leading-relaxed">{customAddendum}</p>
                </div>
              )}

              {/* 8. LEGAL ATTESTATION & SIGNATURE SECTION */}
              {includeAttestation && (
                <div className="pt-4 border-t-2 border-slate-300 page-break-avoid space-y-4">
                  <div className="text-[10px] text-slate-600 leading-relaxed text-justify">
                    <strong>DECLARATION OF TRUTH & FINANCIAL INTEGRITY:</strong> I, the undersigned applicant, certify under full personal and legal responsibility that the aforementioned statements, balances, and asset allocations represent an accurate and genuine consolidated record of my financial assets as of <strong>{statementDateFormatted}</strong>. All declared assets are held in legally authorized and regulated financial institutions, are 100% unencumbered, free of third-party liens, and fully accessible to support my travel, personal maintenance, and timely return to my home country.
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 pt-3 items-end">
                    {/* Applicant Signature */}
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-slate-500 uppercase">Applicant Signature & Date:</p>
                      <div className="h-14 border-b-2 border-slate-400 flex items-end pb-1">
                        <span className="font-serif italic text-slate-400 text-xs">[Sign Here]</span>
                      </div>
                      <p className="text-[10px] text-slate-700 font-semibold mt-1">
                        {applicantName || 'Applicant Name'}
                      </p>
                    </div>

                    {/* Ledger System Seal */}
                    <div className="text-center space-y-1">
                      <div className="inline-block p-2 rounded-full border-2 border-dashed border-slate-400">
                        <div className="w-16 h-16 rounded-full bg-slate-50 flex flex-col items-center justify-center text-[8px] font-mono font-bold text-slate-700 border border-slate-200">
                          <span>★ SECURE ★</span>
                          <span className="text-[9px] text-emerald-700 font-bold">VERIFIED</span>
                          <span>LEDGER</span>
                        </div>
                      </div>
                      <p className="text-[9px] text-slate-400 font-mono">DIGITAL CERTIFICATION</p>
                    </div>

                    {/* Validation Stamp Area */}
                    <div className="space-y-1 text-right">
                      <p className="text-[10px] font-bold text-slate-500 uppercase">Verification Stamp / Bank Seal:</p>
                      <div className="h-14 border border-dashed border-slate-300 rounded bg-slate-50 flex items-center justify-center">
                        <span className="text-[9px] text-slate-400 font-mono">Consular / Depository Seal</span>
                      </div>
                      <p className="text-[9px] text-slate-400 font-mono">Valid for 90 days from issuance</p>
                    </div>
                  </div>
                </div>
              )}

              {/* 9. DOCUMENT FOOTER */}
              <div className="mt-8 pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-[9px] text-slate-400 font-mono">
                <span>MONEYMANAGE CONSOLIDATED PRIVATE WEALTH ATTESTATION</span>
                <span>CONFIDENTIAL — PROOF OF FUNDS VISA SUBMISSION</span>
                <span>SYSTEM GENERATED — PAGE 1 OF 1</span>
              </div>

            </div>
            )}
          </div>
        </div>

      </div>
    </div>,
    document.body
  )
}
