# basic-browser-spa

Current static web runtime for indrolend.com.

The root `index.html` selects the [Indrolend catalog](examples/indrolend/content.js) through its `spa-content` meta tag. `data/` contains the Digital Breakdown web/store surface. `drift/` contains the Endless Learning build.

For a new site, start with [the neutral catalog](js/content.js) and keep application data separate from `main.js`. See [the hosting checklist](SECURITY.md) for production settings.

## Run

```sh
python -m http.server 8000
```

Open `http://127.0.0.1:8000/`.

## Test

```sh
npm test
```

For a focused check, pass the name option before the test file and confirm the output identifies the named test:

```sh
node --test --test-name-pattern="^discovery awards are idempotent$" test/sharedEconomy.test.cjs
```
