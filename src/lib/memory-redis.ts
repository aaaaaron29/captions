/* Local demo stand-in for the few Upstash Redis calls this app makes. Never used in production. */
type Val = unknown;

class MemoryRedis {
  kv = new Map<string, Val>();
  z = new Map<string, Map<string, number>>();
  l = new Map<string, string[]>();

  async get<T>(k: string) { return (this.kv.has(k) ? structuredClone(this.kv.get(k)) : null) as T | null; }
  async set(k: string, v: Val, o?: { nx?: boolean }) {
    if (o?.nx && this.kv.has(k)) return null;
    this.kv.set(k, structuredClone(v));
    return "OK";
  }
  async mget<T>(...ks: string[]) { return Promise.all(ks.map((k) => this.get(k))) as Promise<T>; }
  async del(...ks: string[]) { ks.forEach((k) => this.kv.delete(k)); return ks.length; }
  async zadd(k: string, m: { score: number; member: string }) {
    if (!this.z.has(k)) this.z.set(k, new Map());
    this.z.get(k)!.set(m.member, m.score);
    return 1;
  }
  async zrem(k: string, ...ms: string[]) { ms.forEach((m) => this.z.get(k)?.delete(m)); return ms.length; }
  async zrange<T>(k: string, a: number, b: number, o?: { rev?: boolean }) {
    const sorted = [...(this.z.get(k) ?? new Map()).entries()].sort((x, y) => x[1] - y[1]).map((e) => e[0]);
    if (o?.rev) sorted.reverse();
    return sorted.slice(a, b === -1 ? undefined : b + 1) as T;
  }
  list(k: string) { if (!this.l.has(k)) this.l.set(k, []); return this.l.get(k)!; }
  async lpush(k: string, v: string) { return this.list(k).unshift(v); }
  async rpush(k: string, v: string) { return this.list(k).push(v); }
  async rpop<T>(k: string) { return (this.list(k).pop() ?? null) as T | null; }
  async lrange<T>(k: string, a: number, b: number) { return this.list(k).slice(a, b === -1 ? undefined : b + 1) as T[]; }
  async lrem(k: string, _c: number, v: string) { this.l.set(k, this.list(k).filter((x) => x !== v)); return 1; }
}

const g = globalThis as unknown as { __memRedis?: MemoryRedis };
export const memoryRedis = (g.__memRedis ??= new MemoryRedis());
