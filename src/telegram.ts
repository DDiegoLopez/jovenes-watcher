import { ESTADOS } from "./states";

export interface Subscriber {
  idedo: number;
  edo: string;
}

export interface Env {
  JCF_STATE: KVNamespace;
  TELEGRAM_BOT_TOKEN: string;
}

async function telegramApi(token: string, method: string, body: Record<string, unknown>): Promise<Response> {
  return fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function sendMessage(token: string, chatId: number | string, text: string): Promise<void> {
  const res = await telegramApi(token, "sendMessage", { chat_id: chatId, text });
  if (!res.ok) {
    console.error("sendMessage failed:", chatId, await res.text());
  }
}

export async function sendStatesKeyboard(token: string, chatId: number | string): Promise<void> {
  const sorted = [...ESTADOS].sort((a, b) => a.edo.localeCompare(b.edo, "es"));
  const rows: { text: string; callback_data: string }[][] = [];
  for (let i = 0; i < sorted.length; i += 4) {
    rows.push(
      sorted.slice(i, i + 4).map((e) => ({
        text: e.edo,
        callback_data: String(e.idedo),
      })),
    );
  }

  const res = await telegramApi(token, "sendMessage", {
    chat_id: chatId,
    text: "Elige tu estado para recibir avisos cuando se abra la convocatoria:",
    reply_markup: { inline_keyboard: rows },
  });
  if (!res.ok) {
    console.error("sendStatesKeyboard failed:", await res.text());
  }
}

export async function answerCallbackQuery(token: string, callbackQueryId: string): Promise<void> {
  await telegramApi(token, "answerCallbackQuery", { callback_query_id: callbackQueryId });
}

async function readChatList(env: Env, key: string): Promise<string[]> {
  const raw = await env.JCF_STATE.get(key);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as string[];
  } catch {
    return [];
  }
}

async function writeChatList(env: Env, key: string, chatIds: string[]): Promise<void> {
  await env.JCF_STATE.put(key, JSON.stringify(chatIds));
}

export async function addSubscriber(env: Env, chatId: number | string, idedo: number, edo: string): Promise<void> {
  const chatKey = String(chatId);
  const subKey = `sub:${chatKey}`;

  const existing = await env.JCF_STATE.get(subKey);
  if (existing) {
    const prev = JSON.parse(existing) as Subscriber;
    if (prev.idedo !== idedo) {
      const prevList = await readChatList(env, `subs_by_estado:${prev.idedo}`);
      await writeChatList(
        env,
        `subs_by_estado:${prev.idedo}`,
        prevList.filter((id) => id !== chatKey),
      );
    }
  }

  await env.JCF_STATE.put(subKey, JSON.stringify({ idedo, edo }));

  const list = await readChatList(env, `subs_by_estado:${idedo}`);
  if (!list.includes(chatKey)) {
    list.push(chatKey);
    await writeChatList(env, `subs_by_estado:${idedo}`, list);
  }

  const allSubs = await readChatList(env, "all_subs");
  if (!allSubs.includes(chatKey)) {
    allSubs.push(chatKey);
    await writeChatList(env, "all_subs", allSubs);
  }
}

export async function getSubscribersByEstado(env: Env, idedo: number): Promise<string[]> {
  return readChatList(env, `subs_by_estado:${idedo}`);
}

export async function getAllSubscribers(env: Env): Promise<string[]> {
  return readChatList(env, "all_subs");
}
