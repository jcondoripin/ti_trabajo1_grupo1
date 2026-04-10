import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs-extra';
import mammoth from 'mammoth';
import ollama from 'ollama';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3001;
const CORPUS_DIR = path.join(__dirname, '../corpus-service/corpus');
const LLM_MODEL = 'llama3.1';

class CorpusRAGLoader {
  constructor() {
    this.documents = [];
  }

  async loadCorpus() {
    this.documents = [];
    await fs.ensureDir(CORPUS_DIR);

    const files = await fs.readdir(CORPUS_DIR);
    console.log(`Archivos encontrados: ${files.length}`);

    for (const filename of files) {
      if (filename.startsWith('.')) continue;

      const fullPath = path.join(CORPUS_DIR, filename);
      const ext = path.extname(filename).toLowerCase();
      const id = filename.split('.')[0];

      let text = '';
      try {
        if (ext === '.txt') {
          text = await fs.readFile(fullPath, 'utf-8');
        } else if (ext === '.docx') {
          const result = await mammoth.extractRawText({ path: fullPath });
          text = result.value;
        } else continue;

        this.documents.push({
          id,
          originalName: filename,
          text: text.trim()
        });

        console.log(`Cargado: ${filename}`);
      } catch (e) {
        console.warn(`Error en ${filename}:`, e.message);
      }
    }
    console.log(`Corpus cargado TOTAL: ${this.documents.length} documentos\n`);
  }

  tokenize(text) {
    return text.toLowerCase().replace(/[^\w\s]/g, ' ').split(/\s+/).filter(w => w.length > 2);
  }

  getTermFrequency(tokens) {
    const freq = {};
    tokens.forEach(t => freq[t] = (freq[t] || 0) + 1);
    return freq;
  }

  cosineSimilarity(vec1, vec2) {
    const keys = new Set([...Object.keys(vec1), ...Object.keys(vec2)]);
    let dot = 0, n1 = 0, n2 = 0;
    for (let k of keys) {
      const v1 = vec1[k] || 0;
      const v2 = vec2[k] || 0;
      dot += v1 * v2;
      n1 += v1 * v1;
      n2 += v2 * v2;
    }
    return dot / (Math.sqrt(n1) * Math.sqrt(n2) || 1);
  }

  async retrieve(question, topK = 3) {
    if (this.documents.length === 0) await this.loadCorpus();

    const queryTokens = this.tokenize(question);
    const queryFreq = this.getTermFrequency(queryTokens);

    const scored = this.documents.map(doc => {
      const docTokens = this.tokenize(doc.text);
      const docFreq = this.getTermFrequency(docTokens);
      const similarity = this.cosineSimilarity(queryFreq, docFreq);
      return { ...doc, similarity };
    });

    return scored
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK);
  }

  async generateAnswer(question, relevantDocs) {
    const context = relevantDocs
      .map((doc, i) => `DOCUMENTO ${i + 1} (${doc.originalName}):\n${doc.text}\n`)
      .join('\n---\n\n');

    const prompt = `Eres un asistente experto. Usa ÚNICAMENTE el contexto siguiente para responder.
Si no tienes suficiente información, di "No tengo información suficiente en el corpus".

CONTEXTO:
${context}

PREGUNTA: ${question}

Respuesta clara y en español:`;

    try {
      const response = await ollama.chat({
        model: LLM_MODEL,
        messages: [{ role: 'user', content: prompt }],
        stream: false
      });

      return response.message.content;
    } catch (err) {
      console.error('Error Ollama:', err.message);
      return 'Error al conectar ollama';
    }
  }
}

const app = express();
const loader = new CorpusRAGLoader();

app.use(express.json());

await loader.loadCorpus();

app.get('/status', (req, res) => {
  res.json({ status: 'ok', documents: loader.documents.length, model: LLM_MODEL });
});

app.post('/query', async (req, res) => {
  const { question } = req.body;
  const relevant = await loader.retrieve(question);
  res.json({ relevant });
});

app.post('/ask', async (req, res) => {
  const { question } = req.body;
  if (!question) return res.status(400).json({ error: 'Falta la pregunta' });

  try {
    const relevantDocs = await loader.retrieve(question, 3);
    const answer = await loader.generateAnswer(question, relevantDocs);

    res.json({
      question,
      answer,
      sources: relevantDocs.map(d => ({
        name: d.originalName,
        similarity: d.similarity.toFixed(4)
      }))
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/reload', async (req, res) => {
  await loader.loadCorpus();
  res.json({ message: 'Corpus recargado', count: loader.documents.length });
});

app.listen(PORT, () => {
  console.log(`RAG Server running on http://localhost:${PORT}`);
  console.log(`Model used: ${LLM_MODEL}`);
});