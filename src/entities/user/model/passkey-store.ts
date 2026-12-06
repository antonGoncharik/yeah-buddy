import { createSupabaseServerClient } from "@/shared/lib/supabase/index.server";

export const PASSKEY_LIMIT = 5;

export type StoredPasskey = {
  credentialId: string;
  createdAt: string;
  transports: string[];
};

export type PasskeyOwner = {
  credentialId: string;
  userId: string;
  telegramId: number;
  publicKey: Uint8Array;
  counter: number;
  transports: string[];
};

export type PasskeyAccount = {
  id: string;
  telegramId: number;
  username: string | null;
  firstName: string | null;
};

export async function listPasskeyCredentials(
  userId: string,
): Promise<StoredPasskey[]> {
  const supabase = createSupabaseServerClient();
  const rows = await supabase
    .from("passkey_credentials")
    .select("credential_id, created_at, transports")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (rows.error) {
    throw rows.error;
  }

  return (rows.data ?? []).flatMap((row) => {
    const credentialId = text(row.credential_id);
    const createdAt = text(row.created_at);
    if (!credentialId || !createdAt) {
      return [];
    }
    return [
      {
        credentialId,
        createdAt,
        transports: textList(row.transports),
      },
    ];
  });
}

export async function loadPasskeyAccount(
  userId: string,
): Promise<PasskeyAccount | null> {
  const supabase = createSupabaseServerClient();
  const row = await supabase
    .from("users")
    .select("id, telegram_id, username, first_name")
    .eq("id", userId)
    .maybeSingle();

  if (row.error) {
    throw row.error;
  }
  if (!row.data) {
    return null;
  }

  const id = text(row.data.id);
  const telegramId = Number(row.data.telegram_id);
  if (!id || !Number.isSafeInteger(telegramId)) {
    return null;
  }

  return {
    id,
    telegramId,
    username: text(row.data.username),
    firstName: text(row.data.first_name),
  };
}

export async function findPasskeyOwner(
  credentialId: string,
): Promise<PasskeyOwner | null> {
  const supabase = createSupabaseServerClient();
  const row = await supabase
    .from("passkey_credentials")
    .select("credential_id, user_id, public_key, counter, transports")
    .eq("credential_id", credentialId)
    .maybeSingle();

  if (row.error) {
    throw row.error;
  }
  if (!row.data) {
    return null;
  }

  const userId = text(row.data.user_id);
  const id = text(row.data.credential_id);
  const publicKey = decodeKey(text(row.data.public_key));
  if (!userId || !id || !publicKey) {
    return null;
  }

  const user = await supabase
    .from("users")
    .select("telegram_id")
    .eq("id", userId)
    .maybeSingle();

  if (user.error) {
    throw user.error;
  }

  const telegramId = Number(user.data?.telegram_id);
  if (!Number.isSafeInteger(telegramId)) {
    return null;
  }

  return {
    credentialId: id,
    userId,
    telegramId,
    publicKey,
    counter: counterOf(row.data.counter),
    transports: textList(row.data.transports),
  };
}

export async function insertPasskeyCredential(input: {
  credentialId: string;
  userId: string;
  publicKey: Uint8Array;
  counter: number;
  transports: string[];
}): Promise<"ok" | "duplicate"> {
  const supabase = createSupabaseServerClient();
  const inserted = await supabase.from("passkey_credentials").insert({
    credential_id: input.credentialId,
    user_id: input.userId,
    public_key: Buffer.from(input.publicKey).toString("base64url"),
    counter: input.counter,
    transports: input.transports,
  });

  if (inserted.error) {
    if (inserted.error.code === "23505") {
      return "duplicate";
    }
    throw inserted.error;
  }

  return "ok";
}

export async function touchPasskeyCredential(
  credentialId: string,
  counter: number,
): Promise<void> {
  const supabase = createSupabaseServerClient();
  const updated = await supabase
    .from("passkey_credentials")
    .update({
      counter,
      last_used_at: new Date().toISOString(),
    })
    .eq("credential_id", credentialId);

  if (updated.error) {
    throw updated.error;
  }
}

export async function deletePasskeyCredential(
  userId: string,
  credentialId: string,
): Promise<void> {
  const supabase = createSupabaseServerClient();
  const deleted = await supabase
    .from("passkey_credentials")
    .delete()
    .eq("user_id", userId)
    .eq("credential_id", credentialId);

  if (deleted.error) {
    throw deleted.error;
  }
}

function text(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

function textList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === "string");
}

function decodeKey(value: string | null): Uint8Array | null {
  if (!value) {
    return null;
  }
  try {
    const bytes = Buffer.from(value, "base64url");
    if (bytes.length < 16) {
      return null;
    }
    return new Uint8Array(bytes);
  } catch {
    return null;
  }
}

function counterOf(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    return 0;
  }
  return parsed;
}
