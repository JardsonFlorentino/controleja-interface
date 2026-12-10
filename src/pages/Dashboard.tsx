import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BanknoteArrowDown,
  BanknoteArrowUp,
  CalendarClock,
  ChartNoAxesCombined,
  Clock3,
  CreditCard as CreditCardIcon,
  Landmark,
  Plus,
  ReceiptText,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Link } from "react-router";
import { toast } from "react-toastify";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import CreditCardBadge from "../components/CreditCardBadge";
import CardBrandLogo from "../components/CardBrandLogo";
import MonthYearSelect from "../components/MonthYearSelect";
import { usePrivacy } from "../context/usePrivacy";
import { getBankAccounts } from "../services/bankAccountService";
import { getCreditCards } from "../services/creditCardService";
import {
  getHistoricalTransactions,
  getTransactions,
  getTransactionsSummary,
} from "../services/transactionService";
import type { BankAccount, BankAccountType } from "../types/bankAccount";
import type { CreditCard } from "../types/creditCard";
import type { MonthlyItem, Transaction, TransactionSummary } from "../types/transactions";
import { TransactionType } from "../types/transactions";
import { formatCurrencyWithPrivacy, formatDate } from "../utils/formatter";

interface HistoricalChartItem {
  name: string;
  income: number;
  expenses: number;
}

interface CategoryChartItem extends Record<string, string | number> {
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  amount: number;
}

interface DashboardData {
  summary: TransactionSummary | null;
  history: HistoricalChartItem[];
  bankAccounts: BankAccount[];
  creditCards: CreditCard[];
  pendingTransactions: Transaction[];
}

interface DashboardPanelProps {
  title: string;
  icon: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

interface MetricCardProps {
  title: string;
  value: string;
  icon: ReactNode;
  accentClass: string;
  loading: boolean;
  detail?: ReactNode;
}

const emptyData: DashboardData = {
  summary: null,
  history: [],
  bankAccounts: [],
  creditCards: [],
  pendingTransactions: [],
};

const accountTypeLabels: Record<BankAccountType, string> = {
  checking: "Conta Corrente",
  savings: "Poupança",
  wallet: "Carteira",
  investment: "Investimentos",
};

const tooltipStyle = {
  backgroundColor: "#0e141d",
  border: "1px solid #1f2937",
  borderRadius: "12px",
  color: "#f9fafb",
  padding: "10px 12px",
};

const DashboardPanel = ({
  title,
  icon,
  action,
  children,
  className = "",
}: DashboardPanelProps) => (
  <section
    className={`rounded-2xl border border-gray-800 bg-gray-900/80 p-5 shadow-lg shadow-black/10 ${className}`}
  >
    <div className="mb-4 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className="rounded-xl bg-gray-800 p-2 text-primary-400">{icon}</span>
        <h2 className="truncate text-lg font-semibold text-gray-100">{title}</h2>
      </div>
      {action}
    </div>
    {children}
  </section>
);

const Skeleton = ({ className = "" }: { className?: string }) => (
  <div
    aria-hidden="true"
    className={`animate-pulse rounded-lg bg-gray-800 ${className}`}
  />
);

const MetricCard = ({
  title,
  value,
  icon,
  accentClass,
  loading,
  detail,
}: MetricCardProps) => (
  <article className="rounded-2xl border border-gray-800 bg-gray-900/80 p-5 shadow-lg shadow-black/10">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-medium text-gray-400">{title}</p>
        {loading ? (
          <Skeleton className="mt-3 h-8 w-36" />
        ) : (
          <p className={`mt-2 text-2xl font-bold tracking-tight ${accentClass}`}>{value}</p>
        )}
      </div>
      <span className={`rounded-xl bg-gray-800 p-2.5 ${accentClass}`}>{icon}</span>
    </div>
    {detail && (
      <div className="mt-4 border-t border-gray-800 pt-3">
        {loading ? <Skeleton className="h-5 w-40" /> : detail}
      </div>
    )}
  </article>
);

const toHistoricalChartData = (history: MonthlyItem[]): HistoricalChartItem[] =>
  history.map((item) => ({
    name: item.name,
    income: Number(item.income ?? item.incomes ?? 0),
    expenses: Number(item.expenses ?? 0),
  }));

const parseLocalDate = (value: string | Date | null | undefined): Date | null => {
  if (!value) return null;

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return new Date(value.getFullYear(), value.getMonth(), value.getDate());
  }

  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (dateOnly) {
    return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
};

const isInSelectedMonth = (
  value: string | Date | null | undefined,
  month: number,
  year: number,
): boolean => {
  const date = parseLocalDate(value);
  return date !== null && date.getMonth() + 1 === month && date.getFullYear() === year;
};

const getDueDateStatus = (
  value: string | Date | null | undefined,
): "overdue" | "today" | "upcoming" => {
  const dueDate = parseLocalDate(value);
  if (!dueDate) return "upcoming";

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (dueDate.getTime() < today.getTime()) return "overdue";
  if (dueDate.getTime() === today.getTime()) return "today";
  return "upcoming";
};

const Dashboard = () => {
  const { hideValues } = usePrivacy();
  const initialDate = new Date();
  const [year, setYear] = useState(initialDate.getFullYear());
  const [month, setMonth] = useState(initialDate.getMonth() + 1);
  const [dashboardData, setDashboardData] = useState<DashboardData>(emptyData);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadedPeriod, setLoadedPeriod] = useState<string | null>(null);
  const requestId = useRef(0);

