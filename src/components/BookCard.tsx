"use client";

import { useState } from "react";
import { Check, ChevronDown, Star, BookOpen, ScrollText } from "lucide-react";
import type { Book } from "@/data/books";

interface BookCardProps {
  book: Book;
  isOwned: boolean;
  isPriority: boolean;
  note: string;
  isLcpCandidate?: boolean;
  onToggleOwned: (id: string) => void;
  onTogglePriority: (id: string) => void;
  onNoteChange: (id: string, value: string) => void;
}

export default function BookCard({
  book,
  isOwned,
  isPriority,
  note,
  isLcpCandidate = false,
  onToggleOwned,
  onTogglePriority,
  onNoteChange,
}: BookCardProps) {
  const [imgError, setImgError] = useState(false);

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
            {isPriority && (
              <span
                className="inline-flex items-center gap-1 rounded-full bg-[#F7ECE9] px-2 py-0.5 font-sans text-[10px] font-medium text-[#9E3F2E]"
                title="Marcado como prioridade"
              >
                <Star className="h-2.5 w-2.5 fill-[#9E3F2E]" />
                Prioridade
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
      </div>
    </details>
  );
}
