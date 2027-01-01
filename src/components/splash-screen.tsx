/**
 * Covers the server-rendered page for a moment and then fades out. It is pure
 * CSS, so the page also appears without JavaScript (see globals.css).
 */
export function SplashScreen() {
  return (
    <div
      className="splash-screen fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#09090b]"
      aria-hidden="true"
      data-testid="splash-screen"
    >
      <p className="select-none text-6xl font-bold tracking-tighter text-primary-foreground md:text-8xl">
        <span className="splash-title-m">M</span>OODIFY
      </p>
      <p className="mt-3 text-base font-light tracking-wide text-zinc-400 md:text-lg">
        Your Vibe, Your Music.
      </p>
      <div className="mt-8 h-[2px] w-28 overflow-hidden rounded-full bg-zinc-800/80">
        <div className="splash-progress-bar h-full w-full bg-primary" />
      </div>
    </div>
  );
}
