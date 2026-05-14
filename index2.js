async function read_logs() {
  try {
    const raw = await fs.promises.readFile(LOG_FILE, "utf8");
    return JSON.parse(raw || "[]");
  } catch (e) {
    if (e && e.code === "ENOENT") return [];
    throw e;
  }
}
