import { BadRequestException, INestApplication } from '@nestjs/common';
import { AppointmentsService } from '../../app/src/appointments/appointments.service';
import { createTestApp } from '../support/test-app';

describe('AppointmentsService chamado sem DTO', () => {
  let app: INestApplication;

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(() => app.close());

  it.each(['amanhã às 14h', '2026-12-15', '2026-12-15T14:00:00', ''])(
    'recusa startsAt fora do formato: %p',
    (startsAt) => {
      const service = app.get(AppointmentsService);
      expect(() => service.create({ dentistId: 2, patientId: 1, startsAt })).toThrow(BadRequestException);
      expect(service.list()).toEqual([]);
    },
  );
});
