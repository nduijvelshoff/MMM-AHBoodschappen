#!/usr/bin/env node
// One-time sign-in at Albert Heijn for MMM-AHBoodschappen.
//   node login.js
// Open the link it prints, sign in, and paste the appie://login-exit?code=...
// address (or just the code). The tokens go to .ah-tokens.json (mode 600).
const readline = require("node:readline/promises");
const { LOGIN_URL, TokenStore, exchangeCode, fetchGroceries, defaultTokenFile } = require("./ah.js");

(async () => {
	console.log("1. Open this link in a browser and sign in at Albert Heijn:\n");
	console.log("   " + LOGIN_URL + "\n");
	console.log("2. After signing in the browser tries to open an address starting with");
	console.log("   appie://login-exit?code=... and shows an error. Copy that address");
	console.log("   (in Chrome: Developer tools > Network, or the error page) and paste it here.\n");
	const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
	const answer = (await rl.question("Address or code: ")).trim();
	rl.close();
	const code = answer.includes("code=") ? new URL(answer.replace(/^appie:/, "https:")).searchParams.get("code") : answer;
	if (!code) throw new Error("no code found");
	const store = new TokenStore(defaultTokenFile);
	await exchangeCode(store, code);
	const g = await fetchGroceries(store);
	console.log(`\nSigned in. ${g.mode === "order" ? "Open order" : "Shopping list"}: ${g.items.length} item(s).`);
})().catch((e) => {
	console.error("Sign-in failed: " + e.message);
	process.exit(1);
});
