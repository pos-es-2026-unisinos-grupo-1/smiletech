import { Injectable, NotFoundException } from '@nestjs/common';
import { StorageProvider, UploadedFile } from './storage.provider';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { Readable } from 'stream';

@Injectable()
export class LocalStorageProvider extends StorageProvider {
  private readonly uploadDir = path.resolve(process.cwd(), '.uploads');

  constructor() {
    super();
    // Garante que o diretório principal de uploads exista
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  async saveFile(
    file: UploadedFile,
    folder: string,
  ): Promise<{ url: string; filename: string }> {
    const targetFolder = path.join(this.uploadDir, folder);
    if (!fs.existsSync(targetFolder)) {
      fs.mkdirSync(targetFolder, { recursive: true });
    }

    const ext = path.extname(file.originalname);
    const uniqueName = `${crypto.randomUUID()}${ext}`;
    const filePath = path.join(targetFolder, uniqueName);

    await fs.promises.writeFile(filePath, file.buffer);

    // Retorna o caminho relativo (ex: 'anamnese/uuid.pdf')
    const relativeUrl = path.join(folder, uniqueName);
    return {
      url: relativeUrl,
      filename: file.originalname,
    };
  }

  getFileStream(fileUrl: string): Promise<Readable> {
    const filePath = path.join(this.uploadDir, fileUrl);
    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('Arquivo não encontrado no servidor.');
    }
    return Promise.resolve(fs.createReadStream(filePath));
  }

  async deleteFile(fileUrl: string): Promise<void> {
    const filePath = path.join(this.uploadDir, fileUrl);
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
    }
  }
}
