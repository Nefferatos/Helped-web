// teleproto 1.234.0 declares these types in package.json but omits the .d.ts
// files from its published npm tarball. Keep the runtime integration typed at
// its boundary until the upstream package restores its declarations.
declare module "teleproto" {
  export const Api: any;

  export class TelegramClient {
    [key: string]: any;
    session: { save(): string };
    constructor(session: unknown, apiId: number, apiHash: string, options?: Record<string, unknown>);
    connect(): Promise<void>;
    destroy(): Promise<void>;
    getMe(): Promise<{ className?: string } | null>;
    invoke(request: unknown): Promise<unknown>;
  }
}

declare module "teleproto/client/methods/uploads" {
  export class CustomFile {
    constructor(name: string, size: number, path: string, buffer?: Buffer);
  }
}

declare module "teleproto/sessions" {
  export class StringSession {
    constructor(session?: string);
    save(): string;
  }
}
