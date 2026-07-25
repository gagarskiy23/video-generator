export function ViewfinderCorners({ className = "" }: { className?: string }) {
  const corner =
    "pointer-events-none absolute h-4 w-4 transition-colors duration-300";
  return (
    <>
      <span aria-hidden className={`${corner} left-0 top-0 border-l-2 border-t-2 ${className}`} />
      <span aria-hidden className={`${corner} right-0 top-0 border-r-2 border-t-2 ${className}`} />
      <span aria-hidden className={`${corner} bottom-0 left-0 border-b-2 border-l-2 ${className}`} />
      <span aria-hidden className={`${corner} bottom-0 right-0 border-b-2 border-r-2 ${className}`} />
    </>
  );
}
