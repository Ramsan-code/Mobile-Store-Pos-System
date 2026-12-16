import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { performance } from "node:perf_hooks";
import { atlasHandler } from "../server/atlas/handler.mjs";
import { collections } from "../server/atlas/schema.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.POS_QA_PLAYWRIGHT || "playwright");
const report = process.env.POS_QA_REPORT || "QA_REPORTS/capacity-remediation";
const resultsPath = resolve(report, "test-results", "capacity.json");
const demo = "http://127.0.0.1:4190";
const sizes = (
	process.env.POS_QA_CAPACITY_SIZES ??
	"100,500,1000,2500,4500,5000,10000,10800,25000,32400,50000,54000"
)
	.split(",")
	.map(Number);
assert.ok(
	sizes.every(
		(count) => Number.isSafeInteger(count) && count > 0 && count <= 54_000,
	),
);
const base = JSON.parse(
	await readFile(
		new URL("../docs/fixtures/practical-qa.json", import.meta.url),
		"utf8",
	),
);
const owner = {
	_id: "local-capacity-owner",
	role: "admin",
	shopId: "shop",
	status: "active",
};
const dbKey = "mobile-store-pos-db-v1";
const jsonBytes = (value) => Buffer.byteLength(JSON.stringify(value));
const ms = (start) => Math.round(performance.now() - start);

function makeWorkspace(count) {
	const data = structuredClone(base);
	const cable = data.products[0];
	const { customerId: _customerId, ...saleTemplate } = base.sales[1];
	const accessoryCount = 50;
	for (let i = 1; i <= accessoryCount; i++)
		data.products.push({
			...cable,
			id: "capacity-product-" + i,
			sku: "CAP-" + i,
			barcode: "",
			name: "Capacity accessory " + i,
			stock: 50,
		});
	for (let i = 1; i <= 50; i++)
		data.customers.push({
			...base.customers[0],
			id: "capacity-customer-" + i,
			name: "Capacity customer " + i,
			creditLimit: 5000,
			outstanding: 0,
		});
	for (let i = 1; i <= 8; i++)
		data.employees.push({
			...base.employees[0],
			id: "capacity-staff-" + i,
			name: "Capacity staff " + i,
		});
	for (let i = 0; i < Math.ceil(count / 30); i++) {
		const date = new Date(Date.UTC(2026, 11, 16 - i))
			.toISOString()
			.slice(0, 10);
		if (i % 5 === 0) {
			data.expenses.push({
				...base.expenses[0],
				id: "capacity-expense-" + i,
				date,
			});
			data.repairs.push({
				...base.repairs[0],
				id: "capacity-repair-" + i,
				ticketNumber: "CAP-REPAIR-" + i,
				receivedAt: date,
				dueDate: date,
			});
		}
		if (i % 30 === 0)
			for (const employee of data.employees)
				data.salaryPayments.push({
					id: `salary-${i}-${employee.id}`,
					employeeId: employee.id,
					employeeName: employee.name,
					type: "Salary",
					date,
					amount: employee.monthlySalary,
					note: "Synthetic month close",
				});
	}
	for (let i = 0; i < count; i++) {
		const suffix = String(i).padStart(8, "0");
		const soldAt = new Date(
			Date.UTC(2026, 11, 16 - Math.floor(i / 30), 5, i % 30),
		).toISOString();
		const product = data.products[3 + (i % accessoryCount)];
		const customer = i % 10 === 0 ? data.customers[2 + (i % 49)] : undefined;
		const id = "capacity-sale-" + suffix;
		const credit = Boolean(customer);
		const total = product.unitPrice;
		const paid = credit ? total - 100 : total;
		data.sales.push({
			...saleTemplate,
			id,
			invoiceNumber: "CAP-" + suffix,
			soldAt,
			...(customer
				? { customerId: customer.id, customerName: customer.name }
				: { customerName: "Walk-in customer" }),
			items: [
				{
					productId: product.id,
					productName: product.name,
					sku: product.sku,
					quantity: 1,
					unitPrice: total,
					unitCost: product.costPrice,
					lineTotal: total,
				},
			],
			subtotal: total,
			discount: 0,
			total,
			amountPaid: paid,
			paymentMethod: credit ? "Credit" : i % 5 === 0 ? "Card" : "Cash",
		});
		data.payments.push({
			id: "capacity-payment-" + suffix,
			saleId: id,
			...(customer ? { customerId: customer.id } : {}),
			method: credit || i % 5 !== 0 ? "Cash" : "Card",
			kind: "Sale payment",
			receivedAt: soldAt,
			amount: paid,
		});
		if (customer) {
			if (i % 100 === 0) customer.outstanding += 100;
			else
				data.payments.push({
					id: "capacity-repayment-" + suffix,
					customerId: customer.id,
					method: "Cash",
					kind: "Credit repayment",
					receivedAt: soldAt,
					amount: 100,
				});
			customer.creditLimit = Math.max(
				customer.creditLimit,
				customer.outstanding + 5000,
			);
		}
		data.stockMovements.push({
			id: "capacity-stock-" + suffix,
			productId: product.id,
			type: "Sold",
			occurredAt: soldAt,
			note: "CAP-" + suffix,
			quantityChange: -1,
		});
		data.auditLogs.push({
			id: "capacity-audit-" + suffix,
			action: "checkout",
			actor: owner._id,
			at: soldAt,
		});
	}
	return data;
}

