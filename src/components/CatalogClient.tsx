"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Star,
  Download,
  Upload,
  ChevronsUpDown,
  RotateCcw,
  BookMarked,
  X,
} from "lucide-react";
import {
  GENRES,
  LANGUAGES,
  PERIODS,
  PERIOD_RANGES,
  type Book,
  type Genre,
  type Language,
  type Period,
} from "@/data/books";
import { formatBrl } from "@/lib/currency";
import BookCard from "./BookCard";

type StatusFilter = "missing" | "owned" | "all";

interface StoredState {
  ownedIds: string[];
  priorityIds: string[];
  notes: Record<string, string>;
  prices: Record<string, number>;
  ownedWorks: Record<string, string[]>;
  seededOwnedDefaults?: string[];
}

const STORAGE_KEY = "biblioteca-greco-romana-v1";

// Original v1 catalog defaults so newly added ownedDefault: true works
// (such as Anacreonte) auto-seed once for returning users without overwriting manual edits.
const LEGACY_V1_OWNED_DEFAULTS = [
  "iliada",
  "odisseia",
  "teogonia",
  "trabalhos-e-dias",
  "hinos-homericos",
  "escudo-de-hercules",
  "fabulas-esopo",
  "tragedias-esquilo",
  "tragedias-sofocles",
  "tragedias-euripides",
  "comedias-aristofanes",
  "alexandra-licofron",
  "argonauticas-apolonio",
  "eneida",
  "metamorfoses-ovidio",
  "quereas-e-calirroe",
  "satyricon",
  "biblioteca-mitologica-apolodoro",
  "efesiacas",
  "asno-de-ouro-apuleio",
  "dafnis-e-cloe",
];

interface TimelineSectionMeta {
  id: string;
  label: string;
  range: string;
}

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function getTimelineSection(
  period: Period,
  periodFilter: "all" | Period
): TimelineSectionMeta {
  switch (period) {
    case "Arcaico":
      return { id: "arcaico", label: "Período Arcaico", range: PERIOD_RANGES.Arcaico };
    case "Clássico":
      return { id: "classico", label: "Período Clássico", range: PERIOD_RANGES.Clássico };
    case "Helenístico":
      if (periodFilter === "Helenístico") {
        return {
          id: "helenistico",
          label: "Período Helenístico",
          range: PERIOD_RANGES.Helenístico,
        };
      }
      return {
        id: "helenistico-republica",
        label: "Período Helenístico & República Romana",
        range: "IV – I a.C.",
      };
    case "República Romana":
      if (periodFilter === "República Romana") {
        return {
          id: "republica",
          label: "República Romana",
          range: PERIOD_RANGES["República Romana"],
        };
      }
      return {
        id: "helenistico-republica",
        label: "Período Helenístico & República Romana",
        range: "IV – I a.C.",
      };
    case "Império Romano":
      return {
        id: "imperio",
        label: "Império Romano",
        range: PERIOD_RANGES["Império Romano"],
      };
    case "Antiguidade Tardia":
      return {
        id: "tardia",
        label: "Antiguidade Tardia",
        range: PERIOD_RANGES["Antiguidade Tardia"],
      };
  }
}

function isTheaterBook(book: Book): boolean {
  return (
    book.genre === "Teatro" &&
    Array.isArray(book.includedWorks) &&
    book.includedWorks.length > 0
  );
}

function buildDefaultState(books: Book[]): StoredState {
  const notes: Record<string, string> = {};
  const ownedWorks: Record<string, string[]> = {};
  const ownedIds: string[] = [];

  for (const b of books) {
    if (b.defaultNote) {
      notes[b.id] = b.defaultNote;
    }
    if (b.ownedDefault) {
      ownedIds.push(b.id);
      if (isTheaterBook(b) && b.includedWorks) {
        ownedWorks[b.id] = [...b.includedWorks];
      }
    }
  }
  return {
    ownedIds,
    priorityIds: ["tebaida-estacio"],
    notes,
    prices: {},
    ownedWorks,
    seededOwnedDefaults: books.filter((b) => b.ownedDefault).map((b) => b.id),
  };
}

