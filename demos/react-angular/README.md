# Demo: Angular SSR host + React fragment

An Angular application — SSR with hydration, zoneless change detection, signals, standalone
components (Angular 22) — hosting a React application — React 19 with the React Compiler — as a web
fragment on its main page. Each app is served by its own dev server and composed at runtime by the
fragment gateway on a single origin.

## Run it

From the repository root:

```sh
pnpm install
pnpm -C demos/react-angular demo
```

Then open http://localhost:3000 (wait for the Angular "Application bundle generation complete"
line on first start).

## What it demonstrates

- **Two frameworks, one page, zero coordination**: the React widget runs in its own JavaScript
  context inside the Angular page's DOM. Independent counters prove independent state and change
  detection (zoneless signals vs React state).
- **Strict host isolation** (`hostIsolation: 'strict'`): the web-fragments runtime never touches
  the Angular page's prototypes or globals — inspect `Node.prototype.appendChild` or
  `window.history` in the console and find them pristine.
- **Virtualized fragment context**: the widget displays its own `location.pathname`
  (`/react-widget/`) and its own `document.title`, which it sets without affecting the host tab's
  title.
- **Exact fragment routing**: the widget displays the URL its data was fetched from — inside the
  reserved `/__wf/frag/react-widget/…` namespace, which routes by fragment id and can never be
  misrouted to the host app or another fragment.
- **SSR + hydration compatibility**: the Angular page is server-rendered and hydrated with event
  replay; the `<web-fragment>` element upgrades client-side and streams the fragment in.

## Architecture

```
http://localhost:3000  (gateway — the only url you open)
│
├── /wf/*                 built web-fragments client library (elements.js + init.js)
├── /react-widget/*       fragment routes → React dev server (:5173)
├── /__wf/frag/:id/*      exact fragment namespace → fragment endpoint by id
└── everything else       app shell → Angular SSR dev server (:4200)
```

- `gateway/` — express + `getNodeMiddleware` + `FragmentGateway`; registers the `react-widget`
  fragment and proxies the app shell to Angular (including websockets for live reload).
- `angular-host/` — `ng new --ssr --zoneless` scaffold. Integration is two lines: a
  `<script type="module" src="/wf/init.js">` in `index.html` (served by the gateway, so the Angular
  build never has to know about the library) and `CUSTOM_ELEMENTS_SCHEMA` on the component that
  renders `<web-fragment fragment-id="react-widget" src="/react-widget/">`.
- `react-widget/` — Vite + React 19 + `babel-plugin-react-compiler`, with `base: '/react-widget/'`
  so the app lives entirely under its fragment route. Its HMR websocket connects directly to :5173
  (the gateway doesn't forward websockets to fragment endpoints).

## Gotchas encoded in this setup

- Vite prepends `base` to root-relative urls in `index.html` — write `src="/src/main.tsx"`, not
  `src="/react-widget/src/main.tsx"`.
- Angular's dev server honors a `PORT` env var; the demo pins `--port 4200` and sets `PORT=4200`
  so ambient environment values can't collide with the gateway's port.
- The web-fragments init script must be an external module (`/wf/init.js`), not an inline script —
  Angular's Vite-based dev server tries to resolve imports inside inline `index.html` scripts and
  fails on gateway-served urls.

## Next steps (scope to grow into)

- React as a host page with an Angular fragment (the mirror image).
- Both apps as sibling routes behind the gateway (`/angular/*`, `/react/*`).
- A bound fragment sharing the host's url and history (piercing + soft navigation).
