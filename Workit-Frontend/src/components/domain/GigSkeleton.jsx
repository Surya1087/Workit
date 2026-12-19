export default function GigSkeleton({ children }) {
  return (
    <div className="list" role="status">
      <span className="sr-only">{children}</span>
      {[0, 1, 2].map(index => (
        <div key={index} aria-hidden="true" className="row gig-placeholder">
          <div className="space-y-3 motion-safe:animate-pulse">
            <div className="h-5 w-3/5" />
            <div className="h-3 w-full" />
            <div className="h-3 w-2/5" />
          </div>
          <div className="h-6 w-16" />
        </div>
      ))}
    </div>
  );
}
