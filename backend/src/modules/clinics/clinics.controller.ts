import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  Param,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminRoleGuard } from '../auth/guards/admin-role.guard';
import { GetUser } from '../../common/decorators/get-user.decorator';
import { ClinicsService } from './clinics.service';
import { UpdateClinicDto } from './dto/update-clinic.dto';
import { RegisterClinicDto } from './dto/register-clinic.dto';

@Controller('clinics')
export class ClinicsController {
  constructor(private readonly clinicsService: ClinicsService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() body: RegisterClinicDto) {
    return this.clinicsService.registerClinic(body);
  }

  @Post()
  @UseGuards(JwtAuthGuard, AdminRoleGuard)
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body()
    body: {
      name: string;
      cnpj: string;
      phone?: string;
      email?: string;
      address?: string;
    },
    @GetUser('userId') userId: string,
  ) {
    return this.clinicsService.create(body, userId);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  async findAll(
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
  ) {
    return this.clinicsService.findAll(userId, role);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMe(@GetUser('clinicId') clinicId: string) {
    return this.clinicsService.findOne(clinicId);
  }

  @Put('me')
  @UseGuards(JwtAuthGuard, AdminRoleGuard)
  async updateMe(
    @GetUser('clinicId') clinicId: string,
    @Body() body: UpdateClinicDto,
  ) {
    return this.clinicsService.update(clinicId, body);
  }

  @Post('me/deactivate')
  @UseGuards(JwtAuthGuard, AdminRoleGuard)
  @HttpCode(HttpStatus.OK)
  async deactivateMe(@GetUser('clinicId') clinicId: string) {
    return this.clinicsService.deactivate(clinicId);
  }

  @Post('me/activate')
  @UseGuards(JwtAuthGuard, AdminRoleGuard)
  @HttpCode(HttpStatus.OK)
  async activateMe(@GetUser('clinicId') clinicId: string) {
    return this.clinicsService.activate(clinicId);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, AdminRoleGuard)
  async update(
    @Param('id') id: string,
    @Body() body: UpdateClinicDto,
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
  ) {
    return this.clinicsService.update(id, body, userId, role);
  }

  @Post(':id/deactivate')
  @UseGuards(JwtAuthGuard, AdminRoleGuard)
  @HttpCode(HttpStatus.OK)
  async deactivate(
    @Param('id') id: string,
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
  ) {
    return this.clinicsService.deactivate(id, userId, role);
  }

  @Post(':id/activate')
  @UseGuards(JwtAuthGuard, AdminRoleGuard)
  @HttpCode(HttpStatus.OK)
  async activate(
    @Param('id') id: string,
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
  ) {
    return this.clinicsService.activate(id, userId, role);
  }
}
