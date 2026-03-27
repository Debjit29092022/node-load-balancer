import { z } from "zod";
export const workermesssageSchema = z.object({
    requestType: z.enum(['http']),
    headers: z.any(),
    body: z.any(),
    url: z.string(),
});
export const workermesssageReplySchema = z.object({
    data: z.string().optional(),
    error: z.string().optional(),
    statusCode: z.number().int().min(100).max(599).optional(),
    errorCode: z.enum(['500', '404']).optional(),
});
//# sourceMappingURL=server-schema.js.map