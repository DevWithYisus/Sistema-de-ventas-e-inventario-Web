# Tienda en línea en producción: compila con Vite y sirve los archivos con Caddy.
# Las variables VITE_* quedan dentro del JavaScript público: nunca pongas secretos en ellas.

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL
ARG VITE_CODIGO_NEGOCIO
# Sin la URL de la API el sitio cargaría pero nada funcionaría: mejor que falle aquí
RUN test -n "$VITE_API_URL" || (echo "Falta VITE_API_URL" && exit 1)
RUN VITE_API_URL="$VITE_API_URL" VITE_CODIGO_NEGOCIO="$VITE_CODIGO_NEGOCIO" npm run build

FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
EXPOSE 8080
