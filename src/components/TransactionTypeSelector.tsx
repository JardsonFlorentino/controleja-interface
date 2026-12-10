import { TransactionType } from "../types/transactions";

interface TransactionTypeSelectorProps {
  value: TransactionType;
  id?: string;
  disabled?: boolean;
  onChange: (type: TransactionType) => void;
}

const TransactionTypeSelector = ({
  value,
  onChange,
  id,
  disabled = false,
}: TransactionTypeSelectorProps) => {
  const transactionsTypeButtons = [
    {
      type: TransactionType.EXPENSE,
      label: "Despesa",
      activeClasses: "bg-red-500/10 border-red-500 text-red-400 font-semibold",
      inactiveClasses: "bg-transparent border-red-300 text-red-500 hover:bg-red-500/5",
    },
    {
      type: TransactionType.INCOME,
      label: "Receita",
      activeClasses: "bg-green-500/10 border-green-500 text-green-400 font-semibold",
      inactiveClasses: "bg-transparent border-green-300 text-green-500 hover:bg-green-500/5",
    },
  ];

  return (
    <fieldset id={id} disabled={disabled} className="grid grid-cols-2 gap-4">
      {transactionsTypeButtons.map((item) => (
        <button
          key={item.type}
          type="button"
          disabled={disabled}
          aria-pressed={value === item.type}
          onClick={() => onChange(item.type)}
          className={`${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"} flex items-center justify-center border rounded-md py-2 px-4 transition-all
            ${value === item.type ? item.activeClasses : item.inactiveClasses}
            
            `}
        >
          {item.label}
        </button>
      ))}
    </fieldset>
  );
};

export default TransactionTypeSelector;