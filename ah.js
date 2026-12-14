// Minimal read-only client for Albert Heijn's (unofficial) mobile API, as the
// AH app and appie-go use it. It only signs in, refreshes its own tokens and
// reads the basket; it has no code that changes anything at AH.
const fs = require("node:fs");
const path = require("node:path");

const API = process.env.AH_API_BASE || "https://api.ah.nl";
const CLIENT_ID = "appie-ios";
const HEADERS = {
	"User-Agent": "Appie/9.28 (iPhone17,3; iPhone; CPU OS 26_1 like Mac OS X)",
	"x-client-name": CLIENT_ID,
	"x-client-version": "9.28",
	"x-application": "AHWEBSHOP",
	Accept: "application/json",
	"Content-Type": "application/json",
};
const LOGIN_URL = `https://login.ah.nl/login?client_id=${CLIENT_ID}&response_type=code&redirect_uri=appie://login-exit`;

const BASKET_QUERY = `query MirrorBasket {
  basket {
    itemsInList { quantity isStrikethrough position product { title } }
    itemsInOrder { quantity position product { title } }
    notes { description quantity isStrikethrough position }
    summary { shoppingType deliveryDate }
  }
}`;

class AHError extends Error {
	constructor(message, status) {
		super(message);
		this.status = status;
	}
}

async function post(pathname, body, accessToken) {
	const headers = { ...HEADERS };
	if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
	const res = await fetch(API + pathname, {
		method: "POST",
		headers,
		body: JSON.stringify(body),
		signal: AbortSignal.timeout(30_000),
	});
	if (!res.ok) throw new AHError(`Albert Heijn answered ${res.status} on ${pathname}`, res.status);
	return res.json();
}

// Tokens live in one file (mode 600). AH rotates the refresh token on every
// refresh, so the new pair is written before it is used.
class TokenStore {
	constructor(file) {
		this.file = file;
	}

	read() {
		try {
			return JSON.parse(fs.readFileSync(this.file, "utf8"));
		} catch {
			return null;
		}
	}

	write(tok) {
		const data = {
			access_token: tok.access_token,
			refresh_token: tok.refresh_token,
			expires_at: Date.now() + (tok.expires_in || 0) * 1000,
		};
		const tmp = `${this.file}.tmp`;
		fs.writeFileSync(tmp, JSON.stringify(data), { mode: 0o600 });
		fs.renameSync(tmp, this.file);
		return data;
	}
}

async function exchangeCode(store, code) {
	return store.write(await post("/mobile-auth/v1/auth/token", { clientId: CLIENT_ID, code }));
}

let refreshing = null;
async function accessToken(store) {
	const tok = store.read();
	if (!tok?.refresh_token) throw new AHError("not signed in at Albert Heijn: run login.js", 401);
	if (tok.access_token && tok.expires_at - Date.now() > 60_000) return tok.access_token;
	refreshing ||= post("/mobile-auth/v1/auth/token/refresh", { clientId: CLIENT_ID, refreshToken: tok.refresh_token })
		.then((t) => store.write(t))
		.finally(() => (refreshing = null));
	return (await refreshing).access_token;
}

const byPosition = (a, b) => (a.position ?? 0) - (b.position ?? 0);

// The open order when there is one (with its delivery day), else the list.
async function fetchGroceries(store) {
	const token = await accessToken(store);
	const answer = await post("/graphql", { query: BASKET_QUERY }, token);
	if (answer.errors?.length) throw new AHError(`Albert Heijn: ${answer.errors[0].message}`);
	const b = answer.data?.basket || {};
	const summary = b.summary || {};
	const hasOrder = b.itemsInOrder != null || !!summary.shoppingType || !!summary.deliveryDate;
	if (hasOrder) {
		return {
			mode: "order",
			delivery: summary.deliveryDate ? { date: String(summary.deliveryDate).slice(0, 10) } : {},
			items: (b.itemsInOrder || [])
				.slice()
				.sort(byPosition)
				.map((i) => ({ name: i.product?.title || "?", quantity: i.quantity })),
		};
	}
	const products = (b.itemsInList || [])
		.filter((i) => !i.isStrikethrough)
		.map((i) => ({ name: i.product?.title || "?", quantity: i.quantity, position: i.position }));
	const notes = (b.notes || [])
		.filter((n) => !n.isStrikethrough)
		.map((n) => ({ name: n.description, quantity: Math.max(n.quantity || 1, 1), position: n.position }));
	return {
		mode: "list",
		items: [...products, ...notes].sort(byPosition).map(({ name, quantity }) => ({ name, quantity })),
	};
}

const defaultTokenFile = path.join(__dirname, ".ah-tokens.json");

module.exports = { LOGIN_URL, TokenStore, exchangeCode, fetchGroceries, defaultTokenFile, AHError };
