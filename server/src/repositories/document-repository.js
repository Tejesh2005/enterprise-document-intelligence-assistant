import fs from "node:fs/promises";
import path from "node:path";

export class DocumentRepository {
  /** @param {string} filePath */
  constructor(filePath) {
    this.filePath = filePath;
  }

  async initialize() {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    try {
      await fs.access(this.filePath);
    } catch {
      await fs.writeFile(this.filePath, "[]\n", "utf8");
    }
  }

  /** @returns {Promise<Array<Record<string, unknown>>>} */
  async list() {
    await this.initialize();
    const content = await fs.readFile(this.filePath, "utf8");
    return /** @type {Array<Record<string, unknown>>} */ (JSON.parse(content));
  }

  /** @param {string} id */
  async get(id) {
    const documents = await this.list();
    return documents.find((document) => document.id === id) ?? null;
  }

  /** @param {Record<string, unknown>} document */
  async create(document) {
    const documents = await this.list();
    documents.push(document);
    await this.write(documents);
    return document;
  }

  /** @param {string} id */
  async delete(id) {
    const documents = await this.list();
    const next = documents.filter((document) => document.id !== id);
    if (next.length === documents.length) return false;
    await this.write(next);
    return true;
  }

  /** @param {Array<Record<string, unknown>>} documents */
  async write(documents) {
    await this.initialize();
    const temporaryPath = `${this.filePath}.tmp`;
    await fs.writeFile(temporaryPath, `${JSON.stringify(documents, null, 2)}\n`, "utf8");
    await fs.rename(temporaryPath, this.filePath);
  }
}
