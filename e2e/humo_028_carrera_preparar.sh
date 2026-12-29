#!/usr/bin/env bash
# Spec 028, T1013. Prepara la base desechable de `bash scripts/api_local.sh --sin-https --humo-025` del Back para e2e/humo_028_carrera.spec.ts.
# Uso: BACK=<copia del Back> SOCKET=<carpeta del socket> CLAVES=<ABET_CLAVES_ARCHIVO> bash e2e/humo_028_carrera_preparar.sh
# Solo habla con el socket Unix del clúster desechable (sin TCP). Las contraseñas quedan en el archivo de claves y no se imprimen.
set -euo pipefail
: "${BACK:?Falta BACK}" "${SOCKET:?Falta SOCKET}" "${CLAVES:?Falta CLAVES}"
case "$SOCKET" in /*abet_pg_*) ;; *) echo "SOCKET no es el de un clúster desechable." >&2; exit 2 ;; esac
AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
psql -X -q -h "$SOCKET" -p 54329 -U postgres -d abet_local -f "$AQUI/humo_028_carrera_siembra.sql" >/dev/null
for cuenta in uno dos tres cuatro cinco; do
  correo="coord.$cuenta@example.invalid"
  grep -q "^$correo " "$CLAVES" && continue
  clave="$(python3 -c 'import secrets; print(secrets.token_urlsafe(18))')"
  printf '%s\n' "$clave" | (cd "$BACK" && DATABASE_URL="host=$SOCKET port=54329 dbname=abet_local user=postgres" uv run --frozen python scripts/asignar_clave.py --correo "$correo") >/dev/null
  printf '%s %s\n' "$correo" "$clave" >>"$CLAVES"
done
echo "ok siembra 028 carrera"
