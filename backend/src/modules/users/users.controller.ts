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
    @GetUser('userId') userId: string,
    @Body()
    body: { email: string; name: string; role: string; clinicIds: string[] },
  ) {
    return this.usersService.create(userId, body);
  }

  @Put(':id')
  async update(
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
    @Param('id') id: string,
    @Body() body: { name?: string; role?: string; clinicIds?: string[] },
  ) {
    return this.usersService.update(id, body, userId, role);
  }

  @Patch(':id/toggle')
  @UseGuards(AdminRoleGuard)
  async toggleActive(
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
    @Param('id') id: string,
  ) {
    return this.usersService.toggleActive(userId, role, id);
  }
}
