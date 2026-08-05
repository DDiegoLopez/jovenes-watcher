import {
  closeSnapshot,
  estadoOpened,
  parseInicio,
  snapshotFromEstados,
  type EstadoSnapshot,
} from "./parser";
import {
  addTwoMonths,
  isActiveWindow,
  isDayAfterWindow,
  monthName,
} from "./schedule";
import { getEstadoName } from "./states";
import {
  addSubscriber,
  answerCallbackQuery,
  getAllSubscribers,
  getSubscribersByEstado,
  sendMessage,
  sendStatesKeyboard,
  type Env,
} from "./telegram";

const DTMPL_URL = "https://jovenesconstruyendoelfuturo.stps.gob.mx/focalizacion/dtmlp.js";
const FOCALIZACION_URL = "https://jovenesconstruyendoelfuturo.stps.gob.mx/focalizacion/";

async function loadSnapshot(env: Env): Promise<EstadoSnapshot> {
  const raw = await env.JCF_STATE.get("estado_snapshot");
  if (!raw) return {};
  try {
    return JSON.parse(raw) as EstadoSnapshot;
  } catch {
    return {};
  }
}

async function saveSnapshot(env: Env, snapshot: EstadoSnapshot): Promise<void> {
  await env.JCF_STATE.put("estado_snapshot", JSON.stringify(snapshot));
}

async function handleFarewell(env: Env, nextOpenDate: string, today: Date): Promise<void> {
  const farewellSentFor = await env.JCF_STATE.get("farewell_sent_for");
  if (farewellSentFor === nextOpenDate) return;

  const newNextDate = addTwoMonths(nextOpenDate);
  const text =
    `Se cerró el periodo de este mes 👋. Nos vemos en la próxima apertura, calculada para el 1 de ${monthName(newNextDate)}. Te aviso en cuanto vuelva a abrir.`;

  const subs = await getAllSubscribers(env);
  await Promise.all(subs.map((chatId) => sendMessage(env.TELEGRAM_BOT_TOKEN, chatId, text)));

  await env.JCF_STATE.put("farewell_sent_for", nextOpenDate);
  await env.JCF_STATE.put("next_open_date", newNextDate);

  const prevSnapshot = await loadSnapshot(env);
  await saveSnapshot(env, closeSnapshot(prevSnapshot));
  console.log(`Farewell sent. next_open_date updated to ${newNextDate}, snapshot reset to closed`);
}

async function checkAndNotify(env: Env): Promise<void> {
  const res = await fetch(DTMPL_URL, {
    headers: { Range: "bytes=0-11000", "User-Agent": "JCF-Watcher/1.0" },
  });
  if (!res.ok) {
    console.error("dtmlp.js fetch failed:", res.status);
    return;
  }

  const text = await res.text();
  const parsed = parseInicio(text);
  const prevSnapshot = await loadSnapshot(env);
  const newSnapshot = snapshotFromEstados(parsed.estados);

  console.log(
    `Check: cond_status=${parsed.condStatus}, ultima=${parsed.ultima}, estados=${parsed.estados.length}`,
  );

  for (const estado of parsed.estados) {
    const key = String(estado.idedo);
    const prev = prevSnapshot[key];
    if (!estadoOpened(prev, estado)) continue;

    const subs = await getSubscribersByEstado(env, estado.idedo);
    const msg = `🚨 Se abrió la convocatoria en ${estado.edo}. Entra ya: ${FOCALIZACION_URL}`;
    console.log(`Opening detected: ${estado.edo} (${estado.idedo}), notifying ${subs.length} subs`);
    await Promise.all(subs.map((chatId) => sendMessage(env.TELEGRAM_BOT_TOKEN, chatId, msg)));
  }

  await saveSnapshot(env, newSnapshot);
}

async function handleTelegramUpdate(env: Env, update: TelegramUpdate): Promise<void> {
  const token = env.TELEGRAM_BOT_TOKEN;

  if (update.callback_query) {
    const { id, data, message } = update.callback_query;
    const chatId = message?.chat.id;
    if (!chatId || !data) return;

    const idedo = Number(data);
    const edo = getEstadoName(idedo);
    await addSubscriber(env, chatId, idedo, edo);
    await answerCallbackQuery(token, id);
    await sendMessage(token, chatId, `Listo, te aviso en cuanto abra en ${edo}.`);
    return;
  }

  const message = update.message;
  if (!message?.text?.startsWith("/start")) return;

  const chatId = message.chat.id;
  await sendStatesKeyboard(token, chatId);
}

interface TelegramUpdate {
  update_id: number;
  message?: {
    chat: { id: number };
    text?: string;
  };
  callback_query?: {
    id: string;
    data?: string;
    message?: { chat: { id: number } };
  };
}

export default {
  async scheduled(_event: ScheduledEvent, env: Env, _ctx: ExecutionContext): Promise<void> {
    const nextOpenDate = await env.JCF_STATE.get("next_open_date");
    if (!nextOpenDate) {
      console.error("next_open_date not set in KV");
      return;
    }

    const today = new Date();

    if (!isActiveWindow(nextOpenDate, today)) {
      if (isDayAfterWindow(nextOpenDate, today)) {
        await handleFarewell(env, nextOpenDate, today);
      } else {
        console.log(`Outside active window (${nextOpenDate}), skipping fetch`);
      }
      return;
    }

    await checkAndNotify(env);
  },

  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/telegram" && request.method === "POST") {
      try {
        const update = (await request.json()) as TelegramUpdate;
        await handleTelegramUpdate(env, update);
      } catch (err) {
        console.error("Telegram webhook error:", err);
      }
      return new Response("ok");
    }

    if (url.pathname === "/health") {
      return new Response("ok");
    }

    return new Response("JCF Watcher", { status: 404 });
  },
};