  const periodLabel = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, 1));
  const currentPeriodLabel =
    periodLabel.charAt(0).toUpperCase() + periodLabel.slice(1);
  const summary = dashboardData.summary;
  const money = (value: number): string =>
    formatCurrencyWithPrivacy(value, hideValues);

  const loadDashboard = useCallback(async (): Promise<void> => {
    const activeRequestId = ++requestId.current;
    setLoading(true);
    setLoadError(false);

    try {
      const [
        nextSummary,
        historicalResponse,
        bankAccounts,
        creditCards,
        pendingTransactions,
      ] = await Promise.all([
        getTransactionsSummary(month, year),
        getHistoricalTransactions(month, year, 6),
        getBankAccounts(),
        getCreditCards(),
        getTransactions({ month, year, status: "pending" }),
      ]);

      if (activeRequestId !== requestId.current) return;

      setDashboardData({
        summary: nextSummary,
        history: toHistoricalChartData(historicalResponse.history),
        bankAccounts,
        creditCards,
        pendingTransactions,
      });
      setLoadedPeriod(currentPeriodLabel);
    } catch (error) {
      console.error(error);
      if (activeRequestId === requestId.current) {
        setLoadError(true);
        toast.error("Não foi possível carregar todos os dados do Dashboard.");
      }
    } finally {
      if (activeRequestId === requestId.current) {
        setLoading(false);
      }
    }
  }, [currentPeriodLabel, month, year]);

  useEffect(() => {
    void loadDashboard();
    return () => {
      requestId.current += 1;
    };
  }, [loadDashboard]);

  const upcomingTransactions = useMemo(
    () =>
      dashboardData.pendingTransactions
        .filter(
          (transaction) =>
            transaction.status === "pending" &&
            transaction.type === TransactionType.EXPENSE &&
            !transaction.isTransfer &&
            isInSelectedMonth(transaction.dueDate ?? transaction.date, month, year),
        )
        .sort((left, right) => {
          const leftDate = parseLocalDate(left.dueDate ?? left.date)?.getTime() ?? Infinity;
          const rightDate = parseLocalDate(right.dueDate ?? right.date)?.getTime() ?? Infinity;
          return leftDate - rightDate;
        })
        .slice(0, 5),
    [dashboardData.pendingTransactions, month, year],
  );

  const categoryExpenses = summary?.expensesByCategory ?? [];
  const categoryChartData: CategoryChartItem[] = categoryExpenses.map((category) => ({
    categoryId: category.categoryId,
    categoryName: category.categoryName,
    categoryColor: category.categoryColor,
    amount: category.amount,
  }));
  const totalCategoryExpenses = categoryExpenses.reduce(
    (total, category) => total + category.amount,
    0,
  );
  const totalBankBalance = summary?.totalBankBalance ?? summary?.balance ?? 0;
  const projectedBalance =
    summary?.projectedBalance ?? (summary?.balance ?? 0) - (summary?.pendingExpenses ?? 0);
  const monthResult = summary?.monthResult ?? 0;
  const showValue = (value: number): string => (summary ? money(value) : "—");

  const accountAction = (
    <Link
      to="/contas"
      className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary-400 hover:text-primary-300"
    >
      Gerenciar <ArrowRight size={15} />
    </Link>
  );

  const cardAction = (
    <Link
      to="/cartoes"
      className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary-400 hover:text-primary-300"
    >
      Ver cartões <ArrowRight size={15} />
    </Link>
  );

  return (
    <div className="container-app space-y-6 py-6">
      <header className="space-y-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <span className="rounded-xl border border-primary-500/20 bg-primary-500/10 p-2.5 text-primary-400">
                <ChartNoAxesCombined className="h-6 w-6" />
              </span>
              <h1 className="text-3xl font-bold tracking-tight text-white">
                Dashboard Financeiro
              </h1>
            </div>
            <p className="mt-2 text-sm text-gray-400">
              Visão executiva das suas finanças em {currentPeriodLabel}.
            </p>
          </div>
          <MonthYearSelect
            month={month}
            year={year}
            onMonthChange={setMonth}
            onYearChange={setYear}
          />
        </div>

        <nav aria-label="Ações rápidas" className="grid gap-3 sm:grid-cols-3">
          <Link
            to="/transacoes/nova"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary-500 px-4 py-3 text-sm font-semibold text-gray-950 transition-colors hover:bg-primary-400"
          >
            <Plus size={18} />
            Nova Transação
          </Link>
          <Link
            to="/contas-a-pagar"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-gray-700 bg-gray-900/80 px-4 py-3 text-sm font-semibold text-gray-200 transition-colors hover:border-amber-500/50 hover:bg-gray-800"
          >
            <ReceiptText size={18} className="text-amber-400" />
            Contas a Pagar
          </Link>
          <Link
            to="/contas"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-gray-700 bg-gray-900/80 px-4 py-3 text-sm font-semibold text-gray-200 transition-colors hover:border-primary-500/50 hover:bg-gray-800"
          >
            <Landmark size={18} className="text-primary-400" />
            Minhas Contas
          </Link>
        </nav>
      </header>

      {loadError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200 sm:flex-row sm:items-center sm:justify-between"
        >
          <p>
            Não foi possível atualizar o Dashboard.
            {loadedPeriod && loadedPeriod !== currentPeriodLabel
              ? ` Os dados de ${loadedPeriod} continuam visíveis.`
              : ""}
          </p>
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="font-semibold text-red-100 underline underline-offset-4 hover:text-white"
          >
            Tentar novamente
          </button>
        </div>
      )}

      <section aria-label="Indicadores financeiros" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Saldo Total em Contas"
          value={showValue(totalBankBalance)}
          icon={<Wallet size={21} />}
          accentClass="text-primary-300"
          loading={loading}
          detail={
            <div
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                monthResult >= 0
                  ? "bg-emerald-500/10 text-emerald-300"
                  : "bg-red-500/10 text-red-300"
              }`}
            >
              {monthResult >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
              Resultado do mês: {showValue(monthResult)}
            </div>
          }
        />
        <MetricCard
          title="Receitas do Mês"
          value={showValue(summary?.totalIncomes ?? 0)}
          icon={<BanknoteArrowUp size={21} />}
          accentClass="text-emerald-400"
          loading={loading}
          detail={<p className="text-xs text-gray-500">Entradas registradas no período</p>}
        />
        <MetricCard
          title="Despesas Pagas"
          value={showValue(summary?.totalExpenses ?? 0)}
          icon={<BanknoteArrowDown size={21} />}
          accentClass="text-red-400"
          loading={loading}
          detail={<p className="text-xs text-gray-500">Saídas contabilizadas no período</p>}
        />
        <MetricCard
          title="A Pagar"
          value={showValue(summary?.pendingExpenses ?? 0)}
          icon={<Clock3 size={21} />}
          accentClass="text-amber-400"
          loading={loading}
          detail={
            <p
              className={`text-sm font-medium ${
                projectedBalance < 0 ? "text-red-300" : "text-emerald-300"
              }`}
            >
              Saldo Previsto: {showValue(projectedBalance)}
            </p>
          }
        />
      </section>

      <section
        aria-label="Contas bancárias e cartões de crédito"
        className="grid gap-5 lg:grid-cols-2"
      >
        <DashboardPanel
          title="Minhas Contas"
          icon={<Landmark size={19} />}
          action={accountAction}
        >
          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }, (_, index) => (
                <div key={index} className="flex items-center justify-between gap-4">
                  <Skeleton className="h-10 w-40" />
                  <Skeleton className="h-5 w-24" />
                </div>
              ))}
            </div>
          ) : dashboardData.bankAccounts.length > 0 ? (
            <div className="divide-y divide-gray-800">
              {dashboardData.bankAccounts.map((account) => (
                <div
                  key={account.id}
                  className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="h-8 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: account.color }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-gray-100">{account.name}</p>
                      <span className="mt-1 inline-flex rounded-full bg-gray-800 px-2 py-0.5 text-xs text-gray-400">
                        {accountTypeLabels[account.type]}
                      </span>
                    </div>
                  </div>
                  <p className="shrink-0 text-right font-semibold text-gray-100">
                    {money(account.currentBalance)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <Link
              to="/contas"
              className="block rounded-xl border border-dashed border-gray-700 p-5 text-center text-sm text-gray-400 transition-colors hover:border-primary-500/50 hover:text-primary-300"
            >
              Cadastre uma conta bancária para acompanhar seus saldos.
            </Link>
          )}
        </DashboardPanel>

        <DashboardPanel
          title="Cartões de Crédito"
          icon={<CreditCardIcon size={19} />}
          action={cardAction}
        >
          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 2 }, (_, index) => (
                <div key={index} className="space-y-3">
                  <Skeleton className="h-5 w-44" />
                  <Skeleton className="h-2 w-full" />
                  <Skeleton className="h-4 w-56" />
                </div>
              ))}
            </div>
          ) : dashboardData.creditCards.length > 0 ? (
            <div className="space-y-5">
              {dashboardData.creditCards.map((card) => {
                const usedLimit = Math.max(card.usedLimit ?? 0, 0);
                const availableLimit =
                  card.availableLimit ?? Math.max(card.limit - usedLimit, 0);
                const usage =
                  card.limit > 0
                    ? Math.min(Math.max((usedLimit / card.limit) * 100, 0), 100)
                    : 0;

                return (
                  <div key={card.id} className="space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <CardBrandLogo brand={card.brand ?? "visa"} size="sm" />
                        <p className="truncate font-medium text-gray-100">
                          {card.name}{" "}
                          <span className="text-gray-500">•••• {card.lastDigits}</span>
                        </p>
                      </div>
                      <span className="shrink-0 text-xs text-gray-400">
                        {usage.toFixed(0)}% usado
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-gray-800">
                      <div
                        className="h-full rounded-full transition-[width]"
                        style={{
                          width: `${usage}%`,
                          backgroundColor: card.color,
                        }}
                        role="progressbar"
                        aria-label={`Limite usado do cartão ${card.name}`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(usage)}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <p className="text-gray-300">
                        Disponível: <span className="font-semibold text-gray-100">{money(availableLimit)}</span>
                      </p>
                      <p className="text-gray-500">
                        Fech. {card.closingDay} • Venc. {card.dueDay}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <Link
              to="/cartoes"
              className="block rounded-xl border border-dashed border-gray-700 p-5 text-center text-sm text-gray-400 transition-colors hover:border-primary-500/50 hover:text-primary-300"
            >
              Cadastre um cartão para acompanhar seu limite disponível.
            </Link>
          )}
        </DashboardPanel>
      </section>

      <section aria-label="Análises financeiras" className="grid gap-5 xl:grid-cols-2">
        <DashboardPanel
          title="Histórico dos Últimos 6 Meses"
          icon={<ChartNoAxesCombined size={19} />}
          className="min-h-[390px]"
        >
          {loading ? (
            <Skeleton className="h-[300px] w-full" />
          ) : dashboardData.history.length > 0 ? (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={dashboardData.history}
                  margin={{ top: 8, right: 8, left: 8, bottom: 0 }}
                >
                  <CartesianGrid
                    stroke="#1f2937"
                    strokeDasharray="4 4"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#9ca3af", fontSize: 12 }}
                  />
                  <YAxis
                    width={88}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#9ca3af", fontSize: 11 }}
                    tickFormatter={(value) => money(Number(value))}
                  />
                  <Tooltip
                    formatter={(value) => money(Number(value ?? 0))}
                    contentStyle={tooltipStyle}
                    labelStyle={{ color: "#d1d5db", marginBottom: 4 }}
                    itemStyle={{ color: "#f9fafb" }}
                    cursor={{ fill: "#1f2937", opacity: 0.35 }}
                  />
                  <Legend
                    wrapperStyle={{ color: "#d1d5db", fontSize: 12, paddingTop: 12 }}
                  />
                  <Bar
                    dataKey="income"
                    name="Receitas"
                    fill="#10B981"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="expenses"
                    name="Despesas"
                    fill="#EF4444"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-[300px] flex-col items-center justify-center gap-3 text-center text-gray-500">
              <CalendarClock size={38} />
              <p>Sem histórico disponível para este período.</p>
            </div>
          )}
        </DashboardPanel>

        <DashboardPanel
          title="Despesas por Categoria"
          icon={<TrendingDown size={19} />}
          className="min-h-[390px]"
        >
          {loading ? (
            <div className="grid h-[300px] gap-5 sm:grid-cols-2">
              <Skeleton className="mx-auto h-56 w-56 rounded-full" />
              <div className="space-y-4 py-6">
                {Array.from({ length: 4 }, (_, index) => (
                  <Skeleton key={index} className="h-5 w-full" />
                ))}
              </div>
            </div>
          ) : categoryExpenses.length > 0 ? (
            <div className="grid items-center gap-4 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
              <div className="h-[280px] min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryChartData}
                      dataKey="amount"
                      nameKey="categoryName"
                      innerRadius={60}
                      outerRadius={85}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {categoryChartData.map((category) => (
                        <Cell key={category.categoryId} fill={category.categoryColor} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => money(Number(value ?? 0))}
                      contentStyle={tooltipStyle}
                      itemStyle={{ color: "#f9fafb" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="max-h-[280px] space-y-3 overflow-y-auto pr-1">
                {categoryExpenses.map((category) => {
                  const percentage =
                    totalCategoryExpenses > 0
                      ? (category.amount / totalCategoryExpenses) * 100
                      : 0;

                  return (
                    <li
                      key={category.categoryId}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: category.categoryColor }}
                          aria-hidden="true"
                        />
                        <span className="truncate text-gray-300">{category.categoryName}</span>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-medium text-gray-100">{money(category.amount)}</p>
                        <p className="text-xs text-gray-500">{percentage.toFixed(1)}%</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <div className="flex h-[300px] flex-col items-center justify-center gap-3 text-center text-gray-500">
              <TrendingUp size={38} />
              <p>Sem despesas por categoria neste período.</p>
            </div>
          )}
        </DashboardPanel>
      </section>

      <DashboardPanel
        title="Próximos Vencimentos do Mês"
        icon={<CalendarClock size={19} />}
        action={
          <Link
            to="/contas-a-pagar"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary-400 hover:text-primary-300"
          >
            Ver todas em Contas a Pagar <ArrowRight size={15} />
          </Link>
        }
      >
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="flex items-center justify-between gap-4">
                <Skeleton className="h-10 w-56" />
                <Skeleton className="h-5 w-24" />
              </div>
            ))}
          </div>
        ) : upcomingTransactions.length > 0 ? (
          <div className="divide-y divide-gray-800">
            {upcomingTransactions.map((transaction) => {
              const date = transaction.dueDate ?? transaction.date;
              const parsedDate = parseLocalDate(date);
              const dateStatus = getDueDateStatus(date);
              const dueDateClass =
                dateStatus === "overdue"
                  ? "text-red-300"
                  : dateStatus === "today"
                    ? "text-amber-300"
                    : "text-gray-400";
              const category = transaction.category;

              return (
                <div
                  key={transaction.id}
                  className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1.5">
                    <p className="truncate font-medium text-gray-100">
                      {transaction.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      {transaction.paymentMethod === "credit_card" && transaction.creditCard ? (
                        <CreditCardBadge
                          card={transaction.creditCard}
                          className="max-w-[220px]"
                        />
                      ) : (
                        <span className="inline-flex max-w-[220px] items-center gap-2 rounded-full bg-gray-800 px-2.5 py-1 text-xs text-gray-300">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: category?.color ?? "#6b7280" }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{category?.name ?? "Sem categoria"}</span>
                        </span>
                      )}
                      <span className={`text-xs font-medium ${dueDateClass}`}>
                        {dateStatus === "overdue"
                          ? "Vencida · "
                          : dateStatus === "today"
                            ? "Vence hoje · "
                            : "Vencimento · "}
                        {parsedDate ? formatDate(parsedDate) : "—"}
                      </span>
                    </div>
                  </div>
                  <p className="shrink-0 text-right font-semibold text-amber-300">
                    {money(transaction.amount)}
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-gray-700 p-6 text-center text-sm text-gray-400">
            Nenhum vencimento pendente neste mês.
          </p>
        )}
      </DashboardPanel>
    </div>
  );
};

export default Dashboard;
