// Reads the Albert Heijn order or list straight from AH, on the Pi.
// One timer per module instance; one AH call at a time for all of them.
const NodeHelper = require("node_helper");
const Log = require("logger");
const { TokenStore, fetchGroceries, defaultTokenFile } = require("./ah.js");

module.exports = NodeHelper.create({
	start() {
		this.instances = new Map();
		this.store = new TokenStore(defaultTokenFile);
		this.inflight = null;
	},

	stop() {
		for (const { timer } of this.instances.values()) clearInterval(timer);
		this.instances.clear();
	},

	socketNotificationReceived(notification, payload) {
		if (notification !== "AH_START") return;
		const { id, config } = payload;
		const old = this.instances.get(id);
		if (old) clearInterval(old.timer);
		const fetchNow = () => this.fetchFor(id);
		this.instances.set(id, { timer: setInterval(fetchNow, Math.max(config.updateInterval, 60_000)) });
		fetchNow();
	},

	async fetchFor(id) {
		this.inflight ||= fetchGroceries(this.store).finally(() => (this.inflight = null));
		try {
			const data = await this.inflight;
			this.sendSocketNotification("AH_DATA", { id, data: { ...data, updated: new Date(Date.now()).toISOString() } });
		} catch (e) {
			Log.error(`${e.message}`);
			this.sendSocketNotification("AH_ERROR", { id, error: e.message, signedOut: e.status === 401 });
		}
	},
});
