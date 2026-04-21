export const AU_TIMEZONES = [
  { code: "Australia/Sydney", label: "Sydney (NSW)", offset: 11 },
  { code: "Australia/Melbourne", label: "Melbourne (VIC)", offset: 11 },
  { code: "Australia/Brisbane", label: "Brisbane (QLD)", offset: 10 },
  { code: "Australia/Hobart", label: "Hobart (TAS)", offset: 11 },
  { code: "Australia/Adelaide", label: "Adelaide (SA)", offset: 10.5 },
  { code: "Australia/Darwin", label: "Darwin (NT)", offset: 9.5 },
  { code: "Australia/Perth", label: "Perth (WA)", offset: 8 },
];

export function tzCodeToOffset(code: string | null | undefined): number | null {
  if (!code) return null;
  const tz = AU_TIMEZONES.find(t => t.code === code)
  return tz ? tz.offset : null
}

// Check if should instead return null when offset == null.
export function offsetToTzCode(offset: number | string | null | undefined) : string {
  if (offset === null || offset === undefined || offset === "") {
    return "";
  }
  
  const numericOffset = typeof offset === "string" ? Number.parseFloat(offset) : offset;
  if (Number.isNaN(numericOffset)) return "";
  
  const epsilon = 0.0001;
    const tz = AU_TIMEZONES.find((t) => Math.abs(t.offset - numericOffset) < epsilon);

  return tz ? tz.code : "";
}