function memoryDatabase(data) {
	const root = {
		schemaVersion: data.schemaVersion,
		revision: data.revision,
		settings: data.settings,
	};
	const rows = Object.fromEntries(
		Object.entries(collections).map(([key, name]) => [
			name,
			new Map(data[key].map((record, order) => [record.id, { record, order }])),
		]),
	);
	const checkoutKeys = new Map();
	const db = {
		collection: (name) => {
			if (name === "auth_profiles") return { findOne: () => owner };
			if (name === "auth_audit") return { insertOne: () => {} };
			if (name === "checkout_requests")
				return {
					findOne: ({ _id }) => checkoutKeys.get(_id),
					insertOne: (record) => checkoutKeys.set(record._id, record),
				};
			if (name === "shop_settings")
				return {
					findOne: () => root,
					updateOne: (condition, update) => {
						if (condition.revision !== root.revision)
							return { matchedCount: 0 };
						root.revision += update.$inc.revision;
						root.settings = update.$set.settings;
						return { matchedCount: 1 };
					},
				};
			const records = rows[name];
			assert.ok(records, name);
			return {
				find: () => ({
					sort: () => ({
						toArray: () =>
							[...records.values()].sort((a, b) => a.order - b.order),
					}),
				}),
				bulkWrite: (operations) => {
					for (const { replaceOne, deleteOne } of operations) {
						if (replaceOne)
							records.set(replaceOne.filter._id, replaceOne.replacement);
						else records.delete(deleteOne.filter._id);
					}
				},
			};
		},
	};
	const client = {
		withSession: (run) => run({ withTransaction: (operation) => operation() }),
	};
	return { db, client };
}

async function measureApi(data) {
	let server;
	const handler = atlasHandler(
		{ POS_AUTH_MODE: "firebase", CLOUDINARY_CLOUD_NAME: "synthetic-pos" },
		{
			local: true,
			identity: {
				getAdmin: () => ({
					verifyIdToken: () => ({ uid: owner._id, email_verified: true }),
				}),
				connect: () => memory,
			},
		},
	);
	const memory = memoryDatabase(data);
	try {
		server = createServer((req, res) => {
			handler(req, res).catch(() => res.destroy());
		});
		await new Promise((ready, reject) =>
			server.once("error", reject).listen(0, "127.0.0.1", ready),
		);
		const origin = "http://127.0.0.1:" + server.address().port;
		async function call(action, payload) {
			const body = payload === undefined ? undefined : JSON.stringify(payload);
			const start = performance.now();
			const response = await fetch(origin + "/api/atlas", {
				method: "POST",
				headers: {
					Origin: origin,
					Authorization: "Bearer synthetic.test.token",
					"Content-Type": "application/json",
					"X-Atlas-Action": action,
				},
				body,
				signal: AbortSignal.timeout(20_000),
			});
			const raw = await response.text();
			return {
				sample: {
					status: response.status,
					requestBytes: body ? Buffer.byteLength(body) : 0,
					responseBytes: Buffer.byteLength(raw),
					elapsedMs: ms(start),
				},
				value: JSON.parse(raw),
			};
		}
		const read = await call("read");
		assert.equal(read.sample.status, 200);
		assert.equal(read.value.sales.length, data.sales.length);
		const save = await call("save", {
			...read.value,
			settings: { ...read.value.settings, shopName: "Capacity Save" },
		});
		const expectedSaveStatus =
			save.sample.requestBytes > 4 * 1024 * 1024 ? 413 : 200;
		assert.equal(
			save.sample.status,
			expectedSaveStatus,
			JSON.stringify({ sample: save.sample, error: save.value.error }),
		);
		if (expectedSaveStatus === 413)
			assert.deepEqual(save.value, { error: "size" });
		const key = randomUUID();
		const checkout = await call("checkout", {
			key,
			revision: read.value.revision + (save.sample.status === 200 ? 1 : 0),
			customerId: "",
			method: "Cash",
			discount: 0,
			paid: data.products[0].unitPrice,
			lines: [{ productId: data.products[0].id, quantity: 1 }],
		});
		assert.equal(checkout.sample.status, 200);
		assert.equal(checkout.value.database.sales.length, data.sales.length + 1);
		const lookup = await call("lookup_checkout", { key });
		assert.equal(lookup.sample.status, 200);
		assert.equal(lookup.value.sale.id, checkout.value.sale.id);
		const backup = await call("backup");
		assert.equal(backup.sample.status, 200);
		assert.equal(backup.value.sales.length, data.sales.length + 1);
		return {
			read: read.sample,
			save: save.sample,
			checkout: checkout.sample,
			lookup: lookup.sample,
			backup: backup.sample,
		};
	} finally {
		if (server?.listening) await new Promise((done) => server.close(done));
	}
}

