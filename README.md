# WireMock UI

A web-based interface for managing [WireMock](https://wiremock.org/) stub mappings and inspecting the request journal.

## Getting Started

### Prerequisites

- [Docker](https://www.docker.com/) and Docker Compose

### Running with Docker Compose

```bash
docker compose up
```

This starts both WireMock (port 8080) and the UI dev server (port 5173). Open [http://localhost:5173](http://localhost:5173) in your browser.

Local directories `./wiremock/mappings` and `./wiremock/__files` are mounted into the WireMock container so mappings and response files persist on disk.

### Running without Docker

Requires [Node.js](https://nodejs.org/) and a running WireMock instance.

Start WireMock:

```bash
docker run -it --rm -p 8080:8080 \
  -v ./wiremock/mappings:/home/wiremock/mappings \
  -v ./wiremock/__files:/home/wiremock/__files \
  --name wiremock wiremock/wiremock:3.13.2 \
  --enable-stub-cors
```

Start the UI:

```bash
npm install
npm run dev
```

By default the UI connects to WireMock at `http://localhost:8080`. To point it at a different host, set the `VITE_WIREMOCK_URL` environment variable:

```bash
VITE_WIREMOCK_URL=http://my-wiremock-host:8080 npm run dev
```

## Features

### Mappings

The **Mappings** page lists all active stub mappings. From here you can:

- **Create** a new stub mapping using the _New Mapping_ button
- **Edit** an existing mapping with the pencil icon
- **Delete** a mapping with the trash icon
- **Save a mapping to disk** with the save icon -- persists that individual mapping to the mounted `mappings/` directory
- **Save all** -- persists all in-memory mappings to disk at once
- **Reset** -- reloads mappings from disk, discarding any unsaved in-memory changes
- **Refresh** -- re-fetches the current mapping list from WireMock

Mappings that only exist in memory (not yet saved to disk) are shown with a **memory-only** badge.

When creating or editing a mapping you can configure:

- **Request matching**: method, URL, URL pattern, or path/query parameters
- **Response type**: fixed response, file-backed response, or proxy to another URL
- **Fixed response**: status code, content type, and body typed directly in the editor
- **File response**: return the contents of a file from the `__files/` directory, with the ability to upload new files
- **Proxy response**: target URL to forward matched requests to

Mappings can be edited using either a structured form or raw JSON.

### Requests

The **Requests** page shows the WireMock request journal -- every request the server has received. You can:

- Set an **auto-refresh** interval (5s, 10s, or 30s)
- **Manually refresh** the journal
- **Clear** the journal
