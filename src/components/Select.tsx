import { ChevronDown } from "lucide-react";
import { type ReactNode, type SelectHTMLAttributes, useId } from "react";

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  icon?: ReactNode;
  fullWidth?: boolean;
  options: SelectOption[];
}

const Select = ({
  label,
  options,
  error,
  icon,
  fullWidth = true,
  className = "",
  id,
  ...rest
}: SelectProps) => {
  const generatedId = useId();
  const selectId = id || generatedId;

  return (
    <div className={`${fullWidth ? "w-full" : ""} mb-4`}>
      {label && (
        <label htmlFor={selectId} className="block text-sm font-medium text-gray-50 mb-2">
          {label}
        </label>
      )}

      <div className="relative">
        {icon && (
          <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            {icon}
          </div>
        )}

        <select
          {...rest}
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${selectId}-error` : undefined}
          className={`block w-full appearance-none rounded-xl border bg-gray-800 py-3 pr-10 text-sm text-gray-50 transition-colors
          ${icon ? "pl-10" : "pl-4"}
          ${error ? "border-red-500 focus:border-red-500 focus:ring-red-500/20" : "border-gray-700 hover:border-gray-600 focus:border-primary-500 focus:ring-primary-500/20"}
          focus:outline-none focus:ring-2 ${className}`}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value} className="bg-gray-800 text-gray-50">
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
      </div>
      {error && (
        <p id={`${selectId}-error`} className="mt-1 text-sm text-red-500">
          {error}
        </p>
      )}
    </div>
  );
};

export default Select;