export default function SummaryCard({ title, value, icon: Icon, onClick }) {
  const content = (
    <>
      <Icon className="mb-3 text-blue-700" size={22} />
      <p className="text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{title}</p>
    </>
  );

  return onClick ? (
    <button
      onClick={onClick}
      className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm hover:bg-slate-50"
    >
      {content}
    </button>
  ) : (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      {content}
    </div>
  );
}
