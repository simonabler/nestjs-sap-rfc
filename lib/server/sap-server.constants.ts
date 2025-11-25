// lib/server/sap-server.constants.ts

export const SAP_SERVER_CONFIG = 'SAP_SERVER_CONFIG';

export const SAP_SERVER_FUNCTION_METADATA = 'sap:rfc-server-function';

/**
 * Konfiguration für einen Node-RFC Server.
 *
 * Jede Konfiguration entspricht einem "Programm" (PROGRAM_ID)
 * auf dem SAP-Gateway. Über `name` kannst du mehrere Programme
 * unterscheiden und im Decorator darauf referenzieren.
 */
export interface SapServerRegistration {
  /**
   * Logischer Name des Servers.
   * Wird im Decorator über `serverName` verwendet.
   * Default ist "default".
   */
  name?: string;

  /**
   * Verbindung zu einem ABAP-System, z.B. { dest: 'MME' }.
   * Node-RFC nutzt diese u.a. für Metadaten-Auflösung.
   */
  connectionParameters: Record<string, unknown>;

  /**
   * Registrierung am SAP-Gateway, z.B.:
   * { PROGRAM_ID: 'NESTJS_SERVER', GWHOST: 'sapgw.example.com', GWSERV: 'sapgw00' }
   */
  registrationInfo: Record<string, unknown>;

  /**
   * Optionale Server-Optionen von node-rfc (Logging, bgRFC, etc.).
   */
  serverOptions?: Record<string, unknown>;
}
