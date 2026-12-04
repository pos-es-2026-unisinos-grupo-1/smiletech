import { Global, Module } from '@nestjs/common';
import { RabbitMqService } from './rabbitmq.service';

/**
 * Módulo global de mensageria RabbitMQ.
 * Exporta o `RabbitMqService` para publicação de eventos pela API e consumo pelo Worker.
 */
@Global()
@Module({
  providers: [RabbitMqService],
  exports: [RabbitMqService],
})
export class MessagingModule {}
