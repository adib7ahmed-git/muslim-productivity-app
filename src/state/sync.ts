import { toKey } from "@/lib/dates";
import type { AppData } from "@/lib/types";
import { isOrphan, isRefused, type Remote } from "./remote";
import { emptyData } from "./storage";

/** "refused" means the account is reachable but would not take a change. */
export type SyncStatus = "saved" | "saving" | "waiting" | "refused";
type Host = {
  /** The account's data arrived and replaces what is on screen. */
  receive: (data: AppData) => void;
  /** Called whenever the record of what the account holds changes. */
  remember: (data: AppData, synced: AppData) => void;
  status: (status: SyncStatus) => void;
};

const PAUSE = 700;
const RETRY = 20_000;

/**
 * Keeps the account and the screen the same. Changes appear at once and are sent after a
 * short pause. If sending fails they stay on this device and are tried again.
 */
export class Sync {
  private timer?: ReturnType<typeof setTimeout>;
  private running: Promise<boolean> | null = null;
  private stopped = false;
  /** A fetch was set aside because something changed meanwhile, so another is due. */
  private stale = false;
  private fetchedAt = 0;

  constructor(
    private remote: Remote,
    private host: Host,
    private mine: AppData,
    /** What the account last had, or null when that is not known yet. */
    private synced: AppData | null,
  ) {}

  get data() {
    return this.mine;
  }

  get pending() {
    return this.synced === null || this.mine !== this.synced;
  }

  /** The person changed something. */
  change(data: AppData) {
    if (data === this.mine) return;
    this.mine = data;
    if (this.synced) this.host.remember(data, this.synced);
    if (!this.pending) return;
    this.host.status("saving");
    this.later(PAUSE);
  }

  /** Another tab already saved this. */
  adopt(data: AppData, synced: AppData | null) {
    this.mine = data;
    this.synced = synced;
    if (this.pending) this.later(PAUSE);
    else this.host.status("saved");
  }

  /**
   * Sends what is waiting, then fetches the account. Resolves to whether all of it worked.
   * With `maxAge`, a fetch that recent is good enough, so switching tabs back and forth costs nothing.
   */
  async refresh(maxAge = 0): Promise<boolean> {
    while (this.running) await this.running;
    if (!this.pending && !this.stale && Date.now() - this.fetchedAt < maxAge) return true;
    return this.run(true);
  }

  /** Sends what is waiting now. */
  async flush(): Promise<boolean> {
    while (this.running) await this.running;
    return this.pending || this.stale ? this.run() : true;
  }

  /** Removes everything from the account, including what another device added. */
  async erase(): Promise<boolean> {
    while (this.running) await this.running;
    clearTimeout(this.timer);
    try {
      await this.remote.erase();
      this.mine = this.synced = emptyData(toKey(new Date()));
      this.host.status("saved");
      return true;
    } catch {
      if (this.pending) this.later(RETRY);
      return false;
    }
  }

  /** Also restarts after stop, which React does on purpose during development. */
  start() {
    this.stopped = false;
    void this.refresh();
  }

  stop() {
    this.stopped = true;
    clearTimeout(this.timer);
  }

  private later(ms: number) {
    clearTimeout(this.timer);
    if (!this.stopped) this.timer = setTimeout(() => void this.flush(), ms);
  }

  private run(fetch = false): Promise<boolean> {
    clearTimeout(this.timer);
    this.running = this.work(fetch).finally(() => { this.running = null; });
    return this.running;
  }

  private async work(fetch: boolean): Promise<boolean> {
    try {
      const mine = this.mine;
      if (this.synced && mine !== this.synced) {
        this.host.status("saving");
        await this.remote.push(this.synced, mine);
        if (this.stopped) return true;
        this.synced = mine;
        this.host.remember(this.mine, mine);
      }
      if (fetch || this.stale || !this.synced) {
        const data = await this.remote.pull(toKey(new Date()));
        // Something changed while fetching: keep it, send it, and fetch again next time.
        this.stale = this.mine !== mine;
        if (!this.stopped && !this.stale) {
          this.fetchedAt = Date.now();
          this.mine = this.synced = data;
          this.host.remember(data, data);
          this.host.receive(data);
        }
      }
      if (this.stopped) return true;
      if (this.pending) this.later(PAUSE);
      else this.host.status("saved");
      return true;
    } catch (error) {
      if (this.stopped) return false;
      if (isOrphan(error) && this.synced) {
        // The account was erased on another device, which wins over what this one still held.
        this.synced = this.mine;
        this.stale = true;
        this.later(PAUSE);
      } else {
        this.host.status(isRefused(error) ? "refused" : "waiting");
        this.later(RETRY);
      }
      return false;
    }
  }
}
