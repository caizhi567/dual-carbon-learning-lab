import type { SourcedValue } from "@/src/types/ccer-project";

export function enteredValue<T>(value: T | null): SourcedValue<T> {
  const empty = value === null || value === "";
  return {
    value,
    contentState: empty ? "empty" : "entered",
    origin: "user",
    verification: "unverified",
    updatedAt: new Date().toISOString(),
  };
}

export function exampleValue(text: string): SourcedValue<string> {
  return {
    value: text,
    contentState: "example",
    origin: "example",
    verification: "needsReview",
    updatedAt: new Date().toISOString(),
  };
}

export function textInput(value: string): SourcedValue<string> {
  return enteredValue(value.trim() ? value : null);
}

export function numberInput(value: string): SourcedValue<number> {
  return enteredValue(value === "" ? null : Number(value));
}

export function booleanInput(value: boolean): SourcedValue<boolean> {
  return enteredValue(value);
}

export function displayValue<T>(field: SourcedValue<T>): T | "" {
  return field.value ?? "";
}
