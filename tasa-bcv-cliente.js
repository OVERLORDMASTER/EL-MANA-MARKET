/* En Pages el historial permite cambiar de fecha valor a medianoche en Caracas. */
function elegirTasaDelHistorial(historial, ahora = new Date()) {
  const hoy = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Caracas' }).format(ahora);
  const dia = new Date(hoy).getUTCDay();
  const fechas = Object.keys(historial ?? {}).filter(fecha => {
    const tasa = historial[fecha];
    return /^\d{4}-\d{2}-\d{2}$/.test(fecha) &&
      tasa?.fuente === 'bcv' && Number.isFinite(tasa.usd) && tasa.usd > 0;
  }).sort().reverse();
  const fechaValor = dia === 0 || dia === 6
    ? fechas[0]
    : fechas.find(fecha => fecha <= hoy) ?? fechas[0];
  return fechaValor ? { rate: historial[fechaValor].usd, fechaValor } : null;
}

async function pedirTasaEnVivo() {
  for (const url of ['api/bcv', 'tasa-bcv.json', 'tasas/dolar.json']) {
    try {
      const respuesta = await fetch(url, { cache: 'no-store' });
      if (!respuesta.ok) continue;
      const datos = await respuesta.json();
      if (url === 'tasa-bcv.json') {
        const tasa = elegirTasaDelHistorial(datos.historial);
        if (tasa) return tasa;
      } else if (['BCV', 'oficial'].includes(datos.fuente) &&
          Number.isFinite(datos.rate) && datos.rate > 0 &&
          /^\d{4}-\d{2}-\d{2}$/.test(datos.fechaValor)) {
        return { rate: datos.rate, fechaValor: datos.fechaValor };
      }
    } catch { /* probar la siguiente fuente */ }
  }
  throw new Error('No se pudo leer la tasa oficial del BCV');
}
