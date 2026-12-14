# MMM-AHBoodschappen

A [MagicMirror²](https://magicmirror.builders) module that shows your
[Albert Heijn](https://www.ah.nl) groceries: the products in your open online
order with its delivery day, or your shopping list ("Mijn lijstje") when no
order is open.

*Nederlands:* een MagicMirror²-module die je openstaande AH-bestelling met de
bezorgdag laat zien, of je boodschappenlijstje als er geen bestelling openstaat.

The module only reads. It contains no code that changes your list, your order
or your account.

## Not affiliated with Albert Heijn

This is an unofficial module. Albert Heijn has no public API; the module uses
the same (undocumented) API as the Albert Heijn app. It can stop working
whenever Albert Heijn changes that API, and using it may not be in line with
Albert Heijn's terms of use. Use it at your own risk. "Albert Heijn" and "AH"
are trademarks of Albert Heijn B.V.

## Requirements

- MagicMirror² 2.30 or newer
- Node.js 22 or newer (no npm packages needed)
- An Albert Heijn account (Netherlands)

## Installation

```bash
cd ~/MagicMirror/modules
git clone https://github.com/nduijvelshoff/MMM-AHBoodschappen.git
```

### Sign in once

Run the sign-in on the machine that runs MagicMirror, as the user that runs it:

```bash
cd ~/MagicMirror/modules/MMM-AHBoodschappen
node login.js
```

1. Open the link it prints in a browser and sign in at Albert Heijn.
2. After signing in, the browser tries to open an address that starts with
   `appie://login-exit?code=`. Browsers cannot open it and show an error or do
   nothing. Copy that address: in Chrome or Edge, open Developer tools
   (Network tab) *before* you sign in, and copy the `appie://...` address from
   the last request.
3. Paste the address (or just the code) into `login.js`.

The tokens are stored in `.ah-tokens.json` in the module folder (readable only
by you). Albert Heijn issues a new refresh token on every refresh; the module
saves it each time. Keep that file private, and do not copy it to a second
machine: only one place can use a sign-in. If the mirror shows "Not signed in",
run `node login.js` again.

## Configuration

```js
{
  module: "MMM-AHBoodschappen",
  position: "top_right",
  header: "Boodschappen",
  config: {
    updateInterval: 15 * 60 * 1000,
    maxItems: 12
  }
},
```

| Option | Default | Description |
| --- | --- | --- |
| `updateInterval` | `900000` (15 min) | Time between updates in milliseconds. Minimum one minute; please keep it modest. |
| `maxItems` | `12` | Most products to show; the rest is shown as "and N more". |
| `showDelivery` | `true` | Show the delivery day of an open order. |

Texts are in Dutch and English and follow MagicMirror's `language` setting.

## What it shows

- **Open order** (a delivery slot was chosen in the AH app): the products in
  the order, sorted as in the app, with the delivery day above them.
- **No open order**: the products and free-text notes on your shopping list
  that are not crossed off.

## License

[MIT](LICENSE)
