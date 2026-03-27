import { z } from "zod";
export declare const workermesssageSchema: z.ZodObject<{
    requestType: z.ZodEnum<{
        http: "http";
    }>;
    headers: z.ZodAny;
    body: z.ZodAny;
    url: z.ZodString;
}, z.core.$strip>;
export declare const workermesssageReplySchema: z.ZodObject<{
    data: z.ZodOptional<z.ZodString>;
    error: z.ZodOptional<z.ZodString>;
    statusCode: z.ZodOptional<z.ZodNumber>;
    errorCode: z.ZodOptional<z.ZodEnum<{
        500: "500";
        404: "404";
    }>>;
}, z.core.$strip>;
export type WorkerMessageType = z.infer<typeof workermesssageSchema>;
export type WorkerMessageReplyType = z.infer<typeof workermesssageReplySchema>;
//# sourceMappingURL=server-schema.d.ts.map