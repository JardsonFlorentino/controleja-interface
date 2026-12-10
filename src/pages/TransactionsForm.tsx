import { AlertCircle, Calendar, CreditCard as CreditCardIcon, DollarSign, Save, Tag } from "lucide-react";
import { type ChangeEvent, type FormEvent, useEffect, useId, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "react-toastify";
import Button from "../components/Button";
import Card from "../components/Card";
import CreditCardBadge from "../components/CreditCardBadge";
import Input from "../components/Input";
import Select from "../components/Select";
import TransactionTypeSelector from "../components/TransactionTypeSelector";
import { getCategories } from "../services/categoryService";
import { getCreditCards } from "../services/creditCardService";
import { getBankAccounts } from "../services/bankAccountService";
import {
  createTransaction,
  getTransactions,
  updateTransaction,
} from "../services/transactionService";
import type { Category } from "../types/category";
import type { BankAccount } from "../types/bankAccount";
import { CARD_BRAND_LABELS } from "../types/creditCard";
import type { CreditCard } from "../types/creditCard";
import {
  type CreateTransactionDTO,
  type PaymentMethod,
  TransactionType,
  type TransactionStatus,
  type Transaction,
  type UpdateTransactionDTO,
} from "../types/transactions";
import { usePrivacy } from "../context/usePrivacy";
import { formatCurrencyWithPrivacy } from "../utils/formatter";

interface FormData {
  description: string;
  amount: string;
  date: string;
  categoryId: string;
  type: TransactionType;
  paymentMethod: PaymentMethod;
  status: TransactionStatus;
  creditCardId: string;
  bankAccountId: string;
  installments: number;
}

const initialFormData: FormData = {
  description: "",
  amount: "",
  date: "",
  categoryId: "",
  type: TransactionType.EXPENSE,
  paymentMethod: "cash",
  status: "paid",
  creditCardId: "",
  bankAccountId: "",
  installments: 1,
};

const incomePaymentMethods: { value: PaymentMethod; label: string }[] = [
  { value: "pix", label: "Pix" },
  { value: "cash", label: "Dinheiro" },
  { value: "debit", label: "Débito" },
];

const expensePaymentMethods: { value: PaymentMethod; label: string }[] = [
  ...incomePaymentMethods,
  { value: "credit_card", label: "Cartão de Crédito" },
];

const legacyBoletoOption = { value: "boleto", label: "Boleto" } as const;

const isPaymentMethod = (value: string): value is PaymentMethod =>
  incomePaymentMethods.some((method) => method.value === value) ||
  expensePaymentMethods.some((method) => method.value === value) ||
  value === "boleto";

const toDateInputValue = (value: string | Date | null | undefined): string => {
  if (!value) return "";
  if (typeof value === "string") return value.slice(0, 10);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
};

const TransactionsForm = () => {
  const { hideValues } = usePrivacy();
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const [categories, setCategories] = useState<Category[]>([]);
  const [creditCards, setCreditCards] = useState<CreditCard[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [creditCardsLoaded, setCreditCardsLoaded] = useState(false);
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [editLoading, setEditLoading] = useState(isEditing);
  const formId = useId();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchCategories = async (): Promise<void> => {
      try {
        setCategories(await getCategories());
      } catch (fetchError) {
        console.error(fetchError);
        toast.error("Não foi possível carregar as categorias.");
      }
    };
    void fetchCategories();
  }, []);

  useEffect(() => {
    getBankAccounts()
      .then(setBankAccounts)
      .catch((fetchError: unknown) => {
        console.error(fetchError);
        toast.error("Não foi possível carregar as contas bancárias.");
      });
  }, []);

  useEffect(() => {
    if (!id) return;
    let active = true;

    const loadTransaction = async (): Promise<void> => {
      try {
        setEditLoading(true);
        const transaction: Transaction | undefined = (await getTransactions()).find(
          (item) => item.id === id,
        );
        if (!transaction) {
          toast.error("Transação não encontrada.");
          navigate("/transacoes");
          return;
        }

        if (active) {
          setFormData({
            description: transaction.description,
            amount: String(transaction.amount),
            date: toDateInputValue(transaction.date),
            categoryId: transaction.categoryId,
            type: transaction.type,
            paymentMethod: transaction.paymentMethod,
            status: transaction.status,
            creditCardId: transaction.creditCardId ?? transaction.creditCard?.id ?? "",
            bankAccountId: transaction.bankAccountId ?? "",
            installments: transaction.installments ?? 1,
          });
        }

        if (transaction.paymentMethod === "credit_card") {
          try {
            const cards = await getCreditCards();
            if (active) {
              setCreditCards(cards);
              setCreditCardsLoaded(true);
            }
          } catch (fetchError) {
            console.error(fetchError);
            toast.error("Não foi possível carregar os cartões.");
          }
        }
      } catch (fetchError) {
        console.error(fetchError);
        toast.error("Não foi possível carregar a transação.");
        navigate("/transacoes");
      } finally {
        if (active) setEditLoading(false);
      }
    };

    void loadTransaction();
    return () => {
      active = false;
    };
  }, [id, navigate]);

  const filteredCategories = categories.filter((category) => category.type === formData.type);

  const validadeForm = (): boolean => {
    if (!formData.description || !formData.amount || !formData.date || !formData.categoryId) {
      setError("Por favor, preencha todos os campos obrigatórios.");
      return false;
    }

    if (Number(formData.amount) <= 0) {
      setError("O valor da transação deve ser maior que zero.");
      return false;
    }

    if (formData.type === TransactionType.EXPENSE && formData.paymentMethod === "credit_card") {
      if (!formData.creditCardId) {
        setError("Selecione um cartão de crédito.");
        return false;
      }
    }

    if (
      formData.paymentMethod !== "credit_card" &&
      formData.bankAccountId &&
      !bankAccounts.some((account) => account.id === formData.bankAccountId)
    ) {
      setError("A conta bancária selecionada não está disponível.");
      return false;
    }

    return true;
  };

  const handleTransactionType = (itemType: TransactionType): void => {
    const availableMethods =
      itemType === TransactionType.INCOME ? incomePaymentMethods : expensePaymentMethods;
    setFormData((prev) => ({
      ...prev,
      type: itemType,
      paymentMethod: availableMethods.some((method) => method.value === prev.paymentMethod)
        ? prev.paymentMethod
        : "cash",
      status: itemType === TransactionType.INCOME ? "paid" : prev.status,
      creditCardId:
        itemType === TransactionType.EXPENSE && prev.paymentMethod === "credit_card"
          ? prev.creditCardId
          : "",
      bankAccountId:
        itemType === TransactionType.EXPENSE && prev.paymentMethod === "credit_card"
          ? ""
          : prev.bankAccountId,
    }));
  };

  const handlePaymentMethodChange = (event: ChangeEvent<HTMLSelectElement>): void => {
    const { value } = event.target;
    if (!isPaymentMethod(value) || (value === "boleto" && !isEditing)) return;

    setFormData((prev) => ({
      ...prev,
      paymentMethod: value,
      status:
        value === "credit_card"
          ? "pending"
          : prev.paymentMethod === "credit_card"
            ? "paid"
            : prev.status,
      creditCardId: value === "credit_card" ? prev.creditCardId : "",
      bankAccountId: value === "credit_card" ? "" : prev.bankAccountId,
    }));

    if (value === "credit_card" && !creditCardsLoaded) {
      getCreditCards()
        .then((data) => {
          setCreditCards(data);
          setCreditCardsLoaded(true);
        })
        .catch((fetchError: unknown) => {
          console.error(fetchError);
          toast.error("Não foi possível carregar os cartões.");
        });
    }
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>): void => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (!validadeForm()) {
        return;
      }

      const isCardExpense =
        formData.type === TransactionType.EXPENSE && formData.paymentMethod === "credit_card";
      const status: TransactionStatus = isCardExpense
        ? "pending"
        : isEditing
          ? formData.status
          : "paid";
      const transactionData: CreateTransactionDTO = {
        description: formData.description,
        amount: Number(formData.amount),
        categoryId: formData.categoryId,
        type: formData.type,
        date: `${formData.date}T12:00:00.000Z`,
        paymentMethod: formData.paymentMethod,
        status,
        ...(isCardExpense ? { creditCardId: formData.creditCardId } : {}),
        ...(!isCardExpense && formData.bankAccountId
          ? { bankAccountId: formData.bankAccountId }
          : {}),
      };

      if (isEditing && id) {
        const updateData: UpdateTransactionDTO = {
          description: transactionData.description,
          amount: transactionData.amount,
          date: transactionData.date,
          categoryId: transactionData.categoryId,
          paymentMethod: transactionData.paymentMethod,
          bankAccountId: isCardExpense ? null : formData.bankAccountId || null,
          creditCardId: isCardExpense ? formData.creditCardId : null,
          status: transactionData.status,
        };
        await updateTransaction(id, updateData);
        toast.success("Transação atualizada com sucesso!");
      } else {
        const createData: CreateTransactionDTO = {
          ...transactionData,
          installments: isCardExpense ? formData.installments : undefined,
        };
        await createTransaction(createData);
        toast.success("Transação adicionada com sucesso!");
      }

      navigate("/transacoes");
    } catch (_error) {
      console.error(_error);
      toast.error("Erro ao adicionar a transação. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigate("/transacoes");
  };

  const selectedCreditCard = creditCards.find((card) => card.id === formData.creditCardId);
  const selectedBankAccount = bankAccounts.find(
    (account) => account.id === formData.bankAccountId,
  );
  const isCreditCardExpense =
    formData.type === TransactionType.EXPENSE && formData.paymentMethod === "credit_card";
  const availablePaymentMethods =
    formData.type === TransactionType.INCOME
      ? incomePaymentMethods
      : expensePaymentMethods;
  const paymentMethodOptions =
    isEditing && formData.paymentMethod === "boleto"
      ? [legacyBoletoOption, ...availablePaymentMethods]
      : availablePaymentMethods;

  return (
    <div className="container-app py-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">
          {isEditing ? "Editar Transação" : "Nova Transação"}
        </h1>

        <Card>
          {error && (
            <div className="flex items-center bg-red-300 border border-red-700 rounded-xl p-4 m-6 gap-2">
              <AlertCircle className="w-5 h5 text-red-700" />
              <p className="text-red-700 ">{error}</p>
            </div>
          )}

          {editLoading ? (
            <p className="py-8 text-center text-gray-400">Carregando transação...</p>
          ) : (
          <form onSubmit={handleSubmit}>
            <div className="mb-4 flex gap-2 flex-col">
              <label htmlFor={formId}>Tipo de Transação</label>
              <TransactionTypeSelector
                id={formId}
                value={formData.type}
                onChange={handleTransactionType}
                disabled={isEditing}
              />
            </div>

            <Input
              label="Descrição"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Ex: Supermercado, Salário, etc..."
            />

            <Input
              label="Valor"
              name="amount"
              type={hideValues ? "password" : "number"}
              inputMode="decimal"
              step="0.01"
              value={formData.amount}
              onChange={handleChange}
              placeholder="0,00"
              icon={<DollarSign className="w-4 h-4" />}
              required
            />

            <Input
              label="Data"
              name="date"
              type="date"
              value={formData.date}
              onChange={handleChange}
              icon={<Calendar className="w-4 h-4" />}
            />

            <Select
              label={
                formData.type === TransactionType.INCOME
                  ? "Forma de Recebimento"
                  : "Forma de Pagamento"
              }
              name="paymentMethod"
              value={formData.paymentMethod}
              onChange={handlePaymentMethodChange}
              icon={<CreditCardIcon className="h-4 w-4" />}
              options={paymentMethodOptions}
            />

            {isCreditCardExpense && (
              <div className="rounded-xl border border-gray-700 bg-gray-800/50 p-4">
                {creditCards.length > 0 ? (
                  <>
                    <Select
                      label="Cartão de Crédito"
                      name="creditCardId"
                      value={formData.creditCardId}
                      onChange={handleChange}
                      options={[
                        { value: "", label: "Selecione um cartão" },
                        ...creditCards.map((card) => ({
                          value: card.id,
                          label: `${card.name} (${CARD_BRAND_LABELS[card.brand ?? "visa"]}) •••• ${card.lastDigits}`,
                        })),
                      ]}
                    />
                    {selectedCreditCard && (
                      <CreditCardBadge card={selectedCreditCard} className="mb-4" />
                    )}
                    <Select
                      label="Parcelas"
                      name="installments"
                      value={String(formData.installments)}
                      onChange={(event) =>
                        setFormData((prev) => ({
                          ...prev,
                          installments: Number(event.target.value),
                        }))
                      }
                      options={Array.from({ length: 12 }, (_, index) => ({
                        value: String(index + 1),
                        label: `${index + 1}x`,
                      }))}
                    />
                  </>
                ) : (
                  <div className="text-sm text-gray-300">
                    <p className="mb-2">Cadastre um cartão para registrar esta compra no crédito.</p>
                    <Link to="/cartoes" className="font-medium text-primary-400 hover:text-primary-300">
                      Ir para Cartões
                    </Link>
                  </div>
                )}
              </div>
            )}

            {formData.paymentMethod !== "credit_card" && (
              <div className="rounded-xl border border-gray-700 bg-gray-800/40 p-4">
                {bankAccounts.length > 0 ? (
                  <>
                    <Select
                      label="Conta Bancária (opcional)"
                      name="bankAccountId"
                      value={formData.bankAccountId}
                      onChange={handleChange}
                      options={[
                        { value: "", label: "Sem vincular conta" },
                        ...bankAccounts.map((account) => ({
                          value: account.id,
                          label: `${account.name} — ${formatCurrencyWithPrivacy(
                            account.currentBalance,
                            hideValues,
                          )}`,
                        })),
                      ]}
                    />
                    {selectedBankAccount && (
                      <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-gray-800 px-3 py-1.5 text-xs text-gray-300">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: selectedBankAccount.color }}
                          aria-hidden="true"
                        />
                        {selectedBankAccount.name}
                        <span className="text-gray-400">
                          {formatCurrencyWithPrivacy(
                            selectedBankAccount.currentBalance,
                            hideValues,
                          )}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-sm text-gray-300">
                    <p className="mb-2">Ainda não há contas bancárias cadastradas.</p>
                    <Link to="/contas" className="font-medium text-primary-400 hover:text-primary-300">
                      Cadastrar conta
                    </Link>
                  </div>
                )}
              </div>
            )}

            <Select
              label="Categoria"
              name="categoryId"
              value={formData.categoryId}
              onChange={handleChange}
              icon={<Tag className="w-4 h-4" />}
              options={[
                { value: "", label: "Selecione uma categoria" },
                ...filteredCategories.map((category) => ({
                  value: category.id,
                  label: category.name,
                })),
              ]}
            />

            <div className="flex justify-end space-x-3 mt-2">
              <Button variant="outline" onClick={handleCancel} type="button" disabled={loading}>
                Cancelar
              </Button>
              <Button
                disabled={loading || editLoading}
                type="submit"
                variant={formData.type === TransactionType.EXPENSE ? "danger" : "success"}
              >
                <div className="flex items-center justify-center min-w-[20px]">
                  {loading ? (
                    <div className="w-4 h-4 border-4 border-gray-700 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Save className="w-4 h-4 mr-2" />
                  )}
                </div>
                {isEditing ? "Atualizar" : "Salvar"}
              </Button>
            </div>
          </form>
          )}
        </Card>
      </div>
    </div>
  );
};
export default TransactionsForm;