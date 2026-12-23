import { Mark } from "./logo";

/** The loading state: shown in the page's first HTML until the day is known. */
export function Splash() {
  return (
    <div role="status" className="grid min-h-dvh place-items-center text-accent">
      <Mark className="w-16 animate-breathe" />
      <span className="sr-only">Opening NIYYAH</span>
    </div>
  );
}
