import { Readable } from 'stream';

export interface UploadedFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  buffer: Buffer;
  size: number;
}

export abstract class StorageProvider {
  abstract saveFile(
    file: UploadedFile,
    folder: string,
  ): Promise<{ url: string; filename: string }>;
  abstract getFileStream(fileUrl: string): Promise<Readable>;
  abstract deleteFile(fileUrl: string): Promise<void>;
}
