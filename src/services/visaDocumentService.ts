import { supabase, Bank, Goal } from '../lib/supabase'
import { stockService } from './stockService'
import { StockPortfolio } from '../types/stock'

export interface StockGainsSummary {
  totalInvested: number
  totalRevenue: number
  totalGains: number
  totalGainsPercent: number
}

export interface AllocationDetail {
  id: string
  bank_id: string
  bank_name: string
  amount: number
}

export interface GoalWithAllocations {
  id: string
  name: string
  category: string
  target_amount: number
  current_amount: number
  allocations: AllocationDetail[]
  justification: string
  notes?: string
}

export interface BankSolvencyDetail {
  id: string
  name: string
  balance: number
  sharePercent: number
  accountType: string
}

export interface StockHoldingDetail {
  symbol: string
  company_name: string
  total_quantity: number
  total_invested: number
  avg_buy_price: number
  current_value: number
}

export interface VisaDocumentData {
  applicantName: string
  passportNumber: string
  cinNumber: string
  destinationEmbassy: string
  statementDate: string
  statementReference: string
  currency: 'EUR' | 'USD' | 'GBP'
  exchangeRate: number
  tripDurationDays: number
  customNotes?: string
  totalLiquidMAD: number
  totalCommittedMAD: number
  totalUnallocatedMAD: number
  totalStocksMAD: number
  totalNetWorthMAD: number
  banks: BankSolvencyDetail[]
  goals: GoalWithAllocations[]
  stocks: StockHoldingDetail[]
}

const DEFAULT_JUSTIFICATIONS: Record<string, string> = {
  Travel: 'Dedicated subsistence budget allocated for travel, accommodation, transportation, and daily living costs.',
  Emergency: 'Unconditional emergency liquidity reserve ensuring complete financial autonomy without public assistance.',
  Investment: 'Capital committed to long-term wealth appreciation, demonstrating substantial financial roots in country of residence.',
  Personal: 'Liquid personal reserves maintained for general financial solvency and long-term economic stability.',
  Family: 'Committed family fund reflecting permanent social, domestic, and financial obligations in the home country.',
  Education: 'Self-funded educational and career development provisions anchored in the country of origin.',
  Health: 'Comprehensive personal medical and health emergency contingency buffer.',
  Other: 'Designated economic asset allocation earmarked for specific financial objectives.'
}

export const visaDocumentService = {
  getDefaultJustification(category?: string | null): string {
    if (!category) return DEFAULT_JUSTIFICATIONS.Other
    return DEFAULT_JUSTIFICATIONS[category] || DEFAULT_JUSTIFICATIONS.Other
  },

  generateReference(): string {
    const year = new Date().getFullYear()
    const randomHex = Math.random().toString(36).substring(2, 7).toUpperCase()
    return `MM-VISA-${year}-${randomHex}`
  },

  async loadConsolidatedData(userId: string): Promise<{
    banks: Bank[]
    goalsWithAllocations: GoalWithAllocations[]
    stocks: StockHoldingDetail[]
    stockGains: StockGainsSummary | null
    totalLiquidMAD: number
    totalCommittedMAD: number
    totalStocksMAD: number
    totalNetWorthMAD: number
  }> {
    // 1. Fetch Banks
    const { data: banksData, error: banksError } = await supabase
      .from('banks')
      .select('*')
      .order('balance', { ascending: false })

    if (banksError) throw banksError
    const banks: Bank[] = banksData || []
    const totalLiquidMAD = banks.reduce((sum, b) => sum + Number(b.balance || 0), 0)

    // 2. Fetch Goals
    const { data: goalsData, error: goalsError } = await supabase
      .from('goals')
      .select('*')
      .order('created_at', { ascending: false })

    if (goalsError) throw goalsError
    const goals: Goal[] = goalsData || []

    // 3. Fetch All Allocations with Banks
    const { data: allocsData, error: allocsError } = await supabase
      .from('allocations')
      .select(`
        id,
        goal_id,
        bank_id,
        amount,
        banks:bank_id(name)
      `)

    if (allocsError) {
      console.warn('Could not fetch allocations with joined banks:', allocsError)
    }

    // Also fetch transactions to get accurate totals per goal
    const { data: txsData } = await supabase
      .from('objectives_transactions')
      .select('objective_id, amount')

    // Map goals with their allocations and total amounts
    const goalsWithAllocations: GoalWithAllocations[] = goals.map(goal => {
      const goalAllocs = (allocsData || [])
        .filter((a: any) => a.goal_id === goal.id)
        .map((a: any) => ({
          id: a.id,
          bank_id: a.bank_id,
          bank_name: (a.banks as any)?.name || 'Depository Account',
          amount: Number(a.amount || 0)
        }))

      // Calculate sum from transactions
      const goalTxs = (txsData || []).filter((t: any) => t.objective_id === goal.id)
      const txSum = goalTxs.reduce((sum: number, t: any) => sum + Number(t.amount || 0), 0)
      const allocSum = goalAllocs.reduce((sum, a) => sum + a.amount, 0)
      const currentAmount = txSum > 0 ? txSum : (allocSum > 0 ? allocSum : 0)

      return {
        id: goal.id,
        name: goal.name,
        category: goal.category || 'General',
        target_amount: Number(goal.target_amount || 0),
        current_amount: currentAmount,
        allocations: goalAllocs,
        justification: goal.notes?.trim() || this.getDefaultJustification(goal.category),
        notes: goal.notes || undefined
      }
    })

    const totalCommittedMAD = goalsWithAllocations.reduce((sum, g) => sum + Math.max(0, g.current_amount), 0)

    // 4. Fetch Stocks
    let stockHoldings: StockHoldingDetail[] = []
    let stockGains: StockGainsSummary | null = null
    let totalStocksMAD = 0

    try {
      const portfolio: StockPortfolio[] = await stockService.fetchPortfolio(userId)
      stockGains = await stockService.calculateTotalGains(userId)

      stockHoldings = (portfolio || []).map(p => {
        const invested = Number(p.total_invested || 0)
        return {
          symbol: p.symbol,
          company_name: p.company_name,
          total_quantity: Number(p.total_quantity || 0),
          total_invested: invested,
          avg_buy_price: Number(p.avg_buy_price || 0),
          current_value: invested
        }
      })

      if (stockGains) {
        totalStocksMAD = Math.max(0, Number(stockGains.totalInvested || 0) + Number(stockGains.totalGains || 0))
      } else {
        totalStocksMAD = stockHoldings.reduce((sum, s) => sum + s.total_invested, 0)
      }
    } catch (e) {
      console.warn('Stocks data omitted or unavailable:', e)
    }

    const totalNetWorthMAD = totalLiquidMAD + totalStocksMAD

    return {
      banks,
      goalsWithAllocations,
      stocks: stockHoldings,
      stockGains,
      totalLiquidMAD,
      totalCommittedMAD,
      totalStocksMAD,
      totalNetWorthMAD
    }
  }
}
