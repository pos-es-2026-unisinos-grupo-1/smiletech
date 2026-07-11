import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GetUser } from '../../common/decorators/get-user.decorator';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  async summary(
    @GetUser('clinicId') clinicId: string,
    @GetUser('role') role: string,
    @GetUser('userId') userId: string,
  ) {
    return this.dashboardService.getSummary(clinicId, role, userId);
  }
}
