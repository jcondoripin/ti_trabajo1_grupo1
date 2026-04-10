import fs from 'fs-extra';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import mammoth from 'mammoth';
import { Document } from '../../domain/entities/Document.js';
import { DocumentRepositoryPort } from '../../ports/DocumentRepositoryPort.js';

const CORPUS_DIR = './corpus';

export class FileSystemDocumentRepository extends DocumentRepositoryPort {
  constructor() {
    super();
    fs.ensureDirSync(CORPUS_DIR);
  }

  async upload(file) {
    const id = uuidv4();
    const ext = path.extname(file.originalname).toLowerCase();
    const filename = `${id}${ext}`;
    const filePath = path.join(CORPUS_DIR, filename);

    await fs.move(file.path, filePath);

    let textContent = '';
    if (ext === '.txt') {
      textContent = await fs.readFile(filePath, 'utf-8');
    } else if (ext === '.docx') {
      const result = await mammoth.extractRawText({ path: filePath });
      textContent = result.value;
    }

    const doc = new Document(
      id,
      filename,
      file.originalname,
      ext === '.txt' ? 'txt' : 'docx',
      file.size,
      new Date(),
      textContent
    );

    return doc;
  }

  async getAll() {
    const files = await fs.readdir(CORPUS_DIR);
    const documents = [];

    for (const filename of files) {
      const filePath = path.join(CORPUS_DIR, filename);
      const stats = await fs.stat(filePath);
      const ext = path.extname(filename).toLowerCase();
      const originalName = filename;

      let textContent = '';
      if (ext === '.txt') {
        textContent = await fs.readFile(filePath, 'utf-8');
      } else if (ext === '.docx') {
        const result = await mammoth.extractRawText({ path: filePath });
        textContent = result.value;
      }

      documents.push(new Document(
        filename.split('.')[0],
        filename,
        originalName,
        ext === '.txt' ? 'txt' : 'docx',
        stats.size,
        stats.mtime,
        textContent.substring(0, 300) + '...'
      ));
    }
    return documents;
  }

  async getById(id) {
    const files = await fs.readdir(CORPUS_DIR);
    const filename = files.find(f => f.startsWith(id));
    if (!filename) return null;

    const filePath = path.join(CORPUS_DIR, filename);
    const stats = await fs.stat(filePath);
    const ext = path.extname(filename).toLowerCase();

    let textContent = '';
    if (ext === '.txt') {
      textContent = await fs.readFile(filePath, 'utf-8');
    } else if (ext === '.docx') {
      const result = await mammoth.extractRawText({ path: filePath });
      textContent = result.value;
    }

    return new Document(
      id,
      filename,
      filename,
      ext === '.txt' ? 'txt' : 'docx',
      stats.size,
      stats.mtime,
      textContent
    );
  }

  async update(id, newContent) {
    const files = await fs.readdir(CORPUS_DIR);
    const filename = files.find(f => f.startsWith(id));
    if (!filename) throw new Error('Documento no encontrado');

    const filePath = path.join(CORPUS_DIR, filename);
    const ext = path.extname(filename).toLowerCase();

    if (ext !== '.txt') {
      throw new Error('Solo se pueden editar archivos .txt');
    }

    await fs.writeFile(filePath, newContent, 'utf-8');
    return true;
  }

  async delete(id) {
    const files = await fs.readdir(CORPUS_DIR);
    const filename = files.find(f => f.startsWith(id));
    if (!filename) throw new Error('Documento no encontrado');

    const filePath = path.join(CORPUS_DIR, filename);
    await fs.remove(filePath);
    return true;
  }
}