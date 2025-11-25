// lib/server/sap-server.module.ts

import { DynamicModule, Module, Provider } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import {
  SAP_SERVER_CONFIG,
  SapServerRegistration,
} from './sap-server.constants';
import { SapServerExplorer } from './sap-server.explorer';
import { SapServerManager } from './sap-server.manager';

@Module({})
export class SapServerModule {
  /**
   * Registriert einen oder mehrere RFC-Server.
   *
   * Beispiel:
   *
   *   SapServerModule.register({
   *     name: 'default',
   *     connectionParameters: { dest: 'MME' },
   *     registrationInfo: {
   *       PROGRAM_ID: 'NESTJS_SERVER',
   *       GWHOST: 'sapgw.example.com',
   *       GWSERV: 'sapgw00',
   *     },
   *   })
   */
  static register(
    config: SapServerRegistration | SapServerRegistration[],
  ): DynamicModule {
    const configs = Array.isArray(config) ? config : [config];

    const configProvider: Provider = {
      provide: SAP_SERVER_CONFIG,
      useValue: configs,
    };

    return {
      module: SapServerModule,
      imports: [DiscoveryModule],
      providers: [configProvider, SapServerManager, SapServerExplorer],
      exports: [SapServerManager],
    };
  }
}
