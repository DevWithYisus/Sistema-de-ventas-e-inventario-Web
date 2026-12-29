# Copia diaria de PostgreSQL, cifrada, hacia Cloudflare R2. Ver DESPLIEGUE.md.
FROM postgres:16-alpine
RUN apk add --no-cache age rclone ca-certificates
COPY copiar.sh /usr/local/bin/copiar.sh
RUN sed -i 's/\r$//' /usr/local/bin/copiar.sh && chmod +x /usr/local/bin/copiar.sh
USER postgres
ENTRYPOINT ["/usr/local/bin/copiar.sh"]
