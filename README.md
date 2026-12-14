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
- Node.js 22 or newer (MagicMirror² itself already needs it; no extra npm
  packages are installed)
- An Albert Heijn account (Netherlands) with which you shop online
- A computer with Chrome or Edge for the one-time sign-in (it does not have to
  be the mirror)

### External API

The module talks to `api.ah.nl`, the API behind the Albert Heijn app. It is not
public and has no documentation. It needs **no API key** and costs nothing; you
sign in with your own Albert Heijn account (see below). The module asks for
your groceries once per `updateInterval` (15 minutes by default), and refreshes
its sign-in by itself.

## Installation

1. Go to the `modules` folder of MagicMirror² and download the module:

   ```bash
   cd ~/MagicMirror/modules
   git clone https://github.com/nduijvelshoff/MMM-AHBoodschappen.git
   ```

   There is no `npm install` step: the module has no dependencies.

2. Sign in at Albert Heijn once (next section).
3. Add the module to `config/config.js` ([Configuration](#configuration)).
4. Restart MagicMirror² (for example `pm2 restart MagicMirror` if you use pm2,
   or stop it and run `npm run start` again).

### Sign in once

Run the sign-in on the machine that runs MagicMirror², as the user that runs
it. Over SSH works fine:

```bash
cd ~/MagicMirror/modules/MMM-AHBoodschappen
node login.js
```

It prints a link and waits. Then, on any computer with Chrome or Edge:

1. Open a new tab and open the Developer tools: `F12` (Windows, Linux) or
   `Cmd`+`Option`+`I` (Mac). Choose the **Network** tab and tick **Preserve
   log**.
2. In the same tab, open the link that `login.js` printed and sign in with your
   Albert Heijn account.
3. After signing in the page seems to do nothing, or shows an error. That is
   expected: Albert Heijn sends the browser to an address for the AH app, which
   starts with `appie://login-exit?code=`.
4. In the Network list, find the last entry whose name starts with
   `login-exit?code=` (it is shown as failed). Right-click it and choose
   **Copy** > **Copy URL**.
5. Paste it at the `Address or code:` prompt of `login.js` and press Enter.
   Do this within a few minutes: the code is only valid for a short time.

`login.js` then says `Signed in.` and how many products it found.

The sign-in is stored in `.ah-tokens.json` in the module folder (readable only
by you). Albert Heijn issues a new sign-in token on every refresh; the module
saves it each time. Keep that file private, and do not copy it to a second
machine: only one place can use a sign-in. If the mirror shows "Not signed in",
run `node login.js` again.

## Configuration

Add this to the `modules` array in `config/config.js`:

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

## Updating

```bash
cd ~/MagicMirror/modules/MMM-AHBoodschappen
git pull
```

Then restart MagicMirror². Your sign-in (`.ah-tokens.json`) stays in place.

## Troubleshooting

| On the mirror | What to do |
| --- | --- |
| Not signed in at Albert Heijn | Run `node login.js` again (see [Sign in once](#sign-in-once)). |
| Albert Heijn unreachable | The mirror has no internet, or Albert Heijn's API is down or changed. Look in the MagicMirror² log for lines with `MMM-AHBoodschappen`. If it keeps failing, open an issue. |
| Not updated since … | The last update failed; the module shows the last list it got and tries again at the next update. |

## What it shows

- **Open order** (a delivery slot was chosen in the AH app): the products in
  the order, sorted as in the app, with the delivery day above them.
- **No open order**: the products and free-text notes on your shopping list
  that are not crossed off.

## License

[MIT](LICENSE)
