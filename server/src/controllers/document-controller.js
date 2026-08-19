import { successResponse } from "../shared/api-response.js";
import { ValidationError } from "../shared/errors.js";
import { documentIdSchema } from "../validation/schemas.js";

export class DocumentController {
  /** @param {import("../services/document-service.js").DocumentService} documentService */
  constructor(documentService) {
    this.documentService = documentService;
  }

  /** @type {import("express").RequestHandler} */
  create = async (req, res) => {
    if (!req.file) throw new ValidationError("Upload a document in the 'file' form field");
    const document = await this.documentService.create(req.file);
    res.status(201).json(successResponse(document, { requestId: res.locals.requestId }));
  };

  /** @type {import("express").RequestHandler} */
  list = async (_req, res) => {
    const documents = await this.documentService.list();
    res.json(successResponse(documents, { requestId: res.locals.requestId }));
  };

  /** @type {import("express").RequestHandler} */
  get = async (req, res) => {
    const id = documentIdSchema.parse(req.params.id);
    const document = await this.documentService.get(id);
    res.json(successResponse(document, { requestId: res.locals.requestId }));
  };

  /** @type {import("express").RequestHandler} */
  delete = async (req, res) => {
    const id = documentIdSchema.parse(req.params.id);
    await this.documentService.delete(id);
    res.json(successResponse({ id, deleted: true }, { requestId: res.locals.requestId }));
  };
}
