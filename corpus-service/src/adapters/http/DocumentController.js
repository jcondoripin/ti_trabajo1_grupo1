import multer from 'multer';
import { UploadDocumentUseCase } from '../../domain/use-cases/UploadDocumentUseCase.js';
import { GetAllDocumentsUseCase } from '../../domain/use-cases/GetAllDocumentsUseCase.js';
import { GetDocumentByIdUseCase } from '../../domain/use-cases/GetDocumentByIdUseCase.js';
import { EditDocumentUseCase } from '../../domain/use-cases/EditDocumentUseCase.js';
import { DeleteDocumentUseCase } from '../../domain/use-cases/DeleteDocumentUseCase.js';
import { FileSystemDocumentRepository } from '../repositories/FileSystemDocumentRepository.js';

const repository = new FileSystemDocumentRepository();

const uploadUseCase = new UploadDocumentUseCase(repository);
const getAllUseCase = new GetAllDocumentsUseCase(repository);
const getByIdUseCase = new GetDocumentByIdUseCase(repository);
const editUseCase = new EditDocumentUseCase(repository);
const deleteUseCase = new DeleteDocumentUseCase(repository);

const multerStorage = multer({ dest: 'temp/' });

export const documentController = {
  upload: multerStorage.single('file'),
  async uploadHandler(req, res) {
    try {
      const doc = await uploadUseCase.execute(req.file);
      res.status(201).json(doc);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  async getAll(req, res) {
    const docs = await getAllUseCase.execute();
    res.json(docs);
  },

  async getById(req, res) {
    const doc = await getByIdUseCase.execute(req.params.id);
    doc ? res.json(doc) : res.status(404).json({ error: 'No encontrado' });
  },

  async edit(req, res) {
    try {
      await editUseCase.execute(req.params.id, req.body.content);
      res.json({ message: 'Documento actualizado' });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  },

  async delete(req, res) {
    await deleteUseCase.execute(req.params.id);
    res.json({ message: 'Documento eliminado' });
  }
};