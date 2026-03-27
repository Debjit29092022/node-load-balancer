import { type ConfigSchemaType } from "./config-schema.js";
interface createServerConfig {
    port: number;
    workerCount: number;
    config: ConfigSchemaType;
}
export declare function createServer(config: createServerConfig): Promise<void>;
export {};
//# sourceMappingURL=server.d.ts.map