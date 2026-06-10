# KNIME UI -- org.knime.ui.js

This project contains the web frontends for the KNIME Analytics Platform:

- **Editor** (`src/editor/`): The workflow editor UI
- **Data App** (`src/data-app/`): The data application / wizard execution UI

Shared RPC transport code lives in `src/rpc-transport/`.

The frontend is based on the [Vue.js] JavaScript framework.

## Development

Install [Node.js][node], see version in [package.json](package.json)

### Install dependencies

```sh
pnpm install
```

### Run the development server

```sh
pnpm dev          # starts editor dev server (for default port, see below)
pnpm dev:editor   # same as above
pnpm dev:data-app # starts data app dev server (for default port, see below)
```

This includes hot-reloading, so code changes will be visible in the app
immediately. In addition, you can set in the `.env` file:

- `KNIME_EDITOR_PORT` variable with default `3000`
- `KNIME_DATA_APP_PORT` variable with default `3001`

The UI can be loaded in either the "Desktop AP" (the standalone desktop
application) or in your web browser of choice.

---

### Option 1: UI running in Desktop AP

You will need to start and instance of the KNIME Analytics Platform and
configure it so that it accesses the UI served from your local development
server.

Such an instance can be a normal KNIME Analytics Platform installation (such
as e.g. a nightly build, or started from a development environment ("Eclipse
SDK"). In both cases, this amounts to starting an Eclipse RCP Application
which includes an embedded browser that displays the UI.

```
 ┌─────────────────────────────────────┐
 │       Eclipse RCP Application       │
 │ org.knime.product.KNIME_APPLICATION │
 │                                     │
 │     ┌─────────────────────────┐     │
 │     │                         │     │
 │     │         Backend         │     │
 │     │                         │     │
 │     └───────────┬▲────────────┘     │
 │   ┌─────────────────────────────┐   │      ┌─────────────────────────┐
 │   │   Eclipse RCP Workbench UI  │   │      │     Vite Dev Server     │
 │   │             ││              │   │      │ ┌─────────────────────┐ │
 │   │ ┌───────────▼└────────────┐ │   │      │ │                     │ │
 │   │ │       CEF Browser       └─┼───┼──────┼─►  KNIME UI Frontend  │ │
 │   │ │ Equo Comm / Middleware  ◄─┼───┼──────┼─┐   Vue Application   │ │
 │   │ │                         │ │   │      │ │                     │ │
 │   └─────────────────────────────┘   │      │ └─────────────────────┘ │
 └─────────────────────────────────────┘      └─────────────────────────┘
```

In both cases, you need to apply the following configuration as Java system
properties to the application:

| argument                                       | comment                                                                                                            |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `-Dorg.knime.ui.dev.mode=true`                 | Enables debugging the AP's browser (described in the [Debugging section](#section_debugging) of this README)       |
| `-Dorg.knime.ui.dev.url=http://localhost:3000` | Makes the AP use KNIME UI served from localhost instead of using the resources bundled with the KNIME UI Extension |

### Configuring a KNIME Analytics Platform installation

Add the arguments to the `<knime-installation-folder>/knime.ini` file. For
more information see [this page][debugap].

### Configuring an instance started from development environment

Set the system properties in the IDE's run configuration.

---

### Option 2: UI running in your browser

In this setting, the Backend (i.e the Executor) and the browser displaying
the frontend are separate components and must not necessarily be running
on the same machine. Instead of invoking the "Desktop AP" RCP Application,
you start a different kind of application that provides access to the
backend via a websocket server.

```
 ┌─────────────────────────────────────┐
 │      Eclipse RCP Application        │
 │ org.knime.gateway.executor.\        │  <- started either as AP build (e.g. a nightly build)
 │      GATEWAY_DEV_SERVER_APPLICATION │     or from IDE in development setup
 │     ┌─────────────────────────┐     │
 │     │                         │     │
 │     │         Backend         │     │
 │     │                         │     │
 │     └───────────┐▲────────────┘     │
 │                 ││                  │
 │   ┌─────────────▼└──────────────┐   │
 │   │      Websocket Server       │   │
 │   └─────────────┬▲──────────────┘   │
 └─────────────────┼┼──────────────────┘
                   ││
                   ││                        ┌─────────────────────────┐
                   ││                        │     Vite Dev Server     │
 ┌─────────────────▼└──────────────────┐     │ ┌─────────────────────┐ │
 │                                     │     │ │                     │ │
 │                                     ┼─────┼─►  KNIME UI Frontend  │ │
 │        Your Desktop Browser         ◄─────┼─┐   Vue Application   │ │
 │                                     │     │ │                     │ │
 │                                     │     │ └─────────────────────┘ │
 └─────────────────────────────────────┘     └─────────────────────────┘

```

### Enable access to Hub instances (Optional)

Both the backend and frontend will need to communicate with a Hub instance
for some features. In the production setting, this is facilitated implicitly
by virtue of the Executor and other Hub services being part of the same
cluster. In the development setting, we need to configure the base URL of a
hub instance and the credentials to access it.

Obtain an application password and ID via
`https://hubdev.knime.com/<YOUR_HUBDEV_USER>/settings/application-passwords`.

For the frontend, set the environment variables `KNIME_HUB_API_URL`,
`KNIME_HUB_AUTH_USER` and `KNIME_HUB_AUTH_PASS` in `.env`. See
the provided `.env.example` file for an example. This will setup a local vite
server proxy that can easily make requests to the hub without running into CORS issues.

### Configure and start the websocket server to provide the backend

Instruct the frontend where to reach the websocket server:

- Adjust the value of the `KNIME_BROWSER_DEV_WS_URL` variable to match the url
  and port of the running websocket server.
- Adjust the value of the `KNIME_BROWSER_DEV_HTTP_URL` variable to match the url
  and port of the running http/websocket-server. Required to make ui-extensions
  (node dialogs, node views, port views, ...) work.

Configure and start the websocket server: see instructions at [com.knime.
gateway.executor/README.md](https://github.com/knime/knime-com-gateway/blob/master/com.knime.gateway.executor/README.md)

### Install and use the Vue.js dev tools browser extension (Optional)

- Install the browser extension [Vue.js dev tools](https://devtools.vuejs.org/)
- On your browser, open up the Web Developer Tools and switch to the Vue tab
- You can inspect components, see their state and inspect the Vuex store,
  which makes development so much easier now.

---

### Option 3: UI loaded in iframe via [AP-loader](https://github.com/knime/knime-hub-ap-loader)

Only relevant if you need to develop for both knime-ui and the ap-loader
application: in addition to the above, you need to set in your `.env` file:

- `KNIME_BROWSER_DEV_MODE_EMBEDDED` variable to `true`

---

## Git hooks

To set up hooks via [husky] on the repository (recommended for a frontend-focused development setup) you can run the following npm script:

```sh
pnpm run add-husky
```

If working on a fullstack setup (backend & frontend) you might want to opt-out and instead fallback to using the global hooks approach (See [here](https://knime-com.atlassian.net/wiki/spaces/SPECS/pages/3023077413/Git+Setup#Set-up-commit-message-template)). This is because husky will intervene with the global hooks and takeover, meaning that if you have other global hooks set up for the repo then those won't work.

When committing your changes, a couple of commit hooks will run via [husky].

- `pre-commit` hook to lint and format the changes in your stage zone (via [lintstaged])
- `prepare-commit-msg` hook to format your commit message to conform with the required format by KNIME. In order for this to work you must set environment variables with your Atlassian email and API token. Refer to [webapps-common/scripts/README.md](webapps-common/scripts/README.md) for more information.

---

## Testing

### Running unit tests

This project contains unit tests written with [vitest].
They are run with

```sh
pnpm run test:unit
```

During development, you can use `pnpm run test:unit -- --watch` to have the unit tests run automatically whenever a
source file changes.

You can generate a coverage report with

```sh
pnpm run coverage
```

The output can be found in the `test-results` folder. It contains a browseable html report as well as raw coverage data in
[LCOV] and [Clover] format, which can be used in analysis software (SonarQube, Jenkins, …).

### Running E2E & performance tests

This project contains UI E2E and performance tests written with [Playwright]:

```sh
pnpm run test:e2e
pnpm run test:performance
```

Read more in [e2e/README.md](e2e/README.md).

<a id="section_debugging"></a>

## Debugging

Make sure you have `-Dorg.knime.ui.dev.mode=true` in your `<knime-installation-folder>/knime.ini`.

You can open the DevTools by clicking the `Inspect Code` button in the AP header toolbar.

An alternative way to do it would be:

1. In your system Chrome browser, go to `chrome://inspect`
2. Under "Devices" -> "Discover network targets", click the `Configure...` button
3. Add `localhost:8888` and close the popup
4. Under "Remote Target", you can click `inspect` to open the DevTools.

### Enable [Consola](https://www.npmjs.com/package/consola) logging

Set the `KNIME_LOG_LEVEL` item to `verbose` in the `localStorage` and then refresh the AP.

Alternatively, set the `KNIME_LOG_LEVEL` env variable to `verbose` in the `.env` file and then restart the dev server and restart the AP.

This will enable detailed logs in the DevTools Console.

## Running security audit

pnpm provides a check against known security issues of used dependencies. In most cases it is sufficient to only check
dependencies that are used in production. Run it by calling

```sh
pnpm audit --prod
```

---

## Build production version

Run the JS production build via:

```sh
pnpm run build
```

This will also run the `type-check` step to ensure there are no TypeScript errors in the codebase. The output build will be placed in a `/dist` folder in the root of the JS repository

[vue.js]: https://vuejs.org/
[node]: https://knime-com.atlassian.net/wiki/spaces/SPECS/pages/905281540/Node.js+Installation
[vitest]: https://vitest.dev/
[lcov]: https://github.com/linux-test-project/lcov
[clover]: http://openclover.org/
[Playwright]: https://playwright.dev/
[Installation guide]: https://docs.knime.com/latest/analytics_platform_installation_guide/index.html#_configuration_settings_and_knime_ini_file
[husky]: https://www.npmjs.com/package/husky
[lintstaged]: https://github.com/okonet/lint-staged

## Architecture overview

All the data exchange between the frontend and the backend happens in 2 ways:

- Client (FE) → Server (BE): via JSON RPC calls
- Server (BE) → Client (FE): via custom events.

### Client (FE) -> Server (BE)

The communication is made via [JSON RPC](https://www.jsonrpc.org/specification) (or rather, the message format conforms to JSON RPC). When the app starts, an RPC client will be created (using the [open-rpc](https://www.npmjs.com/package/@open-rpc/client-js) library); this client will be created with the appropriate transport depending on where the app will run. For example:

- For the desktop application it will create a custom transport that communicates to the BE via calls on the EquoCommService, which is globally registered (automatically) on the `window` object, supplied by the [Equo](https://equo.dev/) framework (which uses CEF).
- For the browser it will create a transport which will make the RPC calls over a WSS connection

All messages passed are automatically formatted and serialized for you. The methods that are available on the API are declared in the knime-com-shared repository, specifically in the [gateway.yaml](https://github.com/knime/knime-com-shared/blob/master/com.knime.gateway.codegen/src-gen/api/web-ui/gateway.yaml) file; which is used by knime-gateway.

Do note, that there’s an API integration on the application, so the typing (Typescript) for this API will be automatically created when the API code generation is run. More details on the corresponding section.

### Server (BE) -> Client (FE)

The application also has a mechanism to receive events sent from the BE; this is also enabled via the EquoCommService by registering an event handler under a specific action ID (think of it like a special message id)**; **this behavior is also registered when the app starts.

Whenever the handler is executed it means that an event is being received. These events are usually part of an operation made in the Workflow itself, but they can be any sort of event that the backend needs to send and that requires processing in the frontend application. Note that the format of this events is custom, and unlike outgoing requests from FE → BE the payload doesn’t conform to JSON RPC (nor it needs to)

> When running the app for the browser, the BE → FE communication is enabled by simply sending WSS messages that the application knows how to listen to

API calls behave like any other regular asynchronous HTTP call; they're a promise that when resolved either return a value or not. Special mention, however, should be made to certain API calls named “**workflow command**”s

A **workflow command**, is a term used to describe an action performed over the workflow that mutates the workflow state in some way (e.g moving an object, creating a connection, etc). Commands are also special in the sense that they’re part of the undo/redo stack; that is, a command can always be undone / replayed (this is of course handled by the backend itself).

The reason for making this distinction, is that a **workflow command** API call can, optionally, return a response object containing a `snapshotId` property (for most cases it does, but not always), as well as other properties depending on the type of command. Snapshot ids are incremental, and increase as you execute commands throughout the life-cycle of the app, guaranteeing that a higher `snapshotId` refers to a “more recent command”.

Commands, by nature, are asynchronous; not in the sense of a promise being resolved/rejected, but rather meaning that once the workflow command is completed on the backend side, their result will be communicated to the frontend via an event. This event is processed using the described behavior above (Server → Client) and its type in this particular case is a `WorkflowChangedEvent`. The event payload will also contain a `snapshotId` which will be used to correlate the arriving event with the command that originated the API call, as well as a number of operations to perform which will mutate and update the workflow state. (See “JSON Patch store plugin” in the **Other notes** section)

The backend guarantees that the events arrive in order, meaning that calling 2 commands in a certain order will guarantee that their corresponding events arrive also in the same order. Additionally, it could be the case that the state mutation for those 2 commands will be resolved by a single, optimized event.

Whenever a command that returns a `snapshotId` is called, the promise will be stalled and will only be resolved once an event arrives whose `snapshotId` **is equal or greater than that of the original command**. This ensures that state mutations on the workflow are always in-sync, and also provides other guarantees, like using the properties returned by the command’s response to execute an operation after the command is completed (for instance, selecting a node that was added to the workflow).

Making sure the command call’s promise **only resolves after its corresponding event has arrived** guarantees that all necessary operations have been applied, and the state is up to date, **before** executing any post-command operation which would rely on an up-to-date workflow state.

_Relevant files that can help clarify the described behavior:_ `src/api/events/event-syncer.ts` and the `postProcessCommandResponse` function in `src/api/gateway-api/index.ts`.

More details on the lifecycle of a workflow command as it goes from the FE to the BE (and back) can be seen [here](https://knime-com.atlassian.net/wiki/spaces/SPECS/pages/3423600838/Backend+Development+KNIME-GATEWAY#The-Signal-Cycle-of-a-FE-%E2%86%94%EF%B8%8E-BE-Interaction).

### API integration

For the development of knime-ui is also important to understand how the API integration works and how to update the API type definitions.
When you need to call any API method, you can do so by importing:

```
import { API } from '@api';
```

This `API` import will expose all available functionality grouped in 2 categories: Gateway API calls and Desktop API calls. We’ll go into details about each.

#### Gateway API calls

The implementation is found in the `src/api/gateway-api` folder. You can think of this as your standard http calls to a remote server. As described on the previous section (FE ↔︎ BE communication), these are technically not http calls, but rather JSON RPC calls that happen through a specific transport, but they will be wrapped in a promise so you can interact with them in a similar fashion to native http calls.

To improve development experience and reduce errors, all available API methods are typed and automatically generated based on the API schema (see: [gateway.yaml](https://github.com/knime/knime-com-shared/blob/master/com.knime.gateway.codegen/src-gen/api/web-ui/gateway.yaml)). Code generation can be run by checking out [knime-com-shared](https://github.com/knime/knime-com-shared) and running the corresponding Java app. Note that you need to have the knime-ui repository checked out and included in your Eclipse workspace. This is because the code generation will write a file called `generated-api` on the knime-ui project that's relative to knime-com-shared in the Eclipse workspace. The file will be written to: `org.knime.ui.js/src/api/gateway-api/generated-api.ts`.

When developing a feature, if your work includes changes to the API, then you must run the code generation and update the `generated-api` file, otherwise your changes in the API won't be detected correctly by typescript. (If you try to access the new API method and you have TS errors then the build step will fail on the type checking phase)

If you go to the file `src/api/gateway-api/index.ts` you'll notice how `createAPI` is initialized. This setup receives a configuration object (described by the type declared in `configuration.ts`) and returns an object that has all available methods as properties. The setup uses the RPC client implementation in the same folder (`rpc-client.ts`), which conforms to a specific interface so the generated code can trigger RPC calls in a predictable way, regardless of transport details.

#### Desktop API calls

The implementation for these can be found in the `src/api/desktop-api` folder. The general idea is that these are meant to be separated from the Gateway API calls for 2 reasons: first because they're meant to describe behavior/functionality that should only be available/implemented for the desktop version of the Analytics Platform and second because they don't make use of the transport to send RPC calls but rather they call “Browser functions” (also commonly referred to as “desktop functions”).

Browser functions (BF) are, simply put, functions that are registered by the backend directly to the window object. They're used to directly call behavior present on the backend code. This enables the BE to open dialogs and do any other type of logic where control is wanted to remain on the BE side. Since of course these functions are custom they won't be present in the window object when the app is ran in a browser environment; this is why they're considered as desktop-only functionality.

Unlike Gateway API calls, these are (at the time of writing) not part of any code generation logic. In order to get type completion of all the existing functions we must manually declare them in the `desktop.d.ts` definitions file. So, if working on a feature and your changes include making use of a new BF then you must declare its type in the aforementioned file. In addition to that, the implementation should be written in the `desktop-api.ts` file as an exported function, doing so will automatically make them available as part of the `API.desktop` object. Note that even though you can technically call the function directly by accessing it in the window object, it is discouraged to do so, and instead do it by writing the implementation as described before. This way we can have a way to guarantee that all desktop behavior access is made via a single entry point (API.desktop.xxx)
