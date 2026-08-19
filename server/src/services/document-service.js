import path from "node:path";
import { randomUUID } from "node:crypto";
import { env } from "../config/env.js";
import { parseDocument } from "../parsers/index.js";
import { chunkDocument } from "../chunking/chunk-document.js";
import { NotFoundError, ValidationError } from "../shared/errors.js";

export class DocumentService {
  /**
   * @param {{repository: import("../repositories/document-repository.js").DocumentRepository, embeddingService: import("./embedding-service.js").EmbeddingService, vectorStore: import("./vector-store-service.js").VectorStoreService, parser?: typeof parseDocument}}
   */
  constructor({ repository, embeddingService, vectorStore, parser = parseDocument }) {
    this.repository = repository;
    this.embeddingService = embeddingService;
    this.vectorStore = vectorStore;
    this.parser = parser;
  }

  /** @param {Express.Multer.File} file */
  async create(file) {
    if (!file || file.size === 0) throw new ValidationError("A non-empty document file is required");

    const documentId = randomUUID();
    const filename = path.basename(file.originalname);
    const pages = await this.parser(file);
    const rawChunks = chunkDocument(pages, {
      chunkSize: env.CHUNK_SIZE,
      overlap: env.CHUNK_OVERLAP,
    });

    if (rawChunks.length === 0) {
      throw new ValidationError("No readable text was found in the uploaded document");
    }

    const embeddings = await this.embeddingService.embed(rawChunks.map((chunk) => chunk.text));
    const chunks = rawChunks.map((chunk, index) => {
      const id = `${documentId}:${chunk.position}`;
      return {
        id,
        text: chunk.text,
        embedding: embeddings[index],
        metadata: {
          documentId,
          filename,
          pageNumber: chunk.pageNumber,
          chunkId: id,
          chunkPosition: chunk.position,
        },
      };
    });

    await this.vectorStore.addChunks(chunks);

    const document = {
      id: documentId,
      filename,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      pageCount: pages.length,
      chunkCount: chunks.length,
      status: "ready",
      createdAt: new Date().toISOString(),
    };

    try {
      return await this.repository.create(document);
    } catch (error) {
      await this.vectorStore.deleteDocument(documentId).catch(() => undefined);
      throw error;
    }
  }

  /** @returns {Promise<Array<Record<string, unknown>>>} */
  async list() {
    const documents = await this.repository.list();
    return documents.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }

  /** @param {string} id */
  async get(id) {
    const document = await this.repository.get(id);
    if (!document) throw new NotFoundError("Document not found");
    return document;
  }

  /** @param {string} id */
  async delete(id) {
    await this.get(id);
    await this.vectorStore.deleteDocument(id);
    await this.repository.delete(id);
  }
}
