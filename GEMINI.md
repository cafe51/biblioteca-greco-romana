# Biblioteca de Ficção Clássica

Catálogo cronológico pessoal de literatura clássica da Antiguidade Greco-Romana (c. 750 a.C. – c. 500 d.C.), com estética claro editorial e deploy na Vercel.

## Stack
- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS v4
- Ícones: `lucide-react`
- Fontes (`next/font/google`): `Cormorant Garamond`, `Newsreader`, `Inter`

## Estrutura Principal
- `src/data/books.ts`: lista canônica de 82 obras (ordenada por `yearSort` crescente), gêneros (`Epopeia`, `Romance`, `Teatro`, `Poesia & Epílio`, `Poesia Lírica & Elegia`, `Sátira, Epigrama & Prosa`, `Fábulas`, `Mitografia`), períodos, metadados literários e os campos `knownEditions` (edições em `PT-BR`/`PT-PT`/`EN`, incluindo antigas/esgotadas) e `buyLinks` (links para exemplares novos, ambos suportando `includedWorks` para teatro).
- `src/lib/currency.ts`: formatação e parsing de valores em BRL (`formatBrl`, `formatBrlInput`, `parseBrlInput`).
- `src/components/CatalogClient.tsx`: filtros combináveis (status, busca sem acentos, idioma, gênero, período, prioridade), divisores cronológicos monotônicos, card de **Orçamento Total**, exportar/importar JSON e persistência em `localStorage` (`biblioteca-greco-romana-v1`, incluindo `prices`, `ownedWorks` sincronizado com peças de teatro e `seededOwnedDefaults` para retrocompatibilidade).
- `src/components/BookCard.tsx`: cards horizontais minimalistas expansíveis (`<details>`/`<summary>`) com preço estimado manual, checkboxes individuais por peça nos cards de `Teatro`, anotações e seções separadas de edições conhecidas e onde comprar.
- `public/covers/<id>.jpg`: capas reais locais de cada obra.
- `scripts/fetch_covers.py`: script para baixar e validar capas (Open Library → Google Books → Wikimedia Commons).

## Comandos
- Dev: `npm run dev`
- Checar tipos: `npx tsc --noEmit`
- Build de produção: `npm run build`
- Baixar capas faltantes: `python3 scripts/fetch_covers.py --only-missing`

## Convenções
- Ao adicionar uma nova obra em `src/data/books.ts`, manter ordem cronológica (`yearSort`), usar slug único em `id`, inicializar `knownEditions: []` e `buyLinks: []`, e adicionar a capa correspondente em `public/covers/<id>.jpg`.
- Ao preencher `knownEditions` ou `buyLinks` para peças de teatro, sempre listar em `includedWorks` quais peças cada edição/link contém.
