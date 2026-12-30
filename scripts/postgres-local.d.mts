export function startPostgres(o: { port: number; dataDir?: string }): Promise<{ url: string; stop(): Promise<void> }>;
