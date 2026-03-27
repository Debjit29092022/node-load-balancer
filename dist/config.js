import fs from 'node:fs/promises';
import { parse } from 'yaml';
import { rootConfigSchema } from './config-schema.js';
export async function parseYAMLConfig(filepath) {
    const configFileContent = await fs.readFile(filepath, 'utf8');
    const configParsed = parse(configFileContent);
    return JSON.stringify(configParsed);
}
export async function validateConfig(config) {
    const validatedconfig = await rootConfigSchema.parseAsync(JSON.parse(config));
    return validatedconfig;
}
//# sourceMappingURL=config.js.map