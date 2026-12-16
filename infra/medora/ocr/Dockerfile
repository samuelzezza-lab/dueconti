FROM node:22-bookworm-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends poppler-utils tesseract-ocr tesseract-ocr-ita tesseract-ocr-eng libheif-examples webp unrtf passwd \
 && useradd --system --uid 10001 --home-dir /nonexistent --shell /usr/sbin/nologin ocr \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /opt/sanita360-ocr
COPY server.mjs ./server.mjs
RUN chown -R ocr:ocr /opt/sanita360-ocr

USER ocr
ENV PORT=8081
EXPOSE 8081
HEALTHCHECK --interval=60s --timeout=10s --start-period=30s --retries=3 CMD node -e "fetch('http://127.0.0.1:8081/healthz',{headers:{Authorization:'Bearer '+process.env.MEDORA_OCR_TOKEN}}).then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "./server.mjs"]