async function measureBrowser(browser, data, addedSales) {
	if (addedSales > 50_000)
		return {
			status: "API_ONLY",
			reason: "Five-year projection probe. Browser matrix is capped at 50,000.",
		};
	const context = await browser.newContext({
		timezoneId: "Asia/Colombo",
		acceptDownloads: true,
	});
	const raw = JSON.stringify(data);
	const log = {
		status: "PASS",
		console: [],
		timings: {},
		localStorageQuotaExceeded: false,
	};
	await context.route("**/*", (route) => {
		const url = new URL(route.request().url());
		if (url.origin !== demo) return route.abort();
		if (url.pathname === "/capacity-fixture")
			return route.fulfill({ contentType: "application/json", body: raw });
		return route.continue();
	});
	await context.addInitScript(() => {
		window.capacityLongTasks = [];
		new PerformanceObserver((entries) =>
			window.capacityLongTasks.push(
				...entries.getEntries().map(({ duration }) => duration),
			),
		).observe({ type: "longtask", buffered: true });
	});
	await context.addInitScript((key) => {
		const request = new XMLHttpRequest();
		request.open("GET", "/capacity-fixture", false);
		request.send();
		if (request.status !== 200)
			throw new Error("Synthetic workspace could not be seeded.");
		const data = request.responseText;
		try {
			localStorage.setItem(key, data);
			window.capacityQuotaExceeded = false;
		} catch (error) {
			if (error.name !== "QuotaExceededError") throw error;
			let workspace = data;
			const get = Storage.prototype.getItem;
			const set = Storage.prototype.setItem;
			Storage.prototype.getItem = function (name) {
				return this === localStorage && name === key
					? workspace
					: get.call(this, name);
			};
			Storage.prototype.setItem = function (name, value) {
				if (this === localStorage && name === key) workspace = String(value);
				else set.call(this, name, value);
			};
			window.capacityQuotaExceeded = true;
		}
	}, dbKey);
	const page = await context.newPage();
	page.setDefaultTimeout(12_000);
	page.on("pageerror", (error) => log.console.push(error.message));
	const cdp = await context.newCDPSession(page);
	async function heap() {
		return (
			Math.round(
				((await cdp.send("Runtime.getHeapUsage")).usedSize / 1024 ** 2) * 10,
			) / 10
		);
	}
	async function timed(name, action) {
		const start = performance.now();
		await action();
		await page.evaluate(
			() =>
				new Promise((done) =>
					requestAnimationFrame(() => requestAnimationFrame(done)),
				),
		);
		log.timings[name] = ms(start);
	}
	const nav = (slug) =>
		page.locator(`#workspace-navigation a[href="${slug}"]:visible`).first();
	const button = (name) => page.getByRole("button", { name, exact: true });
	try {
		const loadStart = performance.now();
		await page.goto(demo + "/login");
		await page.locator("#entry-profile").waitFor();
		log.timings.coldAppLoadMs = ms(loadStart);
		log.localStorageQuotaExceeded = await page.evaluate(
			() => window.capacityQuotaExceeded,
		);
		await page.locator("#entry-profile").selectOption("usr-admin");
		await timed("workspaceEntryMs", async () => {
			await button("Enter workspace").click();
			await page.waitForURL(demo + "/");
		});
		log.entryHeapMiB = await heap();
		await nav("/pos").click();
		const search = page.getByRole("textbox", {
			name: "Scan barcode or search products",
		});
		await timed("productSearchMs", async () => {
			await search.fill("CAP-50");
			await page.getByText("Capacity accessory 50", { exact: true }).waitFor();
		});
		await search.fill("2026121500012");
		await search.press("Enter");
		await page.locator(".checkout-button:visible").first().click();
		await timed("demoCheckoutToSavedMs", async () => {
			await button("Complete sale").click();
			await page.getByRole("heading", { name: "Sale completed" }).waitFor();
		});
		await button("Start another sale").click();
		await timed("reportRenderMs", async () => {
			await nav("/reports").click();
			await button("Monthly report").click();
			await page.getByRole("heading", { name: "Monthly summary" }).waitFor();
		});
		await nav("/backup").click();
		const exportStart = performance.now();
		const [download] = await Promise.all([
			page.waitForEvent("download"),
			button("Download backup").click(),
		]);
		const file = await download.path();
		log.portableBackupBytes = (await stat(file)).size;
		log.timings.backupDownloadMs = ms(exportStart);
		const restoreStart = performance.now();
		page.once("dialog", (dialog) => dialog.accept());
		await page.locator("input[type=file]").setInputFiles(file);
		await page.getByRole("status").waitFor();
		const restored = await page.evaluate(
			(key) => JSON.parse(localStorage.getItem(key)).sales.length,
			dbKey,
		);
		assert.equal(restored, data.sales.length + 1);
		log.timings.restoreMs = ms(restoreStart);
		log.heapBeforeHistoryMiB = await heap();
		// Avoid unbounded DOM growth when the tested route renders all invoices as table rows.
		if (addedSales <= 10_000 && log.heapBeforeHistoryMiB < 350) {
			await timed("historyRenderMs", async () => {
				await nav("/invoices").click();
				await page
					.getByRole("textbox", { name: "Search invoice, customer or IMEI" })
					.waitFor();
			});
			log.invoiceRows = await page.locator("tbody tr").count();
			assert.equal(log.invoiceRows, data.sales.length + 1);
			log.heapAfterHistoryMiB = await heap();
		} else
			log.historyBlocker =
				"Full table DOM guard above 10,000 rows or 350 MiB before rendering.";
		const tasks = await page.evaluate(() => window.capacityLongTasks);
		log.longTasks = { count: tasks.length, maximumMs: Math.max(0, ...tasks) };
	} catch (error) {
		log.status = "FAIL";
		log.error = error.message.split("\n").slice(0, 4).join(" ");
		await page
			.screenshot({
				path: resolve(
					report,
					"screenshots",
					`capacity-${addedSales}-failure.png`,
				),
				timeout: 3000,
			})
			.catch(() => {});
	} finally {
		await context.close();
	}
	return log;
}