function sanitizeOwnedWorks(
  rawOwnedWorks: unknown,
  ownedIds: string[],
  booksById: Map<string, Book>
): { ownedWorks: Record<string, string[]>; ownedIds: string[] } {
  const ownedSet = new Set(ownedIds);
  const cleanWorks: Record<string, string[]> = {};
  const hasRawObject =
    rawOwnedWorks !== null &&
    typeof rawOwnedWorks === "object" &&
    !Array.isArray(rawOwnedWorks);

  for (const [bookId, book] of booksById.entries()) {
    if (!isTheaterBook(book) || !book.includedWorks) continue;

    if (hasRawObject && Object.prototype.hasOwnProperty.call(rawOwnedWorks, bookId)) {
      const candidate = (rawOwnedWorks as Record<string, unknown>)[bookId];
      if (Array.isArray(candidate)) {
        const validWorks = new Set(book.includedWorks);
        const deduped = Array.from(
          new Set(
            candidate.filter(
              (w): w is string => typeof w === "string" && validWorks.has(w)
            )
          )
        );
        if (deduped.length > 0) {
          cleanWorks[bookId] = deduped;
        }
        // Keep card owned state strictly synced with checked plays
        if (deduped.length === book.includedWorks.length) {
          ownedSet.add(bookId);
        } else {
          ownedSet.delete(bookId);
        }
        continue;
      }
    }

    // Backward compatibility: if no ownedWorks entry exists yet and the card is owned,
    // mark all plays as owned automatically.
    if (ownedSet.has(bookId)) {
      cleanWorks[bookId] = [...book.includedWorks];
    }
  }

  return { ownedWorks: cleanWorks, ownedIds: Array.from(ownedSet) };
}

interface CatalogClientProps {
  books: Book[];
}

