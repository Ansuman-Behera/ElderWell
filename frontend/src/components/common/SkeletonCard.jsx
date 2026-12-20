const SkeletonCard = ({ count = 3 }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm animate-pulse"
        >
          <div className="h-52 bg-slate-200" />
          <div className="p-6 space-y-4">
            <div className="h-6 bg-slate-200 rounded-lg w-3/4" />
            <div className="space-y-2">
              <div className="h-4 bg-slate-200 rounded w-full" />
              <div className="h-4 bg-slate-200 rounded w-5/6" />
            </div>
            <div className="flex justify-between pt-4 border-t border-slate-100">
              <div className="h-5 bg-slate-200 rounded w-20" />
              <div className="h-6 bg-slate-200 rounded w-16" />
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="h-11 bg-slate-200 rounded-xl" />
              <div className="h-11 bg-slate-200 rounded-xl" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default SkeletonCard;