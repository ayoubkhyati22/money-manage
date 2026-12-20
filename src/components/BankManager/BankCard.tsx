import { Building2, Eye, EyeOff } from 'lucide-react'
import { Bank } from '../../types/bank'
import { motion } from 'framer-motion'

interface BankCardProps {
  bank: Bank
  index: number
  isBalanceHidden: boolean
  showBalanceInHeader?: boolean
  onToggleVisibility: (bankId: string) => void
  onClick: () => void
}

export interface CardTheme {
  bg: string
  solid: string
  border: string
  accent: string
  accentSoft: string
}

const fallbackThemes: CardTheme[] = [
  {
    bg: 'linear-gradient(135deg, #52662c 0%, #3a4a1e 100%)',
    solid: '#465725',
    border: 'rgba(255, 255, 255, 0.16)',
    accent: '#D9F154',
    accentSoft: 'rgba(255, 255, 255, 0.14)',
  },
  {
    bg: 'linear-gradient(135deg, #355673 0%, #243c52 100%)',
    solid: '#2d4962',
    border: 'rgba(255, 255, 255, 0.16)',
    accent: '#7DD3FC',
    accentSoft: 'rgba(255, 255, 255, 0.14)',
  },
  {
    bg: 'linear-gradient(135deg, #705136 0%, #4e3723 100%)',
    solid: '#5f442d',
    border: 'rgba(255, 255, 255, 0.16)',
    accent: '#F5CB8C',
    accentSoft: 'rgba(255, 255, 255, 0.14)',
  },
  {
    bg: 'linear-gradient(135deg, #2b6652 0%, #1d4739 100%)',
    solid: '#245746',
    border: 'rgba(255, 255, 255, 0.16)',
    accent: '#6EE7B7',
    accentSoft: 'rgba(255, 255, 255, 0.14)',
  },
]

export function getCardTheme(name: string, index: number): CardTheme {
  const n = (name || '').toLowerCase()
  if (n.includes('attijari') || n.includes('wafa')) {
    return {
      bg: 'linear-gradient(135deg, #785d34 0%, #523e21 100%)',
      solid: '#654d2b',
      border: 'rgba(255, 255, 255, 0.18)',
      accent: '#F3D295',
      accentSoft: 'rgba(255, 255, 255, 0.15)',
    }
  }
  if (n.includes('populaire') || n.includes('bcp') || n.includes('chaabi')) {
    return {
      bg: 'linear-gradient(135deg, #824d27 0%, #593318 100%)',
      solid: '#6e4020',
      border: 'rgba(255, 255, 255, 0.18)',
      accent: '#FCD34D',
      accentSoft: 'rgba(255, 255, 255, 0.15)',
    }
  }
  if (n.includes('cih')) {
    return {
      bg: 'linear-gradient(135deg, #1d6078 0%, #134254 100%)',
      solid: '#185166',
      border: 'rgba(255, 255, 255, 0.18)',
      accent: '#67E8F9',
      accentSoft: 'rgba(255, 255, 255, 0.15)',
    }
  }
  if (n.includes('bmce') || n.includes('africa')) {
    return {
      bg: 'linear-gradient(135deg, #2d518a 0%, #1d3660 100%)',
      solid: '#254475',
      border: 'rgba(255, 255, 255, 0.18)',
      accent: '#93C5FD',
      accentSoft: 'rgba(255, 255, 255, 0.15)',
    }
  }
  if (n.includes('sgmb') || n.includes('societe') || n.includes('generale') || n.includes('générale')) {
    return {
      bg: 'linear-gradient(135deg, #803042 0%, #571e2b 100%)',
      solid: '#6c2737',
      border: 'rgba(255, 255, 255, 0.18)',
      accent: '#FDA4AF',
      accentSoft: 'rgba(255, 255, 255, 0.15)',
    }
  }
  if (n.includes('cfg')) {
    return {
      bg: 'linear-gradient(135deg, #4b5a6e 0%, #334155 100%)',
      solid: '#3f4d61',
      border: 'rgba(255, 255, 255, 0.18)',
      accent: '#E2E8F0',
      accentSoft: 'rgba(255, 255, 255, 0.14)',
    }
  }
  return fallbackThemes[index % fallbackThemes.length]
}

export function BankCard({
  bank,
  index,
  isBalanceHidden,
  showBalanceInHeader = false,
  onToggleVisibility,
  onClick,
}: BankCardProps) {
  const theme = getCardTheme(bank.name, index)

  return (
    <motion.div
      whileHover={{ y: -4, transition: { duration: 0.18 } }}
      whileTap={{ scale: 0.985 }}
      className="group relative cursor-pointer"
      onClick={onClick}
    >
      <div
        className="relative overflow-hidden rounded-[22px] p-6 h-[220px] flex flex-col justify-between transition-shadow duration-300 shadow-[0_12px_28px_-10px_rgba(0,0,0,0.3)] group-hover:shadow-[0_18px_34px_-10px_rgba(0,0,0,0.38)]"
        style={{
          background: theme.bg,
          border: `1px solid ${theme.border}`,
        }}
      >
        {/* Subtle top accent hairline */}
        <div
          className="absolute top-0 left-6 right-6 h-[1px] pointer-events-none opacity-60"
          style={{
            background: `linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.85) 50%, transparent 100%)`,
          }}
        />

        {/* Fine dot-matrix texture */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.08]"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.9) 1px, transparent 1px)',
            backgroundSize: '16px 16px',
          }}
        />

        {/* Subtle corner glow */}
        <div
          className="absolute -top-14 -right-14 w-44 h-44 rounded-full blur-3xl pointer-events-none opacity-25"
          style={{ backgroundColor: theme.accent }}
        />

        {/* Header row (stays visible inside stacked peek strip) */}
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden border border-white/15"
              style={{ backgroundColor: theme.accentSoft }}
            >
              {bank.logo ? (
                <img src={bank.logo} alt={bank.name} className="w-6 h-6 object-contain" />
              ) : (
                <Building2 className="w-5 h-5 text-white" />
              )}
            </div>
            <h4 className="text-white font-display font-semibold text-base leading-tight truncate">
              {bank.name}
            </h4>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {showBalanceInHeader && (
              <span className="text-[10px] sm:text-xs font-mono font-semibold text-white/90 whitespace-nowrap">
                {isBalanceHidden
                  ? '••••'
                  : `${Number(bank.balance).toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })} MAD`}
              </span>
            )}
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onToggleVisibility(bank.id) }}
              className="p-1 text-white/90 hover:text-white hover:opacity-75 transition-opacity"
              aria-label={isBalanceHidden ? 'Show balance' : 'Hide balance'}
            >
              {isBalanceHidden ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Bottom row: Balance */}
        <div className="relative z-10">
          <p className="text-[10px] font-mono uppercase tracking-widest text-white/65 mb-1">
            Available Balance
          </p>
          <div className="flex items-baseline gap-2">
            {isBalanceHidden ? (
              <div className="flex gap-1.5 items-center h-8">
                {[...Array(5)].map((_, i) => (
                  <span key={i} className="w-2 h-2 bg-white/45 rounded-full" />
                ))}
              </div>
            ) : (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-2xl sm:text-[26px] font-mono font-bold text-white tracking-tight tabular-nums leading-none"
              >
                {Number(bank.balance).toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </motion.span>
            )}
            <span className="text-[11px] font-mono font-semibold text-white/75 uppercase">
              MAD
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
