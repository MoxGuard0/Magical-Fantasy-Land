const BASE_URL = 'https://api.airtable.com/v0/appafBJbhQGj3C2hH/Game%20Users';
const API_KEY = 'patfY0aehOctHYgNC.5c2bdca006d1a18f6af48ddd1d5094534be0bbbd6ee8010cc4e3b9b371b0969b';

const HEADERS = {
  'Authorization': `Bearer ${API_KEY}`,
  'Content-Type': 'application/json',
};

export interface AirtableRecord {
  id: string;
  fields: {
    Username?: string;
    Password?: string;
    Data?: string;
  };
}

export async function findUserByUsername(username: string): Promise<AirtableRecord | null> {
  const filter = encodeURIComponent(`{Username} = "${username}"`);
  const resp = await fetch(`${BASE_URL}?filterByFormula=${filter}`, { headers: HEADERS });
  if (!resp.ok) throw new Error(`Airtable lookup failed (${resp.status})`);
  const json = await resp.json();
  return (json.records?.[0] as AirtableRecord) ?? null;
}

export async function createUser(username: string, password: string, data: string): Promise<AirtableRecord> {
  const resp = await fetch(BASE_URL, {
    method: 'POST',
    headers: HEADERS,
    body: JSON.stringify({ fields: { Username: username, Password: password, Data: data } }),
  });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({}));
    throw new Error(err?.error?.message ?? `Create user failed (${resp.status})`);
  }
  return resp.json();
}

export async function updateUserData(recordId: string, data: string): Promise<void> {
  const resp = await fetch(`${BASE_URL}/${recordId}`, {
    method: 'PATCH',
    headers: HEADERS,
    body: JSON.stringify({ fields: { Data: data } }),
  });
  if (!resp.ok) throw new Error(`Airtable sync failed (${resp.status})`);
}
