# Getting Started

## Installation

Install deepslate from npm:

```sh
npm install deepslate
```

Or include it directly in an HTML page:

```html
<script src="https://unpkg.com/deepslate@0.28.0"></script>
```

## Usage

Everything is exported from the package root. For example, reading and writing an NBT file:

```ts
import { NbtFile, NbtString } from 'deepslate'

const file = NbtFile.read(new Uint8Array(await res.arrayBuffer()))
file.root.set('Hello', new NbtString('World!'))
const data = file.write()
```

Each module is also available as a subpath (e.g. `deepslate/nbt` or `deepslate/render`).
