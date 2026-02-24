'use client'

import { useState, useCallback, useMemo } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardHeader, CardContent, CardTitle, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table'
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible'
import {
  Dialog, DialogTrigger, DialogContent, DialogHeader,
  DialogFooter, DialogTitle, DialogDescription
} from '@/components/ui/dialog'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  BarChart3, TrendingUp, TrendingDown, Activity, Zap, Shield,
  Settings, History, LayoutDashboard, ChevronDown, ChevronUp, ChevronRight,
  AlertTriangle, AlertCircle, Check, X, Plus, Search,
  Eye, EyeOff, Lock, Globe, Wifi, WifiOff,
  ArrowUpRight, ArrowDownRight, Target, DollarSign,
  Clock, Loader2, PanelLeftClose, PanelLeft
} from 'lucide-react'

// ─── Agent IDs ───────────────────────────────────────────────────────────────
const SIGNAL_MANAGER_ID = '699d1e959f6b8e08b5115480'
const TRADE_EXECUTOR_ID = '699d1e95fc9e98bebdc6a35e'

// ─── TypeScript Interfaces ───────────────────────────────────────────────────
interface SignalAnalysisResult {
  ticker: string
  timestamp: string
  ta_summary: string
  confluence_score: number
  trend_direction: string
  trade_action: string
  entry_price: string
  stop_loss: string
  take_profit: string
  position_size: string
  risk_reward_ratio: string
  confidence_score: number
  reasoning: string
  indicator_details: string
  risk_warnings: string[]
  recommendation_status: string
}

interface TradeExecution {
  order_id: string
  status: string
  ticker: string
  direction: string
  order_type: string
  entry_price: string
  fill_price: string
  stop_loss: string
  take_profit: string
  position_size: string
  execution_timestamp: string
  broker_message: string
  commission: string
  total_value: string
}

interface RecentSignal {
  id: string
  ticker: string
  action: string
  confidence: number
  timestamp: string
  status: string
}

interface TradeRecord {
  id: string
  ticker: string
  direction: string
  entry_price: string
  fill_price: string
  stop_loss: string
  take_profit: string
  position_size: string
  confidence_score: number
  status: string
  timestamp: string
  order_id: string
  broker_message: string
  commission: string
  total_value: string
  reasoning: string
  ta_summary: string
  indicator_details: string
}

interface StrategyConfig {
  priceAction: Record<string, boolean>
  volume: { enabled: boolean; threshold: number }
  rsi: { enabled: boolean; period: number; overbought: number; oversold: number }
  macd: { enabled: boolean; fast: number; slow: number; signal: number }
  stochastic: { enabled: boolean; kPeriod: number; dPeriod: number }
  movingAverages: Record<string, boolean>
  timeframes: string[]
  positionSizing: string
  maxPositionSize: number
  defaultSL: number
  defaultTP: number
  maxDailyLoss: number
  riskRewardMin: number
  watchlist: string[]
}

interface SettingsConfig {
  tvWebhookUrl: string
  tvAuthToken: string
  brokerApiKey: string
  brokerSecret: string
  brokerEndpoint: string
  notifyOnSignal: boolean
  notifyOnExecution: boolean
  pushNotifications: boolean
  autoAnalyze: boolean
}

// ─── Defaults ────────────────────────────────────────────────────────────────
const defaultStrategy: StrategyConfig = {
  priceAction: { hammer: true, doji: true, engulfing: true, pinBar: false, insideBar: false, morningStar: false, eveningStar: false },
  volume: { enabled: true, threshold: 50 },
  rsi: { enabled: true, period: 14, overbought: 70, oversold: 30 },
  macd: { enabled: true, fast: 12, slow: 26, signal: 9 },
  stochastic: { enabled: false, kPeriod: 14, dPeriod: 3 },
  movingAverages: { sma20: true, sma50: true, sma200: true, ema9: false, ema21: false },
  timeframes: ['1H', '4H', 'Daily'],
  positionSizing: 'percentage',
  maxPositionSize: 5,
  defaultSL: 2,
  defaultTP: 6,
  maxDailyLoss: 1000,
  riskRewardMin: 2,
  watchlist: ['AAPL', 'TSLA', 'MSFT']
}

const defaultSettings: SettingsConfig = {
  tvWebhookUrl: 'https://your-app.com/api/webhook/tradingview',
  tvAuthToken: '',
  brokerApiKey: '',
  brokerSecret: '',
  brokerEndpoint: '',
  notifyOnSignal: true,
  notifyOnExecution: true,
  pushNotifications: false,
  autoAnalyze: false
}

// ─── Safe result extractor ───────────────────────────────────────────────────
function safeResult<T>(result: any): T | null {
  try {
    const data = result?.response?.result
    if (data && typeof data === 'object') return data as T
    return null
  } catch {
    return null
  }
}

// ─── Inline Sub-Components ───────────────────────────────────────────────────

function ConfidenceCircle({ score, size = 64 }: { score: number; size?: number }) {
  const radius = (size - 8) / 2
  const circumference = 2 * Math.PI * radius
  const safeScore = typeof score === 'number' ? score : 0
  const progress = (safeScore / 100) * circumference
  const color = safeScore >= 70 ? 'hsl(140,50%,45%)' : safeScore >= 40 ? 'hsl(40,50%,55%)' : 'hsl(0,50%,50%)'
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="hsl(30,5%,18%)" strokeWidth="4" />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth="4"
          strokeDasharray={circumference} strokeDashoffset={circumference - progress} strokeLinecap="butt" />
      </svg>
      <span className="absolute font-mono text-xs font-medium" style={{ color, fontSize: size < 40 ? '9px' : '13px' }}>{safeScore}</span>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const s = (status || '').toLowerCase()
  const map: Record<string, string> = {
    recommended: 'bg-emerald-900/50 text-emerald-400 border-emerald-700/50',
    executed: 'bg-emerald-900/50 text-emerald-400 border-emerald-700/50',
    filled: 'bg-emerald-900/50 text-emerald-400 border-emerald-700/50',
    caution: 'bg-yellow-900/50 text-yellow-400 border-yellow-700/50',
    pending: 'bg-yellow-900/50 text-yellow-400 border-yellow-700/50',
    no_trade: 'bg-red-900/40 text-red-400 border-red-700/50',
    rejected: 'bg-red-900/40 text-red-400 border-red-700/50',
  }
  return <Badge className={`rounded-none border text-[10px] tracking-wider uppercase ${map[s] || 'bg-[hsl(30,5%,18%)] text-[hsl(30,8%,55%)] border-[hsl(30,6%,20%)]'}`}>{status || 'Unknown'}</Badge>
}

function ActionBadge({ action }: { action: string }) {
  const a = (action || '').toUpperCase()
  if (a === 'BUY') return <Badge className="rounded-none border bg-emerald-900/50 text-emerald-400 border-emerald-700/50 tracking-wider text-[10px]">BUY</Badge>
  if (a === 'SELL') return <Badge className="rounded-none border bg-red-900/40 text-red-400 border-red-700/50 tracking-wider text-[10px]">SELL</Badge>
  return <Badge className="rounded-none border bg-[hsl(30,5%,18%)] text-[hsl(30,8%,55%)] border-[hsl(30,6%,20%)] tracking-wider text-[10px]">{a || 'N/A'}</Badge>
}

function MetricCard({ label, value, icon, trend }: { label: string; value: string; icon: React.ReactNode; trend?: 'up' | 'down' | null }) {
  return (
    <Card className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)]">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] tracking-[0.15em] uppercase text-[hsl(30,8%,55%)] font-light">{label}</span>
          <span className="text-[hsl(40,50%,55%)]">{icon}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xl font-medium text-[hsl(30,10%,90%)]">{value}</span>
          {trend === 'up' && <ArrowUpRight className="w-4 h-4 text-emerald-400" />}
          {trend === 'down' && <ArrowDownRight className="w-4 h-4 text-red-400" />}
        </div>
      </CardContent>
    </Card>
  )
}

