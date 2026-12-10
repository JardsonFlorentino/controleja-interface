import {
  ArrowRightLeft,
  ChartNoAxesCombined,
  Landmark,
  Pencil,
  PiggyBank,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { toast } from "react-toastify";
import Button from "../components/Button";
import Card from "../components/Card";
import Input from "../components/Input";
import Select from "../components/Select";
import { usePrivacy } from "../context/usePrivacy";
import {
  createBankAccount,
  deleteBankAccount,
  getBankAccounts,
  transferBetweenAccounts,
  updateBankAccount,
} from "../services/bankAccountService";
import type {
  BankAccount,
  BankAccountType,
  CreateBankAccountDTO,
  TransferDTO,
} from "../types/bankAccount";
import { formatCurrencyWithPrivacy } from "../utils/formatter";

interface AccountFormState {
  name: string;
  type: BankAccountType;
  initialBalance: string;
  color: string;
}

interface TransferFormState {
  bankAccountId: string;
  destinationBankAccountId: string;
  amount: string;
  date: string;
  description: string;
}

const accountTypes: { value: BankAccountType; label: string }[] = [
  { value: "checking", label: "Conta Corrente" },
  { value: "savings", label: "Poupança" },
  { value: "wallet", label: "Carteira" },
  { value: "investment", label: "Investimentos" },
];

const isBankAccountType = (value: string): value is BankAccountType =>
  accountTypes.some((type) => type.value === value);

const accountColors = [
  { name: "Azul", value: "#2563eb" },
  { name: "Verde", value: "#059669" },
  { name: "Roxo", value: "#7c3aed" },
  { name: "Laranja", value: "#ea580c" },
  { name: "Vermelho", value: "#dc2626" },
  { name: "Cinza", value: "#64748b" },
];

const accountIcons = {
  checking: Landmark,
  savings: PiggyBank,
  wallet: Wallet,
  investment: ChartNoAxesCombined,
};

const getTodayForInput = (): string => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const emptyAccountForm: AccountFormState = {
  name: "",
  type: "checking",
  initialBalance: "0",
  color: accountColors[0].value,
};

const emptyTransferForm: TransferFormState = {
  bankAccountId: "",
  destinationBankAccountId: "",
  amount: "",
  date: getTodayForInput(),
  description: "",
};

const BankAccounts = () => {
  const { hideValues } = usePrivacy();
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [accountForm, setAccountForm] = useState<AccountFormState>(emptyAccountForm);
  const [transferForm, setTransferForm] = useState<TransferFormState>(emptyTransferForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showTransfer, setShowTransfer] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [transferring, setTransferring] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const totalBalance = useMemo(
    () => accounts.reduce((total, account) => total + account.currentBalance, 0),
    [accounts],
  );

  const refreshAccounts = useCallback(async (): Promise<void> => {
    setAccounts(await getBankAccounts());
  }, []);

  useEffect(() => {
    const loadAccounts = async (): Promise<void> => {
      try {
        await refreshAccounts();
      } catch (error) {
        console.error(error);
        toast.error("Não foi possível carregar as contas bancárias.");
      } finally {
        setLoading(false);
      }
    };

    void loadAccounts();
  }, [refreshAccounts]);

  const resetAccountForm = (): void => {
    setAccountForm(emptyAccountForm);
    setEditingId(null);
  };

  const handleAccountInput = (event: ChangeEvent<HTMLInputElement>): void => {
    const { name, value } = event.target;
    setAccountForm((current) => ({ ...current, [name]: value }));
  };

  const handleAccountSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const initialBalance = Number(accountForm.initialBalance);
    if (!accountForm.name.trim() || !Number.isFinite(initialBalance)) {
      toast.error("Informe o nome da conta e um saldo inicial válido.");
      return;
    }

    const data: CreateBankAccountDTO = {
      name: accountForm.name.trim(),
      type: accountForm.type,
      initialBalance,
      color: accountForm.color,
    };

    try {
      setSaving(true);
      if (editingId) {
        await updateBankAccount(editingId, data);
        toast.success("Conta atualizada.");
      } else {
        await createBankAccount(data);
        toast.success("Conta cadastrada.");
      }
      await refreshAccounts();
      resetAccountForm();
    } catch (error) {
      console.error(error);
      toast.error("Não foi possível salvar a conta.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (account: BankAccount): void => {
    setEditingId(account.id);
    setAccountForm({
      name: account.name,
      type: account.type,
      initialBalance: String(account.initialBalance),
      color: account.color,
    });
  };

  const handleDelete = async (account: BankAccount): Promise<void> => {
    if (!window.confirm(`Excluir a conta "${account.name}"?`)) return;

    try {
      setDeletingId(account.id);
      await deleteBankAccount(account.id);
      setAccounts((current) => current.filter((item) => item.id !== account.id));
      if (editingId === account.id) resetAccountForm();
      toast.success("Conta excluída.");
    } catch (error) {
      console.error(error);
      toast.error("Não foi possível excluir a conta.");
    } finally {
      setDeletingId(null);
    }
  };

  const openTransfer = (sourceId = ""): void => {
    const destination = accounts.find((account) => account.id !== sourceId);
    setTransferForm({
      ...emptyTransferForm,
      bankAccountId: sourceId,
      destinationBankAccountId: destination?.id ?? "",
      date: getTodayForInput(),
    });
    setShowTransfer(true);
  };

  const handleTransferInput = (
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ): void => {
    const { name, value } = event.target;
    setTransferForm((current) => {
      const next = { ...current, [name]: value };
      if (
        name === "bankAccountId" &&
        next.destinationBankAccountId === value
      ) {
        next.destinationBankAccountId =
          accounts.find((account) => account.id !== value)?.id ?? "";
      }
      return next;
    });
  };

  const handleTransferSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const amount = Number(transferForm.amount);

    if (
      !transferForm.bankAccountId ||
      !transferForm.destinationBankAccountId ||
      transferForm.bankAccountId === transferForm.destinationBankAccountId ||
      !transferForm.date ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      toast.error("Informe contas diferentes, valor positivo e data para a transferência.");
      return;
    }

    const transfer: TransferDTO = {
      bankAccountId: transferForm.bankAccountId,
      destinationBankAccountId: transferForm.destinationBankAccountId,
      amount,
      date: `${transferForm.date}T12:00:00.000Z`,
      ...(transferForm.description.trim()
        ? { description: transferForm.description.trim() }
        : {}),
    };

    try {
      setTransferring(true);
      await transferBetweenAccounts(transfer);
      await refreshAccounts();
      setShowTransfer(false);
      toast.success("Transferência realizada.");
    } catch (error) {
      console.error(error);
      toast.error("Não foi possível realizar a transferência.");
    } finally {
      setTransferring(false);
    }
  };

  return (
    <div className="container-app py-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Contas Bancárias</h1>
          <p className="mt-1 text-sm text-gray-400">
            Gerencie saldos e transfira valores entre suas contas.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={accounts.length < 2}
          onClick={() => openTransfer()}
        >
          <ArrowRightLeft className="mr-2 h-4 w-4" />
          Transferir entre Contas
        </Button>
      </div>

      <Card
        title="Saldo Total em Contas"
        icon={<Landmark className="text-primary-500" />}
        className="mb-6"
      >
        <p className="text-3xl font-semibold text-primary-400">
          {formatCurrencyWithPrivacy(totalBalance, hideValues)}
        </p>
        <p className="mt-1 text-sm text-gray-400">
          {accounts.length} conta(s) cadastrada(s)
        </p>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(300px,0.8fr)_minmax(0,1.2fr)]">
        <Card title={editingId ? "Editar conta" : "Cadastrar conta"}>
          <form onSubmit={handleAccountSubmit}>
            <Input
              label="Nome da Conta / Banco"
              name="name"
              value={accountForm.name}
              onChange={handleAccountInput}
              placeholder="Ex.: Conta principal"
              required
            />
            <Select
              label="Tipo"
              name="type"
              value={accountForm.type}
              onChange={(event) => {
                const value = event.target.value;
                if (isBankAccountType(value)) {
                  setAccountForm((current) => ({
                    ...current,
                    type: value,
                  }));
                }
              }}
              options={accountTypes}
            />
            <Input
              label="Saldo Inicial"
              name="initialBalance"
              type={hideValues ? "password" : "number"}
              inputMode="decimal"
              step="0.01"
              value={accountForm.initialBalance}
              onChange={handleAccountInput}
              required
            />

            <fieldset className="mb-5">
              <legend className="mb-2 text-sm font-medium text-gray-100">Cor da conta</legend>
              <div className="flex flex-wrap gap-2">
                {accountColors.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    aria-label={color.name}
                    aria-pressed={accountForm.color === color.value}
                    title={color.name}
                    onClick={() =>
                      setAccountForm((current) => ({ ...current, color: color.value }))
                    }
                    className={`h-9 w-9 rounded-full border-2 ${
                      accountForm.color === color.value
                        ? "border-white ring-2 ring-white/30"
                        : "border-white/20"
                    }`}
                    style={{ backgroundColor: color.value }}
                  />
                ))}
                <label className="flex h-9 items-center gap-2 rounded-full border border-gray-600 px-3 text-xs text-gray-300">
                  Personalizada
                  <input
                    type="color"
                    value={accountForm.color}
                    onChange={(event) =>
                      setAccountForm((current) => ({ ...current, color: event.target.value }))
                    }
                    aria-label="Escolher cor personalizada"
                    className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                </label>
              </div>
            </fieldset>

            <div className="flex flex-wrap gap-3">
              <Button type="submit" isLoading={saving}>
                {editingId ? "Salvar alterações" : "Cadastrar conta"}
              </Button>
              {editingId && (
                <Button type="button" variant="outline" onClick={resetAccountForm}>
                  <X className="mr-2 h-4 w-4" />
                  Cancelar
                </Button>
              )}
            </div>
          </form>
        </Card>

        <section>
          <h2 className="mb-4 text-xl font-semibold">Minhas Contas</h2>
          {loading ? (
            <p className="text-gray-400">Carregando contas...</p>
          ) : accounts.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gray-700 p-6 text-center text-gray-400">
              Cadastre sua primeira conta bancária.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {accounts.map((account) => {
                const AccountIcon = accountIcons[account.type];
                return (
                  <Card key={account.id} className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white"
                          style={{ backgroundColor: account.color }}
                        >
                          <AccountIcon className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="truncate font-semibold">{account.name}</h3>
                          <p className="text-xs text-gray-400">
                            {accountTypes.find((type) => type.value === account.type)?.label}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        className="shrink-0 px-3 py-2"
                        onClick={() => openTransfer(account.id)}
                        disabled={accounts.length < 2}
                        aria-label={`Transferir a partir de ${account.name}`}
                      >
                        <ArrowRightLeft className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="border-t border-gray-700 pt-3">
                      <div className="flex justify-between text-sm text-gray-400">
                        <span>Saldo inicial</span>
                        <span>{formatCurrencyWithPrivacy(account.initialBalance, hideValues)}</span>
                      </div>
                      <div className="mt-1 flex items-end justify-between gap-2">
                        <span className="text-sm text-gray-300">Saldo Atual</span>
                        <span className="text-xl font-semibold text-primary-300">
                          {formatCurrencyWithPrivacy(account.currentBalance, hideValues)}
                        </span>
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        className="px-3 py-2"
                        onClick={() => handleEdit(account)}
                      >
                        <Pencil className="mr-2 h-4 w-4" />
                        Editar
                      </Button>
                      <Button
                        type="button"
                        variant="danger"
                        className="px-3 py-2"
                        disabled={deletingId === account.id}
                        onClick={() => void handleDelete(account)}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Excluir
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {showTransfer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !transferring) {
              setShowTransfer(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="bank-transfer-title"
            className="w-full max-w-lg rounded-2xl border border-gray-700 bg-gray-900 p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 id="bank-transfer-title" className="text-xl font-semibold">
                Transferir entre Contas
              </h2>
              <button
                type="button"
                aria-label="Fechar transferência"
                disabled={transferring}
                onClick={() => setShowTransfer(false)}
                className="rounded-full p-2 text-gray-400 hover:bg-gray-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleTransferSubmit}>
              <Select
                label="Conta de Origem"
                name="bankAccountId"
                value={transferForm.bankAccountId}
                onChange={handleTransferInput}
                options={[
                  { value: "", label: "Selecione a conta de origem" },
                  ...accounts.map((account) => ({
                    value: account.id,
                    label: `${account.name} — ${formatCurrencyWithPrivacy(
                      account.currentBalance,
                      hideValues,
                    )}`,
                  })),
                ]}
              />
              <Select
                label="Conta de Destino"
                name="destinationBankAccountId"
                value={transferForm.destinationBankAccountId}
                onChange={handleTransferInput}
                options={[
                  { value: "", label: "Selecione a conta de destino" },
                  ...accounts
                    .filter((account) => account.id !== transferForm.bankAccountId)
                    .map((account) => ({
                      value: account.id,
                      label: account.name,
                    })),
                ]}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Valor"
                  name="amount"
                  type={hideValues ? "password" : "number"}
                  inputMode="decimal"
                  min="0.01"
                  step="0.01"
                  value={transferForm.amount}
                  onChange={handleTransferInput}
                  placeholder="0,00"
                  required
                />
                <Input
                  label="Data"
                  name="date"
                  type="date"
                  value={transferForm.date}
                  onChange={handleTransferInput}
                  required
                />
              </div>
              <Input
                label="Descrição (opcional)"
                name="description"
                value={transferForm.description}
                onChange={handleTransferInput}
                placeholder="Ex.: Reserva mensal"
              />
              <div className="mt-4 flex justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  disabled={transferring}
                  onClick={() => setShowTransfer(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" variant="primary" isLoading={transferring}>
                  Transferir
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
};

export default BankAccounts;
