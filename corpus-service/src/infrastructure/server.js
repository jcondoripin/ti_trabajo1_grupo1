import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { documentController } from '../adapters/http/DocumentController.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '../../public')));

const router = express.Router();

router.post('/documents', documentController.upload, documentController.uploadHandler);
router.get('/documents', documentController.getAll);
router.get('/documents/:id', documentController.getById);
router.put('/documents/:id', documentController.edit);
router.delete('/documents/:id', documentController.delete);

app.use('/api', router);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Corpus on: ./corpus`);
});