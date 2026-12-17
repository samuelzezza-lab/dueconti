FROM node:22-bookworm-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends clamav clamav-daemon clamav-freshclam passwd supervisor util-linux poppler-utils libheif-examples tesseract-ocr tesseract-ocr-ita tesseract-ocr-eng \
 && useradd --system --gid clamav --home-dir /nonexistent --shell /usr/sbin/nologin scanner \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /opt/sanita360-scanner
COPY clamd.conf /etc/clamav/clamd.conf
COPY supervisord.conf /etc/supervisor/conf.d/sanita360.conf
COPY entrypoint.sh ./entrypoint.sh
COPY server.mjs ./server.mjs
RUN chmod 0755 ./entrypoint.sh && mkdir -p /run/clamav /var/lib/clamav && chown -R clamav:clamav /run/clamav /var/lib/clamav

ENV PORT=8080
EXPOSE 8080
HEALTHCHECK --interval=60s --timeout=5s --start-period=10m --retries=3 CMD node -e "fetch('http://127.0.0.1:8080/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["./entrypoint.sh"]
