export interface MicrokernelPlugin<TInput = unknown, TOutput = unknown> {
  id: string;
  name: string;
  version: string;
  tenantId: string;
  execute: (input: TInput) => TOutput;
}

class FrioYaMicrokernel {
  private plugins = new Map<string, MicrokernelPlugin<unknown, unknown>>();

  register<TInput, TOutput>(plugin: MicrokernelPlugin<TInput, TOutput>): void {
    this.plugins.set(plugin.id, plugin as MicrokernelPlugin<unknown, unknown>);
  }

  get<TInput, TOutput>(id: string): MicrokernelPlugin<TInput, TOutput> | undefined {
    return this.plugins.get(id) as MicrokernelPlugin<TInput, TOutput> | undefined;
  }

  list(): Array<Pick<MicrokernelPlugin, 'id' | 'name' | 'version' | 'tenantId'>> {
    return Array.from(this.plugins.values()).map(({ id, name, version, tenantId }) => ({
      id,
      name,
      version,
      tenantId,
    }));
  }
}

export const microkernel = new FrioYaMicrokernel();
