import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ForbiddenException,
  Res,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GetUser } from '../../common/decorators/get-user.decorator';
import { PatientsService } from './patients.service';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import * as storage from './providers/storage.provider';
import * as express from 'express';

@Controller('patients')
@UseGuards(JwtAuthGuard)
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Get()
  async list(
    @GetUser('clinicId') clinicId: string,
    @Query('search') search?: string,
  ) {
    return this.patientsService.findAll(clinicId, search);
  }

  @Get(':id')
  async retrieve(
    @GetUser('clinicId') clinicId: string,
    @Param('id') id: string,
  ) {
    return this.patientsService.findOne(clinicId, id);
  }

  @Post()
  async create(
    @GetUser('clinicId') clinicId: string,
    @Body() body: CreatePatientDto,
  ) {
    return this.patientsService.create(clinicId, body);
  }

  @Put(':id')
  async update(
    @GetUser('clinicId') clinicId: string,
    @Param('id') id: string,
    @Body() body: UpdatePatientDto,
  ) {
    return this.patientsService.update(clinicId, id, body);
  }

  @Delete(':id')
  async delete(@GetUser('clinicId') clinicId: string, @Param('id') id: string) {
    return this.patientsService.remove(clinicId, id);
  }

  /**
   * Upload de Anamnese PDF.
   * Apenas usuários ADMIN ou DENTIST podem registrar/substituir anamneses.
   */
  @Post(':id/anamnese')
  @UseInterceptors(FileInterceptor('file'))
  async uploadAnamnese(
    @GetUser('clinicId') clinicId: string,
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
    @Param('id') id: string,
    @UploadedFile() file: storage.UploadedFile,
  ) {
    if (role !== 'ADMIN' && role !== 'DENTIST') {
      throw new ForbiddenException(
        'Apenas dentistas e administradores podem enviar fichas de anamnese.',
      );
    }
    return this.patientsService.uploadAnamnese(clinicId, id, file, userId);
  }

  /**
   * Anexar Documentos/Exames.
   * Todos os perfis da clínica podem anexar e gerenciar exames/documentos gerais.
   */
  @Post(':id/documents')
  @UseInterceptors(FileInterceptor('file'))
  async uploadDocument(
    @GetUser('clinicId') clinicId: string,
    @GetUser('userId') userId: string,
    @Param('id') id: string,
    @UploadedFile() file: storage.UploadedFile,
    @Body() body: { fileType: string; description?: string },
  ) {
    return this.patientsService.uploadDocument(
      clinicId,
      id,
      file,
      body.fileType,
      body.description,
      userId,
    );
  }

  @Delete(':id/documents/:docId')
  async deleteDocument(
    @GetUser('clinicId') clinicId: string,
    @Param('id') id: string,
    @Param('docId') docId: string,
  ) {
    return this.patientsService.deleteDocument(clinicId, id, docId);
  }

  /**
   * Download seguro de arquivos (anamnese ou documento) com controle de acesso.
   */
  @Get(':id/files/:fileType/:fileId')
  async downloadFile(
    @GetUser('clinicId') clinicId: string,
    @Param('id') id: string,
    @Param('fileType') fileType: 'anamnese' | 'document',
    @Param('fileId') fileId: string,
    @Res() res: express.Response,
  ) {
    const { filename, stream } = await this.patientsService.getFileStream(
      clinicId,
      id,
      fileType,
      fileId,
    );

    res.set({
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"`,
    });

    stream.pipe(res);
  }
}
