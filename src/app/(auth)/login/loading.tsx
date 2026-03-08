export default function Loading() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-slate-200 rounded-xl mb-4 animate-pulse">
              <div className="w-8 h-6 bg-slate-300 rounded"></div>
            </div>
            <div className="h-8 bg-slate-200 rounded mb-2 animate-pulse"></div>
            <div className="h-4 bg-slate-200 rounded w-3/4 mx-auto animate-pulse"></div>
          </div>

          <div className="space-y-6">
            <div className="space-y-2">
              <div className="h-4 bg-slate-200 rounded w-20 animate-pulse"></div>
              <div className="h-11 bg-slate-200 rounded animate-pulse"></div>
            </div>
            <div className="space-y-2">
              <div className="h-4 bg-slate-200 rounded w-20 animate-pulse"></div>
              <div className="h-11 bg-slate-200 rounded animate-pulse"></div>
            </div>
            <div className="h-11 bg-slate-200 rounded animate-pulse"></div>
          </div>
        </div>
      </div>
    </div>
  )
}