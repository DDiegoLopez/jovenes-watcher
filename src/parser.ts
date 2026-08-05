export interface EstadoStatus {
  idedo: number;
  edo: string;
  status: number;
  lstatus: string;
}

export interface ParsedInicio {
  condStatus: string | undefined;
  tipoApertura: string | undefined;
  ultima: string | undefined;
  estados: EstadoStatus[];
}

export function parseInicio(text: string): ParsedInicio {
  const condStatus = text.match(/cond_status:\s*'(\d+)'/)?.[1];
  const tipoApertura = text.match(/tipo_apertura:\s*'(\d+)'/)?.[1];
  const ultima = text.match(/ultima:\s*'([^']+)'/)?.[1];

  const estados = [...text.matchAll(
    /idedo:\s*(\d+),\s*status:\s*(\d+),\s*lstatus:\s*'([^']+)',\s*edo:\s*'([^']+)'/g,
  )].map(([, idedo, status, lstatus, edo]) => ({
    idedo: Number(idedo),
    status: Number(status),
    lstatus,
    edo,
  }));

  return { condStatus, tipoApertura, ultima, estados };
}

export type EstadoSnapshot = Record<string, { status: number; lstatus: string; edo: string }>;

export function snapshotFromEstados(estados: EstadoStatus[]): EstadoSnapshot {
  const snapshot: EstadoSnapshot = {};
  for (const e of estados) {
    snapshot[String(e.idedo)] = {
      status: e.status,
      lstatus: e.lstatus,
      edo: e.edo,
    };
  }
  return snapshot;
}

export const ESTADO_CLOSED = { status: 0, lstatus: "No disponible" } as const;

export function isEstadoOpen(s: { status: number; lstatus: string }): boolean {
  return s.status === 1;
}

export function estadoOpened(
  prev: { status: number; lstatus: string } | undefined,
  curr: { status: number; lstatus: string },
): boolean {
  if (!prev) return false;
  return isEstadoOpen(curr) && !isEstadoOpen(prev);
}

export function closeSnapshot(snapshot: EstadoSnapshot): EstadoSnapshot {
  const closed: EstadoSnapshot = {};
  for (const [key, val] of Object.entries(snapshot)) {
    closed[key] = { ...val, ...ESTADO_CLOSED };
  }
  return closed;
}
