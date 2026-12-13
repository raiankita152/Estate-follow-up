export default function Navigation({ navigation, activePage, onNavigate }) {
  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white md:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-around px-2 pb-[env(safe-area-inset-bottom)]">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className={`flex flex-1 flex-col items-center gap-1 py-3 text-xs ${
                activePage === id
                  ? "font-semibold text-blue-700"
                  : "text-slate-500"
              }`}
            >
              <Icon size={22} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </nav>

      <aside className="fixed left-0 top-16 hidden h-[calc(100vh-64px)] w-64 border-r border-slate-200 bg-white p-4 md:block">
        <div className="space-y-2">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm ${
                activePage === id
                  ? "bg-blue-100 text-blue-700"
                  : "text-slate-500 hover:bg-slate-100"
              }`}
            >
              <Icon size={20} />
              {label}
            </button>
          ))}
        </div>
      </aside>
    </>
  );
}
