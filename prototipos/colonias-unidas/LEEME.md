# Velitas de Colonias Unidas

Mapa 3D del pueblo donde cada familia prende la velita de su casa.

| Archivo | Para qué |
|---|---|
| `index.html`, `pueblo.json` | El mapa y sus datos |
| `aprobar.html` | Panel para aprobar o rechazar pedidos |
| `api.js`, `config.json` | Conexión con la base. Con `config.json` vacío funciona como demostración |
| `base/` | Tablas, reglas y lista de casas para Supabase |
| `descargar.py`, `preparar.py` | Cómo se generó `pueblo.json` |

## Conectar la base

1. En Supabase, crear un proyecto **nuevo**, separado de Unidas Market. Región: São Paulo.
2. En **SQL Editor**, correr `base/01-esquema.sql` y después `base/02-casas.sql`.
3. En **Authentication > Users**, crear un usuario con correo y contraseña por cada persona que apruebe.
4. Desactivar el registro de usuarios nuevos en la configuración de Authentication.
5. Habilitar a cada persona en **SQL Editor**:

   ```sql
   insert into velitas.moderadores (usuario, nombre)
   select id, 'Nombre' from auth.users where email = 'correo@ejemplo.com';
   ```

6. Completar `config.json` con la URL del proyecto y la clave **publicable** (`sb_publishable_…` o `anon`).
   Esa clave puede ser pública. La `secret` o `service_role` **nunca** va acá.
7. Subir esta carpeta a un hosting (Vercel sirve). `aprobar.html` queda en `/aprobar.html`.

## Reglas

- Un pedido no se ve en el mapa hasta que alguien lo aprueba. Hay una sola familia aprobada por casa.
- El contacto lo ve solo quien aprueba, y se borra al decidir.
- Cada vecino puede borrar lo suyo desde el mismo celular. Si lo perdió, lo borra quien aprueba.
- Hasta 3 pedidos en espera por casa y 30 por hora desde la misma conexión.
- Si se regenera `pueblo.json`, cambian los identificadores de las casas. No hacerlo con familias ya cargadas.

Datos: © OpenStreetMap contributors, Overture Maps Foundation, Microsoft (ODbL) y Google Open Buildings (CC BY 4.0).
