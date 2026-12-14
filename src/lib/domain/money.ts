/** Valores monetários são guardados em centavos (Int) para evitar erro de arredondamento. */
export function formatBRL(cents: number, opts: { decimals?: boolean } = {}): string {
  const decimals = opts.decimals ?? cents % 100 !== 0;
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
  });
}

export function formatInt(n: number): string {
  return n.toLocaleString("pt-BR");
}

export const reais = (value: number) => Math.round(value * 100);
