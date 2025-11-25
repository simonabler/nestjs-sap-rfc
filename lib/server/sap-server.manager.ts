// lib/server/sap-server.manager.ts

import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Server } from 'node-rfc';
import {
  SAP_SERVER_CONFIG,
  SapServerRegistration,
} from './sap-server.constants';

interface RegisteredFunction {
  functionName: string;
  handler: (abapParams: unknown) => unknown | Promise<unknown>;
}

@Injectable()
export class SapServerManager implements OnModuleDestroy {
  private readonly logger = new Logger(SapServerManager.name);

  private readonly configs: SapServerRegistration[];

  private readonly functionsByServer = new Map<string, RegisteredFunction[]>();

  private readonly servers = new Map<string, Server>();

  constructor(
    @Inject(SAP_SERVER_CONFIG)
    configs: SapServerRegistration[],
  ) {
    this.configs = configs;
  }

  /**
   * Wird vom Explorer aufgerufen: registriert eine Handler-Funktion
   * für einen logischen Server.
   */
  registerFunction(
    serverName: string,
    functionName: string,
    handler: (abapParams: unknown) => unknown | Promise<unknown>,
  ): void {
    const key = serverName || 'default';
    const list = this.functionsByServer.get(key) ?? [];
    list.push({ functionName, handler });
    this.functionsByServer.set(key, list);
  }

  /**
   * Startet alle konfigurierten node-rfc Server und hängt die
   * registrierten Funktionen via `addFunction` an. :contentReference[oaicite:1]{index=1}
   */
  async startAll(): Promise<void> {
    for (const config of this.configs) {
      const name = config.name ?? 'default';

      if (this.servers.has(name)) {
        this.logger.warn(
          `SAP RFC Server "${name}" ist bereits gestartet – überspringe.`,
        );
        continue;
      }

      const functions = this.functionsByServer.get(name) ?? [];

      if (functions.length === 0) {
        this.logger.warn(
          `Keine Funktionen für SAP RFC Server "${name}" gefunden – Server wird nicht gestartet.`,
        );
        continue;
      }

      this.logger.log(
        `Starte SAP RFC Server "${name}" mit PROGRAM_ID=${String(
          config.registrationInfo['PROGRAM_ID'] ?? '',
        )} (${functions.length} Funktionen).`,
      );

      const server = new Server(
        config.connectionParameters as any,
        config.registrationInfo as any,
        config.serverOptions as any,
      );

      for (const fn of functions) {
        this.logger.log(
          `Registriere RFC-Funktion "${fn.functionName}" auf Server "${name}".`,
        );

        server.addFunction(fn.functionName, async (params: unknown) => {
          try {
            const result = fn.handler(params);
            return result instanceof Promise ? await result : result;
          } catch (error) {
            this.logger.error(
              `Fehler im Handler für RFC-Funktion "${fn.functionName}" auf Server "${name}": ${
                (error as Error).message
              }`,
              (error as Error).stack,
            );
            throw error;
          }
        });
      }

      await server.start();
      this.servers.set(name, server);
      this.logger.log(`SAP RFC Server "${name}" erfolgreich gestartet.`);
    }
  }

  async stopAll(): Promise<void> {
    for (const [name, server] of this.servers) {
      try {
        this.logger.log(`Stoppe SAP RFC Server "${name}"...`);
        await server.stop();
      } catch (error) {
        this.logger.error(
          `Fehler beim Stoppen des SAP RFC Servers "${name}": ${
            (error as Error).message
          }`,
          (error as Error).stack,
        );
      }
    }

    this.servers.clear();
  }

  async onModuleDestroy(): Promise<void> {
    await this.stopAll();
  }
}
