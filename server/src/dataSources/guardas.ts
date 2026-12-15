const MAX_ID = 2147483647;
const MAX_MONTO = 99999999.99;

export function idValido(valor: unknown): boolean {
  if (typeof valor !== 'number' && typeof valor !== 'string') return false;
  if (typeof valor === 'string' && !/^\d+$/.test(valor)) return false;
  const numero = Number(valor);
  return Number.isInteger(numero) && numero > 0 && numero <= MAX_ID;
}

export function textoValido(valor: unknown, longitudMaxima: number): valor is string {
  if (typeof valor !== 'string' || !Number.isInteger(longitudMaxima) || longitudMaxima < 1) return false;
  const texto = valor.trim();
  return texto.length > 0 && texto.length <= longitudMaxima;
}

export function montoValido(valor: unknown): boolean {
  if (typeof valor !== 'number' && typeof valor !== 'string') return false;
  if (typeof valor === 'string' && !/^\d+(?:\.\d{1,2})?$/.test(valor)) return false;
  const numero = Number(valor);
  const tieneMaximoDosDecimales = Math.abs(numero * 100 - Math.round(numero * 100)) < 1e-8;
  return Number.isFinite(numero) && numero >= 0 && numero <= MAX_MONTO && tieneMaximoDosDecimales;
}

export function fechaValida(valor: unknown): valor is string {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const [anio, mes, dia] = valor.split('-').map(Number);
  if (anio < 1000) return false;
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return fecha.getUTCFullYear() === anio
    && fecha.getUTCMonth() === mes - 1
    && fecha.getUTCDate() === dia;
}
