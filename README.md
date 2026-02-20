# edgy-hebrew

Render layouts to images with Hebrew (RTL) support. Powered by [Takumi](https://takumi.kane.tw/) and Cloudflare Workers.

## How it works

1. A Takumi WASM renderer is initialized at startup with the [Secular One](https://fonts.google.com/specimen/Secular+One) font (Hebrew + Latin).
2. **POST /** — accepts a JSON layout tree, renders it to PNG, caches the result using a SHA-256 hash of the input, and returns `{ hash, url }`.
3. **GET /image/:hash** — serves a cached PNG by its content hash.

## API

### `POST /`

Render an image from a Takumi container node.

**Request body** — a JSON node tree with `type: "container"` at the root. Nodes accept a `tw` property for [Tailwind CSS](https://tailwindcss.com/) classes and/or a `style` property for explicit styles:

```json
{
  "type": "container",
  "tw": "text-xl bg-white w-full h-full grid place-items-center whitespace-pre-line p-8",
  "children": [
    {
      "type": "text",
      "tw": "text-2xl text-center mb-4",
      "style": { "textDecoration": "underline" },
      "text": "אליעזר בן יהודה"
    },
    {
      "type": "text",
      "text": "שני דברים מצערים אותי, ואיני יכול להתנחם בגינם: שלא נולדתי בירושלים, אפילו לא בארץ ישראל, ושהמילים הראשונות שיצאו את פי לא נאמרו בעברית."
    }
  ]
}
```

**Response** — `200 OK`:

```json
{
  "hash": "a1b2c3d4...",
  "url": "https://your-worker.workers.dev/image/a1b2c3d4..."
}
```

### `GET /image/:hash`

Returns the cached PNG image, or `404` if the image has expired or was never generated.

**Output**

![Quote example](examples/quote-output.png)

## Examples

See the [`examples/`](examples/) folder for more complex layout examples.

![Weather example](examples/weather-output.png)

## Setup

### Prerequisites

- A [Cloudflare account](https://www.cloudflare.com) (free tier works)

### Install & run

```bash
npm install

# local development
npm run dev

# deploy to Cloudflare
npm run deploy
```

## License

MIT

The [Secular One](https://github.com/googlefonts/secular) font is copyright 2016 The Secular One Project Authors and is licensed under the [SIL Open Font License, Version 1.1](https://scripts.sil.org/OFL).
