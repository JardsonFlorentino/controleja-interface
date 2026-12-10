import { CreditCard as CreditCardIcon, Pencil, Plus, Trash2, X } from "lucide-react";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "react-toastify";
import Button from "../components/Button";
import Card from "../components/Card";
import CardBrandLogo from "../components/CardBrandLogo";
import CreditCardVisual from "../components/CreditCardVisual";
import Input from "../components/Input";
import { usePrivacy } from "../context/usePrivacy";
import {
  createCreditCard,
  deleteCreditCard,
  getCreditCards,
  updateCreditCard,
} from "../services/creditCardService";
import type {
  CardBrand,
  CreditCard,
  CreateCreditCardDTO,
} from "../types/creditCard";

interface CreditCardFormState {
  name: string;
  lastDigits: string;
  brand: CardBrand;
  color: string;
  limit: string;
  availableLimit: string;
  closingDay: string;
  dueDay: string;
}

const colors = [
  { name: "Roxo", value: "#7c3aed" },
  { name: "Laranja", value: "#ea580c" },
  { name: "Azul", value: "#2563eb" },
  { name: "Preto Carbono", value: "#374151" },
  { name: "Verde", value: "#059669" },
  { name: "Vermelho", value: "#dc2626" },
];

const brands: { value: CardBrand; label: string }[] = [
  { value: "visa", label: "Visa" },
  { value: "mastercard", label: "Mastercard" },
  { value: "elo", label: "Elo" },
  { value: "amex", label: "Amex" },
  { value: "hipercard", label: "Hipercard" },
  { value: "other", label: "Outra" },
];

const emptyForm: CreditCardFormState = {
  name: "",
  lastDigits: "",
  brand: "visa",
  color: colors[0].value,
  limit: "",
  availableLimit: "",
  closingDay: "20",
  dueDay: "5",
};

