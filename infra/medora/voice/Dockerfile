FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    HF_HOME=/models/cache

RUN apt-get update \
 && apt-get install -y --no-install-recommends ffmpeg libgomp1 ca-certificates \
 && rm -rf /var/lib/apt/lists/* \
 && useradd --system --uid 10001 --create-home --shell /usr/sbin/nologin sanita360

RUN pip install --no-cache-dir faster-whisper==1.2.1

WORKDIR /opt/sanita360-voice
COPY server.py ./server.py
RUN mkdir -p /models/cache && chown -R sanita360:sanita360 /models /opt/sanita360-voice

USER sanita360
ENV PORT=8090
EXPOSE 8090
HEALTHCHECK --interval=60s --timeout=5s --start-period=10m --retries=3 CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8090/healthz', timeout=3)"
ENTRYPOINT ["python", "server.py"]
