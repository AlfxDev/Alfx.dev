// Conexión con la base compartida. Sin datos en config.json, todo queda en modo demostración.
let c = {};
try { const r = await fetch('config.json', { cache: 'no-cache' }); if (r.ok) c = await r.json(); } catch {}
export const conectado = !!(c.url && c.clave);
const base = (c.url || '').replace(/\/+$/, '');

async function pedir(ruta, cuerpo, sesion) {
  let r;
  try {
    r = await fetch(base + ruta, { method: 'POST', cache: 'no-store', body: JSON.stringify(cuerpo),
      headers: { apikey: c.clave, 'Content-Type': 'application/json', ...(sesion && { Authorization: 'Bearer ' + sesion }) } });
  } catch { throw new Error('No hay conexión. Probá de nuevo en un rato.'); }
  const d = await r.json().catch(() => null);
  if (r.ok) return d;
  const e = new Error(d?.code === 'P0001' || d?.code === '42501' && sesion ? d.message : 'Algo falló de nuestro lado. Probá de nuevo en un rato.');
  e.estado = r.status; throw e;
}
export const llamar = (f, datos = {}, sesion) => pedir('/rest/v1/rpc/' + f, datos, sesion);
export async function entrar(email, password) {
  try { return (await pedir('/auth/v1/token?grant_type=password', { email, password })).access_token; }
  catch (e) { throw e.estado === 400 ? new Error('El correo o la contraseña no coinciden.') : e; }
}
