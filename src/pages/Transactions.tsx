import {
  AlertCircle,
  ArrowDown,
  ArrowRightLeft,
  ArrowUp,
  Check,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { Link } from "react-router";
import MonthYearSelect from "../components/MonthYearSelect";
import { useCallback, useEffect, useState } from "react";
import Input from "../components/Input";
import Card from "../components/Card";
import { TransactionType, type Transaction } from "../types/transactions";
import { deleteTransaction, getTransactions, payTransaction } from "../services/transactionService";
import Button from "../components/Button";
import { formatCurrencyWithPrivacy, formatDate } from "../utils/formatter";
import { toast } from "react-toastify";
import CreditCardBadge from "../components/CreditCardBadge";
import { usePrivacy } from "../context/usePrivacy";

const paymentMethodLabels: Record<string, string> = {
  cash: "Dinheiro",
  pix: "Pix",
  debit: "Débito",
  credit_card: "Cartão de Crédito",
  boleto: "Boleto",
};

const Transactions = () => {
  const { hideValues } = usePrivacy();
  const currentDate = new Date();
  const [year, setYear] = useState<number>(currentDate.getFullYear());
  const [month, setMonth] = useState<number>(currentDate.getMonth() + 1);  
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [deletingId, setDeletingId] = useState<string>("");
  const [payingId, setPayingId] = useState<string>("");
  const [searchText, setSearchText] = useState<string>("");
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([]);

  const fetchTransactions = useCallback( async (): Promise<void> => {
      try {
        setLoading(true);
        setError("");
        const data = await getTransactions({year, month});
        setTransactions(data);
        setFilteredTransactions(data);
      }catch(err) {
         console.error(err)
        setError("Erro ao carregar transações. Tente novamente mais tarde.");
      } finally {
        setLoading(false);
        }
    }, [year, month]);  

    const handleDelete = async (id: string): Promise <void> => {
      try {
        setDeletingId(id);
        await deleteTransaction(id);
        toast.success("Transação deletada com sucesso!");
        setTransactions((prev) => prev.filter((t) => t.id !== id));
        setFilteredTransactions((prev) => prev.filter((t) => t.id !== id));

      } catch (error) {
        console.error(error);
        toast.error("Erro ao deletar transação. Tente novamente mais tarde.");
      } finally {
        setDeletingId("");
      }
    }

  const handlePay = async (id: string): Promise<void> => {
    try {
      setPayingId(id);
      await payTransaction(id);
      setTransactions((current) =>
        current.map((transaction) =>
          transaction.id === id ? { ...transaction, status: "paid" } : transaction,
        ),
      );
      setFilteredTransactions((current) =>
        current.map((transaction) =>
          transaction.id === id ? { ...transaction, status: "paid" } : transaction,
        ),
      );
      toast.success("Transação marcada como paga.");
    } catch (error) {
      console.error(error);
      toast.error("Não foi possível marcar a transação como paga.");
    } finally {
      setPayingId("");
    }
  };

  useEffect(() => {   
    
    fetchTransactions();
  }, [fetchTransactions]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>):void => {
    setSearchText(e.target.value);    
    setFilteredTransactions(
      transactions.filter((transactions) => 
        transactions.description.toUpperCase().includes((e.target.value.toUpperCase()))
      )
    );
  }

  return (
    <div className="container-app py-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <h1 className="text-2xl font-bold mb-4 md:mb-0">Transações</h1>
        <Link to="/transacoes/nova"
        className="bg-primary-500 text-[#051626] font-semibold px-4 py-2.5 rounded-xl flex items-center justify-center hover:bg-primary-600 transition-all duration-200"
        >
          <Plus className="w-4 h-4 mr-2" />
          Nova Transação
        </Link>
        </div>

        <Card className="mb-6">
          <MonthYearSelect month={month} onMonthChange={setMonth} onYearChange={setYear} year={year} />
        </Card>

        <Card className="mb-6">
          <Input 
          placeholder="Buscar transações..."
          icon={<Search className="w-4 h-4" />}
          fullWidth
          onChange={handleSearchChange}
          value={searchText}        
          />           
        </Card>
        <Card className="overflow-hidden">
          {loading ? (
             <div className="flex items-center justify-center">
              <div className="w-16 h-16 border-4 border-primary-500 border-t-transparent animate-spin rounded-full" />
             </div> 
          ): error? (
              <div className="p-8 text-center">
                <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                <p>{error}</p>
                <Button onClick={fetchTransactions} className="mx-auto mt-6"> Tentar Novamente</Button>
              </div>
          ): filteredTransactions.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 mb-4">Nenhuma Transação Encontrada</p>
        <Link to="/transacoes/nova"
        className="w-fit mx-auto mt-6 bg-primary-500 text-[#051626] font-semibold px-4 py-2.5 rounded-xl flex items-center justify-center hover:bg-primary-600 transition-all duration-200"
        >
        <Plus className="w-4 h-4 mr-2" />
          Nova Transação
        </Link>
            </div>
          ) : (
              <div className="overflow-x-auto">
                <table className="divide-y divide-gray-700 min-h-full w-full">
                  <thead>
                    <tr>
                      <th scope="col" className="px-3 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                        Descrição
                      </th>

                      <th scope="col" className="px-3 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                        Data
                      </th>
                      <th scope="col" className="px-3 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                        Categoria
                      </th>
                      <th scope="col" className="px-3 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                        Valor
                      </th>
                      <th scope="col" className="w-48 px-3 py-3 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">
                        Ações
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700">
                    {filteredTransactions.map((transaction) => (
                      <tr key={transaction.id} className="hover:bg-gray-800">
                        <td className="px-3 py-4 whitespace-nowrap font-medium">
                          <div className="flex items-center">
                            <div className="mr-2">
                              {transaction.type === TransactionType.INCOME ? (
                                <ArrowUp className="w-4 h-4 text-primary-500" /> 
                              ) : (
                                <ArrowDown className="w-4 h-4 text-red-500" />
                              )}                             
                              
                            </div>
                             <span className="text-sm font-medium text-gray-50">
                               {transaction.description}
                             </span>
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            {transaction.isTransfer ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 px-2.5 py-1 text-xs text-blue-300">
                                <ArrowRightLeft className="h-3 w-3" />
                                {transaction.bankAccount?.name ?? "Origem"} →{" "}
                                {transaction.destinationBankAccount?.name ?? "Destino"}
                              </span>
                            ) : transaction.paymentMethod === "credit_card" && transaction.creditCard ? (
                              <CreditCardBadge card={transaction.creditCard} />
                            ) : transaction.paymentMethod ? (
                              <span className="rounded-full bg-gray-800 px-2.5 py-1 text-xs text-gray-300">
                                {paymentMethodLabels[transaction.paymentMethod] ?? transaction.paymentMethod}
                              </span>
                            ) : null}
                            {!transaction.isTransfer && transaction.bankAccount && (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-800 px-2.5 py-1 text-xs text-gray-300">
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: transaction.bankAccount.color }}
                                  aria-hidden="true"
                                />
                                {transaction.bankAccount.name}
                              </span>
                            )}
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs ${
                                transaction.status === "pending"
                                  ? "bg-amber-500/10 text-amber-300"
                                  : "bg-green-500/10 text-green-300"
                              }`}
                            >
                              {transaction.status === "pending" ? "A Pagar" : "Pago"}
                            </span>
                            {transaction.currentInstallment && transaction.installments && (
                              <span className="rounded-full bg-primary-500/10 px-2.5 py-1 text-xs text-primary-300">
                                {transaction.currentInstallment}/{transaction.installments}
                              </span>
                            )}
                          </div>

                        </td>

                        <td className="px-3 py-4 whitespace-nowrap font-medium">
                          {formatDate(transaction.date)}
                        </td>

                        <td className="px-3 py-4 whitespace-nowrap font-medium"> 
                          <div className="flex items-center">
                            <div
                              className="category-dot mr-2 h-2 w-2 rounded-full"
                              style={{ backgroundColor: transaction.category.color }}
                              aria-hidden="true"
                            />

                            <span className="text-sm font-medium text-gray-400">
                              {transaction.category.name}
                            </span>
                            
                          </div>
                        </td>

                        <td className="px-3 py-4 whitespace-nowrap">
                          <span className={`${transaction.type === TransactionType.INCOME ? "text-primary-500" : "text-red-500"}`}>
                            {formatCurrencyWithPrivacy(transaction.amount, hideValues)}
                            </span>
                        </td>

                        <td className="px-3 py-4">
                          <div className="flex min-w-max items-center justify-end gap-2">
                            {!transaction.isTransfer && (
                              <Link
                                to={`/transacoes/editar/${transaction.id}`}
                                aria-label={`Editar ${transaction.description}`}
                                title="Editar transação"
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-700 text-gray-300 transition-colors hover:border-primary-500/50 hover:bg-primary-500/10 hover:text-primary-300"
                              >
                                <Pencil className="h-4 w-4" />
                              </Link>
                            )}
                            {transaction.type === TransactionType.EXPENSE &&
                              transaction.status === "pending" && (
                                <Button
                                  type="button"
                                  variant="success"
                                  className="h-9 gap-1.5 px-3 py-2 text-xs"
                                  isLoading={payingId === transaction.id}
                                  onClick={() => void handlePay(transaction.id)}
                                >
                                  <Check className="h-4 w-4" />
                                  Pagar
                                </Button>
                              )}
                            <button
                              type="button"
                              aria-label={`Excluir ${transaction.description}`}
                              title="Excluir transação"
                              onClick={() => void handleDelete(transaction.id)}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-700 text-red-400 transition-colors hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-50"
                              disabled={deletingId === transaction.id}
                            >
                              {deletingId === transaction.id ? (
                                <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-red-400 border-t-transparent" />
                              ) : (
                                <Trash2 className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
          )
            }

        </Card>
    </div>
  );
};

export default Transactions;
