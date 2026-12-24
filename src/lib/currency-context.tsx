"use client";

import { createContext, useContext } from "react";
import { formatMoney } from "@/lib/currency";

const CurrencyContext = createContext<string>("NGN");

export function CurrencyProvider({
  currencyCode,
  children
}: {
  currencyCode: string;
  children: React.ReactNode;
}) {
  return <CurrencyContext.Provider value={currencyCode}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const currencyCode = useContext(CurrencyContext);
  return { currencyCode, format: (kobo: number) => formatMoney(kobo, currencyCode) };
}
