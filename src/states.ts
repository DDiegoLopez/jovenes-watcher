export interface Estado {
  idedo: number;
  edo: string;
}

export const ESTADOS: Estado[] = [
  { idedo: 1, edo: "Aguascalientes" },
  { idedo: 2, edo: "Baja California" },
  { idedo: 3, edo: "Baja California Sur" },
  { idedo: 4, edo: "Campeche" },
  { idedo: 5, edo: "Coahuila de Zaragoza" },
  { idedo: 6, edo: "Colima" },
  { idedo: 7, edo: "Chiapas" },
  { idedo: 8, edo: "Chihuahua" },
  { idedo: 9, edo: "Ciudad de México" },
  { idedo: 10, edo: "Durango" },
  { idedo: 11, edo: "Guanajuato" },
  { idedo: 12, edo: "Guerrero" },
  { idedo: 13, edo: "Hidalgo" },
  { idedo: 14, edo: "Jalisco" },
  { idedo: 15, edo: "México" },
  { idedo: 16, edo: "Michoacán de Ocampo" },
  { idedo: 17, edo: "Morelos" },
  { idedo: 18, edo: "Nayarit" },
  { idedo: 19, edo: "Nuevo León" },
  { idedo: 20, edo: "Oaxaca" },
  { idedo: 21, edo: "Puebla" },
  { idedo: 22, edo: "Querétaro" },
  { idedo: 23, edo: "Quintana Roo" },
  { idedo: 24, edo: "San Luis Potosí" },
  { idedo: 25, edo: "Sinaloa" },
  { idedo: 26, edo: "Sonora" },
  { idedo: 27, edo: "Tabasco" },
  { idedo: 28, edo: "Tamaulipas" },
  { idedo: 29, edo: "Tlaxcala" },
  { idedo: 30, edo: "Veracruz" },
  { idedo: 31, edo: "Yucatán" },
  { idedo: 32, edo: "Zacatecas" },
];

export function getEstadoName(idedo: number): string {
  return ESTADOS.find((e) => e.idedo === idedo)?.edo ?? `Estado ${idedo}`;
}
