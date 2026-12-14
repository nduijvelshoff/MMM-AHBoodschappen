/* MMM-AHBoodschappen: shows the open Albert Heijn order (with its delivery
 * day), or the shopping list when no order is open. Read-only. */
Module.register("MMM-AHBoodschappen", {
	requiresVersion: "2.30.0",

	defaults: {
		updateInterval: 15 * 60 * 1000,
		maxItems: 12,
		showDelivery: true,
	},

	start() {
		this.result = null;
		this.error = null;
		this.sendSocketNotification("AH_START", { id: this.identifier, config: this.config });
	},

	getStyles() {
		return ["MMM-AHBoodschappen.css", "font-awesome.css"];
	},

	getTranslations() {
		return { nl: "translations/nl.json", en: "translations/en.json" };
	},

	socketNotificationReceived(notification, payload) {
		if (payload.id !== this.identifier) return;
		if (notification === "AH_DATA") {
			this.result = payload.data;
			this.error = null;
		} else if (notification === "AH_ERROR") {
			this.error = payload;
		}
		this.updateDom(500);
	},

	getDom() {
		const root = document.createElement("div");
		root.className = "ahb small";
		const d = this.result;
		if (!d || this.error?.signedOut) {
			root.classList.add("dimmed");
			root.textContent = this.error ? this.translate(this.error.signedOut ? "SIGNED_OUT" : "UNREACHABLE") : this.translate("LOADING");
			return root;
		}
		if (this.config.showDelivery && d.mode === "order" && d.delivery?.date) {
			const head = document.createElement("div");
			head.className = "ahb-delivery xsmall";
			head.innerHTML = '<i class="fas fa-truck"></i> ';
			head.appendChild(document.createTextNode(`${this.translate("DELIVERY")} ${this.dayText(d.delivery.date)}`));
			root.appendChild(head);
		}
		const items = d.items || [];
		if (!items.length) {
			const empty = document.createElement("div");
			empty.className = "dimmed";
			empty.textContent = this.translate(d.mode === "order" ? "EMPTY_ORDER" : "EMPTY_LIST");
			root.appendChild(empty);
		} else {
			const table = document.createElement("table");
			for (const i of items.slice(0, this.config.maxItems)) {
				const row = table.insertRow();
				const qty = row.insertCell();
				qty.className = "ahb-qty light";
				qty.textContent = i.quantity > 1 ? i.quantity + "×" : "";
				const name = row.insertCell();
				name.className = "ahb-title bright";
				name.textContent = i.name;
			}
			root.appendChild(table);
			if (items.length > this.config.maxItems) {
				const more = document.createElement("div");
				more.className = "ahb-more xsmall dimmed";
				more.textContent = this.translate("MORE", { count: items.length - this.config.maxItems });
				root.appendChild(more);
			}
		}
		if (this.error) {
			const note = document.createElement("div");
			note.className = "ahb-stale xsmall dimmed";
			note.textContent = this.translate("STALE", { time: new Date(d.updated).toLocaleTimeString(config.locale, { hour: "2-digit", minute: "2-digit" }) });
			root.appendChild(note);
		}
		return root;
	},

	dayText(day) {
		const p = (n) => String(n).padStart(2, "0");
		const iso = (x) => `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`;
		const now = new Date(Date.now());
		if (day === iso(now)) return this.translate("TODAY");
		if (day === iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))) return this.translate("TOMORROW");
		const [y, m, d] = day.split("-").map(Number);
		return new Date(y, m - 1, d).toLocaleDateString(config.locale, { weekday: "long", day: "numeric", month: "short" });
	},
});
