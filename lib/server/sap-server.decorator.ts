// lib/server/sap-server.decorator.ts

import 'reflect-metadata';
import {
  SAP_SERVER_FUNCTION_METADATA,
} from './sap-server.constants';

export interface SapServerFunctionMetadata {
  /**
   * Name des RFC-Funktionsbausteins im ABAP-System
   * (z.B. "Z_HELLO_WORLD", "STFC_CONNECTION", ...).
   */
  functionName: string;

  /**
   * Name des Servers (Programm), auf dem die Funktion registriert
   * werden soll. Entspricht `name` in SapServerRegistration.
   * Default: "default".
   */
  serverName?: string;
}

/**
 * Deklariert eine Service-Methode als RFC-Server-Funktion.
 *
 * Beispiel:
 *
 *   @SapServerFunction({ functionName: 'Z_HELLO_WORLD' })
 *   async helloWorld(params: any) {
 *     return { E_TEXT: `Hello ${params.I_TEXT}` };
 *   }
 */
export function SapServerFunction(
  metadata: SapServerFunctionMetadata,
): MethodDecorator {
  return (target, propertyKey, descriptor: PropertyDescriptor) => {
    Reflect.defineMetadata(
      SAP_SERVER_FUNCTION_METADATA,
      {
        ...metadata,
        methodName: propertyKey as string,
      },
      descriptor.value,
    );
  };
}
