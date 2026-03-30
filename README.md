# WireMock UI

A web-based interface for managing [WireMock](https://wiremock.org/) stub mappings and inspecting the request journal.

## Prerequisites

- [Docker](https://www.docker.com/) to run WireMock
- [Node.js](https://nodejs.org/) to run the UI

## Starting WireMock

From the repository root, run:

```bash
docker run -it --rm -p 8080:8080 \
  -v ./wiremock/mappings:/home/wiremock/mappings \
  -v ./wiremock/__files:/home/wiremock/__files \
  --name wiremock wiremock/wiremock:3.13.2 \
  --enable-stub-cors
```

This mounts `./wiremock/mappings` and `./wiremock/__files` from the repo into the container so that mappings and response files are persisted locally.

## Starting the UI

```bash
npm install
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173) in your browser.

By default the UI connects to WireMock at `http://localhost:8080`. To point it at a different host, set the `VITE_WIREMOCK_URL` environment variable before starting the dev server:

```bash
VITE_WIREMOCK_URL=http://my-wiremock-host:8080 npm run dev
```

## Features

### Mappings

The **Mappings** page lists all active stub mappings. From here you can:

- **Create** a new stub mapping using the _New Mapping_ button
- **Edit** an existing mapping with the pencil icon
- **Delete** a mapping with the trash icon
- **Save a mapping to disk** with the save icon — persists that individual mapping to the mounted `mappings/` directory
- **Save all** — persists all in-memory mappings to disk at once
- **Reset** — reloads mappings from disk, discarding any unsaved in-memory changes
- **Refresh** — re-fetches the current mapping list from WireMock

When creating or editing a mapping you can configure:

- **Request matching**: method, URL, URL pattern, or path/query parameters
- **Response type**: fixed response or proxy to another URL
- **Fixed response**: status code, headers, and body (with optional file-backed body from `__files/`)
- **Proxy response**: target URL to forward matched requests to

### Requests

The **Requests** page shows the WireMock request journal — every request the server has received. You can:

- Set an **auto-refresh** interval (5 s, 10 s, or 30 s)
- **Manually refresh** the journal
- **Clear** the journal
