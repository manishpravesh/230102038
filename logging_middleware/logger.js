const fs =require("fs");
const path =require("path");

const LOG_FILE =path.join(__dirname, "logs.json");

async function read_logs(){
  try {
    const raw= await fs.promises.readFile(LOG_FILE,"utf8");
    return JSON.parse(raw || "[]");
  } catch (err) {
    if (err && err.code === "ENOENT") return [];
    throw err;
  }
}
async function write_logs(logs){
  await fs.promises.writeFile(LOG_FILE, JSON.stringify(logs, null, 2),"utf8");
}

async function createLog(body){
  if (!body || typeof body !== "object"){
    throw new TypeError("body must be an object with stack, level, package, message")
  }

  const { stack, level, package: pkg, message } = body;
  const logid= Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  const log= {
    logid,
    stack: stack || null,
    level: level || "info",
    package: pkg || "unknown",
    message: message || "",
    createdAt: new Date().toISOString(),
  };

  const logs = await read_logs();
  logs.push(log);
  await write_logs(logs)

  return { logid, message: "log created successfully" };
}

module.exports= { createLog };
