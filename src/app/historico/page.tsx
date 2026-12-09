"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import EmptyState from "@/components/EmptyState";
import { useLotsStore } from "@/hooks/useLots";
import { useAuth } from "@/hooks/useAuth";
import { calculateLot, isQuickLot } from "@/lib/calculations";
import AuthModal from "@/components/AuthModal";
import { formatCurrency, formatPercent, formatDateBR } from "@/lib/format";
import { generatePDF } from "@/lib/report-pdf";
import { LOT_TYPE_LABELS, STATUS_CONFIG } from "@/lib/constants";
import type { Lot, LotType, LotStatus } from "@/lib/types";
import {
  History,
  Eye,
  Copy,
  Trash2,
  Download,
  Filter,
  Search,
  Calculator,
  X,
} from "lucide-react";

export default function HistoricoPage() {
  const router = useRouter();
  const { configured, loading: authLoading, user } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const { lots, loaded, loadedFor, error, loadLots, removeLot, copyLot } = useLotsStore();
  const userId = user?.id ?? null;
  const [filterSupplier, setFilterSupplier] = useState("");
  const [filterType, setFilterType] = useState<LotType | "">("");
  const [filterStatus, setFilterStatus] = useState<LotStatus | "">("");
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    if (!loaded || loadedFor !== userId) void loadLots(userId);
  }, [loaded, loadedFor, loadLots, userId]);

  const suppliers = [...new Set(lots.map((l) => l.supplier).filter(Boolean))];

  const lotsWithCalcs = useMemo(
    () =>
      lots.map((lot) => ({
        lot,
        calc: calculateLot(lot.inputWeightKg, lot.totalCost, lot.desiredMarginPercent, lot.cuts),
      })),
    [lots]
  );

  const filtered = useMemo(
    () =>
      lotsWithCalcs.filter(({ lot, calc }) => {
        if (filterSupplier && lot.supplier !== filterSupplier) return false;
        if (filterType && lot.type !== filterType) return false;
        if (search && !lot.name.toLowerCase().includes(search.toLowerCase())) return false;
        if (filterStatus && (!calc.hasSalePrices || calc.status !== filterStatus)) return false;
        return true;
      }),
    [lotsWithCalcs, filterSupplier, filterType, search, filterStatus]
  );

  function handleDownloadPDF(lot: Lot) {
    const calc = calculateLot(lot.inputWeightKg, lot.totalCost, lot.desiredMarginPercent, lot.cuts);
    generatePDF(lot, calc);
  }

  async function handleDelete(id: string) {
    if (confirm("Tem certeza que deseja excluir este lote?")) {
      await removeLot(id);
    }
  }

  if (configured && !authLoading && !user) {
    return (
      <>
        <Header />
        <main className="mx-auto flex w-full max-w-xl flex-1 items-center px-4 py-10 sm:px-6">
          <section className="card w-full p-6 sm:p-8">
            <h1 className="text-2xl font-bold text-[#4A0F14]">Seus lotes ficam na sua conta</h1>
            <p className="mt-3 text-sm leading-6 text-[#2B2622]">
              Entre para ver os lotes que você salvou, com data, custo por kg vendável e rendimento de cada um.
              Para só fazer a conta, não precisa de cadastro.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <button onClick={() => setAuthOpen(true)} className="btn-primary h-12 justify-center">
                Entrar
              </button>
              <button onClick={() => router.push("/")} className="btn-ghost h-12 justify-center">
                Fazer uma conta sem cadastro
              </button>
            </div>
          </section>
        </main>
        <AuthModal
          open={authOpen}
          onClose={() => setAuthOpen(false)}
          reason="Os lotes salvos ficam protegidos na sua conta. Só você vê os seus."
        />
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-10">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-[#4A0F14]">Histórico de lotes</h1>
            <p className="text-sm text-[#625B55] mt-1">
              {lots.length === 1 ? "1 lote salvo" : `${lots.length} lotes salvos`}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`btn-ghost text-sm ${showFilters ? "bg-[#E5DED3]" : ""}`}
            >
              <Filter className="w-4 h-4" />
              <span className="hidden sm:inline">Filtros</span>
            </button>
            <button onClick={() => router.push("/calculadora")} className="btn-primary text-sm">
              <Calculator className="w-4 h-4" />
              <span className="hidden sm:inline">Calcular novo lote</span>
              <span className="sm:hidden">Novo</span>
            </button>
          </div>
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="card p-4 mb-6 animate-fade-in">
            <div className="grid sm:grid-cols-4 gap-4">
              <div>
                <label className="text-xs font-semibold text-[#8A8178]">Buscar</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8A8178]" />
                  <input
                    type="text"
                    className="input-field pl-9 text-sm"
                    placeholder="Nome do lote..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#8A8178]">Fornecedor</label>
                <select
                  className="select-field text-sm"
                  value={filterSupplier}
                  onChange={(e) => setFilterSupplier(e.target.value)}
                >
                  <option value="">Todos</option>
                  {suppliers.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#8A8178]">Tipo</label>
                <select
                  className="select-field text-sm"
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value as LotType | "")}
                >
                  <option value="">Todos</option>
                  {Object.entries(LOT_TYPE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#8A8178]">Status</label>
                <select
                  className="select-field text-sm"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as LotStatus | "")}
                >
                  <option value="">Todos</option>
                  {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </select>
              </div>
            </div>
            {(search || filterSupplier || filterType || filterStatus) && (
              <button
                onClick={() => {
                  setSearch("");
                  setFilterSupplier("");
                  setFilterType("");
                  setFilterStatus("");
                }}
                className="btn-ghost text-xs mt-3"
              >
                <X className="w-3 h-3" /> Limpar filtros
              </button>
            )}
          </div>
        )}

        {/* Content */}
        {error ? (
          <div className="rounded-lg border border-[#B23A3A]/30 bg-[#FFEBEE] p-4 text-sm text-[#B23A3A]">
            {error}
          </div>
        ) : !loaded ? (
          <div className="text-center py-20 text-[#8A8178]">Carregando...</div>
        ) : lots.length === 0 ? (
          <EmptyState
            icon={History}
            title="Nenhum lote salvo"
            description="Faça a conta com a nota e as pesagens de um lote e toque em Salvar este lote. Ele aparece aqui."
            action={{
              label: "Calcular meu primeiro lote",
              onClick: () => router.push("/calculadora"),
            }}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Filter}
            title="Nenhum lote encontrado"
            description="Nenhum lote corresponde aos filtros selecionados."
          />
        ) : (
          <div className="space-y-3">
            {filtered.map(({ lot, calc }) => {
              const quick = isQuickLot(lot);
              return (
                <article
                  key={lot.id}
                  className="card p-4 sm:p-5"
                  aria-label={`${lot.name}, ${formatDateBR(lot.date)}`}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold tabular-nums text-[#625B55]">{formatDateBR(lot.date)}</p>
                      <h3 className="truncate font-semibold text-[#1F1F1F]">{lot.name}</h3>
                      <p className="mt-0.5 text-xs text-[#625B55]">
                        {quick ? "Conta rápida" : LOT_TYPE_LABELS[lot.type]}
                        {lot.supplier && ` • ${lot.supplier}`}
                        {!quick && calc.hasSalePrices && (
                          <>
                            {" • "}
                            <span style={{ color: STATUS_CONFIG[calc.status].color }} className="font-semibold">
                              {STATUS_CONFIG[calc.status].label}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                    <dl className="grid flex-shrink-0 grid-cols-3 gap-3 sm:gap-6">
                      <div>
                        <dt className="text-xs text-[#625B55]">Custo/kg vendável</dt>
                        <dd className="text-lg font-bold tabular-nums text-[#4A0F14]">
                          {calc.sellableWeightKg > 0 ? formatCurrency(calc.realCostPerSellableKg) : "—"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#625B55]">Rendimento</dt>
                        <dd className="text-lg font-semibold tabular-nums">{formatPercent(calc.yieldPercent)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#625B55]">{calc.hasSalePrices ? "Lucro bruto" : "Preço da nota"}</dt>
                        <dd
                          className={`text-lg font-semibold tabular-nums ${
                            !calc.hasSalePrices ? "" : calc.grossProfit >= 0 ? "text-[#2F7D46]" : "text-[#B23A3A]"
                          }`}
                        >
                          {calc.hasSalePrices ? formatCurrency(calc.grossProfit) : formatCurrency(calc.originalCostPerKg)}
                        </dd>
                      </div>
                    </dl>
                    <div className="flex flex-shrink-0 gap-1">
                      <button
                        onClick={() => router.push(`/lote/${lot.id}`)}
                        className="p-2.5 text-[#625B55] hover:text-[#7A1E24] transition-colors"
                        title="Ver detalhes"
                        aria-label={`Ver detalhes de ${lot.name}`}
                      >
                        <Eye className="w-5 h-5" />
                      </button>
                      {calc.hasSalePrices && (
                        <button
                          onClick={() => handleDownloadPDF(lot)}
                          className="p-2.5 text-[#625B55] hover:text-[#7A1E24] transition-colors"
                          title="Baixar PDF"
                          aria-label={`Baixar PDF de ${lot.name}`}
                        >
                          <Download className="w-5 h-5" />
                        </button>
                      )}
                      {!quick && (
                        <button
                          onClick={() => void copyLot(lot.id)}
                          className="p-2.5 text-[#625B55] hover:text-[#7A1E24] transition-colors"
                          title="Duplicar"
                          aria-label={`Duplicar ${lot.name}`}
                        >
                          <Copy className="w-5 h-5" />
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(lot.id)}
                        className="p-2.5 text-[#625B55] hover:text-[#B23A3A] transition-colors"
                        title="Excluir"
                        aria-label={`Excluir ${lot.name}`}
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