const CreditCards = () => {
  const { hideValues } = usePrivacy();
  const [cards, setCards] = useState<CreditCard[]>([]);
  const [form, setForm] = useState<CreditCardFormState>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const loadCards = async (): Promise<void> => {
      try {
        setCards(await getCreditCards());
      } catch (error) {
        console.error(error);
        toast.error("Não foi possível carregar os cartões.");
      } finally {
        setLoading(false);
      }
    };

    void loadCards();
  }, []);

  const updateForm = (event: ChangeEvent<HTMLInputElement>): void => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: name === "lastDigits" ? value.replace(/\D/g, "").slice(0, 4) : value,
    }));
  };

  const resetForm = (): void => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const limit = Number(form.limit);
    const availableLimit =
      form.availableLimit.trim() === "" ? undefined : Number(form.availableLimit);
    const closingDay = Number(form.closingDay);
    const dueDay = Number(form.dueDay);

    if (
      !form.name.trim() ||
      !/^\d{4}$/.test(form.lastDigits) ||
      !Number.isFinite(limit) ||
      limit <= 0
    ) {
      toast.error("Informe o apelido, os quatro últimos dígitos e um limite válido.");
      return;
    }

    if (
      availableLimit !== undefined &&
      (!Number.isFinite(availableLimit) || availableLimit < 0 || availableLimit > limit)
    ) {
      toast.error("O limite disponível deve estar entre zero e o limite total.");
      return;
    }

    if (
      !Number.isInteger(closingDay) ||
      closingDay < 1 ||
      closingDay > 31 ||
      !Number.isInteger(dueDay) ||
      dueDay < 1 ||
      dueDay > 31
    ) {
      toast.error("Os dias de fechamento e vencimento devem estar entre 1 e 31.");
      return;
    }

    const data: CreateCreditCardDTO = {
      name: form.name.trim(),
      lastDigits: form.lastDigits,
      brand: form.brand,
      color: form.color,
      limit,
      ...(availableLimit !== undefined ? { availableLimit } : {}),
      closingDay,
      dueDay,
    };

    try {
      setSaving(true);
      if (editingId) {
        const updatedCard = await updateCreditCard(editingId, data);
        setCards((current) =>
          current.map((card) => (card.id === editingId ? updatedCard : card)),
        );
        toast.success("Cartão atualizado.");
      } else {
        const createdCard = await createCreditCard(data);
        setCards((current) => [...current, createdCard]);
        toast.success("Cartão cadastrado.");
      }
      resetForm();
    } catch (error) {
      console.error(error);
      toast.error("Não foi possível salvar o cartão.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (card: CreditCard): void => {
    setEditingId(card.id);
    setForm({
      name: card.name,
      lastDigits: card.lastDigits,
      brand: card.brand ?? "visa",
      color: card.color,
      limit: String(card.limit),
      availableLimit: String(
        card.availableLimit ?? Math.max(card.limit - card.usedLimit, 0),
      ),
      closingDay: String(card.closingDay),
      dueDay: String(card.dueDay),
    });
  };

  const handleDelete = async (card: CreditCard): Promise<void> => {
    if (!window.confirm(`Excluir o cartão "${card.name}"?`)) {
      return;
    }

    try {
      setDeletingId(card.id);
      await deleteCreditCard(card.id);
      setCards((current) => current.filter((item) => item.id !== card.id));
      if (editingId === card.id) {
        resetForm();
      }
      toast.success("Cartão excluído.");
    } catch (error) {
      console.error(error);
      toast.error("Não foi possível excluir o cartão.");
    } finally {
      setDeletingId(null);
    }
  };

  const previewCard = cards.find((card) => card.id === editingId);

  return (
    <div className="container-app py-6">
      <div className="mb-6 flex items-center gap-3">
        <CreditCardIcon className="h-8 w-8 text-primary-500" />
        <div>
          <h1 className="text-2xl font-bold">Cartões de Crédito</h1>
          <p className="text-sm text-gray-400">Cadastre cartões para organizar suas faturas.</p>
        </div>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
        <Card title={editingId ? "Editar cartão" : "Cadastrar cartão"} className="h-full">
          <form onSubmit={handleSubmit} className="space-y-2">
            <Input
              label="Apelido do Cartão"
              name="name"
              value={form.name}
              onChange={updateForm}
              placeholder="Ex.: Cartão principal"
              maxLength={40}
              required
            />

            <Input
              label="4 Últimos Dígitos"
              name="lastDigits"
              type="text"
              inputMode="numeric"
              value={form.lastDigits}
              onChange={updateForm}
              placeholder="1234"
              maxLength={4}
              pattern="[0-9]{4}"
              required
            />

            <fieldset className="mb-5">
              <legend className="mb-2 text-sm font-medium text-gray-100">Bandeira</legend>
              <div className="flex flex-wrap gap-2">
                {brands.map((brand) => (
                  <button
                    key={brand.value}
                    type="button"
                    aria-label={brand.label}
                    aria-pressed={form.brand === brand.value}
                    onClick={() =>
                      setForm((current) => ({ ...current, brand: brand.value }))
                    }
                    className={`rounded-lg border p-1 transition-colors ${
                      form.brand === brand.value
                        ? "border-primary-400 bg-primary-500/10 ring-1 ring-primary-500/40"
                        : "border-gray-700 bg-gray-800 hover:border-gray-500"
                    }`}
                  >
                    <CardBrandLogo brand={brand.value} size="sm" />
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Limite Total"
                name="limit"
                type={hideValues ? "password" : "number"}
                inputMode="decimal"
                min="0.01"
                step="0.01"
                value={form.limit}
                onChange={updateForm}
                placeholder="0,00"
                required
              />
              <Input
                label="Limite Disponível Atual (opcional)"
                name="availableLimit"
                type={hideValues ? "password" : "number"}
                inputMode="decimal"
                min="0"
                step="0.01"
                max={form.limit || undefined}
                value={form.availableLimit}
                onChange={updateForm}
                placeholder="Em branco = limite total"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Dia de Fechamento"
                name="closingDay"
                type="number"
                min="1"
                max="31"
                value={form.closingDay}
                onChange={updateForm}
                required
              />
              <Input
                label="Dia de Vencimento"
                name="dueDay"
                type="number"
                min="1"
                max="31"
                value={form.dueDay}
                onChange={updateForm}
                required
              />
            </div>

            <fieldset className="mb-5">
              <legend className="mb-2 text-sm font-medium text-gray-100">Paleta de Cores</legend>
              <div className="flex flex-wrap gap-2">
                {colors.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    aria-label={color.name}
                    aria-pressed={form.color === color.value}
                    title={color.name}
                    onClick={() => setForm((current) => ({ ...current, color: color.value }))}
                    className={`h-9 w-9 rounded-full border-2 transition-transform hover:scale-110 ${
                      form.color === color.value ? "border-white ring-2 ring-white/30" : "border-white/20"
                    }`}
                    style={{ backgroundColor: color.value }}
                  />
                ))}
                <label className="flex h-9 items-center gap-2 rounded-full border border-gray-600 px-3 text-xs text-gray-300">
                  Personalizada
                  <input
                    type="color"
                    value={form.color}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, color: event.target.value }))
                    }
                    aria-label="Escolher cor personalizada"
                    className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                </label>
              </div>
            </fieldset>

            <div className="flex flex-wrap gap-3">
              <Button type="submit" isLoading={saving}>
                {editingId ? "Salvar alterações" : "Cadastrar cartão"}
              </Button>
              {editingId && (
                <Button type="button" variant="outline" onClick={resetForm}>
                  <X className="mr-2 h-4 w-4" />
                  Cancelar edição
                </Button>
              )}
            </div>
          </form>
        </Card>

        <div className="mx-auto w-full max-w-sm space-y-4">
          <h2 className="text-center text-lg font-semibold">Prévia do cartão</h2>
          <CreditCardVisual
            name={form.name}
            lastDigits={form.lastDigits}
            brand={form.brand}
            color={form.color}
            closingDay={Number(form.closingDay) || 1}
            dueDay={Number(form.dueDay) || 1}
            limit={Number(form.limit) || 0}
            usedLimit={
              form.availableLimit.trim() === ""
                ? previewCard?.usedLimit ?? 0
                : Math.max(Number(form.limit) - Number(form.availableLimit), 0)
            }
          />
          <p className="text-xs text-gray-400">
            A prévia é atualizada enquanto você preenche os dados. Apenas os quatro últimos dígitos
            são armazenados.
          </p>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="mb-4 text-xl font-semibold">Cartões cadastrados</h2>
        {loading ? (
          <p className="text-gray-400">Carregando cartões...</p>
        ) : cards.length === 0 ? (
          <p className="rounded-xl border border-dashed border-gray-700 p-6 text-center text-gray-400">
            Nenhum cartão cadastrado ainda.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {cards.map((card) => (
              <Card key={card.id} className="space-y-4">
                <CreditCardVisual
                  name={card.name}
                  lastDigits={card.lastDigits}
                  brand={card.brand ?? "visa"}
                  color={card.color}
                  closingDay={card.closingDay}
                  dueDay={card.dueDay}
                  limit={card.limit}
                  usedLimit={card.usedLimit}
                />
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="px-3 py-2"
                    onClick={() => handleEdit(card)}
                  >
                    <Pencil className="mr-2 h-4 w-4" />
                    Editar
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    className="px-3 py-2"
                    disabled={deletingId === card.id}
                    onClick={() => void handleDelete(card)}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Excluir
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <div className="mt-6 flex justify-center">
        <Button type="button" variant="secondary" onClick={resetForm}>
          <Plus className="mr-2 h-4 w-4" />
          Novo cartão
        </Button>
      </div>
    </div>
  );
};

export default CreditCards;
