import cluster, { Worker } from "node:cluster";
import http from "node:http";
import https from "node:https";
import { rootConfigSchema } from "./config-schema.js";
import { workermesssageSchema } from "./server-schema.js";
import { workermesssageReplySchema } from "./server-schema.js";
;
function parseUpstreamUrl(rawUrl) {
    try {
        return new URL(rawUrl);
    }
    catch {
        return new URL(`http://${rawUrl}`);
    }
}
function normalizePath(pathname) {
    if (pathname === "/") {
        return pathname;
    }
    return pathname.replace(/\/+$/, "");
}
function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function buildRuleRegex(rulePath) {
    const normalizedRulePath = normalizePath(rulePath);
    if (normalizedRulePath === "/") {
        return /^\/.*$/;
    }
    const pattern = normalizedRulePath
        .split("/")
        .map((segment, index) => {
        if (index === 0) {
            return "";
        }
        if (segment === "**") {
            return "(?:/.*)?";
        }
        const segmentPattern = escapeRegex(segment)
            .replace(/\\\*\\\*/g, ".*")
            .replace(/\\\*/g, "[^/]+");
        return `/${segmentPattern}`;
    })
        .join("");
    return new RegExp(`^${pattern}(?:/.*)?$`);
}
function getRulePriority(rulePath) {
    return normalizePath(rulePath).replace(/\*/g, "").length;
}
export async function createServer(config) {
    const { workerCount, port } = config;
    const WORKER_POOL = [];
    if (cluster.isPrimary) {
        console.log('Master Process is up');
        for (let i = 0; i < workerCount; i++) {
            const worker = cluster.fork({ config: JSON.stringify(config.config) });
            WORKER_POOL.push(worker);
            console.log(`master process: Worker Node Spinned ${i}`);
        }
        const server = http.createServer(function (req, res) {
            const index = Math.floor(Math.random() * WORKER_POOL.length);
            const worker = WORKER_POOL.at(index);
            if (!worker) {
                res.writeHead(500);
                res.end("Worker not found");
                return;
            }
            const payload = {
                requestType: 'http',
                headers: req.headers,
                body: null,
                url: `${req.url}`
            };
            worker.once('message', async (workerReply) => {
                const reply = await workermesssageReplySchema.parseAsync(JSON.parse(workerReply));
                if (reply.errorCode) {
                    res.writeHead(reply.statusCode ?? parseInt(reply.errorCode, 10));
                    res.end(reply.error ?? 'Unknown error');
                    return;
                }
                res.writeHead(reply.statusCode ?? 200);
                res.end(reply.data ?? '');
            });
            worker.send(JSON.stringify(payload));
        });
        server.listen(config.port, () => {
            console.log(`Reverse Proxy is listening on port ${port}`);
        });
    }
    else {
        console.log('Worker Node is up');
        const config = await rootConfigSchema.parseAsync(JSON.parse(`${process.env.config}`));
        process.on('message', async (message) => {
            const messagevalidate = await workermesssageSchema.parseAsync(JSON.parse(`${message}`));
            const parsedRequestUrl = new URL(messagevalidate.url, "http://localhost");
            const requestPath = normalizePath(parsedRequestUrl.pathname);
            const requestURL = `${requestPath}${parsedRequestUrl.search}`;
            const rule = [...config.server.rules]
                .sort((a, b) => getRulePriority(b.path) - getRulePriority(a.path))
                .find((entry) => buildRuleRegex(entry.path).test(requestPath));
            let upstream;
            if (!rule) {
                const reply = {
                    error: 'No matching rule found',
                    statusCode: 404,
                    errorCode: '404'
                };
                if (process.send) {
                    return process.send(JSON.stringify(reply));
                }
            }
            else {
                const upstreamID = rule.upstreams[0];
                upstream = config.server.upstreams.find(e => e.id === upstreamID);
                if (!upstream) {
                    const reply = {
                        error: 'UpstreamsID not found',
                        statusCode: 404,
                        errorCode: '404'
                    };
                    if (process.send) {
                        return process.send(JSON.stringify(reply));
                    }
                }
            }
            const target = parseUpstreamUrl(upstream.url);
            const client = target.protocol === "https:" ? https : http;
            const request = client.request({
                hostname: target.hostname,
                port: target.port,
                path: requestURL,
                method: 'GET',
            }, (proxyRes) => {
                let body = '';
                proxyRes.on('data', (chunk) => {
                    body += chunk;
                });
                proxyRes.on('end', () => {
                    const reply = {
                        data: body,
                        statusCode: proxyRes.statusCode ?? 200,
                    };
                    if (process.send) {
                        process.send(JSON.stringify(reply));
                    }
                });
            });
            request.on('error', (err) => {
                const reply = {
                    error: err.message,
                    statusCode: 500,
                    errorCode: '500'
                };
                if (process.send) {
                    process.send(JSON.stringify(reply));
                }
            });
            request.end();
        });
    }
}
//# sourceMappingURL=server.js.map