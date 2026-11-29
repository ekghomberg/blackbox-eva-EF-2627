FROM python:3.13-slim
WORKDIR /app
RUN useradd --uid 10001 --create-home werkstatt && mkdir /app/data && chown werkstatt:werkstatt /app/data
COPY server.py backup.py /app/
COPY web /app/web
USER werkstatt
ENV TW_HOST=0.0.0.0 TW_PORT=8080 TW_DATA=/app/data TW_SECURE_COOKIE=1 PYTHONDONTWRITEBYTECODE=1
EXPOSE 8080
CMD ["python", "server.py"]
