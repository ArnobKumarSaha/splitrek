# Splitrek sync server

Lets several phones share a trip. Phones encrypt entries before uploading, so the server stores data it cannot read. It
does see client addresses, room ids, event ids, upload times and sizes.

## Run

```sh
cd server
go run . -addr 127.0.0.1:8080 -db splitrek.db
curl http://127.0.0.1:8080/healthz
```

With Docker:

```sh
docker build -t splitrek-server server
docker run -d --name splitrek -p 127.0.0.1:8080:8080 -v splitrek-data:/data splitrek-server
```

Run one instance per database file, on a local disk. SQLite's write-ahead log does not work on network filesystems.

## Configure

A flag wins over its environment variable.

| Flag | Environment | Default | Meaning |
|---|---|---|---|
| `-addr` | `SPLITREK_ADDR` | `:8080` | Listen address |
| `-db` | `SPLITREK_DB` | `splitrek.db` | SQLite file (`/data/splitrek.db` in the image) |
| `-max-body-bytes` | `SPLITREK_MAX_BODY_BYTES` | 4194304 | Largest upload |
| `-max-blob-bytes` | `SPLITREK_MAX_BLOB_BYTES` | 65536 | Largest encrypted event, before base64 |
| `-max-room-events` | `SPLITREK_MAX_ROOM_EVENTS` | 10000 | Events one trip can hold; every edit and delete is one |
| `-requests-per-minute` | `SPLITREK_REQUESTS_PER_MINUTE` | 300 | Per client address (per /64 for IPv6); phones on one Wi-Fi share it |
| `-proxy-hops` | `SPLITREK_PROXY_HOPS` | 0 | Trusted reverse proxies in front of the server |

Any client that can reach the server can create rooms, and there is no limit on total disk use. Watch free space.

## TLS

The server speaks plain HTTP. Put a reverse proxy that terminates TLS in front of it, and keep port 8080 unreachable from
outside. A Caddy example, which also obtains the certificate:

```
trips.example.org {
	reverse_proxy 127.0.0.1:8080
}
```

Set `-proxy-hops 1` with one proxy. Without it every phone appears to have the proxy's address and shares one request
limit. Each proxy must append to or replace `X-Forwarded-For`. If clients can bypass the proxy, or the number is too high,
they can forge their address and avoid the limit.

The proxy must allow bodies as large as `-max-body-bytes`; nginx allows 1 MB unless `client_max_body_size` is raised.

## Back up

Recent writes can be in `splitrek.db-wal`, so copying only `splitrek.db` while the server runs can lose data. Use SQLite's
online backup:

```sh
sqlite3 splitrek.db ".backup 'splitrek-backup.db'"
```

With Docker, stop the container and copy the volume, or run `sqlite3` on the host against the volume's file.

To restore, stop the server, remove `splitrek.db-wal` and `splitrek.db-shm`, put the backup in place of `splitrek.db`, and
start it again.

Restoring an old backup is safe for trips. A phone whose copy no longer matches the server is told so on its next sync
(409), and uploads its entries again. An entry comes back only if a phone that has it syncs.
