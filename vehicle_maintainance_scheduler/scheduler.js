const http = require("http");
const fs = require("fs");
const path = require("path");

const BASE_URL = "http://4.224.186.213";
const AUTH_URL = `${BASE_URL}/auth`;
const DEPOTS_URL = `${BASE_URL}/evaluation-service/depots`;
const VEHICLES_URL = `${BASE_URL}/evaluation-service/vehicles`;
const AUTH_TOKEN = process.env.EVAL_API_TOKEN || "";
const AUTH_BODY = {
  email: "manish1.20102038@iiitbh.ac.in",
  name: "manish kuamar",
  rollNo: "230102038",
  accessCode: "NbQTbT",
  clientID: "f283e84d-9d66-4c5d-8e55-bcd27d0dd6db",
  clientSecret: "nbSmcEAfwSeaQntt",
};
const OUT_FILE = path.join(__dirname, "results.json");

function fetchJson(url, headers) {
  return new Promise((resolve, reject) => {
    http
      .get(url, { headers: headers || {} }, (res) => {
        let raw = "";
        res.on("data", (chunk) => (raw += chunk));
        res.on("end", () => {
          try {
            if (
              res.statusCode &&
              (res.statusCode < 200 || res.statusCode >= 300)
            ) {
              return reject(
                new Error(`Request failed ${res.statusCode}: ${raw}`),
              );
            }
            resolve(JSON.parse(raw));
          } catch (err) {
            reject(err);
          }
        });
      })
      .on("error", reject);
  });
}

function postJson(url, body) {
  const data = JSON.stringify(body || {});
  return new Promise((resolve, reject) => {
    const req = http.request(
      url,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(data),
        },
      },
      (res) => {
        let raw = "";
        res.on("data", (chunk) => (raw += chunk));
        res.on("end", () => {
          try {
            if (
              res.statusCode &&
              (res.statusCode < 200 || res.statusCode >= 300)
            ) {
              return reject(
                new Error(`Request failed ${res.statusCode}: ${raw}`),
              );
            }
            resolve(JSON.parse(raw));
          } catch (err) {
            reject(err);
          }
        });
      },
    );
    req.on("error", reject);
    req.write(data);
    req.end();
  });
}

async function getAuthToken() {
  if (AUTH_TOKEN) return AUTH_TOKEN;
  const res = await postJson(AUTH_URL, AUTH_BODY);
  return (
    res.token ||
    res.access_token ||
    res.accessToken ||
    res.jwt ||
    res.data?.token
  );
}

// Classic 0/1 Knapsack DP (capacity by mechanic-hours)
function knapsack(items, capacity) {
  const n = items.length;
  // dp[i][w] = max impact using first i items with capacity w
  const dp = Array.from({ length: n + 1 }, () =>
    new Array(capacity + 1).fill(0),
  );

  for (let i = 1; i <= n; i++) {
    const dur = items[i - 1].Duration;
    const val = items[i - 1].Impact;
    for (let w = 0; w <= capacity; w++) {
      if (dur <= w) {
        const take = dp[i - 1][w - dur] + val;
        const notake = dp[i - 1][w];
        dp[i][w] = take > notake ? take : notake;
      } else {
        dp[i][w] = dp[i - 1][w];
      }
    }
  }

  // reconstruct chosen items
  let w = capacity;
  const chosen = [];
  for (let i = n; i > 0; i--) {
    if (dp[i][w] !== dp[i - 1][w]) {
      chosen.push(items[i - 1]);
      w -= items[i - 1].Duration;
    }
  }
  chosen.reverse();

  return { totalImpact: dp[n][capacity], chosen };
}

async function runScheduler() {
  const token = await getAuthToken();
  if (!token) throw new Error("Auth token missing in /auth response");
  const authHeader = {
    Authorization: token.startsWith("Bearer ") ? token : `Bearer ${token}`,
  };

  const depotsRes = await fetchJson(DEPOTS_URL, authHeader);
  const vehiclesRes = await fetchJson(VEHICLES_URL, authHeader);

  const depots = Array.isArray(depotsRes.depots) ? depotsRes.depots : [];
  const vehicles = Array.isArray(vehiclesRes.vehicles)
    ? vehiclesRes.vehicles
    : [];

  const results = [];

  for (const depot of depots) {
    const cap = Math.max(0, Math.floor(depot.MechanicHours || 0));
    // For now we consider all vehicles are eligible for every depot.
    // If vehicle-to-depot mapping is introduced, filter here.
    const { totalImpact, chosen } = knapsack(vehicles, cap);

    results.push({
      depotID: depot.ID,
      capacity: cap,
      totalImpact,
      tasks: chosen.map((v) => ({
        TaskID: v.TaskID,
        Duration: v.Duration,
        Impact: v.Impact,
      })),
    });
  }

  await fs.promises.writeFile(
    OUT_FILE,
    JSON.stringify(results, null, 2),
    "utf8",
  );
  return results;
}

module.exports = { runScheduler, knapsack };
