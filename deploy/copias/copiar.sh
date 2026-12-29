#!/bin/bash
# Hace una copia completa, comprueba que se puede leer, la cifra y la sube.
# Cualquier fallo termina con error para que el hosting avise.
set -euo pipefail

for v in PGHOST PGDATABASE PGUSER PGPASSWORD AGE_PUBLICA R2_ENDPOINT R2_BUCKET R2_ACCESS_KEY_ID R2_SECRET_ACCESS_KEY; do
  [ -n "${!v:-}" ] || { echo "ERROR: falta la variable $v" >&2; exit 1; }
done

export RCLONE_CONFIG=/dev/null
export RCLONE_CONFIG_R2_TYPE=s3 RCLONE_CONFIG_R2_PROVIDER="${R2_PROVEEDOR:-Cloudflare}" RCLONE_CONFIG_R2_REGION=auto
export RCLONE_CONFIG_R2_ENDPOINT="$R2_ENDPOINT" RCLONE_CONFIG_R2_NO_CHECK_BUCKET=true
export RCLONE_CONFIG_R2_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" RCLONE_CONFIG_R2_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY"

dir=$(mktemp -d); trap 'rm -rf "$dir"' EXIT
nombre="sistema_ventas_$(date -u +%Y-%m-%d_%H%M%S).dump.age"

pg_dump --format=custom --file="$dir/copia.dump"

tablas=$(pg_restore --list "$dir/copia.dump" | grep -c ' TABLE DATA ')
[ "$tablas" -ge 30 ] || { echo "ERROR: la copia solo trae $tablas tablas" >&2; exit 1; }

age --encrypt --recipient "$AGE_PUBLICA" --output "$dir/$nombre" "$dir/copia.dump"
rclone copyto "$dir/$nombre" "r2:$R2_BUCKET/$nombre" --retries 5

local_bytes=$(stat -c %s "$dir/$nombre")
remoto_bytes=$(rclone lsf --format s "r2:$R2_BUCKET/$nombre")
[ "$local_bytes" = "$remoto_bytes" ] || { echo "ERROR: el archivo subido no coincide" >&2; exit 1; }

echo "OK: $nombre ($local_bytes bytes, $tablas tablas)"
