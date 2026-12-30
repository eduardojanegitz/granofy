export function iniciarPostgres(o: { porta: number; dados?: string }): Promise<{ url: string; parar(): Promise<void> }>;
