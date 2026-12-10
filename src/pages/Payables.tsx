import {
  CalendarClock,
  ChevronDown,
  CreditCard,
  Pencil,
  Plus,
  ReceiptText,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { toast } from "react-toastify";
import Button from "../components/Button";
import Card from "../components/Card";
import CreditCardBadge from "../components/CreditCardBadge";
import Input from "../components/Input";
import MonthYearSelect from "../components/MonthYearSelect";
import Select from "../components/Select";
import { usePrivacy } from "../context/usePrivacy";
import { getBankAccounts } from "../services/bankAccountService";
import { getCategories } from "../services/categoryService";
import { payCardInvoice } from "../services/creditCardService";
import {
  createTransaction,
  deleteTransaction,
  getTransactions,
  payTransaction,
} from "../services/transactionService";
import type { BankAccount } from "../types/bankAccount";
import type { Category } from "../types/category";
import type { PaymentMethod, Transaction } from "../types/transactions";
import { TransactionType } from "../types/transactions";
import { formatCurrencyWithPrivacy, formatDate } from "../utils/formatter";

type PaymentAction =
  | { kind: "invoice"; id: string; key: string; month: number; year: number }
  | { kind: "transaction"; id: string };

interface CardInvoiceGroup {
  card: NonNullable<Transaction["creditCard"]>;
  transactions: Transaction[];
  month: number;
  year: number;
}

interface StandalonePayableGroup {
  key: string;
  transactions: Transaction[];
}

type PayablePaymentMethod = Exclude<PaymentMethod, "credit_card">;
type RecurrenceMode = "once" | "fixed" | "custom";
type PayablesView = "all" | "monthly";
const recurrenceModes: RecurrenceMode[] = ["once", "fixed", "custom"];

interface NewPayableForm {
  description: string;
  amount: string;
  categoryId: string;
  paymentMethod: PayablePaymentMethod;
  dueDate: string;
  bankAccountId: string;
  recurrenceMode: RecurrenceMode;
  customRepeatMonths: string;
}

const initialNewPayableForm: NewPayableForm = {
  description: "",
  amount: "",
  categoryId: "",
  paymentMethod: "boleto",
  dueDate: "",
  bankAccountId: "",
  recurrenceMode: "once",
  customRepeatMonths: "2",
};

const payablePaymentMethods: { value: PayablePaymentMethod; label: string }[] = [
  { value: "boleto", label: "Boleto" },
  { value: "pix", label: "Pix" },
  { value: "debit", label: "Débito" },
  { value: "cash", label: "Dinheiro" },
];

const paymentMethodLabels: Record<PaymentMethod, string> = {
  cash: "Dinheiro",
  pix: "Pix",
  debit: "Débito",
  credit_card: "Cartão de Crédito",
  boleto: "Boleto",
};

const getDatePeriod = (
  date: string | Date | null | undefined,
): { month: number; year: number } | null => {
  if (!date) return null;

  if (typeof date === "string") {
    const isoDate = /^(\d{4})-(\d{2})/.exec(date);
    if (isoDate) {
      return { year: Number(isoDate[1]), month: Number(isoDate[2]) };
    }
  }

  const parsedDate = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return null;

  return { year: parsedDate.getFullYear(), month: parsedDate.getMonth() + 1 };
};

const isInSelectedMonth = (
  date: string | Date | null | undefined,
  month: number,
  year: number,
): boolean => {
  const period = getDatePeriod(date);
  return period?.month === month && period.year === year;
};

const getPaymentActionId = (action: PaymentAction): string =>
  action.kind === "invoice" ? action.key : action.id;

const normalizeDescription = (description: string): string =>
  description
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("pt-BR");

const getDueTimestamp = (transaction: Transaction): number => {
  const date = transaction.dueDate ?? transaction.date;
  const timestamp = date instanceof Date ? date.getTime() : new Date(date).getTime();
  return Number.isNaN(timestamp) ? Number.MAX_SAFE_INTEGER : timestamp;
};

const Payables = () => {
  const { hideValues } = usePrivacy();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [view, setView] = useState<PayablesView>("all");
  const [pendingTransactions, setPendingTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [payingId, setPayingId] = useState<string | null>(null);
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());
  const [expandedPayableGroups, setExpandedPayableGroups] = useState<Set<string>>(
    new Set(),
  );
  const [transactionToDelete, setTransactionToDelete] =
    useState<Transaction | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [paymentAction, setPaymentAction] = useState<PaymentAction | null>(null);
  const [selectedBankAccountId, setSelectedBankAccountId] = useState("");
  const [expenseCategories, setExpenseCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState(false);
  const [newPayableOpen, setNewPayableOpen] = useState(false);
  const [newPayableSaving, setNewPayableSaving] = useState(false);
  const [newPayableForm, setNewPayableForm] = useState<NewPayableForm>(
    initialNewPayableForm,
  );

  useEffect(() => {
    getBankAccounts()
      .then(setBankAccounts)
      .catch((accountError: unknown) => {
        console.error(accountError);
        toast.error("Não foi possível carregar as contas bancárias.");
      });
  }, []);

  const loadExpenseCategories = useCallback(async (): Promise<void> => {
    try {
      setCategoriesLoading(true);
      setCategoriesError(false);
      const categories = await getCategories();
      setExpenseCategories(
        categories.filter((category) => category.type === TransactionType.EXPENSE),
      );
    } catch (categoriesError) {
      console.error(categoriesError);
      setCategoriesError(true);
      toast.error("Não foi possível carregar as categorias de despesa.");
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadExpenseCategories();
  }, [loadExpenseCategories]);

  const loadPayables = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);
      setError("");
      const transactions = await getTransactions({ status: "pending" });
      setPendingTransactions(
        transactions.filter(
          (transaction) =>
            transaction.type === TransactionType.EXPENSE &&
            transaction.status === "pending" &&
            (view === "all" ||
              isInSelectedMonth(transaction.dueDate ?? transaction.date, month, year)),
        ),
      );
    } catch (loadError) {
      console.error(loadError);
      setError("Não foi possível carregar as contas a pagar.");
    } finally {
      setLoading(false);
    }
  }, [month, view, year]);

  useEffect(() => {
    void loadPayables();
  }, [loadPayables]);

  const cardGroups = useMemo(() => {
    const groups = new Map<string, CardInvoiceGroup>();

    pendingTransactions.forEach((transaction) => {
      if (transaction.paymentMethod !== "credit_card" || !transaction.creditCard) return;

      const period = getDatePeriod(transaction.dueDate ?? transaction.date) ?? {
        month,
        year,
      };
      const groupKey = `${transaction.creditCard.id}-${period.year}-${period.month}`;
      const group = groups.get(groupKey);
      if (group) {
        group.transactions.push(transaction);
      } else {
        groups.set(groupKey, {
          card: transaction.creditCard,
          transactions: [transaction],
          ...period,
        });
      }
    });

    return Array.from(groups.entries());
  }, [month, pendingTransactions, year]);

  const cardTransactionIds = new Set(
    cardGroups.flatMap(([, group]) => group.transactions.map((transaction) => transaction.id)),
  );
  const standaloneTransactions = pendingTransactions.filter(
    (transaction) => !cardTransactionIds.has(transaction.id),
  );
  const standaloneGroups = useMemo(() => {
    const groups = new Map<string, Transaction[]>();

    standaloneTransactions.forEach((transaction) => {
      const key = `${transaction.categoryId}:${normalizeDescription(
        transaction.description,
      )}`;
      const group = groups.get(key);
      if (group) group.push(transaction);
      else groups.set(key, [transaction]);
    });

    return Array.from(groups, ([key, transactions]): StandalonePayableGroup => ({
      key,
      transactions: transactions.sort(
        (first, second) => getDueTimestamp(first) - getDueTimestamp(second),
      ),
    })).sort(
      (first, second) =>
        getDueTimestamp(first.transactions[0]) -
        getDueTimestamp(second.transactions[0]),
    );
  }, [standaloneTransactions]);

  const totalCardInvoices = cardGroups.reduce(
    (total, [, group]) =>
      total + group.transactions.reduce((sum, transaction) => sum + transaction.amount, 0),
    0,
  );
  const totalStandalone = standaloneTransactions.reduce(
    (total, transaction) => total + transaction.amount,
    0,
  );
  const totalPending = totalCardInvoices + totalStandalone;

  const toggleCard = (cardId: string): void => {
    setExpandedCards((current) => {
      const next = new Set(current);
      if (next.has(cardId)) next.delete(cardId);
      else next.add(cardId);
      return next;
    });
  };

  const togglePayableGroup = (groupKey: string): void => {
    setExpandedPayableGroups((current) => {
      const next = new Set(current);
      if (next.has(groupKey)) next.delete(groupKey);
      else next.add(groupKey);
      return next;
    });
  };

  const handleDeleteTransaction = async (): Promise<void> => {
    if (!transactionToDelete) return;

    const transaction = transactionToDelete;
    try {
      setDeletingId(transaction.id);
      await deleteTransaction(transaction.id);
      setPendingTransactions((current) =>
        current.filter((item) => item.id !== transaction.id),
      );
      setTransactionToDelete(null);
      toast.success("Lançamento removido com sucesso.");
    } catch (deleteError) {
      console.error(deleteError);
      toast.error("Não foi possível remover este lançamento.");
    } finally {
      setDeletingId(null);
    }
  };

  const completePayment = async (
    action: PaymentAction,
    bankAccountId?: string,
  ): Promise<void> => {
    const actionId = getPaymentActionId(action);
    try {
      setPayingId(actionId);
      if (action.kind === "invoice") {
        await payCardInvoice(action.id, action.month, action.year, bankAccountId);
        toast.success("Fatura paga com sucesso.");
        await loadPayables();
      } else {
        await payTransaction(action.id, bankAccountId);
        toast.success("Conta marcada como paga.");
        setPendingTransactions((current) =>
          current.filter((transaction) => transaction.id !== action.id),
        );
      }
    } catch (payError) {
      console.error(payError);
      toast.error(
        action.kind === "invoice"
          ? "Não foi possível pagar a fatura."
          : "Não foi possível pagar esta conta.",
      );
    } finally {
      setPayingId(null);
      setPaymentAction(null);
    }
  };

  const startPayment = (action: PaymentAction): void => {
    if (bankAccounts.length > 0) {
      setSelectedBankAccountId("");
      setPaymentAction(action);
    } else {
      void completePayment(action);
    }
  };

  const confirmPayment = (): void => {
    if (!paymentAction) return;
    void completePayment(paymentAction, selectedBankAccountId || undefined);
  };

  const closeNewPayable = (): void => {
    if (newPayableSaving) return;
    setNewPayableOpen(false);
    setNewPayableForm(initialNewPayableForm);
  };

  const handleNewPayableSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();
    const repeatMonths =
      newPayableForm.recurrenceMode === "fixed"
        ? 12
        : newPayableForm.recurrenceMode === "custom"
          ? Number(newPayableForm.customRepeatMonths)
          : 1;
    const amount = Number(newPayableForm.amount);

    if (!Number.isFinite(amount) || amount <= 0 || !newPayableForm.categoryId) {
      toast.error("Informe um valor válido e selecione uma categoria.");
      return;
    }

    const dueDate = `${newPayableForm.dueDate}T12:00:00.000Z`;
    const dueDateValue = new Date(dueDate);
    if (Number.isNaN(dueDateValue.getTime())) {
      toast.error("Informe uma data de vencimento válida.");
      return;
    }

    const dueMonth = dueDateValue.getUTCMonth() + 1;
    const dueYear = dueDateValue.getUTCFullYear();

    try {
      setNewPayableSaving(true);
      await createTransaction({
        description: newPayableForm.description.trim(),
        amount,
        categoryId: newPayableForm.categoryId,
        type: TransactionType.EXPENSE,
        paymentMethod: newPayableForm.paymentMethod,
        status: "pending",
        date: dueDate,
        dueDate,
        ...(newPayableForm.bankAccountId
          ? { bankAccountId: newPayableForm.bankAccountId }
          : {}),
        repeatMonths,
      });

      toast.success("Conta cadastrada. Exibindo o período do vencimento.");
      setMonth(dueMonth);
      setYear(dueYear);
      setNewPayableOpen(false);
      setNewPayableForm(initialNewPayableForm);
      if (month === dueMonth && year === dueYear) {
        await loadPayables();
      }
    } catch (createError) {
      console.error(createError);
      toast.error("Não foi possível cadastrar a conta a pagar.");
    } finally {
      setNewPayableSaving(false);
    }
  };

  return (
    <div className="container-app py-6">
      <div className="mb-6 flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold">Contas a Pagar</h1>
          <p className="mt-1 text-sm text-gray-400">
            Visualize todas as contas pendentes ou filtre pelo mês de vencimento.
          </p>
        </div>
        <div className="flex w-full flex-col gap-3 md:w-auto md:flex-row md:items-center">
          <Button
            type="button"
            className="w-full whitespace-nowrap md:w-auto"
            onClick={() => setNewPayableOpen(true)}
          >
            <Plus className="mr-2 h-4 w-4" />
            Nova Conta a Pagar
          </Button>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
            <div
              role="group"
              aria-label="Filtrar contas a pagar"
              className="flex rounded-xl border border-gray-700 bg-gray-900 p-1"
            >
              {(
                [
                  { value: "all", label: "Todas" },
                  { value: "monthly", label: "Mês a mês" },
                ] as const
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={view === option.value}
                  onClick={() => setView(option.value)}
                  className={`flex-1 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-colors sm:flex-none ${
                    view === option.value
                      ? "bg-primary-500/15 text-primary-300"
                      : "text-gray-400 hover:text-gray-100"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            {view === "monthly" && (
              <MonthYearSelect
                month={month}
                year={year}
                onMonthChange={setMonth}
                onYearChange={setYear}
              />
            )}
          </div>
        </div>
      </div>

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Card title="Total a Pagar" icon={<CalendarClock className="text-amber-400" />}>
          <p className="text-2xl font-semibold text-amber-300">
            {formatCurrencyWithPrivacy(totalPending, hideValues)}
          </p>
        </Card>
        <Card title="Faturas de Cartão" icon={<CreditCard className="text-primary-500" />}>
          <p className="text-2xl font-semibold text-primary-400">
            {formatCurrencyWithPrivacy(totalCardInvoices, hideValues)}
          </p>
          <p className="mt-1 text-xs text-gray-400">{cardGroups.length} cartão(ões)</p>
        </Card>
        <Card title="Contas Avulsas" icon={<ReceiptText className="text-orange-400" />}>
          <p className="text-2xl font-semibold text-orange-300">
            {formatCurrencyWithPrivacy(totalStandalone, hideValues)}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            {standaloneTransactions.length} conta(s)
          </p>
        </Card>
      </div>

      {loading ? (
        <div className="py-12 text-center text-gray-400">Carregando contas...</div>
      ) : error ? (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-center">
          <p className="mb-3 text-red-300">{error}</p>
          <Button type="button" variant="outline" onClick={() => void loadPayables()}>
            Tentar novamente
          </Button>
        </div>
      ) : pendingTransactions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-700 p-10 text-center text-gray-400">
          {view === "all"
            ? "Nenhuma conta pendente cadastrada."
            : "Nenhuma conta pendente com vencimento neste período."}
        </div>
      ) : (
        <div className="space-y-6">
          {cardGroups.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-semibold">Faturas de Cartão</h2>
              <div className="space-y-3">
                {cardGroups.map(([groupKey, group]) => {
                  const expanded = expandedCards.has(groupKey);
                  const invoiceTotal = group.transactions.reduce(
                    (total, transaction) => total + transaction.amount,
                    0,
                  );

                  return (
                    <Card key={groupKey} className="space-y-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <button
                          type="button"
                          className="flex min-w-0 items-center gap-3 text-left"
                          aria-expanded={expanded}
                          onClick={() => toggleCard(groupKey)}
                        >
                          <CreditCardBadge card={group.card} />
                          <span className="font-semibold">
                            {formatCurrencyWithPrivacy(invoiceTotal, hideValues)}
                          </span>
                          {view === "all" && (
                            <span className="rounded-full bg-gray-800 px-2.5 py-1 text-xs text-gray-300">
                              {String(group.month).padStart(2, "0")}/{group.year}
                            </span>
                          )}
                          <ChevronDown
                            className={`h-4 w-4 text-gray-400 transition-transform ${
                              expanded ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                        <Button
                          type="button"
                          variant="success"
                          isLoading={payingId === groupKey}
                          onClick={() =>
                            startPayment({
                              kind: "invoice",
                              id: group.card.id,
                              key: groupKey,
                              month: group.month,
                              year: group.year,
                            })
                          }
                        >
                          Pagar Fatura
                        </Button>
                      </div>

                      {expanded && (
                        <div className="divide-y divide-gray-700 border-t border-gray-700">
                          {group.transactions.map((transaction) => (
                            <div
                              key={transaction.id}
                              className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div>
                                <p className="font-medium">{transaction.description}</p>
                                <p className="text-xs text-gray-400">
                                  Compra em {formatDate(transaction.date)}
                                  {transaction.currentInstallment && transaction.installments
                                    ? ` • Parcela ${transaction.currentInstallment}/${transaction.installments}`
                                    : ""}
                                </p>
                              </div>
                              <div className="flex items-center justify-between gap-3 sm:justify-end">
                                <span className="font-semibold text-red-300">
                                    {formatCurrencyWithPrivacy(transaction.amount, hideValues)}
                                </span>
                                <Link
                                    to={`/transacoes/editar/${transaction.id}`}
                                    aria-label={`Editar ${transaction.description}`}
                                    title="Editar lançamento"
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-700 text-gray-300 transition-colors hover:border-primary-500/50 hover:bg-primary-500/10 hover:text-primary-300"
                                >
                                    <Pencil className="h-4 w-4" />
                                </Link>
                                <button
                                    type="button"
                                    aria-label={`Excluir ${transaction.description}`}
                                    title="Excluir lançamento"
                                    onClick={() => setTransactionToDelete(transaction)}
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-700 text-red-400 transition-colors hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-300"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            </section>
          )}

          {standaloneTransactions.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-semibold">Contas Avulsas</h2>
              <div className="space-y-3">
                {standaloneGroups.map((group) => {
                  const firstTransaction = group.transactions[0];
                  const groupTotal = group.transactions.reduce(
                    (total, transaction) => total + transaction.amount,
                    0,
                  );
                  const expanded =
                    group.transactions.length === 1 ||
                    expandedPayableGroups.has(group.key);
                  const groupHeader = (
                    <div className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: firstTransaction.category.color }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold">
                          {firstTransaction.description}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          {firstTransaction.category.name} ·{" "}
                          {group.transactions.length}{" "}
                          {group.transactions.length === 1 ? "vencimento" : "vencimentos"}
                        </p>
                      </div>
                      <span className="ml-auto whitespace-nowrap font-semibold text-amber-300">
                        {formatCurrencyWithPrivacy(groupTotal, hideValues)}
                      </span>
                    </div>
                  );

                  return (
                    <Card key={group.key} className="space-y-3">
                      {group.transactions.length > 1 ? (
                        <button
                          type="button"
                          className="flex w-full items-center gap-3 text-left"
                          aria-expanded={expanded}
                          onClick={() => togglePayableGroup(group.key)}
                        >
                          {groupHeader}
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${
                              expanded ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                      ) : (
                        groupHeader
                      )}

                      {expanded && (
                        <div className="divide-y divide-gray-700 border-t border-gray-700">
                          {group.transactions.map((transaction) => (
                            <div
                              key={transaction.id}
                              className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div>
                                <p className="text-sm text-gray-300">
                                  Vencimento:{" "}
                                  {formatDate(transaction.dueDate ?? transaction.date)}
                                </p>
                                <p className="mt-1 text-xs text-gray-500">
                                  {paymentMethodLabels[transaction.paymentMethod] ??
                                    "Não informado"}
                                </p>
                              </div>
                              <div className="flex items-center justify-between gap-2 sm:justify-end">
                                <span className="mr-2 font-semibold text-amber-300">
                                  {formatCurrencyWithPrivacy(
                                    transaction.amount,
                                    hideValues,
                                  )}
                                </span>
                                <Link
                                  to={`/transacoes/editar/${transaction.id}`}
                                  aria-label={`Editar ${transaction.description}`}
                                  title="Editar lançamento"
                                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-700 text-gray-300 transition-colors hover:border-primary-500/50 hover:bg-primary-500/10 hover:text-primary-300"
                                >
                                  <Pencil className="h-4 w-4" />
                                </Link>
                                <Button
                                  type="button"
                                  variant="success"
                                  className="px-3 py-2 text-xs"
                                  isLoading={payingId === transaction.id}
                                  onClick={() =>
                                    startPayment({
                                      kind: "transaction",
                                      id: transaction.id,
                                    })
                                  }
                                >
                                  Pagar
                                </Button>
                                <button
                                  type="button"
                                  aria-label={`Excluir ${transaction.description}`}
                                  title="Excluir lançamento"
                                  onClick={() => setTransactionToDelete(transaction)}
                                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-700 text-red-400 transition-colors hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-300"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {paymentAction && bankAccounts.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !payingId) {
              setPaymentAction(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-account-title"
            className="w-full max-w-md rounded-2xl border border-gray-700 bg-gray-900 p-6 shadow-2xl"
          >
            <h2 id="payment-account-title" className="text-xl font-semibold">
              De qual conta saiu o pagamento?
            </h2>
            <p className="mt-1 text-sm text-gray-400">
              Você pode registrar a conta de origem ou confirmar sem vinculá-la.
            </p>
            <Select
              label="Conta bancária"
              value={selectedBankAccountId}
              onChange={(event) => setSelectedBankAccountId(event.target.value)}
              options={[
                { value: "", label: "Pagar sem vincular conta" },
                ...bankAccounts.map((account) => ({
                  value: account.id,
                  label: `${account.name} — ${formatCurrencyWithPrivacy(
                    account.currentBalance,
                    hideValues,
                  )}`,
                })),
              ]}
            />
            <div className="mt-4 flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={Boolean(payingId)}
                onClick={() => setPaymentAction(null)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="success"
                isLoading={payingId === getPaymentActionId(paymentAction)}
                onClick={confirmPayment}
              >
                Confirmar pagamento
              </Button>
            </div>
          </section>
        </div>
      )}

      {transactionToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deletingId) {
              setTransactionToDelete(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-payable-title"
            className="w-full max-w-md rounded-2xl border border-gray-700 bg-gray-900 p-6 shadow-2xl"
          >
            <h2 id="delete-payable-title" className="text-xl font-semibold">
              Excluir lançamento?
            </h2>
            <p className="mt-2 text-sm text-gray-400">
              Somente este vencimento será removido. Os demais lançamentos do grupo
              permanecerão.
            </p>
            <div className="mt-4 rounded-xl border border-gray-700 bg-gray-950/60 p-4">
              <p className="font-medium">{transactionToDelete.description}</p>
              <p className="mt-1 text-sm text-gray-400">
                Vencimento:{" "}
                {formatDate(transactionToDelete.dueDate ?? transactionToDelete.date)}
                {" · "}
                {formatCurrencyWithPrivacy(transactionToDelete.amount, hideValues)}
              </p>
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={Boolean(deletingId)}
                onClick={() => setTransactionToDelete(null)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="danger"
                isLoading={deletingId === transactionToDelete.id}
                onClick={() => void handleDeleteTransaction()}
              >
                Excluir
              </Button>
            </div>
          </section>
        </div>
      )}

      {newPayableOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeNewPayable();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-payable-title"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-gray-700 bg-gray-900 p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 id="new-payable-title" className="text-xl font-semibold">
                  Nova Conta a Pagar
                </h2>
                <p className="mt-1 text-sm text-gray-400">
                  Cadastre uma conta futura ou recorrente.
                </p>
              </div>
              <button
                type="button"
                aria-label="Fechar cadastro"
                disabled={newPayableSaving}
                onClick={closeNewPayable}
                className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-800 hover:text-white disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleNewPayableSubmit}>
              <Input
                label="Descrição"
                name="description"
                value={newPayableForm.description}
                onChange={(event) =>
                  setNewPayableForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                placeholder="Ex: Energia Elétrica, Internet, Água, Aluguel..."
                maxLength={120}
                required
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Valor (R$)"
                  name="amount"
                  type={hideValues ? "password" : "number"}
                  inputMode="decimal"
                  min="0.01"
                  step="0.01"
                  value={newPayableForm.amount}
                  onChange={(event) =>
                    setNewPayableForm((current) => ({
                      ...current,
                      amount: event.target.value,
                    }))
                  }
                  placeholder="0,00"
                  required
                />
                <Input
                  label="Data de Vencimento"
                  name="dueDate"
                  type="date"
                  value={newPayableForm.dueDate}
                  onChange={(event) =>
                    setNewPayableForm((current) => ({
                      ...current,
                      dueDate: event.target.value,
                    }))
                  }
                  required
                />
              </div>

              <Select
                label="Categoria"
                value={newPayableForm.categoryId}
                onChange={(event) =>
                  setNewPayableForm((current) => ({
                    ...current,
                    categoryId: event.target.value,
                  }))
                }
                required
                disabled={categoriesLoading || categoriesError || expenseCategories.length === 0}
                options={[
                  { value: "", label: categoriesLoading ? "Carregando..." : "Selecione uma categoria" },
                  ...expenseCategories.map((category) => ({
                    value: category.id,
                    label: category.name,
                  })),
                ]}
              />
              {categoriesError ? (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm text-red-300">
                  <span>Não foi possível carregar as categorias.</span>
                  <Button
                    type="button"
                    variant="outline"
                    className="px-3 py-1.5 text-xs"
                    onClick={() => void loadExpenseCategories()}
                  >
                    Tentar novamente
                  </Button>
                </div>
              ) : expenseCategories.length === 0 && !categoriesLoading ? (
                <p className="mb-4 text-sm text-amber-300">
                  Cadastre uma categoria de despesa antes de criar a conta.
                </p>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Forma de Pagamento"
                  value={newPayableForm.paymentMethod}
                  onChange={(event) => {
                    const paymentMethod = payablePaymentMethods.find(
                      (method) => method.value === event.target.value,
                    )?.value;
                    if (paymentMethod) {
                      setNewPayableForm((current) => ({ ...current, paymentMethod }));
                    }
                  }}
                  options={payablePaymentMethods}
                />
                <Select
                  label="Conta Bancária prevista (opcional)"
                  value={newPayableForm.bankAccountId}
                  onChange={(event) =>
                    setNewPayableForm((current) => ({
                      ...current,
                      bankAccountId: event.target.value,
                    }))
                  }
                  options={[
                    { value: "", label: "Sem conta prevista" },
                    ...bankAccounts.map((account) => ({
                      value: account.id,
                      label: account.name,
                    })),
                  ]}
                />
              </div>

              <Select
                label="Recorrência"
                value={newPayableForm.recurrenceMode}
                onChange={(event) => {
                  const recurrenceMode = recurrenceModes.find(
                    (mode) => mode === event.target.value,
                  );
                  if (recurrenceMode) {
                    setNewPayableForm((current) => ({ ...current, recurrenceMode }));
                  }
                }}
                options={[
                  { value: "once", label: "Conta única (1x)" },
                  { value: "fixed", label: "Conta Fixa Mensal (12 meses)" },
                  { value: "custom", label: "Personalizado (2 a 24 meses)" },
                ]}
              />
              {newPayableForm.recurrenceMode === "custom" && (
                <Select
                  label="Quantidade de meses"
                  value={newPayableForm.customRepeatMonths}
                  onChange={(event) =>
                    setNewPayableForm((current) => ({
                      ...current,
                      customRepeatMonths: event.target.value,
                    }))
                  }
                  options={Array.from({ length: 23 }, (_, index) => {
                    const months = index + 2;
                    return { value: String(months), label: `${months} meses` };
                  })}
                />
              )}

              <div className="mt-5 flex flex-col-reverse justify-end gap-3 sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  disabled={newPayableSaving}
                  onClick={closeNewPayable}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  isLoading={newPayableSaving}
                  disabled={categoriesLoading || categoriesError || expenseCategories.length === 0}
                >
                  Salvar Conta
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
};

export default Payables;
