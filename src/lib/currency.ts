const brlFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatBrl(value: number): string {
  return brlFormatter.format(value);
}

export function formatBrlInput(value: number): string {
  return value.toFixed(2).replace(".", ",");
}

export function parseBrlInput(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s+/g, "").replace(/^R\$/i, "");
  if (!cleaned) return null;

  let normalized: string;
  if (cleaned.includes(",") && cleaned.includes(".")) {
    // Handles "1.250,50" (BR) and "1,250.50" (US)
    if (cleaned.lastIndexOf(",") > cleaned.lastIndexOf(".")) {
      normalized = cleaned.replace(/\./g, "").replace(",", ".");
    } else {
      normalized = cleaned.replace(/,/g, "");
    }
  } else if (cleaned.includes(",")) {
    // Handles "89,90"
    normalized = cleaned.replace(",", ".");
  } else {
    // Handles "89.90" or "120"
    normalized = cleaned;
  }

  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;

  const num = Number(normalized);
  if (!Number.isFinite(num) || num <= 0) return null;

  return Math.round(num * 100) / 100;
}
