/**
 * Route-level entrance transition.
 *
 * `template.tsx` re-mounts on every navigation, so the `.page-enter` class
 * replays the fade for whichever page just arrived. The wrapper adds no layout
 * box beyond `contents`-like behaviour, keeping sticky headers and fixed bars
 * anchored to the viewport. Users who prefer reduced motion get no animation
 * (see globals.css).
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