const results = {
	revision: process.env.POS_QA_REVISION ?? "working tree",
	node: process.version,
	timestamp: new Date().toISOString(),
	scenarios: [],
	scope:
		"Real Atlas handler and HTTP transport with in-memory Mongo and simulated identity. Local built demo, real browser. Above Chromium storage quota, a test-only in-memory adapter measures rendering without implying durable local storage.",
};
const browser = await chromium.launch({
	headless: true,
	args: ["--no-sandbox", "--disable-background-networking"],
});
results.chromium = browser.version();
try {
	for (const addedSales of sizes) {
		const data = makeWorkspace(addedSales);
		const start = performance.now();
		const workspaceBytes = jsonBytes(data);
		const serializationMs = ms(start);
		const api = await measureApi(data);
		const browserResult = await measureBrowser(browser, data, addedSales);
		const scenario = {
			addedSales,
			totalSales: data.sales.length,
			workspaceBytes,
			serializationMs,
			collections: Object.fromEntries(
				Object.entries(collections).map(([key]) => [
					key,
					{ rows: data[key].length, bytes: jsonBytes(data[key]) },
				]),
			),
			api,
			browser: browserResult,
		};
		results.scenarios.push(scenario);
		await writeFile(resultsPath, JSON.stringify(results, null, 2) + "\n");
		console.log(JSON.stringify({ addedSales, api, browser: browserResult }));
		if (
			browserResult.status === "FAIL" &&
			process.env.POS_QA_STOP_ON_FAIL === "1"
		)
			break;
	}
} finally {
	await browser.close();
}
if (results.scenarios.some(({ browser: result }) => result.status === "FAIL"))
	process.exitCode = 1;
