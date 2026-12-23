import { countries, languages } from "@/config/locales";

export function languageName(code: string) {
  return languages.find((item) => item.code === code)?.name ?? code;
}

export function countryName(code: string) {
  return countries.find((item) => item.code === code)?.name ?? code;
}

export function metricsLabel(source: "self_reported" | "api") {
  return source === "api" ? "From API" : "Self-reported";
}
