import { Injectable } from '@nestjs/common';
import { PatientsService } from '../patients/patients.service';
//import { AppointmentsService } from '../appointments/appointments.service';
//import { InvoicesService } from '../invoices/invoices.service';

@Injectable()
export class DashboardService {
  constructor(
    private readonly patientsService: PatientsService,
    //private readonly appointmentsService: AppointmentsService,
    //private readonly invoicesService: InvoicesService,
  ) {}

  /**
   * Retorna o consolidado do painel principal filtrado pela clínica do usuário.
   */
  async summary(clinicId: string) {
    // Executa as buscas em paralelo para otimizar o tempo de resposta
    // const [stats, appointments] = await Promise.all([
    //   this.stats(clinicId),
    //   this.todayAppointments(clinicId),
    // ]);

    // return {
    //   stats,
    //   appointments,
    // };
  }

  /**
   * Agrega as métricas quantitativas para preenchimento dos InfoBoxes
   */
  async stats(clinicId: string) {
    const [
      //appointmentsToday,
      //completedToday,
      //pendingToday,
      activePatients,
      newPatientsWeek,
      //estimatedRevenue,
    ] = await Promise.all([
      //this.appointmentsService.countToday(clinicId),
      //this.appointmentsService.countCompletedToday(clinicId),
      //this.appointmentsService.countPendingToday(clinicId),
      this.patientsService.countActive(clinicId),
      this.patientsService.countNewThisWeek(clinicId),
      //this.invoicesService.getEstimatedRevenueToday(clinicId),
    ]);

    // Cálculo seguro da taxa de presença para evitar divisão por zero
    // const attendanceRate =
    //   appointmentsToday === 0
    //     ? 0
    //     : Math.round((completedToday / appointmentsToday) * 100);

    return {
      //appointmentsToday,
      //completedToday,
      //pendingToday,
      activePatients,
      newPatientsWeek,
      //attendanceRate,
      //estimatedRevenue,
    };
  }

  /**
   * Retorna a listagem ordenada de consultas para a tabela do dia
   */
  // async todayAppointments(clinicId: string) {
  //   return this.appointmentsService.todaySummary(clinicId);
  // }
}