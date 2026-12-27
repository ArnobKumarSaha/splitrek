FROM --platform=$BUILDPLATFORM golang:1.27 AS build
ARG TARGETOS TARGETARCH
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=$TARGETOS GOARCH=$TARGETARCH go build -trimpath -ldflags="-s -w" -o /out/splitrek-server . && mkdir /out/data

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /out/splitrek-server /splitrek-server
# A new named volume copies this directory's owner, which lets the non-root user write to it.
COPY --from=build --chown=65532:65532 /out/data /data
ENV SPLITREK_DB=/data/splitrek.db
VOLUME /data
EXPOSE 8080
ENTRYPOINT ["/splitrek-server"]
