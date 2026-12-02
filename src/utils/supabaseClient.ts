import type { AutofillRecord } from "../types/record";

export interface SupabaseCredentials {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

const TABLE = "autofill_records";

export async function getCredentials(): Promise<SupabaseCredentials | null> {
  const stored = await chrome.storage.local.get([
    "supabaseUrl",
    "supabaseAnonKey",
  ]);
  if (
    typeof stored.supabaseUrl !== "string" ||
    typeof stored.supabaseAnonKey !== "string" ||
    !stored.supabaseUrl ||
    !stored.supabaseAnonKey
  ) {
    return null;
  }
  return {
    supabaseUrl: stored.supabaseUrl,
    supabaseAnonKey: stored.supabaseAnonKey,
  };
}

export function validateSupabaseUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error("Enter a valid Supabase project URL.");
  }
  if (
    url.protocol !== "https:" ||
    !/^[a-z0-9-]+\.supabase\.co$/i.test(url.hostname) ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error("URL must look like https://your-project.supabase.co.");
  }
  return url.origin;
}

function endpoint(credentials: SupabaseCredentials): string {
  return `${credentials.supabaseUrl}/rest/v1/${TABLE}`;
}

async function request(
  credentials: SupabaseCredentials,
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("apikey", credentials.supabaseAnonKey);
  headers.set("Authorization", `Bearer ${credentials.supabaseAnonKey}`);
  headers.set("Content-Type", "application/json");
  return fetch(`${endpoint(credentials)}${path}`, {
    ...init,
    headers,
  });
}

async function throwResponseError(response: Response): Promise<never> {
  const body = await response.text();
  let message = `Supabase request failed (${response.status}).`;
  if (response.status === 401 || response.status === 403) {
    message = "Invalid anon key or database permissions. Check your Supabase key and RLS policies.";
  } else if (response.status === 404 || body.includes("autofill_records")) {
    message = "Table autofill_records was not found. Run the SQL setup in README.md.";
  } else if (body) {
    try {
      const detail = JSON.parse(body) as { message?: string; details?: string };
      message = detail.message ?? detail.details ?? message;
    } catch {
      message = body;
    }
  }
  throw new Error(message);
}

export async function testConnection(
  credentials: SupabaseCredentials,
): Promise<void> {
  const response = await request(
    credentials,
    "?select=id&limit=1",
    { method: "GET" },
  );
  if (!response.ok) await throwResponseError(response);
}

export async function findByMobile(
  credentials: SupabaseCredentials,
  mobile: string,
): Promise<AutofillRecord | null> {
  const query = new URLSearchParams({ select: "*", mobile: `eq.${mobile.trim()}`, limit: "1" });
  const response = await request(credentials, `?${query}`, { method: "GET" });
  if (!response.ok) await throwResponseError(response);
  const records = (await response.json()) as AutofillRecord[];
  return records[0] ?? null;
}

export async function findById(
  credentials: SupabaseCredentials,
  id: number | string,
): Promise<Pick<AutofillRecord, "id"> | null> {
  const query = new URLSearchParams({ select: "id", id: `eq.${String(id).trim()}`, limit: "1" });
  const response = await request(credentials, `?${query}`, { method: "GET" });
  if (!response.ok) await throwResponseError(response);
  const records = (await response.json()) as Pick<AutofillRecord, "id">[];
  return records[0] ?? null;
}

async function findIdByMobile(
  credentials: SupabaseCredentials,
  mobile: string,
): Promise<Pick<AutofillRecord, "id"> | null> {
  const query = new URLSearchParams({ mobile: `eq.${mobile.trim()}`, select: "id", limit: "1" });
  const response = await request(credentials, `?${query}`, { method: "GET" });
  if (!response.ok) await throwResponseError(response);
  const records = (await response.json()) as Pick<AutofillRecord, "id">[];
  return records[0] ?? null;
}

export async function listRecords(
  credentials: SupabaseCredentials,
): Promise<AutofillRecord[]> {
  const records: AutofillRecord[] = [];
  const pageSize = 1000;
  for (let offset = 0; ; offset += pageSize) {
    const query = new URLSearchParams({
      select: "*",
      order: "created_at.desc",
      limit: String(pageSize),
      offset: String(offset),
    });
    const response = await request(credentials, `?${query}`, { method: "GET" });
    if (!response.ok) await throwResponseError(response);
    const page = (await response.json()) as AutofillRecord[];
    records.push(...page);
    if (page.length < pageSize) return records;
  }
}

export async function saveRecord(
  credentials: SupabaseCredentials,
  record: Partial<AutofillRecord>,
): Promise<"inserted" | "updated"> {
  const mobile = record.mobile?.trim();
  if (!mobile) throw new Error("Mobile is required to save a record.");

  const existingById = record.id === undefined || record.id === null
    ? null
    : await findById(credentials, record.id);
  const existing = existingById ?? await findIdByMobile(credentials, mobile);
  const { id: _id, created_at: _createdAt, ...data } = record;

  if (existing?.id !== undefined && existing.id !== null) {
    const query = new URLSearchParams({ id: `eq.${String(existing.id)}` });
    const response = await request(credentials, `?${query}`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ ...data, mobile }),
    });
    if (!response.ok) await throwResponseError(response);
    return "updated";
  }

  const response = await request(credentials, "", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ ...data, mobile }),
  });
  if (!response.ok) await throwResponseError(response);
  return "inserted";
}

export async function deleteRecord(
  credentials: SupabaseCredentials,
  id: number | string,
): Promise<void> {
  const query = new URLSearchParams({ id: `eq.${String(id)}` });
  const response = await request(credentials, `?${query}`, {
    method: "DELETE",
    headers: { Prefer: "return=minimal" },
  });
  if (!response.ok) await throwResponseError(response);
}
