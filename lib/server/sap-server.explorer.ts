// lib/server/sap-server.explorer.ts

import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { DiscoveryService, MetadataScanner } from '@nestjs/core';
import { SAP_SERVER_FUNCTION_METADATA } from './sap-server.constants';
import type { SapServerFunctionMetadata } from './sap-server.decorator';
import { SapServerManager } from './sap-server.manager';

@Injectable()
export class SapServerExplorer implements OnApplicationBootstrap {
  private readonly logger = new Logger(SapServerExplorer.name);

  constructor(
    private readonly discoveryService: DiscoveryService,
    private readonly metadataScanner: MetadataScanner,
    private readonly serverManager: SapServerManager,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    this.explore();
    await this.serverManager
      .startAll()
      .catch((error) =>
        this.logger.error(
          `Fehler beim Starten der SAP RFC Server: ${
            (error as Error).message
          }`,
          (error as Error).stack,
        ),
      );
  }

  private explore(): void {
    const providers = this.discoveryService.getProviders();

    for (const wrapper of providers) {
      const instance = wrapper.instance;

      if (!instance || typeof instance === 'string') {
        continue;
      }

      const prototype = Object.getPrototypeOf(instance);

      this.metadataScanner.scanFromPrototype(
        instance,
        prototype,
        (methodName: string) => {
          const methodRef = prototype[methodName];

          if (typeof methodRef !== 'function') {
            return;
          }

          const meta = Reflect.getMetadata(
            SAP_SERVER_FUNCTION_METADATA,
            methodRef,
          ) as (SapServerFunctionMetadata & { methodName?: string }) | undefined;

          if (!meta) {
            return;
          }

          const serverName = meta.serverName ?? 'default';
          const functionName = meta.functionName;

          this.logger.log(
            `Gefundener SAP Server Handler: ${prototype.constructor.name}.${String(
              methodName,
            )} -> RFC "${functionName}" (Server "${serverName}")`,
          );

          this.serverManager.registerFunction(
            serverName,
            functionName,
            async (params: unknown) => {
              const result = (instance as any)[methodName](params);
              return result instanceof Promise ? await result : result;
            },
          );
        },
      );
    }
  }
}
