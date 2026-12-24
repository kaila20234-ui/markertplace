export function median(numbers: number[]): number {
  if (numbers.length === 0) throw new Error("median() requires a non-empty array");
  const sorted = [...numbers].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? Math.round((sorted[mid - 1] + sorted[mid]) / 2) : sorted[mid];
}

export function percentile(sortedNumbers: number[], p: number): number {
  const index = Math.floor(sortedNumbers.length * p);
  return sortedNumbers[Math.min(index, sortedNumbers.length - 1)];
}
