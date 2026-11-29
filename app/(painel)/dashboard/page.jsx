export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Visão Geral</h1>
        <p className="text-sm font-semibold text-gray-500">Acompanhe os resultados logísticos e financeiros.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="text-gray-500 font-bold text-xs uppercase tracking-wider mb-2">Faturamento Mensal</h3>
          <p className="text-3xl font-black text-gray-900">R$ 124.500</p>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="text-gray-500 font-bold text-xs uppercase tracking-wider mb-2">Cargas em Trânsito</h3>
          <p className="text-3xl font-black text-[#0052cc]">18</p>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="text-gray-500 font-bold text-xs uppercase tracking-wider mb-2">Novos Clientes</h3>
          <p className="text-3xl font-black text-green-600">+12</p>
        </div>
      </div>
    </div>
  )
}