export default function CatalogClient({ books }: CatalogClientProps) {
  const orderedBooks = useMemo(
    () => [...books].sort((a, b) => a.yearSort - b.yearSort),
    [books]
  );
  const defaultState = useMemo(() => buildDefaultState(orderedBooks), [orderedBooks]);

  const [ownedIds, setOwnedIds] = useState<string[]>(defaultState.ownedIds);
  const [priorityIds, setPriorityIds] = useState<string[]>(defaultState.priorityIds);
  const [notes, setNotes] = useState<Record<string, string>>(defaultState.notes);
  const [prices, setPrices] = useState<Record<string, number>>(defaultState.prices);
  const [ownedWorks, setOwnedWorks] = useState<Record<string, string[]>>(
    defaultState.ownedWorks
  );
  const [seededOwnedDefaults, setSeededOwnedDefaults] = useState<string[]>(
    defaultState.seededOwnedDefaults ?? []
  );
  const [hydrated, setHydrated] = useState(false);

  const booksById = useMemo(
    () => new Map(orderedBooks.map((b) => [b.id, b])),
    [orderedBooks]
  );

  // Filters
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("missing");
  const [searchQuery, setSearchQuery] = useState("");
  const [languageFilter, setLanguageFilter] = useState<"all" | Language>("all");
  const [genreFilter, setGenreFilter] = useState<"all" | Genre>("all");
  const [periodFilter, setPeriodFilter] = useState<"all" | Period>("all");
  const [onlyPriority, setOnlyPriority] = useState(false);

  const [allExpanded, setAllExpanded] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const listRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Hydrate personal state from localStorage after mount (avoid SSR mismatch)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredState>;
        const alreadySeeded = new Set(
          Array.isArray(parsed.seededOwnedDefaults)
            ? parsed.seededOwnedDefaults.filter((id): id is string => typeof id === "string")
            : LEGACY_V1_OWNED_DEFAULTS
        );
        const baseOwnedIds = Array.isArray(parsed.ownedIds)
          ? parsed.ownedIds.filter((id): id is string => typeof id === "string" && booksById.has(id))
          : defaultState.ownedIds;
        const mergedOwnedIds = [...baseOwnedIds];
        const mergedOwnedSet = new Set(mergedOwnedIds);
        for (const book of orderedBooks) {
          if (book.ownedDefault && !alreadySeeded.has(book.id)) {
            if (!mergedOwnedSet.has(book.id)) {
              mergedOwnedIds.push(book.id);
              mergedOwnedSet.add(book.id);
            }
            alreadySeeded.add(book.id);
          }
        }
        setSeededOwnedDefaults(Array.from(alreadySeeded));

        const synced = sanitizeOwnedWorks(parsed.ownedWorks, mergedOwnedIds, booksById);
        setOwnedIds(synced.ownedIds);
        setOwnedWorks(synced.ownedWorks);

        if (Array.isArray(parsed.priorityIds)) {
          setPriorityIds(
            parsed.priorityIds.filter((id): id is string => typeof id === "string" && booksById.has(id))
          );
        }
        if (parsed.notes && typeof parsed.notes === "object") {
          setNotes(parsed.notes);
        }
        if (parsed.prices && typeof parsed.prices === "object") {
          const cleanPrices: Record<string, number> = {};
          for (const [k, v] of Object.entries(parsed.prices)) {
            if (booksById.has(k) && typeof v === "number" && Number.isFinite(v) && v > 0) {
              cleanPrices[k] = Math.round(v * 100) / 100;
            }
          }
          setPrices(cleanPrices);
        }
      }
    } catch {
      // Ignore malformed storage and keep defaults
    } finally {
      setHydrated(true);
    }
  }, [booksById, defaultState.ownedIds, orderedBooks]);

  // Persist changes to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: StoredState = {
        ownedIds,
        priorityIds,
        notes,
        prices,
        ownedWorks,
        seededOwnedDefaults,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [hydrated, ownedIds, priorityIds, notes, prices, ownedWorks, seededOwnedDefaults]);

  const ownedSet = useMemo(() => new Set(ownedIds), [ownedIds]);
  const prioritySet = useMemo(() => new Set(priorityIds), [priorityIds]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const toggleOwned = (id: string) => {
    const book = booksById.get(id);
    const willBeOwned = !ownedSet.has(id);

    setOwnedIds((prev) => {
      if (willBeOwned) {
        return prev.includes(id) ? prev : [...prev, id];
      }
      return prev.filter((item) => item !== id);
    });

    if (book && isTheaterBook(book) && book.includedWorks) {
      setOwnedWorks((prev) => {
        if (willBeOwned) {
          return { ...prev, [id]: [...book.includedWorks!] };
        }
        if (!(id in prev)) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  const toggleWorkOwned = (bookId: string, work: string) => {
    const book = booksById.get(bookId);
    if (!book || !isTheaterBook(book) || !book.includedWorks) return;

    const currentWorks = ownedWorks[bookId] ?? [];
    const exists = currentWorks.includes(work);
    const updatedWorks = exists
      ? currentWorks.filter((item) => item !== work)
      : [...currentWorks, work];
    const allSelected = updatedWorks.length === book.includedWorks.length;
    const wasOwned = ownedSet.has(bookId);

    setOwnedWorks((prev) => {
      if (updatedWorks.length === 0) {
        if (!(bookId in prev)) return prev;
        const next = { ...prev };
        delete next[bookId];
        return next;
      }
      return { ...prev, [bookId]: updatedWorks };
    });

    setOwnedIds((prev) => {
      if (allSelected) {
        return prev.includes(bookId) ? prev : [...prev, bookId];
      }
      return prev.filter((item) => item !== bookId);
    });

    if (!wasOwned && allSelected) {
      showToast(`Todas as peças de ${book.author} marcadas — movido para Na estante.`);
    } else if (wasOwned && !allSelected) {
      showToast(`Peça desmarcada em ${book.author} — movido para Faltantes.`);
    }
  };

  const togglePriority = (id: string) => {
    setPriorityIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleNoteChange = (id: string, value: string) => {
    setNotes((prev) => ({ ...prev, [id]: value }));
  };

  const handlePriceChange = (id: string, value: number | null) => {
    setPrices((prev) => {
      if (value === null || !Number.isFinite(value) || value <= 0) {
        if (!(id in prev)) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      }
      const rounded = Math.round(value * 100) / 100;
      if (prev[id] === rounded) return prev;
      return { ...prev, [id]: rounded };
    });
  };

  const handleToggleAll = () => {
    const container = listRef.current;
    if (!container) return;
    const items = container.querySelectorAll<HTMLDetailsElement>("details.book-card");
    const nextOpen = !allExpanded;
    items.forEach((el) => {
      el.open = nextOpen;
    });
    setAllExpanded(nextOpen);
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setLanguageFilter("all");
    setGenreFilter("all");
    setPeriodFilter("all");
    setOnlyPriority(false);
  };

  const handleExport = () => {
    const payload: StoredState = {
      ownedIds,
      priorityIds,
      notes,
      prices,
      ownedWorks,
      seededOwnedDefaults,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "biblioteca-greco-romana.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Backup JSON exportado.");
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<StoredState>;
        const validIds = new Set(books.map((b) => b.id));
        const baseOwnedIds = Array.isArray(parsed.ownedIds)
          ? parsed.ownedIds.filter(
              (id): id is string => typeof id === "string" && validIds.has(id)
            )
          : ownedIds;
        const synced = sanitizeOwnedWorks(parsed.ownedWorks, baseOwnedIds, booksById);
        setOwnedIds(synced.ownedIds);
        setOwnedWorks(synced.ownedWorks);
        if (Array.isArray(parsed.priorityIds)) {
          setPriorityIds(parsed.priorityIds.filter((id) => validIds.has(id)));
        }
        if (parsed.notes && typeof parsed.notes === "object") {
          const cleanNotes: Record<string, string> = {};
          for (const [k, v] of Object.entries(parsed.notes)) {
            if (validIds.has(k) && typeof v === "string") {
              cleanNotes[k] = v;
            }
          }
          setNotes(cleanNotes);
        }
        if (parsed.prices && typeof parsed.prices === "object") {
          const cleanPrices: Record<string, number> = {};
          for (const [k, v] of Object.entries(parsed.prices)) {
            if (
              validIds.has(k) &&
              typeof v === "number" &&
              Number.isFinite(v) &&
              v > 0
            ) {
              cleanPrices[k] = Math.round(v * 100) / 100;
            }
          }
          setPrices(cleanPrices);
        }
        showToast("Coleção importada com sucesso.");
      } catch {
        showToast("Arquivo JSON inválido.");
      } finally {
        event.target.value = "";
      }
    };
    reader.readAsText(file);
  };

  // Counts for top tabs and progress
  const totalCount = orderedBooks.length;
  const ownedCount = orderedBooks.filter((b) => ownedSet.has(b.id)).length;
  const missingCount = totalCount - ownedCount;
  const progressPct = totalCount > 0 ? Math.round((ownedCount / totalCount) * 100) : 0;

  const hasSecondaryFilters =
    searchQuery.trim().length > 0 ||
    languageFilter !== "all" ||
    genreFilter !== "all" ||
    periodFilter !== "all" ||
    onlyPriority;

  // Budget calculations (always grounded on valid book IDs)
  const { totalBudget, pricedCount, missingBudget } = useMemo(() => {
    let total = 0;
    let count = 0;
    let missing = 0;
    for (const book of orderedBooks) {
      const value = prices[book.id];
      if (typeof value === "number" && Number.isFinite(value) && value > 0) {
        total += value;
        count += 1;
        if (!ownedSet.has(book.id)) {
          missing += value;
        }
      }
    }
    return {
      totalBudget: Math.round(total * 100) / 100,
      pricedCount: count,
      missingBudget: Math.round(missing * 100) / 100,
    };
  }, [orderedBooks, prices, ownedSet]);

  // Filtered chronological list
  const filteredBooks = useMemo(() => {
    const q = normalizeText(searchQuery.trim());
    return orderedBooks.filter((b) => {
      const isOwned = ownedSet.has(b.id);
      if (statusFilter === "missing" && isOwned) return false;
      if (statusFilter === "owned" && !isOwned) return false;
      if (languageFilter !== "all" && b.language !== languageFilter) return false;
      if (genreFilter !== "all" && b.genre !== genreFilter) return false;
      if (periodFilter !== "all" && b.period !== periodFilter) return false;
      if (onlyPriority && !prioritySet.has(b.id)) return false;

      if (q) {
        const editionTokens = b.knownEditions.flatMap((ed) => [
          ed.title,
          ed.publisher,
          ed.year,
          ed.variant,
          ed.translator ?? "",
          ed.notes ?? "",
          ...(ed.includedWorks ?? []),
        ]);
        const linkTokens = b.buyLinks.flatMap((link) => [
          link.store,
          link.editionTitle,
          link.variant,
          link.notes ?? "",
          ...(link.includedWorks ?? []),
        ]);
        const haystack = normalizeText(
          [
            b.title,
            b.originalTitle,
            b.author,
            b.summary,
            b.collectionNote,
            b.dateDisplay,
            b.genre,
            b.language,
            b.period,
            ...b.tags,
            ...(b.includedWorks ?? []),
            ...editionTokens,
            ...linkTokens,
          ].join(" ")
        );
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [
    orderedBooks,
    ownedSet,
    prioritySet,
    statusFilter,
    searchQuery,
    languageFilter,
    genreFilter,
    periodFilter,
    onlyPriority,
  ]);

  const filteredBudget = useMemo(() => {
    let sum = 0;
    for (const book of filteredBooks) {
      const value = prices[book.id];
      if (typeof value === "number" && Number.isFinite(value) && value > 0) {
        sum += value;
      }
    }
    return Math.round(sum * 100) / 100;
  }, [filteredBooks, prices]);

  // Keep Expand/Collapse All button synced when filtered list changes or user toggles individual <details>
  useEffect(() => {
    const container = listRef.current;
    const syncExpandedState = () => {
      if (!container) {
        setAllExpanded(false);
        return;
      }
      const items = container.querySelectorAll<HTMLDetailsElement>("details.book-card");
      setAllExpanded(items.length > 0 && Array.from(items).every((el) => el.open));
    };

    syncExpandedState();
    if (!container) return;

    container.addEventListener("toggle", syncExpandedState, true);
    return () => container.removeEventListener("toggle", syncExpandedState, true);
  }, [filteredBooks]);

  // Group into monotonic chronological sections so React keys never collide
  const groupedSections = useMemo(() => {
    const groups: { meta: TimelineSectionMeta; items: Book[] }[] = [];
    for (const book of filteredBooks) {
      const meta = getTimelineSection(book.period, periodFilter);
      const last = groups[groups.length - 1];
      if (!last || last.meta.id !== meta.id) {
        groups.push({ meta, items: [book] });
      } else {
        last.items.push(book);
      }
    }
    return groups;
  }, [filteredBooks, periodFilter]);

  // Track global index so only the first 2 visible covers get fetchPriority="high"
  let renderedIndex = 0;

  return (
    <div className="min-h-screen bg-[#F7F4EE]">
      {/* Editorial top ornament */}
      <div className="h-[3px] w-full bg-gradient-to-r from-[#E6DFD3] via-[#9E3F2E] to-[#E6DFD3]" />

      {/* Header */}
      <header className="mx-auto max-w-[960px] px-4 pb-8 pt-10 sm:px-6 sm:pt-14">
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="mb-2.5 flex items-center gap-2 font-sans text-[11px] font-semibold tracking-[0.16em] uppercase text-[#9E3F2E]">
              <BookMarked className="h-3.5 w-3.5" strokeWidth={1.8} />
              Catálogo Cronológico &bull; Antiguidade Greco-Romana
            </p>
            <h1 className="font-display text-[40px] leading-[1.05] font-semibold tracking-[-0.02em] text-[#1E1B18] sm:text-[52px]">
              Biblioteca de Ficção Clássica
            </h1>
            <p className="mt-3 max-w-[520px] font-serif text-[16.5px] leading-[1.6] text-[#5B5349]">
              Mapa pessoal de literatura clássica grega e latina — epopeias, romances,
              teatro, lírica, elegia, sátira, fábulas e mitografia — de Homero (c. 750 a.C.)
              a Coluto (c. 500 d.C.).
            </p>
          </div>

          {/* Minimalist collection progress & budget */}
          <div className="grid w-full shrink-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:w-[440px]">
            <div className="rounded-lg border border-[#E6DFD3] bg-[#FFFDF9] px-4 py-3">
              <div className="flex items-baseline justify-between font-sans">
                <span className="text-[11px] font-semibold tracking-[0.08em] uppercase text-[#857B6E]">
                  Progresso
                </span>
                <span className="text-[15px] font-semibold text-[#1E1B18] tabular-nums">
                  {progressPct}%
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#ECE5D8]">
                <div
                  className="h-full rounded-full bg-[#3E5C45] transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="mt-2 font-sans text-[11.5px] text-[#5B5349] tabular-nums">
                <span className="font-medium text-[#3E5C45]">{ownedCount} na estante</span>
                {" · "}
                <span className="font-medium text-[#9A6B2F]">{missingCount} faltantes</span>
              </p>
            </div>

            <div className="flex flex-col justify-between rounded-lg border border-[#E6DFD3] bg-[#FFFDF9] px-4 py-3">
              <span className="font-sans text-[11px] font-semibold tracking-[0.08em] uppercase text-[#857B6E]">
                Orçamento Total
              </span>
              <p className="mt-1 font-display text-[26px] leading-none font-semibold text-[#1E1B18] tabular-nums">
                {formatBrl(totalBudget)}
              </p>
              <p className="mt-2 font-sans text-[11.5px] text-[#5B5349] tabular-nums">
                {pricedCount} {pricedCount === 1 ? "obra precificada" : "obras precificadas"}
                {pricedCount > 0 && missingBudget !== totalBudget && (
                  <>
                    {" · "}
                    <span className="text-[#9A6B2F]">
                      Faltantes: {formatBrl(missingBudget)}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>
        </div>

        <div className="editorial-rule mt-8 h-px w-full" aria-hidden="true" />
      </header>

      {/* Sticky controls & filter bar */}
      <div className="sticky top-0 z-20 border-b border-[#E6DFD3]/90 sticky-controls">
        <div className="mx-auto max-w-[960px] px-4 py-3.5 sm:px-6">
          {/* Row 1: Status tabs + Search */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div
              role="tablist"
              aria-label="Filtrar por status na coleção"
              className="inline-flex rounded-md border border-[#E6DFD3] bg-[#EFE9DD] p-0.5 self-start"
            >
              {(
                [
                  { id: "missing", label: "Faltantes", count: missingCount },
                  { id: "owned", label: "Na estante", count: ownedCount },
                  { id: "all", label: "Todos", count: totalCount },
                ] as const
              ).map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStatusFilter(tab.id)}
                    className={`focus-editorial inline-flex items-center gap-1.5 rounded-[5px] px-3 py-1.5 font-sans text-[12px] font-medium transition-all cursor-pointer ${
                      active
                        ? "bg-[#FFFDF9] text-[#1E1B18] shadow-[0_1px_2px_rgba(30,27,24,0.08)]"
                        : "text-[#5B5349] hover:text-[#1E1B18]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-[1px] text-[10.5px] tabular-nums ${
                        active
                          ? "bg-[#F7ECE9] text-[#9E3F2E]"
                          : "bg-[#E6DFD3]/70 text-[#6B6257]"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative flex-1 md:max-w-[340px]">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#857B6E]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar título, autor, tag ou obra..."
                aria-label="Buscar no catálogo"
                className="focus-editorial w-full rounded-md border border-[#E6DFD3] bg-[#FFFDF9] py-1.5 pl-9 pr-8 font-sans text-[13px] text-[#1E1B18] placeholder:text-[#968C7E] focus:border-[#9E3F2E]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Limpar busca"
                  className="focus-editorial absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#857B6E] hover:text-[#1E1B18] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Row 2: Combinable filters */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <select
              value={languageFilter}
              onChange={(e) => setLanguageFilter(e.target.value as "all" | Language)}
              aria-label="Filtrar por idioma"
              className="focus-editorial rounded-md border border-[#E6DFD3] bg-[#FFFDF9] px-2.5 py-1.5 font-sans text-[12px] text-[#3A342D] hover:border-[#CBBFA9] cursor-pointer"
            >
              <option value="all">Idioma: Todos</option>
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>

            <select
              value={genreFilter}
              onChange={(e) => setGenreFilter(e.target.value as "all" | Genre)}
              aria-label="Filtrar por gênero"
              className="focus-editorial rounded-md border border-[#E6DFD3] bg-[#FFFDF9] px-2.5 py-1.5 font-sans text-[12px] text-[#3A342D] hover:border-[#CBBFA9] cursor-pointer"
            >
              <option value="all">Gênero: Todos</option>
              {GENRES.map((genre) => (
                <option key={genre} value={genre}>
                  {genre}
                </option>
              ))}
            </select>

            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value as "all" | Period)}
              aria-label="Filtrar por período"
              className="focus-editorial rounded-md border border-[#E6DFD3] bg-[#FFFDF9] px-2.5 py-1.5 font-sans text-[12px] text-[#3A342D] hover:border-[#CBBFA9] cursor-pointer"
            >
              <option value="all">Período: Todos</option>
              {PERIODS.map((period) => (
                <option key={period} value={period}>
                  {period}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setOnlyPriority((prev) => !prev)}
              aria-pressed={onlyPriority}
              className={`focus-editorial inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-sans text-[12px] font-medium transition-colors cursor-pointer ${
                onlyPriority
                  ? "border-[#E3C1BA] bg-[#F7ECE9] text-[#9E3F2E]"
                  : "border-[#E6DFD3] bg-[#FFFDF9] text-[#5B5349] hover:border-[#CBBFA9] hover:text-[#1E1B18]"
              }`}
            >
              <Star className={`h-3 w-3 ${onlyPriority ? "fill-[#9E3F2E]" : ""}`} />
              Prioridades
            </button>

            {hasSecondaryFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="focus-editorial inline-flex items-center gap-1 rounded-md px-2 py-1.5 font-sans text-[12px] font-medium text-[#9E3F2E] hover:bg-[#F7ECE9] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Limpar filtros
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main catalog content */}
      <main className="mx-auto max-w-[960px] px-4 pb-20 pt-6 sm:px-6">
        {/* Toolbar row above list */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="font-sans text-[12.5px] text-[#5B5349]">
            Exibindo{" "}
            <strong className="font-semibold text-[#1E1B18] tabular-nums">
              {filteredBooks.length}
            </strong>{" "}
            {filteredBooks.length === 1 ? "obra" : "obras"}
            <span className="mx-2 text-[#CBBFA9]">&bull;</span>
            <span className="text-[#857B6E]">
              Ordem cronológica (mais antigo &rarr; mais novo)
            </span>
            {filteredBudget > 0 && filteredBudget !== totalBudget && (
              <>
                <span className="mx-2 text-[#CBBFA9]">&bull;</span>
                <span className="font-medium text-[#5B5349] tabular-nums">
                  Subtotal filtrado: {formatBrl(filteredBudget)}
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleAll}
              aria-expanded={allExpanded}
              disabled={filteredBooks.length === 0}
              className="focus-editorial inline-flex items-center gap-1.5 rounded-md border border-[#E6DFD3] bg-[#FFFDF9] px-2.5 py-1 font-sans text-[11.5px] font-medium text-[#5B5349] transition-colors hover:border-[#CBBFA9] hover:text-[#1E1B18] disabled:opacity-40 cursor-pointer"
            >
              <ChevronsUpDown className="h-3.5 w-3.5" />
              {allExpanded ? "Recolher todos" : "Expandir todos"}
            </button>

            <button
              type="button"
              onClick={handleExport}
              className="focus-editorial inline-flex items-center gap-1.5 rounded-md border border-[#E6DFD3] bg-[#FFFDF9] px-2.5 py-1 font-sans text-[11.5px] font-medium text-[#5B5349] transition-colors hover:border-[#CBBFA9] hover:text-[#1E1B18] cursor-pointer"
              title="Baixar marcações e notas em JSON"
            >
              <Download className="h-3 w-3" />
              Exportar
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="focus-editorial inline-flex items-center gap-1.5 rounded-md border border-[#E6DFD3] bg-[#FFFDF9] px-2.5 py-1 font-sans text-[11.5px] font-medium text-[#5B5349] transition-colors hover:border-[#CBBFA9] hover:text-[#1E1B18] cursor-pointer"
              title="Restaurar marcações e notas de um arquivo JSON"
            >
              <Upload className="h-3 w-3" />
              Importar
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImport}
              className="hidden"
            />
          </div>
        </div>

        {/* Chronological list grouped with subtle period dividers */}
        {filteredBooks.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#D6CBB8] bg-[#FFFDF9] px-6 py-16 text-center">
            <p className="font-display text-[26px] font-semibold text-[#1E1B18]">
              Nenhuma obra encontrada
            </p>
            <p className="mt-2 font-serif text-[15px] text-[#5B5349]">
              Ajuste os filtros ou a busca para visualizar outros títulos da linha do tempo.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {hasSecondaryFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="focus-editorial inline-flex items-center gap-1.5 rounded-md border border-[#1E1B18] bg-[#1E1B18] px-4 py-2 font-sans text-[12px] font-medium text-[#FFFDF9] hover:bg-[#352F29] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Limpar filtros
                </button>
              )}
              {statusFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => setStatusFilter("all")}
                  className="focus-editorial inline-flex items-center gap-1.5 rounded-md border border-[#E6DFD3] bg-[#FFFDF9] px-4 py-2 font-sans text-[12px] font-medium text-[#3A342D] hover:border-[#CBBFA9] hover:text-[#1E1B18] cursor-pointer"
                >
                  Ver todas as obras
                </button>
              )}
            </div>
          </div>
        ) : (
          <div ref={listRef} className="space-y-8">
            {groupedSections.map((group, idx) => (
              <section
                key={`${group.meta.id}-${idx}`}
                aria-label={group.meta.label}
              >
                <div className="mb-3.5 flex items-center gap-3">
                  <h2 className="shrink-0 font-sans text-[11px] font-semibold tracking-[0.16em] uppercase text-[#6B6257]">
                    {group.meta.label}
                  </h2>
                  <span className="shrink-0 font-serif text-[13px] italic text-[#968C7E]">
                    {group.meta.range}
                  </span>
                  <div className="h-px flex-1 bg-[#E6DFD3]" aria-hidden="true" />
                  <span className="shrink-0 font-sans text-[10.5px] text-[#968C7E] tabular-nums">
                    {group.items.length} {group.items.length === 1 ? "título" : "títulos"}
                  </span>
                </div>

                <div className="flex flex-col gap-3">
                  {group.items.map((book) => {
                    const isLcpCandidate = renderedIndex < 2;
                    renderedIndex += 1;
                    return (
                      <BookCard
                        key={book.id}
                        book={book}
                        isOwned={ownedSet.has(book.id)}
                        isPriority={prioritySet.has(book.id)}
                        note={notes[book.id] ?? ""}
                        price={prices[book.id] ?? null}
                        ownedWorks={ownedWorks[book.id] ?? []}
                        isLcpCandidate={isLcpCandidate}
                        onToggleOwned={toggleOwned}
                        onToggleWorkOwned={toggleWorkOwned}
                        onTogglePriority={togglePriority}
                        onNoteChange={handleNoteChange}
                        onPriceChange={handlePriceChange}
                      />
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E6DFD3] bg-[#F2ECE1]/60">
        <div className="mx-auto flex max-w-[960px] flex-col items-center justify-between gap-2 px-4 py-6 text-center font-sans text-[11.5px] text-[#7A7165] sm:flex-row sm:px-6 sm:text-left">
          <p>
            Biblioteca de Ficção Clássica &bull; As marcações e anotações são salvas
            localmente no seu navegador.
          </p>
          <p className="text-[#968C7E]">
            Próxima etapa: pesquisa e avaliação de traduções em português.
          </p>
        </div>
      </footer>

      {/* Toast notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-md border border-[#1E1B18] bg-[#1E1B18] px-4 py-2.5 font-sans text-[12px] font-medium text-[#FFFDF9] shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
