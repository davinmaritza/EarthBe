FROM rust:1.100-slim-trixie AS build
# Pekerjaan dibatasi supaya build tidak mengganggu aplikasi lain di server.
ARG JOBS=3
RUN apt-get update && apt-get install -y --no-install-recommends gcc libc6-dev libssl-dev pkg-config && rm -rf /var/lib/apt/lists/*
WORKDIR /src
COPY backend/ .
RUN cargo build --release --locked -j "$JOBS" -p earthbe-api

FROM debian:trixie-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl libssl3t64 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /src/target/release/earthbe-api /usr/local/bin/earthbe-api
USER 10001:10001
CMD ["earthbe-api"]
