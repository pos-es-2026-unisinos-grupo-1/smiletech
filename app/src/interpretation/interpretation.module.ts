import { Module } from '@nestjs/common';
import { AppointmentsModule } from '../appointments/appointments.module';
import { APP_CONFIG } from '../config/app-config';
import type { AppConfig } from '../config/app-config';
import { DentistsModule } from '../dentists/dentists.module';
import { InterpretationController } from './interpretation.controller';
import { InterpretationService } from './interpretation.service';
import { DisabledLlmClient, LLM_CLIENT, LlmClient } from './llm-client';
import { OllamaClient } from './ollama-client';

export function createLlmClient(config: AppConfig): LlmClient {
  return config.llm.provider === 'ollama' ? new OllamaClient(config.llm) : new DisabledLlmClient();
}

@Module({
  imports: [DentistsModule, AppointmentsModule],
  controllers: [InterpretationController],
  providers: [
    { provide: LLM_CLIENT, inject: [APP_CONFIG], useFactory: createLlmClient },
    InterpretationService,
  ],
  exports: [InterpretationService],
})
export class InterpretationModule {}