function NavItem({ label, icon, active, onClick, collapsed }: { label: string; icon: React.ReactNode; active: boolean; onClick: () => void; collapsed: boolean }) {
  return (
    <button onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 text-sm tracking-wider transition-colors
        ${active
          ? 'bg-[hsl(30,5%,12%)] text-[hsl(40,50%,55%)] border-l-2 border-[hsl(40,50%,55%)]'
          : 'text-[hsl(30,8%,55%)] hover:text-[hsl(30,10%,90%)] hover:bg-[hsl(30,5%,10%)] border-l-2 border-transparent'}`}>
      {icon}
      {!collapsed && <span className="font-light">{label}</span>}
    </button>
  )
}

function PriceField({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] tracking-[0.2em] uppercase text-[hsl(30,8%,55%)]">{label}</span>
      <span className={`font-mono text-sm font-medium ${color || 'text-[hsl(30,10%,90%)]'}`}>{value || '--'}</span>
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="text-xs tracking-[0.2em] uppercase text-[hsl(40,50%,55%)] font-medium mb-4">{children}</h3>
}

function InlineMsg({ type, message }: { type: 'success' | 'error' | 'info'; message: string }) {
  const styles = {
    success: 'bg-emerald-900/30 border-emerald-700/50 text-emerald-300',
    error: 'bg-red-900/30 border-red-700/50 text-red-300',
    info: 'bg-blue-900/30 border-blue-700/50 text-blue-300'
  }
  const icons = { success: <Check className="w-4 h-4 shrink-0" />, error: <AlertCircle className="w-4 h-4 shrink-0" />, info: <AlertCircle className="w-4 h-4 shrink-0" /> }
  return (
    <div className={`flex items-center gap-3 px-4 py-3 border rounded-none text-sm tracking-wider ${styles[type]}`}>
      {icons[type]}<span>{message}</span>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN PAGE COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════
export default function StockPilotPage() {
  const [activeScreen, setActiveScreen] = useState<'dashboard' | 'strategy' | 'history' | 'settings'>('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  // Dashboard
  const [analyzing, setAnalyzing] = useState(false)
  const [executing, setExecuting] = useState(false)
  const [currentRecommendation, setCurrentRecommendation] = useState<SignalAnalysisResult | null>(null)
  const [recentSignals, setRecentSignals] = useState<RecentSignal[]>([])
  const [executionResult, setExecutionResult] = useState<TradeExecution | null>(null)
  const [analysisError, setAnalysisError] = useState<string | null>(null)
  const [executionError, setExecutionError] = useState<string | null>(null)
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false)
  const [analyzeInput, setAnalyzeInput] = useState('')

  // Trade History
  const [tradeHistory, setTradeHistory] = useState<TradeRecord[]>([])
  const [expandedTradeId, setExpandedTradeId] = useState<string | null>(null)
  const [historyFilter, setHistoryFilter] = useState({ ticker: '', status: 'all' })

  // Strategy
  const [strategy, setStrategy] = useState<StrategyConfig>(defaultStrategy)
  const [newWatchlistItem, setNewWatchlistItem] = useState('')
  const [strategySaved, setStrategySaved] = useState(false)

  // Settings
  const [settings, setSettings] = useState<SettingsConfig>(defaultSettings)
  const [showBrokerKey, setShowBrokerKey] = useState(false)
  const [showBrokerSecret, setShowBrokerSecret] = useState(false)
  const [settingsSaved, setSettingsSaved] = useState(false)

  const [tvConnected] = useState(true)
  const [brokerConnected] = useState(true)

  // ─── Build message ─────────────────────────────────────────────────────────
  const buildAnalysisMessage = useCallback((customTicker?: string) => {
    const ticker = customTicker || strategy.watchlist[0] || 'AAPL'
    const patterns = Object.entries(strategy.priceAction).filter(([, v]) => v).map(([k]) => k).join(', ')
    const mas = Object.entries(strategy.movingAverages).filter(([, v]) => v).map(([k]) => k.toUpperCase()).join(', ')
    return `Analyze trading signal for ${ticker}. Technical indicators: Price Action Patterns: ${patterns || 'none'}. Volume: ${strategy.volume.enabled ? 'threshold ' + strategy.volume.threshold : 'disabled'}. RSI(${strategy.rsi.period}): ${strategy.rsi.enabled ? 'OB ' + strategy.rsi.overbought + ', OS ' + strategy.rsi.oversold : 'disabled'}. MACD(${strategy.macd.fast},${strategy.macd.slow},${strategy.macd.signal}): ${strategy.macd.enabled ? 'enabled' : 'disabled'}. Stochastic(${strategy.stochastic.kPeriod},${strategy.stochastic.dPeriod}): ${strategy.stochastic.enabled ? 'enabled' : 'disabled'}. Moving Averages: ${mas || 'none'}. Timeframes: ${strategy.timeframes.join(', ')}. Risk: Max position ${strategy.maxPositionSize}%, SL ${strategy.defaultSL}%, TP ${strategy.defaultTP}%, Min R:R ${strategy.riskRewardMin}:1, Max daily loss $${strategy.maxDailyLoss}, Sizing: ${strategy.positionSizing}.`
  }, [strategy])

  // ─── Analyze ───────────────────────────────────────────────────────────────
  const handleAnalyze = useCallback(async () => {
    setAnalyzing(true)
    setAnalysisError(null)
    setCurrentRecommendation(null)
    setExecutionResult(null)
    setExecutionError(null)
    try {
      const msg = buildAnalysisMessage(analyzeInput.trim() || undefined)
      const result = await callAIAgent(msg, SIGNAL_MANAGER_ID)
      if (result.success && result.response?.status === 'success') {
        const data = safeResult<SignalAnalysisResult>(result)
        if (data) {
          setCurrentRecommendation(data)
          setRecentSignals(prev => [{
            id: Date.now().toString(),
            ticker: data.ticker || 'N/A',
            action: data.trade_action || 'N/A',
            confidence: typeof data.confidence_score === 'number' ? data.confidence_score : 0,
            timestamp: new Date().toLocaleString(),
            status: data.recommendation_status || 'pending'
          }, ...prev].slice(0, 10))
        } else {
          setAnalysisError('Unexpected response format from agent.')
        }
      } else {
        setAnalysisError(result.response?.message || result.error || 'Analysis failed.')
      }
    } catch (err: any) {
      setAnalysisError(err?.message || 'Network error.')
    }
    setAnalyzing(false)
  }, [buildAnalysisMessage, analyzeInput])

  // ─── Execute ───────────────────────────────────────────────────────────────
  const handleExecute = useCallback(async () => {
    if (!currentRecommendation) return
    setConfirmDialogOpen(false)
    setExecuting(true)
    setExecutionError(null)
    try {
      const rec = currentRecommendation
      const msg = `Execute trade: ${rec.trade_action} ${rec.ticker}. Entry: ${rec.entry_price}, SL: ${rec.stop_loss}, TP: ${rec.take_profit}, Size: ${rec.position_size}, Order type: LIMIT, R:R: ${rec.risk_reward_ratio}, Confidence: ${rec.confidence_score}`
      const result = await callAIAgent(msg, TRADE_EXECUTOR_ID)
      if (result.success && result.response?.status === 'success') {
        const exec = safeResult<TradeExecution>(result)
        if (exec) {
          setExecutionResult(exec)
          setTradeHistory(prev => [{
            id: Date.now().toString(),
            ticker: exec.ticker || rec.ticker || 'N/A',
            direction: exec.direction || rec.trade_action || 'N/A',
            entry_price: exec.entry_price || rec.entry_price || 'N/A',
            fill_price: exec.fill_price || 'N/A',
            stop_loss: exec.stop_loss || rec.stop_loss || 'N/A',
            take_profit: exec.take_profit || rec.take_profit || 'N/A',
            position_size: exec.position_size || rec.position_size || 'N/A',
            confidence_score: rec.confidence_score || 0,
            status: exec.status || 'executed',
            timestamp: exec.execution_timestamp || new Date().toLocaleString(),
            order_id: exec.order_id || 'N/A',
            broker_message: exec.broker_message || '',
            commission: exec.commission || '$0',
            total_value: exec.total_value || 'N/A',
            reasoning: rec.reasoning || '',
            ta_summary: rec.ta_summary || '',
            indicator_details: rec.indicator_details || ''
          }, ...prev])
          setCurrentRecommendation(null)
        } else {
          setExecutionError('Unexpected execution response format.')
        }
      } else {
        setExecutionError(result.response?.message || result.error || 'Execution failed.')
      }
    } catch (err: any) {
      setExecutionError(err?.message || 'Network error.')
    }
    setExecuting(false)
  }, [currentRecommendation])

  // ─── Reject ────────────────────────────────────────────────────────────────
  const handleReject = useCallback(() => {
    if (!currentRecommendation) return
    const rec = currentRecommendation
    setTradeHistory(prev => [{
      id: Date.now().toString(),
      ticker: rec.ticker || 'N/A',
      direction: rec.trade_action || 'N/A',
      entry_price: rec.entry_price || 'N/A',
      fill_price: '--',
      stop_loss: rec.stop_loss || 'N/A',
      take_profit: rec.take_profit || 'N/A',
      position_size: rec.position_size || 'N/A',
      confidence_score: rec.confidence_score || 0,
      status: 'rejected',
      timestamp: new Date().toLocaleString(),
      order_id: '--',
      broker_message: 'Rejected by user',
      commission: '$0',
      total_value: '--',
      reasoning: rec.reasoning || '',
      ta_summary: rec.ta_summary || '',
      indicator_details: rec.indicator_details || ''
    }, ...prev])
    setCurrentRecommendation(null)
  }, [currentRecommendation])

  // ─── Filtered history ──────────────────────────────────────────────────────
  const filteredHistory = useMemo(() => {
    return tradeHistory.filter(t => {
      if (historyFilter.ticker && !t.ticker.toLowerCase().includes(historyFilter.ticker.toLowerCase())) return false
      if (historyFilter.status !== 'all' && t.status.toLowerCase() !== historyFilter.status) return false
      return true
    })
  }, [tradeHistory, historyFilter])

  const historySummary = useMemo(() => ({
    total: tradeHistory.length,
    executed: tradeHistory.filter(t => ['filled', 'executed'].includes(t.status.toLowerCase())).length,
    rejected: tradeHistory.filter(t => t.status.toLowerCase() === 'rejected').length,
  }), [tradeHistory])

  const allTimeframes = ['1m', '5m', '15m', '1H', '4H', 'Daily', 'Weekly']

  // ═══════════════════════════════════════════════════════════════════════════
  // DASHBOARD
  // ═══════════════════════════════════════════════════════════════════════════
  const renderDashboard = () => (
    <div className="space-y-6">
      {/* Portfolio Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Portfolio Value" value="$125,430.00" icon={<DollarSign className="w-5 h-5" />} trend="up" />
        <MetricCard label="Daily P&L" value="+$2,340.00" icon={<TrendingUp className="w-5 h-5" />} trend="up" />
        <MetricCard label="Open Positions" value="3" icon={<BarChart3 className="w-5 h-5" />} />
        <MetricCard label="Win Rate" value="67.5%" icon={<Target className="w-5 h-5" />} trend="up" />
      </div>

      {/* Analyze Input */}
      <Card className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)]">
        <CardContent className="p-5">
          <div className="flex flex-col sm:flex-row gap-3">
            <Input
              placeholder="Enter ticker (e.g. AAPL, TSLA) or leave blank for watchlist default..."
              value={analyzeInput}
              onChange={e => setAnalyzeInput(e.target.value)}
              className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,5%,25%)] text-[hsl(30,10%,90%)] placeholder:text-[hsl(30,8%,40%)] tracking-wider font-mono h-11 flex-1"
            />
            <Button onClick={handleAnalyze} disabled={analyzing}
              className="rounded-none bg-[hsl(40,50%,55%)] text-[hsl(30,8%,6%)] hover:bg-[hsl(40,60%,60%)] tracking-[0.15em] uppercase text-xs font-medium h-11 px-8 disabled:opacity-50">
              {analyzing ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Analyzing...</> : <><Zap className="w-4 h-4 mr-2" />Analyze Now</>}
            </Button>
          </div>
        </CardContent>
      </Card>

      {analysisError && <InlineMsg type="error" message={analysisError} />}

      {/* Loading skeleton */}
      {analyzing && (
        <Card className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)]">
          <CardContent className="p-8 space-y-4">
            <div className="flex items-center gap-3 mb-4">
              <Loader2 className="w-5 h-5 animate-spin text-[hsl(40,50%,55%)]" />
              <span className="text-sm tracking-wider text-[hsl(30,8%,55%)] uppercase">Analyzing signals...</span>
            </div>
            <div className="flex items-center gap-3">
              <Activity className="w-4 h-4 text-[hsl(40,50%,55%)]" />
              <span className="text-xs tracking-wider text-[hsl(30,8%,55%)]">TA Interpreter parsing indicators...</span>
            </div>
            <Skeleton className="h-4 w-3/4 rounded-none bg-[hsl(30,5%,18%)]" />
            <Skeleton className="h-4 w-1/2 rounded-none bg-[hsl(30,5%,18%)]" />
            <div className="flex items-center gap-3 mt-2">
              <Shield className="w-4 h-4 text-[hsl(40,50%,55%)]" />
              <span className="text-xs tracking-wider text-[hsl(30,8%,55%)]">Trade Decision Agent evaluating risk...</span>
            </div>
            <Skeleton className="h-4 w-2/3 rounded-none bg-[hsl(30,5%,18%)]" />
          </CardContent>
        </Card>
      )}

      {/* Execution success */}
      {executionResult && !currentRecommendation && (
        <Card className="rounded-none border-emerald-700/50 bg-emerald-900/20">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="p-2 bg-emerald-900/40 border border-emerald-700/50">
                <Check className="w-5 h-5 text-emerald-400" />
              </div>
              <div className="flex-1 space-y-3">
                <h3 className="text-sm font-medium tracking-wider text-emerald-300 uppercase">Trade Executed Successfully</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <PriceField label="Order ID" value={executionResult.order_id || 'N/A'} />
                  <PriceField label="Fill Price" value={executionResult.fill_price || 'N/A'} />
                  <PriceField label="Commission" value={executionResult.commission || '$0'} />
                  <PriceField label="Total Value" value={executionResult.total_value || 'N/A'} />
                </div>
                {executionResult.broker_message && <p className="text-xs text-[hsl(30,8%,55%)] tracking-wider">{executionResult.broker_message}</p>}
              </div>
              <Button variant="ghost" size="icon" onClick={() => setExecutionResult(null)} className="rounded-none text-[hsl(30,8%,55%)] hover:text-[hsl(30,10%,90%)]">
                <X className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {executionError && <InlineMsg type="error" message={executionError} />}

      {/* Active Recommendation */}
      {currentRecommendation && !analyzing && (
        <Card className="rounded-none border-[hsl(40,50%,55%)]/30 bg-[hsl(30,6%,9%)]">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <CardTitle className="text-base tracking-[0.15em] uppercase font-medium text-[hsl(30,10%,90%)]">Trade Recommendation</CardTitle>
                <ActionBadge action={currentRecommendation.trade_action} />
                <StatusBadge status={currentRecommendation.recommendation_status} />
              </div>
              <ConfidenceCircle score={typeof currentRecommendation.confidence_score === 'number' ? currentRecommendation.confidence_score : 0} size={56} />
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Ticker & metadata row */}
            <div className="flex flex-wrap items-center gap-6">
              <div>
                <span className="text-[10px] tracking-[0.2em] uppercase text-[hsl(30,8%,55%)]">Ticker</span>
                <p className="font-mono text-2xl font-medium text-[hsl(40,50%,55%)]">{currentRecommendation.ticker || 'N/A'}</p>
              </div>
              <Separator orientation="vertical" className="h-12 bg-[hsl(30,6%,20%)] hidden sm:block" />
              <div>
                <span className="text-[10px] tracking-[0.2em] uppercase text-[hsl(30,8%,55%)]">Trend</span>
                <p className="flex items-center gap-1 text-sm font-light tracking-wider capitalize text-[hsl(30,10%,90%)]">
                  {currentRecommendation.trend_direction === 'bullish' ? <TrendingUp className="w-4 h-4 text-emerald-400" /> :
                   currentRecommendation.trend_direction === 'bearish' ? <TrendingDown className="w-4 h-4 text-red-400" /> :
                   <Activity className="w-4 h-4 text-[hsl(40,50%,55%)]" />}
                  {currentRecommendation.trend_direction || 'N/A'}
                </p>
              </div>
              <Separator orientation="vertical" className="h-12 bg-[hsl(30,6%,20%)] hidden sm:block" />
              <div>
                <span className="text-[10px] tracking-[0.2em] uppercase text-[hsl(30,8%,55%)]">Confluence</span>
                <p className="font-mono text-sm font-medium text-[hsl(30,10%,90%)]">{typeof currentRecommendation.confluence_score === 'number' ? currentRecommendation.confluence_score : 'N/A'}/100</p>
              </div>
              <Separator orientation="vertical" className="h-12 bg-[hsl(30,6%,20%)] hidden sm:block" />
              <div>
                <span className="text-[10px] tracking-[0.2em] uppercase text-[hsl(30,8%,55%)]">R:R</span>
                <p className="font-mono text-sm font-medium text-[hsl(30,10%,90%)]">{currentRecommendation.risk_reward_ratio || 'N/A'}</p>
              </div>
            </div>

            <Separator className="bg-[hsl(30,6%,20%)]" />

            {/* Price levels */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
              <PriceField label="Entry Price" value={currentRecommendation.entry_price} color="text-[hsl(40,50%,55%)]" />
              <PriceField label="Stop Loss" value={currentRecommendation.stop_loss} color="text-red-400" />
              <PriceField label="Take Profit" value={currentRecommendation.take_profit} color="text-emerald-400" />
              <PriceField label="Position Size" value={currentRecommendation.position_size} />
            </div>

            <Separator className="bg-[hsl(30,6%,20%)]" />

            {/* TA Summary */}
            {currentRecommendation.ta_summary && (
              <div>
                <SectionTitle>Technical Analysis Summary</SectionTitle>
                <p className="text-sm font-light leading-relaxed text-[hsl(30,10%,85%)] whitespace-pre-wrap">{currentRecommendation.ta_summary}</p>
              </div>
            )}

            {/* Collapsible: Indicator Details */}
            {currentRecommendation.indicator_details && (
              <Collapsible>
                <CollapsibleTrigger className="flex items-center gap-2 text-xs tracking-[0.15em] uppercase text-[hsl(40,50%,55%)] hover:text-[hsl(40,60%,60%)] transition-colors group">
                  <ChevronRight className="w-3 h-3 transition-transform group-data-[state=open]:rotate-90" />
                  Indicator Details
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-3">
                  <div className="p-4 bg-[hsl(30,5%,12%)] border border-[hsl(30,6%,20%)]">
                    <p className="text-xs font-light leading-relaxed text-[hsl(30,10%,85%)] whitespace-pre-wrap font-mono">{currentRecommendation.indicator_details}</p>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            )}

            {/* Collapsible: Reasoning */}
            {currentRecommendation.reasoning && (
              <Collapsible>
                <CollapsibleTrigger className="flex items-center gap-2 text-xs tracking-[0.15em] uppercase text-[hsl(40,50%,55%)] hover:text-[hsl(40,60%,60%)] transition-colors group">
                  <ChevronRight className="w-3 h-3 transition-transform group-data-[state=open]:rotate-90" />
                  Agent Reasoning
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-3">
                  <div className="p-4 bg-[hsl(30,5%,12%)] border border-[hsl(30,6%,20%)]">
                    <p className="text-sm font-light leading-relaxed text-[hsl(30,10%,85%)] whitespace-pre-wrap">{currentRecommendation.reasoning}</p>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            )}

            {/* Risk Warnings */}
            {Array.isArray(currentRecommendation.risk_warnings) && currentRecommendation.risk_warnings.length > 0 && (
              <div>
                <SectionTitle>Risk Warnings</SectionTitle>
                <div className="flex flex-wrap gap-2">
                  {currentRecommendation.risk_warnings.map((w, i) => (
                    <Badge key={i} className="rounded-none border border-yellow-700/50 bg-yellow-900/30 text-yellow-300 text-[10px] tracking-wider">
                      <AlertTriangle className="w-3 h-3 mr-1" />{w}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <Separator className="bg-[hsl(30,6%,20%)]" />

            {/* Actions */}
            <div className="flex items-center gap-4">
              <Dialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
                <DialogTrigger asChild>
                  <Button disabled={executing}
                    className="rounded-none bg-[hsl(40,50%,55%)] text-[hsl(30,8%,6%)] hover:bg-[hsl(40,60%,60%)] tracking-[0.15em] uppercase text-xs font-medium px-8 h-11">
                    {executing ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Executing...</> : <><Zap className="w-4 h-4 mr-2" />Execute Trade</>}
                  </Button>
                </DialogTrigger>
                <DialogContent className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)] text-[hsl(30,10%,90%)]">
                  <DialogHeader>
                    <DialogTitle className="tracking-[0.15em] uppercase text-base font-medium">Confirm Trade Execution</DialogTitle>
                    <DialogDescription className="text-[hsl(30,8%,55%)] tracking-wider text-sm">Review order details before executing.</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <PriceField label="Action" value={currentRecommendation?.trade_action || 'N/A'} />
                      <PriceField label="Ticker" value={currentRecommendation?.ticker || 'N/A'} />
                      <PriceField label="Entry" value={currentRecommendation?.entry_price || 'N/A'} color="text-[hsl(40,50%,55%)]" />
                      <PriceField label="Stop Loss" value={currentRecommendation?.stop_loss || 'N/A'} color="text-red-400" />
                      <PriceField label="Take Profit" value={currentRecommendation?.take_profit || 'N/A'} color="text-emerald-400" />
                      <PriceField label="Size" value={currentRecommendation?.position_size || 'N/A'} />
                    </div>
                    <div className="p-3 bg-yellow-900/20 border border-yellow-700/40">
                      <p className="text-xs tracking-wider text-yellow-300 flex items-center gap-2">
                        <AlertTriangle className="w-3 h-3" />This will send an order to your connected broker.
                      </p>
                    </div>
                  </div>
                  <DialogFooter className="gap-3">
                    <Button variant="outline" onClick={() => setConfirmDialogOpen(false)}
                      className="rounded-none border-[hsl(30,6%,20%)] text-[hsl(30,8%,55%)] hover:text-[hsl(30,10%,90%)] tracking-wider">
                      Cancel
                    </Button>
                    <Button onClick={handleExecute}
                      className="rounded-none bg-[hsl(40,50%,55%)] text-[hsl(30,8%,6%)] hover:bg-[hsl(40,60%,60%)] tracking-[0.15em] uppercase text-xs font-medium">
                      Confirm & Execute
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Button variant="outline" onClick={handleReject}
                className="rounded-none border-[hsl(30,6%,20%)] text-[hsl(30,8%,55%)] hover:text-red-400 hover:border-red-700/50 tracking-[0.15em] uppercase text-xs h-11 px-6">
                <X className="w-4 h-4 mr-2" />Reject
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty state */}
      {!currentRecommendation && !analyzing && !executionResult && recentSignals.length === 0 && (
        <Card className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)]">
          <CardContent className="p-12 text-center">
            <Activity className="w-10 h-10 text-[hsl(30,8%,55%)] mx-auto mb-4" />
            <h3 className="text-sm tracking-[0.15em] uppercase text-[hsl(30,10%,90%)] font-medium mb-2">No Active Signals</h3>
            <p className="text-xs tracking-wider text-[hsl(30,8%,55%)] font-light mb-6">Configure your strategy and connect TradingView to get started.</p>
            <Button onClick={() => setActiveScreen('strategy')}
              className="rounded-none bg-[hsl(40,50%,55%)] text-[hsl(30,8%,6%)] hover:bg-[hsl(40,60%,60%)] tracking-[0.15em] uppercase text-xs font-medium px-6 h-10">
              Configure Strategy
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Recent Signals */}
      {recentSignals.length > 0 && (
        <div>
          <SectionTitle>Recent Signals</SectionTitle>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {recentSignals.map(sig => (
              <Card key={sig.id} className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)] hover:border-[hsl(40,50%,55%)]/30 transition-colors">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-base font-medium text-[hsl(40,50%,55%)]">{sig.ticker}</span>
                    <ActionBadge action={sig.action} />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ConfidenceCircle score={sig.confidence} size={30} />
                      <StatusBadge status={sig.status} />
                    </div>
                    <span className="text-[9px] text-[hsl(30,8%,55%)] tracking-wider flex items-center gap-1">
                      <Clock className="w-3 h-3" />{sig.timestamp.split(',')[1]?.trim() || sig.timestamp}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )

  // ═══════════════════════════════════════════════════════════════════════════
  // STRATEGY CONFIGURATION
  // ═══════════════════════════════════════════════════════════════════════════
  const renderStrategy = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-base tracking-[0.15em] uppercase font-medium text-[hsl(30,10%,90%)]">Strategy Configuration</h2>
        <Button onClick={() => { setStrategySaved(true); setTimeout(() => setStrategySaved(false), 3000) }}
          className="rounded-none bg-[hsl(40,50%,55%)] text-[hsl(30,8%,6%)] hover:bg-[hsl(40,60%,60%)] tracking-[0.15em] uppercase text-xs font-medium px-6 h-10">
          <Check className="w-4 h-4 mr-2" />Save Strategy
        </Button>
      </div>
      {strategySaved && <InlineMsg type="success" message="Strategy saved successfully." />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT: Indicators */}
        <div className="space-y-5">
          {/* Price Action */}
          <Card className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)]">
            <CardHeader className="pb-3"><CardTitle className="text-xs tracking-[0.2em] uppercase text-[hsl(40,50%,55%)] font-medium">Price Action Patterns</CardTitle></CardHeader>
            <CardContent className="space-y-2.5">
              {Object.entries(strategy.priceAction).map(([key, val]) => (
                <div key={key} className="flex items-center gap-3">
                  <Checkbox checked={val} onCheckedChange={c => setStrategy(p => ({ ...p, priceAction: { ...p.priceAction, [key]: !!c } }))}
                    className="rounded-none border-[hsl(30,6%,20%)] data-[state=checked]:bg-[hsl(40,50%,55%)] data-[state=checked]:border-[hsl(40,50%,55%)]" />
                  <Label className="text-sm font-light tracking-wider capitalize text-[hsl(30,10%,85%)]">{key.replace(/([A-Z])/g, ' $1').trim()}</Label>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Volume */}
          <Card className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)]">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs tracking-[0.2em] uppercase text-[hsl(40,50%,55%)] font-medium">Volume Analysis</CardTitle>
                <Switch checked={strategy.volume.enabled} onCheckedChange={c => setStrategy(p => ({ ...p, volume: { ...p.volume, enabled: c } }))} className="data-[state=checked]:bg-[hsl(40,50%,55%)]" />
              </div>
            </CardHeader>
            {strategy.volume.enabled && (
              <CardContent>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-xs tracking-wider text-[hsl(30,8%,55%)]">Threshold</Label>
                  <span className="font-mono text-sm text-[hsl(30,10%,90%)]">{strategy.volume.threshold}</span>
                </div>
                <Slider value={[strategy.volume.threshold]} onValueChange={v => setStrategy(p => ({ ...p, volume: { ...p.volume, threshold: v[0] } }))}
                  min={0} max={100} step={5} className="[&_[role=slider]]:rounded-none" />
              </CardContent>
            )}
          </Card>

          {/* RSI */}
          <Card className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)]">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs tracking-[0.2em] uppercase text-[hsl(40,50%,55%)] font-medium">RSI</CardTitle>
                <Switch checked={strategy.rsi.enabled} onCheckedChange={c => setStrategy(p => ({ ...p, rsi: { ...p.rsi, enabled: c } }))} className="data-[state=checked]:bg-[hsl(40,50%,55%)]" />
              </div>
            </CardHeader>
            {strategy.rsi.enabled && (
              <CardContent>
                <div className="grid grid-cols-3 gap-3">
                  {(['period', 'overbought', 'oversold'] as const).map(f => (
                    <div key={f}>
                      <Label className="text-[10px] tracking-wider uppercase text-[hsl(30,8%,55%)]">{f}</Label>
                      <Input type="number" value={strategy.rsi[f]} onChange={e => setStrategy(p => ({ ...p, rsi: { ...p.rsi, [f]: +e.target.value } }))}
                        className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,5%,25%)] text-[hsl(30,10%,90%)] font-mono h-9 mt-1" />
                    </div>
                  ))}
                </div>
              </CardContent>
            )}
          </Card>

          {/* MACD */}
          <Card className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)]">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs tracking-[0.2em] uppercase text-[hsl(40,50%,55%)] font-medium">MACD</CardTitle>
                <Switch checked={strategy.macd.enabled} onCheckedChange={c => setStrategy(p => ({ ...p, macd: { ...p.macd, enabled: c } }))} className="data-[state=checked]:bg-[hsl(40,50%,55%)]" />
              </div>
            </CardHeader>
            {strategy.macd.enabled && (
              <CardContent>
                <div className="grid grid-cols-3 gap-3">
                  {(['fast', 'slow', 'signal'] as const).map(f => (
                    <div key={f}>
                      <Label className="text-[10px] tracking-wider uppercase text-[hsl(30,8%,55%)]">{f}</Label>
                      <Input type="number" value={strategy.macd[f]} onChange={e => setStrategy(p => ({ ...p, macd: { ...p.macd, [f]: +e.target.value } }))}
                        className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,5%,25%)] text-[hsl(30,10%,90%)] font-mono h-9 mt-1" />
                    </div>
                  ))}
                </div>
              </CardContent>
            )}
          </Card>

          {/* Stochastic */}
          <Card className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)]">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs tracking-[0.2em] uppercase text-[hsl(40,50%,55%)] font-medium">Stochastic</CardTitle>
                <Switch checked={strategy.stochastic.enabled} onCheckedChange={c => setStrategy(p => ({ ...p, stochastic: { ...p.stochastic, enabled: c } }))} className="data-[state=checked]:bg-[hsl(40,50%,55%)]" />
              </div>
            </CardHeader>
            {strategy.stochastic.enabled && (
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-[10px] tracking-wider uppercase text-[hsl(30,8%,55%)]">K Period</Label>
                    <Input type="number" value={strategy.stochastic.kPeriod} onChange={e => setStrategy(p => ({ ...p, stochastic: { ...p.stochastic, kPeriod: +e.target.value } }))}
                      className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,5%,25%)] text-[hsl(30,10%,90%)] font-mono h-9 mt-1" />
                  </div>
                  <div>
                    <Label className="text-[10px] tracking-wider uppercase text-[hsl(30,8%,55%)]">D Period</Label>
                    <Input type="number" value={strategy.stochastic.dPeriod} onChange={e => setStrategy(p => ({ ...p, stochastic: { ...p.stochastic, dPeriod: +e.target.value } }))}
                      className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,5%,25%)] text-[hsl(30,10%,90%)] font-mono h-9 mt-1" />
                  </div>
                </div>
              </CardContent>
            )}
          </Card>

          {/* Moving Averages */}
          <Card className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)]">
            <CardHeader className="pb-3"><CardTitle className="text-xs tracking-[0.2em] uppercase text-[hsl(40,50%,55%)] font-medium">Moving Averages</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {Object.entries(strategy.movingAverages).map(([key, val]) => (
                <div key={key} className="flex items-center justify-between">
                  <Label className="text-sm font-light tracking-wider text-[hsl(30,10%,85%)] uppercase">{key}</Label>
                  <Switch checked={val} onCheckedChange={c => setStrategy(p => ({ ...p, movingAverages: { ...p.movingAverages, [key]: c } }))} className="data-[state=checked]:bg-[hsl(40,50%,55%)]" />
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Timeframes */}
          <Card className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)]">
            <CardHeader className="pb-3"><CardTitle className="text-xs tracking-[0.2em] uppercase text-[hsl(40,50%,55%)] font-medium">Timeframes</CardTitle></CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {allTimeframes.map(tf => (
                  <Button key={tf} variant="outline" size="sm"
                    onClick={() => setStrategy(p => ({ ...p, timeframes: p.timeframes.includes(tf) ? p.timeframes.filter(t => t !== tf) : [...p.timeframes, tf] }))}
                    className={`rounded-none tracking-wider text-xs h-8 ${strategy.timeframes.includes(tf)
                      ? 'bg-[hsl(40,50%,55%)] text-[hsl(30,8%,6%)] border-[hsl(40,50%,55%)] hover:bg-[hsl(40,60%,60%)]'
                      : 'border-[hsl(30,6%,20%)] text-[hsl(30,8%,55%)] hover:text-[hsl(30,10%,90%)]'}`}>
                    {tf}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT: Risk Management */}
        <div className="space-y-5">
          {/* Position Sizing */}
          <Card className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)]">
            <CardHeader className="pb-3"><CardTitle className="text-xs tracking-[0.2em] uppercase text-[hsl(40,50%,55%)] font-medium">Position Sizing</CardTitle></CardHeader>
            <CardContent>
              <RadioGroup value={strategy.positionSizing} onValueChange={v => setStrategy(p => ({ ...p, positionSizing: v }))}>
                <div className="flex items-center gap-3 py-2">
                  <RadioGroupItem value="fixed" id="fixed" className="border-[hsl(30,6%,20%)] text-[hsl(40,50%,55%)]" />
                  <Label htmlFor="fixed" className="text-sm font-light tracking-wider text-[hsl(30,10%,85%)]">Fixed Dollar Amount</Label>
                </div>
                <div className="flex items-center gap-3 py-2">
                  <RadioGroupItem value="percentage" id="percentage" className="border-[hsl(30,6%,20%)] text-[hsl(40,50%,55%)]" />
                  <Label htmlFor="percentage" className="text-sm font-light tracking-wider text-[hsl(30,10%,85%)]">Percentage of Portfolio</Label>
                </div>
              </RadioGroup>
            </CardContent>
          </Card>

          {/* Risk Parameters */}
          <Card className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)]">
            <CardHeader className="pb-3"><CardTitle className="text-xs tracking-[0.2em] uppercase text-[hsl(40,50%,55%)] font-medium">Risk Parameters</CardTitle></CardHeader>
            <CardContent className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-xs tracking-wider text-[hsl(30,8%,55%)]">Max Position Size</Label>
                  <span className="font-mono text-sm text-[hsl(30,10%,90%)]">{strategy.maxPositionSize}%</span>
                </div>
                <Slider value={[strategy.maxPositionSize]} onValueChange={v => setStrategy(p => ({ ...p, maxPositionSize: v[0] }))} min={1} max={100} step={1} className="[&_[role=slider]]:rounded-none" />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-xs tracking-wider text-[hsl(30,8%,55%)]">Default Stop Loss</Label>
                  <span className="font-mono text-sm text-red-400">{strategy.defaultSL}%</span>
                </div>
                <Slider value={[strategy.defaultSL]} onValueChange={v => setStrategy(p => ({ ...p, defaultSL: v[0] }))} min={0.5} max={10} step={0.5} className="[&_[role=slider]]:rounded-none" />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-xs tracking-wider text-[hsl(30,8%,55%)]">Default Take Profit</Label>
                  <span className="font-mono text-sm text-emerald-400">{strategy.defaultTP}%</span>
                </div>
                <Slider value={[strategy.defaultTP]} onValueChange={v => setStrategy(p => ({ ...p, defaultTP: v[0] }))} min={1} max={20} step={0.5} className="[&_[role=slider]]:rounded-none" />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-xs tracking-wider text-[hsl(30,8%,55%)]">Min Risk/Reward</Label>
                  <span className="font-mono text-sm text-[hsl(30,10%,90%)]">1:{strategy.riskRewardMin}</span>
                </div>
                <Slider value={[strategy.riskRewardMin]} onValueChange={v => setStrategy(p => ({ ...p, riskRewardMin: v[0] }))} min={1} max={5} step={0.5} className="[&_[role=slider]]:rounded-none" />
              </div>
              <div>
                <Label className="text-xs tracking-wider text-[hsl(30,8%,55%)]">Max Daily Loss ($)</Label>
                <Input type="number" value={strategy.maxDailyLoss} onChange={e => setStrategy(p => ({ ...p, maxDailyLoss: +e.target.value }))}
                  className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,5%,25%)] text-[hsl(30,10%,90%)] font-mono h-9 mt-2" />
              </div>
            </CardContent>
          </Card>

          {/* Watchlist */}
          <Card className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)]">
            <CardHeader className="pb-3"><CardTitle className="text-xs tracking-[0.2em] uppercase text-[hsl(40,50%,55%)] font-medium">Instrument Watchlist</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input placeholder="Add ticker..." value={newWatchlistItem} onChange={e => setNewWatchlistItem(e.target.value.toUpperCase())}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && newWatchlistItem.trim()) {
                      setStrategy(p => ({ ...p, watchlist: [...p.watchlist.filter(w => w !== newWatchlistItem.trim()), newWatchlistItem.trim()] }))
                      setNewWatchlistItem('')
                    }
                  }}
                  className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,5%,25%)] text-[hsl(30,10%,90%)] font-mono h-9 flex-1" />
                <Button variant="outline" size="icon" onClick={() => {
                  if (newWatchlistItem.trim()) {
                    setStrategy(p => ({ ...p, watchlist: [...p.watchlist.filter(w => w !== newWatchlistItem.trim()), newWatchlistItem.trim()] }))
                    setNewWatchlistItem('')
                  }
                }}
                  className="rounded-none border-[hsl(30,6%,20%)] text-[hsl(40,50%,55%)] hover:bg-[hsl(40,50%,55%)] hover:text-[hsl(30,8%,6%)] h-9 w-9">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {strategy.watchlist.map(ticker => (
                  <Badge key={ticker} className="rounded-none border border-[hsl(30,6%,20%)] bg-[hsl(30,5%,14%)] text-[hsl(30,10%,90%)] tracking-wider text-xs pl-3 pr-1 py-1">
                    <span className="font-mono">{ticker}</span>
                    <button onClick={() => setStrategy(p => ({ ...p, watchlist: p.watchlist.filter(w => w !== ticker) }))}
                      className="ml-2 p-0.5 hover:text-red-400 transition-colors"><X className="w-3 h-3" /></button>
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )

  // ═══════════════════════════════════════════════════════════════════════════
  // TRADE HISTORY
  // ═══════════════════════════════════════════════════════════════════════════
  const renderHistory = () => (
    <div className="space-y-6">
      <h2 className="text-base tracking-[0.15em] uppercase font-medium text-[hsl(30,10%,90%)]">Trade History</h2>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <MetricCard label="Total Trades" value={String(historySummary.total)} icon={<BarChart3 className="w-4 h-4" />} />
        <MetricCard label="Win Rate" value={historySummary.total > 0 ? '67.5%' : '0%'} icon={<Target className="w-4 h-4" />} />
        <MetricCard label="Total P&L" value={historySummary.total > 0 ? '+$2,340.00' : '$0.00'} icon={<DollarSign className="w-4 h-4" />} trend={historySummary.total > 0 ? 'up' : undefined} />
        <MetricCard label="Avg R:R" value={historySummary.total > 0 ? '2.4:1' : 'N/A'} icon={<TrendingUp className="w-4 h-4" />} />
      </div>

      {/* Filters */}
      <Card className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)]">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[hsl(30,8%,55%)]" />
              <Input placeholder="Search ticker..." value={historyFilter.ticker} onChange={e => setHistoryFilter(p => ({ ...p, ticker: e.target.value }))}
                className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,5%,25%)] text-[hsl(30,10%,90%)] font-mono pl-10 h-9" />
            </div>
            <Select value={historyFilter.status} onValueChange={v => setHistoryFilter(p => ({ ...p, status: v }))}>
              <SelectTrigger className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,5%,25%)] text-[hsl(30,10%,90%)] w-[180px] h-9">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,5%,12%)]">
                <SelectItem value="all" className="text-[hsl(30,10%,90%)] tracking-wider text-xs">All Statuses</SelectItem>
                <SelectItem value="filled" className="text-[hsl(30,10%,90%)] tracking-wider text-xs">Executed</SelectItem>
                <SelectItem value="rejected" className="text-[hsl(30,10%,90%)] tracking-wider text-xs">Rejected</SelectItem>
                <SelectItem value="pending" className="text-[hsl(30,10%,90%)] tracking-wider text-xs">Pending</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table or Empty */}
      {filteredHistory.length === 0 ? (
        <Card className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)]">
          <CardContent className="p-12 text-center">
            <History className="w-10 h-10 text-[hsl(30,8%,55%)] mx-auto mb-4" />
            <h3 className="text-sm tracking-[0.15em] uppercase text-[hsl(30,10%,90%)] font-medium mb-2">No Trades Yet</h3>
            <p className="text-xs tracking-wider text-[hsl(30,8%,55%)] font-light">Analyze signals on the Dashboard to get started.</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)] overflow-hidden">
          <ScrollArea className="w-full">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-[hsl(30,6%,20%)] hover:bg-transparent">
                  {['Date', 'Ticker', 'Dir', 'Entry', 'Fill', 'SL', 'TP', 'Conf', 'Status', ''].map(h => (
                    <TableHead key={h} className="text-[10px] tracking-[0.2em] uppercase text-[hsl(30,8%,55%)] font-light">{h}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredHistory.map(trade => (
                  <Collapsible key={trade.id} open={expandedTradeId === trade.id} onOpenChange={o => setExpandedTradeId(o ? trade.id : null)} asChild>
                    <>
                      <CollapsibleTrigger asChild>
                        <TableRow className="border-b border-[hsl(30,6%,20%)] cursor-pointer hover:bg-[hsl(30,5%,12%)] transition-colors">
                          <TableCell className="font-mono text-xs text-[hsl(30,10%,85%)]">{trade.timestamp}</TableCell>
                          <TableCell className="font-mono text-sm font-medium text-[hsl(40,50%,55%)]">{trade.ticker}</TableCell>
                          <TableCell><ActionBadge action={trade.direction} /></TableCell>
                          <TableCell className="font-mono text-xs text-[hsl(30,10%,85%)]">{trade.entry_price}</TableCell>
                          <TableCell className="font-mono text-xs text-[hsl(30,10%,85%)]">{trade.fill_price}</TableCell>
                          <TableCell className="font-mono text-xs text-red-400">{trade.stop_loss}</TableCell>
                          <TableCell className="font-mono text-xs text-emerald-400">{trade.take_profit}</TableCell>
                          <TableCell><ConfidenceCircle score={trade.confidence_score} size={26} /></TableCell>
                          <TableCell><StatusBadge status={trade.status} /></TableCell>
                          <TableCell>{expandedTradeId === trade.id ? <ChevronUp className="w-4 h-4 text-[hsl(30,8%,55%)]" /> : <ChevronDown className="w-4 h-4 text-[hsl(30,8%,55%)]" />}</TableCell>
                        </TableRow>
                      </CollapsibleTrigger>
                      <CollapsibleContent asChild>
                        <TableRow className="border-b border-[hsl(30,6%,20%)] bg-[hsl(30,5%,8%)]">
                          <TableCell colSpan={10} className="p-0">
                            <div className="p-5 space-y-4">
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                <PriceField label="Order ID" value={trade.order_id} />
                                <PriceField label="Commission" value={trade.commission} />
                                <PriceField label="Total Value" value={trade.total_value} />
                                <PriceField label="Position Size" value={trade.position_size} />
                              </div>
                              {trade.broker_message && (
                                <div><span className="text-[10px] tracking-[0.2em] uppercase text-[hsl(30,8%,55%)]">Broker Message</span>
                                  <p className="text-xs font-light text-[hsl(30,10%,85%)] mt-1">{trade.broker_message}</p></div>
                              )}
                              {trade.ta_summary && (
                                <div><span className="text-[10px] tracking-[0.2em] uppercase text-[hsl(30,8%,55%)]">TA Summary</span>
                                  <p className="text-xs font-light text-[hsl(30,10%,85%)] mt-1 whitespace-pre-wrap">{trade.ta_summary}</p></div>
                              )}
                              {trade.reasoning && (
                                <div><span className="text-[10px] tracking-[0.2em] uppercase text-[hsl(30,8%,55%)]">Agent Reasoning</span>
                                  <p className="text-xs font-light text-[hsl(30,10%,85%)] mt-1 whitespace-pre-wrap">{trade.reasoning}</p></div>
                              )}
                              {trade.indicator_details && (
                                <div><span className="text-[10px] tracking-[0.2em] uppercase text-[hsl(30,8%,55%)]">Indicator Details</span>
                                  <p className="text-xs font-light text-[hsl(30,10%,85%)] mt-1 whitespace-pre-wrap font-mono">{trade.indicator_details}</p></div>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      </CollapsibleContent>
                    </>
                  </Collapsible>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        </Card>
      )}
    </div>
  )

  // ═══════════════════════════════════════════════════════════════════════════
  // SETTINGS
  // ═══════════════════════════════════════════════════════════════════════════
  const renderSettings = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-base tracking-[0.15em] uppercase font-medium text-[hsl(30,10%,90%)]">Settings</h2>
        <Button onClick={() => { setSettingsSaved(true); setTimeout(() => setSettingsSaved(false), 3000) }}
          className="rounded-none bg-[hsl(40,50%,55%)] text-[hsl(30,8%,6%)] hover:bg-[hsl(40,60%,60%)] tracking-[0.15em] uppercase text-xs font-medium px-6 h-10">
          <Check className="w-4 h-4 mr-2" />Save Settings
        </Button>
      </div>
      {settingsSaved && <InlineMsg type="success" message="Settings saved successfully." />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* TradingView */}
        <Card className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)]">
          <CardHeader className="pb-3">
            <CardTitle className="text-xs tracking-[0.2em] uppercase text-[hsl(40,50%,55%)] font-medium flex items-center gap-2">
              <Globe className="w-4 h-4" />TradingView Configuration
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-[10px] tracking-wider uppercase text-[hsl(30,8%,55%)]">Webhook URL</Label>
              <Input value={settings.tvWebhookUrl} readOnly className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,5%,18%)] text-[hsl(30,8%,55%)] font-mono text-xs h-9 mt-1" />
            </div>
            <div>
              <Label className="text-[10px] tracking-wider uppercase text-[hsl(30,8%,55%)]">Auth Token</Label>
              <Input type="password" value={settings.tvAuthToken} onChange={e => setSettings(p => ({ ...p, tvAuthToken: e.target.value }))}
                placeholder="Enter TradingView auth token..."
                className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,5%,25%)] text-[hsl(30,10%,90%)] font-mono text-xs h-9 mt-1" />
            </div>
          </CardContent>
        </Card>

        {/* Broker API */}
        <Card className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)]">
          <CardHeader className="pb-3">
            <CardTitle className="text-xs tracking-[0.2em] uppercase text-[hsl(40,50%,55%)] font-medium flex items-center gap-2">
              <Lock className="w-4 h-4" />Broker API Setup
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-[10px] tracking-wider uppercase text-[hsl(30,8%,55%)]">API Key</Label>
              <div className="relative mt-1">
                <Input type={showBrokerKey ? 'text' : 'password'} value={settings.brokerApiKey}
                  onChange={e => setSettings(p => ({ ...p, brokerApiKey: e.target.value }))}
                  placeholder="Enter API key..."
                  className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,5%,25%)] text-[hsl(30,10%,90%)] font-mono text-xs h-9 pr-10" />
                <button onClick={() => setShowBrokerKey(p => !p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[hsl(30,8%,55%)] hover:text-[hsl(30,10%,90%)]">
                  {showBrokerKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <Label className="text-[10px] tracking-wider uppercase text-[hsl(30,8%,55%)]">API Secret</Label>
              <div className="relative mt-1">
                <Input type={showBrokerSecret ? 'text' : 'password'} value={settings.brokerSecret}
                  onChange={e => setSettings(p => ({ ...p, brokerSecret: e.target.value }))}
                  placeholder="Enter API secret..."
                  className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,5%,25%)] text-[hsl(30,10%,90%)] font-mono text-xs h-9 pr-10" />
                <button onClick={() => setShowBrokerSecret(p => !p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[hsl(30,8%,55%)] hover:text-[hsl(30,10%,90%)]">
                  {showBrokerSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <Label className="text-[10px] tracking-wider uppercase text-[hsl(30,8%,55%)]">Endpoint URL</Label>
              <Input value={settings.brokerEndpoint} onChange={e => setSettings(p => ({ ...p, brokerEndpoint: e.target.value }))}
                placeholder="https://api.broker.com/v1"
                className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,5%,25%)] text-[hsl(30,10%,90%)] font-mono text-xs h-9 mt-1" />
            </div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)]">
          <CardHeader className="pb-3">
            <CardTitle className="text-xs tracking-[0.2em] uppercase text-[hsl(40,50%,55%)] font-medium">Notification Preferences</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {[
              { key: 'notifyOnSignal' as const, label: 'Email on new signal' },
              { key: 'notifyOnExecution' as const, label: 'Email on trade execution' },
              { key: 'pushNotifications' as const, label: 'Push notifications' }
            ].map(({ key, label }) => (
              <div key={key}>
                <div className="flex items-center justify-between py-3">
                  <Label className="text-sm font-light tracking-wider text-[hsl(30,10%,85%)]">{label}</Label>
                  <Switch checked={settings[key]} onCheckedChange={c => setSettings(p => ({ ...p, [key]: c }))} className="data-[state=checked]:bg-[hsl(40,50%,55%)]" />
                </div>
                <Separator className="bg-[hsl(30,6%,20%)]" />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* General */}
        <Card className="rounded-none border-[hsl(30,6%,20%)] bg-[hsl(30,6%,9%)]">
          <CardHeader className="pb-3">
            <CardTitle className="text-xs tracking-[0.2em] uppercase text-[hsl(40,50%,55%)] font-medium">General Preferences</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="flex items-center justify-between py-3">
              <div>
                <Label className="text-sm font-light tracking-wider text-[hsl(30,10%,85%)]">Theme</Label>
                <p className="text-[10px] tracking-wider text-[hsl(30,8%,55%)] mt-0.5">Luxury Dark</p>
              </div>
              <Badge className="rounded-none border border-[hsl(30,6%,20%)] bg-[hsl(30,5%,14%)] text-[hsl(30,8%,55%)] tracking-wider text-[10px]">Locked</Badge>
            </div>
            <Separator className="bg-[hsl(30,6%,20%)]" />
            <div className="flex items-center justify-between py-3">
              <div>
                <Label className="text-sm font-light tracking-wider text-[hsl(30,10%,85%)]">Auto-analyze on webhook</Label>
                <p className="text-[10px] tracking-wider text-[hsl(30,8%,55%)] mt-0.5">Automatically analyze incoming signals</p>
              </div>
              <Switch checked={settings.autoAnalyze} onCheckedChange={c => setSettings(p => ({ ...p, autoAnalyze: c }))} className="data-[state=checked]:bg-[hsl(40,50%,55%)]" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )

  // ═══════════════════════════════════════════════════════════════════════════
  // MAIN LAYOUT
  // ═══════════════════════════════════════════════════════════════════════════
  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'hsl(30,8%,6%)', color: 'hsl(30,10%,90%)' }}>
      {/* Sidebar */}
      <aside className={`flex-shrink-0 border-r border-[hsl(30,6%,16%)] flex flex-col transition-all duration-300 ${sidebarCollapsed ? 'w-16' : 'w-56'}`}
        style={{ background: 'hsl(30,7%,7%)' }}>
        <div className="flex items-center justify-between p-4 border-b border-[hsl(30,6%,16%)]">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-[hsl(40,50%,55%)]" />
              <span className="text-sm font-medium tracking-[0.2em] uppercase text-[hsl(30,10%,90%)] font-serif">StockPilot</span>
            </div>
          )}
          {sidebarCollapsed && <Zap className="w-5 h-5 text-[hsl(40,50%,55%)] mx-auto" />}
          <button onClick={() => setSidebarCollapsed(p => !p)} className={`p-1 text-[hsl(30,8%,55%)] hover:text-[hsl(30,10%,90%)] transition-colors ${sidebarCollapsed ? 'hidden' : ''}`}>
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>
        <nav className="flex-1 py-4 space-y-1">
          <NavItem label="Dashboard" icon={<LayoutDashboard className="w-4 h-4" />} active={activeScreen === 'dashboard'} onClick={() => setActiveScreen('dashboard')} collapsed={sidebarCollapsed} />
          <NavItem label="Strategy Config" icon={<Target className="w-4 h-4" />} active={activeScreen === 'strategy'} onClick={() => setActiveScreen('strategy')} collapsed={sidebarCollapsed} />
          <NavItem label="Trade History" icon={<History className="w-4 h-4" />} active={activeScreen === 'history'} onClick={() => setActiveScreen('history')} collapsed={sidebarCollapsed} />
          <NavItem label="Settings" icon={<Settings className="w-4 h-4" />} active={activeScreen === 'settings'} onClick={() => setActiveScreen('settings')} collapsed={sidebarCollapsed} />
        </nav>
        {!sidebarCollapsed && (
          <div className="p-4 border-t border-[hsl(30,6%,16%)]">
            <p className="text-[10px] tracking-[0.2em] uppercase text-[hsl(30,8%,40%)]">StockPilot v1.0</p>
          </div>
        )}
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="flex-shrink-0 border-b border-[hsl(30,6%,20%)] px-6 py-3" style={{ background: 'hsl(30,6%,9%)' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              {sidebarCollapsed && (
                <button onClick={() => setSidebarCollapsed(false)} className="text-[hsl(30,8%,55%)] hover:text-[hsl(30,10%,90%)]">
                  <PanelLeft className="w-4 h-4" />
                </button>
              )}
              <h1 className="text-sm font-medium tracking-[0.2em] uppercase text-[hsl(30,10%,90%)] font-serif hidden sm:block">
                {activeScreen === 'dashboard' ? 'Dashboard' : activeScreen === 'strategy' ? 'Strategy' : activeScreen === 'history' ? 'History' : 'Settings'}
              </h1>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  {tvConnected ? <Wifi className="w-3.5 h-3.5 text-emerald-400" /> : <WifiOff className="w-3.5 h-3.5 text-red-400" />}
                  <span className="text-[10px] tracking-wider text-[hsl(30,8%,55%)]">TradingView</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {brokerConnected ? <Wifi className="w-3.5 h-3.5 text-emerald-400" /> : <WifiOff className="w-3.5 h-3.5 text-red-400" />}
                  <span className="text-[10px] tracking-wider text-[hsl(30,8%,55%)]">Broker</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-right hidden md:block">
                <p className="text-[10px] tracking-[0.2em] uppercase text-[hsl(30,8%,55%)]">Portfolio</p>
                <p className="font-mono text-sm font-medium text-[hsl(30,10%,90%)]">$125,430.00</p>
              </div>
              <Separator orientation="vertical" className="h-8 bg-[hsl(30,6%,20%)] hidden md:block" />
              <div className="text-right hidden md:block">
                <p className="text-[10px] tracking-[0.2em] uppercase text-[hsl(30,8%,55%)]">Daily P&L</p>
                <p className="font-mono text-sm font-medium text-emerald-400">+$2,340.00</p>
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-6" style={{ background: 'hsl(30,8%,6%)' }}>
          <div className="max-w-[1400px] mx-auto">
            {activeScreen === 'dashboard' && renderDashboard()}
            {activeScreen === 'strategy' && renderStrategy()}
            {activeScreen === 'history' && renderHistory()}
            {activeScreen === 'settings' && renderSettings()}
          </div>
        </main>
      </div>
    </div>
  )
}
