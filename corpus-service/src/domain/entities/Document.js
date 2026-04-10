export class Document {
  constructor(id, filename, originalName, type, size, uploadedAt, textContent = '') {
    this.id = id;
    this.filename = filename;
    this.originalName = originalName;
    this.type = type;
    this.size = size;
    this.uploadedAt = uploadedAt;
    this.textContent = textContent;
  }
}