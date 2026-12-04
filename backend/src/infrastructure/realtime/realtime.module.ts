import { Global, Module } from '@nestjs/common';

import { SecurityModule } from '../redis/security/security.module';
import { RealtimeGateway } from './realtime.gateway';
import { REALTIME_EMITTER } from './realtime.port';
import { SocketRealtimeEmitter } from './socket-realtime.emiter';
@Global()
@Module({
  imports: [SecurityModule],
  providers: [
    RealtimeGateway,
    SocketRealtimeEmitter,
    {
      provide: REALTIME_EMITTER,
      useExisting: SocketRealtimeEmitter,
    },
  ],
  exports: [RealtimeGateway, REALTIME_EMITTER],
})
export class RealtimeModule {}
