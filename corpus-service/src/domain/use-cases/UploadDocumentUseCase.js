export class UploadDocumentUseCase {
  constructor(repository) {
    this.repository = repository;
  }

  async execute(file) {
    return await this.repository.upload(file);
  }
}