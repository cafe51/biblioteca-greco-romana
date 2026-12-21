"use client";

import { useEffect, useState } from "react";
import {
  Check,
  ChevronDown,
  Star,
  BookOpen,
  ScrollText,
  Library,
  ShoppingBag,
  ExternalLink,
  X,
} from "lucide-react";
import type { Book, EditionVariant } from "@/data/books";
import { formatBrl, formatBrlInput, parseBrlInput } from "@/lib/currency";

interface BookCardProps {
  book: Book;
  isOwned: boolean;
  isPriority: boolean;
  note: string;
  price: number | null;
  ownedWorks: string[];
  isLcpCandidate?: boolean;
  onToggleOwned: (id: string) => void;
  onToggleWorkOwned: (bookId: string, work: string) => void;
  onTogglePriority: (id: string) => void;
  onNoteChange: (id: string, value: string) => void;
  onPriceChange: (id: string, value: number | null) => void;
}

function VariantBadge({ variant }: { variant: EditionVariant }) {
  const styles: Record<EditionVariant, string> = {
    "PT-BR": "border-[#D4E2D7] bg-[#EDF3EE] text-[#3E5C45]",
    "PT-PT": "border-[#CBD6E2] bg-[#EEF2F6] text-[#364F6B]",
    EN: "border-[#DEC9A4] bg-[#FBF4E6] text-[#8A5A1E]",
  };
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded px-1.5 py-0.5 font-sans text-[10px] font-semibold tracking-[0.04em] border ${styles[variant]}`}
    >
      {variant}
    </span>
  );
}

export default function BookCard({
  book,
  isOwned,
  isPriority,
  note,
  price,
  ownedWorks,
  isLcpCandidate = false,
  onToggleOwned,
  onToggleWorkOwned,
  onTogglePriority,
  onNoteChange,
  onPriceChange,
}: BookCardProps) {
  const [imgError, setImgError] = useState(false);
  const [priceDraft, setPriceDraft] = useState<string>(
    price !== null && price > 0 ? formatBrlInput(price) : ""
  );

  // Sync draft only when external value diverges from what the draft parses to
  // (avoids overwriting in-progress decimal typing like "89,").
  useEffect(() => {
    const parsedDraft = parseBrlInput(priceDraft);
    const normalizedExternal = price !== null && price > 0 ? price : null;
    if (parsedDraft !== normalizedExternal) {
      setPriceDraft(normalizedExternal !== null ? formatBrlInput(normalizedExternal) : "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [price]);

  const handlePriceDraftChange = (raw: string) => {
    setPriceDraft(raw);
    const parsed = parseBrlInput(raw);
    if (raw.trim() === "") {
      onPriceChange(book.id, null);
    } else if (parsed !== null) {
      onPriceChange(book.id, parsed);
    }
  };

  const handlePriceBlur = () => {
    const parsed = parseBrlInput(priceDraft);
    if (parsed !== null) {
      setPriceDraft(formatBrlInput(parsed));
      onPriceChange(book.id, parsed);
    } else {
      setPriceDraft("");
      onPriceChange(book.id, null);
    }
  };

  const handleClearPrice = () => {
    setPriceDraft("");
    onPriceChange(book.id, null);
  };

  const hasIncludedWorks = Boolean(book.includedWorks && book.includedWorks.length > 0);
  const isTheaterWithWorks = book.genre === "Teatro" && hasIncludedWorks;
  const totalWorksCount = book.includedWorks?.length ?? 0;
  const ownedWorksSet = new Set(ownedWorks);
  const ownedWorksCount = isTheaterWithWorks
    ? (book.includedWorks ?? []).filter((w) => ownedWorksSet.has(w)).length
    : 0;
  const hasPrice = price !== null && price > 0;

  return (
    <details
      className="book-card group rounded-lg border border-[#E6DFD3] bg-[#FFFDF9] transition-colors duration-200 hover:border-[#CBBFA9] open:border-[#CBBFA9] open:shadow-[0_6px_24px_rgba(30,27,24,0.05)]"
      data-book-id={book.id}
    >
      <summary className="focus-editorial flex items-center gap-4 rounded-lg px-4 py-3.5 sm:gap-5 sm:px-5 sm:py-4">
        {/* Book cover thumbnail */}
        <div className="relative h-[84px] w-14 shrink-0 overflow-hidden rounded-[3px] border border-[#E6DFD3] bg-[#EFE9DD] book-cover-frame sm:h-24 sm:w-16">
          {!imgError ? (
            <img
              src={book.coverImage}
              alt={book.coverAlt}
              width={64}
              height={96}
              loading={isLcpCandidate ? undefined : "lazy"}
              fetchPriority={isLcpCandidate ? "high" : undefined}
              decoding="async"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-between bg-gradient-to-b from-[#3E352D] to-[#26201B] p-1.5 text-center text-[#F3ECE0]">
              <span className="font-sans text-[7px] uppercase tracking-[0.12em] text-[#D8C7AF]">
                {book.language === "Latim" ? "Lat." : "Gr."}
              </span>
              <span className="font-display text-[10px] leading-tight font-semibold line-clamp-3">
                {book.title}
              </span>
              <span className="font-sans text-[7px] text-[#CBBFA9] line-clamp-1">
                {book.author}
              </span>
            </div>
          )}
          {/* Subtle spine highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-[3px] bg-gradient-to-r from-black/20 to-transparent"
          />
        </div>

        {/* Main horizontal metadata */}
        <div className="min-w-0 flex-1">
          {/* Top line: date + status */}
          <div className="mb-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-sans text-[11px] font-semibold tracking-[0.06em] uppercase text-[#9E3F2E] tabular-nums">
              {book.dateDisplay}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-sans text-[10px] font-medium tracking-[0.02em] ${
                isOwned
                  ? "bg-[#EDF3EE] text-[#3E5C45] border border-[#D4E2D7]"
                  : "bg-[#FBF4E6] text-[#9A6B2F] border border-[#ECDCB9]"
              }`}
            >
              {isOwned ? (
                <>
                  <Check className="h-2.5 w-2.5" strokeWidth={2.5} />
                  Na estante
                </>
              ) : (
                "Faltante"
              )}
            </span>
            {isTheaterWithWorks && (
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 font-sans text-[10px] font-medium tabular-nums border ${
                  ownedWorksCount === totalWorksCount
                    ? "border-[#D4E2D7] bg-[#EDF3EE]/70 text-[#3E5C45]"
                    : ownedWorksCount > 0
                      ? "border-[#E3C1BA] bg-[#F7ECE9] text-[#9E3F2E]"
                      : "border-[#E6DFD3] bg-[#F7F4EE] text-[#857B6E]"
                }`}
                title="Progresso individual das peças deste conjunto"
              >
                {ownedWorksCount}/{totalWorksCount} peças
              </span>
            )}
            {isPriority && (
              <span
                className="inline-flex items-center gap-1 rounded-full bg-[#F7ECE9] px-2 py-0.5 font-sans text-[10px] font-medium text-[#9E3F2E]"
                title="Marcado como prioridade"
              >
                <Star className="h-2.5 w-2.5 fill-[#9E3F2E]" />
                Prioridade
              </span>
            )}
            {hasPrice && (
              <span
                className="inline-flex items-center rounded-full border border-[#DDD3C3] bg-[#F4EFE5] px-2 py-0.5 font-sans text-[10.5px] font-semibold text-[#3A342D] tabular-nums"
                title="Estimativa manual de preço"
              >
                {formatBrl(price)}
              </span>
            )}
          </div>

          {/* Title (span, not heading, per a11y rules inside <summary>) */}
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="font-display text-[21px] leading-[1.15] font-semibold tracking-[-0.01em] text-[#1E1B18] sm:text-[23px]">
              {book.title}
            </span>
            <span className="font-sans text-[13px] font-normal text-[#5B5349]">
              {book.author}
            </span>
            <span className="hidden font-serif text-[13px] italic text-[#857B6E] md:inline">
              ({book.originalTitle})
            </span>
          </div>

          {/* Compact tags row */}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="rounded border border-[#E6DFD3] bg-[#F7F4EE] px-2 py-0.5 font-sans text-[11px] font-medium text-[#5B5349]">
              {book.language}
            </span>
            <span className="rounded border border-[#E6DFD3] bg-[#F7F4EE] px-2 py-0.5 font-sans text-[11px] font-medium text-[#5B5349]">
              {book.genre}
            </span>
            <span className="hidden rounded border border-[#E6DFD3] bg-[#FFFDF9] px-2 py-0.5 font-sans text-[11px] text-[#857B6E] sm:inline">
              {book.period}
            </span>
            {note.trim().length > 0 && (
              <span
                className="inline-flex items-center gap-1 font-sans text-[10px] text-[#857B6E]"
                title="Contém anotação pessoal"
              >
                <ScrollText className="h-3 w-3" />
                nota
              </span>
            )}
          </div>
        </div>

        {/* Disclosure indicator */}
        <div className="flex shrink-0 items-center gap-1.5 pl-1 text-[#857B6E] transition-colors group-hover:text-[#1E1B18]">
          <span className="hidden font-sans text-[11px] font-medium tracking-[0.02em] sm:inline group-open:hidden">
            Detalhes
          </span>
          <span className="hidden font-sans text-[11px] font-medium tracking-[0.02em] group-open:sm:inline">
            Recolher
          </span>
          <ChevronDown
            className="chevron-icon h-4 w-4"
            aria-hidden="true"
            strokeWidth={1.75}
          />
        </div>
      </summary>

      {/* Expandable body */}
      <div className="border-t border-[#EFE8DC] bg-[#FCF9F3]/70 px-4 py-5 sm:px-5 sm:py-6">
        <div className="grid gap-6 md:grid-cols-[1fr_240px]">
          {/* Left column: Literary description & included works */}
          <div className="space-y-4">
            <div className="md:hidden">
              <p className="font-serif text-[13px] italic text-[#857B6E]">
                Título original: {book.originalTitle}
              </p>
            </div>

            <div>
              <p className="mb-1.5 font-sans text-[10px] font-semibold tracking-[0.12em] uppercase text-[#857B6E]">
                Sobre a obra
              </p>
              <p className="font-serif text-[16px] leading-[1.68] text-[#2C2621]">
                {book.summary}
              </p>
            </div>

            <div className="rounded-md border border-[#E6DFD3] bg-[#FFFDF9] px-3.5 py-3">
              <p className="mb-1 flex items-center gap-1.5 font-sans text-[10px] font-semibold tracking-[0.12em] uppercase text-[#9E3F2E]">
                <BookOpen className="h-3 w-3" />
                Diálogo com a coleção
              </p>
              <p className="font-serif text-[14.5px] leading-[1.6] text-[#4E463D]">
                {book.collectionNote}
              </p>
            </div>

            {book.includedWorks && book.includedWorks.length > 0 && (
              <div>
                {isTheaterWithWorks ? (
                  <>
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="font-sans text-[10px] font-semibold tracking-[0.12em] uppercase text-[#857B6E]">
                        Peças deste conjunto
                        <span className="ml-2 font-medium normal-case tracking-normal text-[#5B5349] tabular-nums">
                          ({ownedWorksCount} de {totalWorksCount} na estante)
                        </span>
                      </p>
                      <button
                        type="button"
                        onClick={() => onToggleOwned(book.id)}
                        className="focus-editorial rounded px-1.5 py-0.5 font-sans text-[10.5px] font-medium text-[#9E3F2E] hover:bg-[#F7ECE9] cursor-pointer"
                      >
                        {ownedWorksCount === totalWorksCount
                          ? "Desmarcar todas"
                          : "Marcar todas"}
                      </button>
                    </div>
                    <ul className="grid gap-1.5 sm:grid-cols-2">
                      {book.includedWorks.map((work) => {
                        const checked = ownedWorksSet.has(work);
                        const checkboxId = `work-${book.id}-${work
                          .toLowerCase()
                          .normalize("NFD")
                          .replace(/[\u0300-\u036f]/g, "")
                          .replace(/[^a-z0-9]+/g, "-")
                          .replace(/^-|-$/g, "")}`;
                        return (
                          <li key={work}>
                            <label
                              htmlFor={checkboxId}
                              className={`focus-within:outline-2 focus-within:outline-[#9E3F2E] focus-within:outline-offset-1 flex cursor-pointer items-start gap-2 rounded-md border px-2.5 py-1.5 font-sans text-[12px] leading-snug transition-colors select-none ${
                                checked
                                  ? "border-[#D4E2D7] bg-[#EDF3EE] text-[#2F4835]"
                                  : "border-[#E6DFD3] bg-[#FFFDF9] text-[#4E463D] hover:border-[#CBBFA9]"
                              }`}
                            >
                              <input
                                id={checkboxId}
                                type="checkbox"
                                checked={checked}
                                onChange={() => onToggleWorkOwned(book.id, work)}
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 cursor-pointer accent-[#3E5C45]"
                              />
                              <span className={checked ? "font-medium" : ""}>{work}</span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                ) : (
                  <>
                    <p className="mb-2 font-sans text-[10px] font-semibold tracking-[0.12em] uppercase text-[#857B6E]">
                      Principais obras incluídas neste conjunto
                    </p>
                    <ul className="grid gap-1.5 sm:grid-cols-2">
                      {book.includedWorks.map((work) => (
                        <li
                          key={work}
                          className="flex items-start gap-2 font-sans text-[12.5px] text-[#4E463D]"
                        >
                          <span
                            aria-hidden="true"
                            className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-[#9E3F2E]"
                          />
                          <span>{work}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}

            {/* Thematic tags */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {book.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-[#E6DFD3] bg-[#F7F4EE] px-2.5 py-0.5 font-sans text-[11px] text-[#6B6257]"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>

          {/* Right column: Technical fiche & personal controls */}
          <div className="flex flex-col justify-between gap-4 border-t border-[#E6DFD3] pt-4 md:border-l md:border-t-0 md:pl-5 md:pt-0">
            <dl className="space-y-2.5 font-sans text-[12.5px]">
              <div>
                <dt className="text-[10px] font-semibold tracking-[0.1em] uppercase text-[#857B6E]">
                  Forma
                </dt>
                <dd className="mt-0.5 text-[#3A342D]">{book.form}</dd>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <dt className="text-[10px] font-semibold tracking-[0.1em] uppercase text-[#857B6E]">
                    Idioma
                  </dt>
                  <dd className="mt-0.5 text-[#3A342D]">{book.language}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold tracking-[0.1em] uppercase text-[#857B6E]">
                    Período
                  </dt>
                  <dd className="mt-0.5 text-[#3A342D]">{book.period}</dd>
                </div>
              </div>
            </dl>

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => onToggleOwned(book.id)}
                className={`focus-editorial flex w-full items-center justify-center gap-2 rounded-md border px-3 py-2 font-sans text-[12px] font-medium transition-colors cursor-pointer ${
                  isOwned
                    ? "border-[#D4E2D7] bg-[#EDF3EE] text-[#3E5C45] hover:bg-[#E1ECE3]"
                    : "border-[#1E1B18] bg-[#1E1B18] text-[#FFFDF9] hover:bg-[#352F29]"
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                {isOwned ? "Mover para Faltantes" : "Marcar como Na estante"}
              </button>

              <button
                type="button"
                onClick={() => onTogglePriority(book.id)}
                className={`focus-editorial flex w-full items-center justify-center gap-2 rounded-md border px-3 py-1.5 font-sans text-[12px] font-medium transition-colors cursor-pointer ${
                  isPriority
                    ? "border-[#E3C1BA] bg-[#F7ECE9] text-[#9E3F2E] hover:bg-[#F2DFDA]"
                    : "border-[#E6DFD3] bg-[#FFFDF9] text-[#5B5349] hover:border-[#CBBFA9] hover:text-[#1E1B18]"
                }`}
              >
                <Star
                  className={`h-3.5 w-3.5 ${isPriority ? "fill-[#9E3F2E]" : ""}`}
                />
                {isPriority ? "Remover prioridade" : "Marcar prioridade"}
              </button>

              <div className="pt-1">
                <label
                  htmlFor={`price-${book.id}`}
                  className="mb-1 block font-sans text-[10px] font-semibold tracking-[0.1em] uppercase text-[#857B6E]"
                >
                  Preço estimado (R$)
                </label>
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 font-sans text-[12px] font-medium text-[#857B6E]"
                  >
                    R$
                  </span>
                  <input
                    id={`price-${book.id}`}
                    type="text"
                    inputMode="decimal"
                    value={priceDraft}
                    onChange={(e) => handlePriceDraftChange(e.target.value)}
                    onBlur={handlePriceBlur}
                    placeholder="0,00"
                    className="focus-editorial w-full rounded-md border border-[#E6DFD3] bg-[#FFFDF9] py-1.5 pl-8 pr-7 font-sans text-[12.5px] text-[#1E1B18] tabular-nums placeholder:text-[#A49A8C] focus:border-[#9E3F2E]"
                  />
                  {priceDraft && (
                    <button
                      type="button"
                      onClick={handleClearPrice}
                      aria-label="Limpar preço estimado"
                      className="focus-editorial absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#857B6E] hover:text-[#1E1B18] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <p className="mt-1 font-sans text-[10.5px] leading-[1.35] text-[#857B6E]">
                  {hasIncludedWorks
                    ? "Estimativa total para adquirir todas as peças/obras deste card."
                    : "Estimativa manual para o seu planejamento de orçamento."}
                </p>
              </div>

              <div className="pt-1">
                <label
                  htmlFor={`note-${book.id}`}
                  className="mb-1 block font-sans text-[10px] font-semibold tracking-[0.1em] uppercase text-[#857B6E]"
                >
                  Anotações pessoais
                </label>
                <textarea
                  id={`note-${book.id}`}
                  value={note}
                  onChange={(e) => onNoteChange(book.id, e.target.value)}
                  rows={2}
                  placeholder="Ex.: edição desejada, lembretes..."
                  className="focus-editorial w-full resize-y rounded-md border border-[#E6DFD3] bg-[#FFFDF9] px-2.5 py-2 font-sans text-[12px] leading-relaxed text-[#2C2621] placeholder:text-[#A49A8C] focus:border-[#9E3F2E]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Editions & Buy links sections */}
        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#EFE8DC] pt-5 md:grid-cols-2">
          {/* Section 1: Known editions (including older/out-of-print) */}
          <div className="space-y-2.5">
            <div>
              <h3 className="flex items-center gap-1.5 font-sans text-[11px] font-semibold tracking-[0.1em] uppercase text-[#5B5349]">
                <Library className="h-3.5 w-3.5 text-[#9E3F2E]" />
                <span>Edições conhecidas</span>
                {book.knownEditions.length > 0 && (
                  <span className="rounded-full bg-[#EFE9DD] px-1.5 py-[1px] text-[10px] font-semibold text-[#6B6257] tabular-nums">
                    {book.knownEditions.length}
                  </span>
                )}
              </h3>
              <p className="mt-0.5 font-sans text-[11px] leading-[1.4] text-[#857B6E]">
                Inclui edições antigas ou esgotadas para busca em sebos e marketplaces.
              </p>
            </div>

            {book.knownEditions.length === 0 ? (
              <div className="rounded-md border border-dashed border-[#DDD3C3] bg-[#FFFDF9]/70 px-3.5 py-3.5 font-serif text-[13.5px] italic text-[#857B6E]">
                Nenhuma edição catalogada ainda. Será preenchido conforme pesquisarmos
                cada obra.
              </div>
            ) : (
              <ul className="space-y-2">
                {book.knownEditions.map((edition, idx) => (
                  <li
                    key={`${edition.publisher}-${edition.year}-${edition.title}-${idx}`}
                    className="rounded-md border border-[#E6DFD3] bg-[#FFFDF9] px-3.5 py-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <span className="font-serif text-[14.5px] font-medium leading-snug text-[#1E1B18]">
                        {edition.title}
                      </span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <VariantBadge variant={edition.variant} />
                        <span className="font-sans text-[11px] font-medium text-[#857B6E] tabular-nums">
                          {edition.year}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1 font-sans text-[11.5px] text-[#5B5349]">
                      {edition.publisher}
                      {edition.translator ? ` · Trad.: ${edition.translator}` : ""}
                    </p>
                    {edition.notes && (
                      <p className="mt-1 font-sans text-[11px] italic text-[#857B6E]">
                        {edition.notes}
                      </p>
                    )}
                    {edition.includedWorks && edition.includedWorks.length > 0 && (
                      <div className="mt-2 border-t border-[#F0EAE0] pt-2">
                        <p className="mb-1 font-sans text-[10px] font-semibold tracking-[0.06em] uppercase text-[#857B6E]">
                          Contém:
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {edition.includedWorks.map((work) => (
                            <span
                              key={work}
                              className="rounded border border-[#E6DFD3] bg-[#F7F4EE] px-1.5 py-0.5 font-sans text-[10.5px] text-[#4E463D]"
                            >
                              {work}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Section 2: Where to buy (new condition) */}
          <div className="space-y-2.5">
            <div>
              <h3 className="flex items-center gap-1.5 font-sans text-[11px] font-semibold tracking-[0.1em] uppercase text-[#5B5349]">
                <ShoppingBag className="h-3.5 w-3.5 text-[#3E5C45]" />
                <span>Onde comprar (novos)</span>
                {book.buyLinks.length > 0 && (
                  <span className="rounded-full bg-[#EFE9DD] px-1.5 py-[1px] text-[10px] font-semibold text-[#6B6257] tabular-nums">
                    {book.buyLinks.length}
                  </span>
                )}
              </h3>
              <p className="mt-0.5 font-sans text-[11px] leading-[1.4] text-[#857B6E]">
                Links de exemplares novos em livrarias, marketplaces ou site da editora.
              </p>
            </div>

            {book.buyLinks.length === 0 ? (
              <div className="rounded-md border border-dashed border-[#DDD3C3] bg-[#FFFDF9]/70 px-3.5 py-3.5 font-serif text-[13.5px] italic text-[#857B6E]">
                Nenhum link de compra (novo) adicionado ainda.
              </div>
            ) : (
              <ul className="space-y-2">
                {book.buyLinks.map((link, idx) => (
                  <li key={`${link.store}-${link.url}-${idx}`}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="focus-editorial group/link block rounded-md border border-[#E6DFD3] bg-[#FFFDF9] px-3.5 py-3 transition-colors hover:border-[#CBBFA9] hover:bg-[#FCF9F3]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-sans text-[12px] font-semibold text-[#1E1B18] group-hover/link:text-[#9E3F2E]">
                          {link.store}
                          <ExternalLink className="h-3 w-3 text-[#857B6E] group-hover/link:text-[#9E3F2E]" />
                        </span>
                        <VariantBadge variant={link.variant} />
                      </div>
                      <p className="mt-1 font-serif text-[13.5px] leading-snug text-[#4E463D]">
                        {link.editionTitle}
                      </p>
                      {link.notes && (
                        <p className="mt-1 font-sans text-[11px] italic text-[#857B6E]">
                          {link.notes}
                        </p>
                      )}
                      {link.includedWorks && link.includedWorks.length > 0 && (
                        <div className="mt-2 border-t border-[#F0EAE0] pt-2">
                          <p className="mb-1 font-sans text-[10px] font-semibold tracking-[0.06em] uppercase text-[#857B6E]">
                            Peças/obras nesta edição:
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {link.includedWorks.map((work) => (
                              <span
                                key={work}
                                className="rounded border border-[#E6DFD3] bg-[#F7F4EE] px-1.5 py-0.5 font-sans text-[10.5px] text-[#4E463D]"
                              >
                                {work}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </details>
  );
}
