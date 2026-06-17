import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminRoleGuard } from '../auth/guards/admin-role.guard';
import { GetUser } from '../../common/decorators/get-user.decorator';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @UseGuards(AdminRoleGuard)
  async list(@GetUser('clinicId') clinicId: string) {
    return this.usersService.findAll(clinicId);
  }

  @Post()
  @UseGuards(AdminRoleGuard)
  async create(
    @GetUser('clinicId') clinicId: string,
    @Body() body: { email: string; name: string; role: string },
  ) {
    return this.usersService.create(clinicId, body);
  }

  @Put(':id')
  async update(
    @GetUser('clinicId') clinicId: string,
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
    @Param('id') id: string,
    @Body() body: { name?: string; role?: string },
  ) {
    return this.usersService.update(clinicId, id, body, userId, role);
  }

  @Patch(':id/toggle')
  @UseGuards(AdminRoleGuard)
  async toggleActive(
    @GetUser('clinicId') clinicId: string,
    @GetUser('userId') userId: string,
    @Param('id') id: string,
  ) {
    return this.usersService.toggleActive(clinicId, userId, id);
  }
}
