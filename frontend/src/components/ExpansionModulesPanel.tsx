import { BellRing, Building2, ClipboardList, ShieldCheck, Truck, Wrench } from 'lucide-react';

const modules = [
  {
    title: 'Activos y zonas',
    description: 'Preparado para modelar sedes, activos críticos, áreas operativas y puntos sensibles sin romper la estructura actual.',
    icon: Building2,
  },
  {
    title: 'Mantenimiento',
    description: 'Espacio natural para mantención correctiva y preventiva asociada a tickets, evidencias y vencimientos.',
    icon: Wrench,
  },
  {
    title: 'Proveedores',
    description: 'Base lista para asignar terceros, controlar cumplimiento y dejar trazabilidad por servicio o incidente.',
    icon: Truck,
  },
  {
    title: 'Inspecciones y checklists',
    description: 'Permite evolucionar Reporter hacia rondas, inspecciones programadas y hallazgos que alimenten incidencias.',
    icon: ClipboardList,
  },
  {
    title: 'Comunicaciones operativas',
    description: 'Preparado para avisos internos, novedades del turno y comunicaciones por incidencia, cierre o contingencia.',
    icon: BellRing,
  },
  {
    title: 'Accesos y cumplimiento',
    description: 'Listo para crecer hacia control de accesos, validaciones, restricciones y seguimiento de eventos críticos.',
    icon: ShieldCheck,
  },
];

export default function ExpansionModulesPanel() {
  return (
    <section className="rounded-2xl border border-slate-800 bg-[#111927] p-5">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#00FF85]/30 bg-[#00FF85]/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-[#00FF85]">Expansión preparada</div>
          <h3 className="mt-3 text-xl font-semibold text-white">Capacidades nuevas sobre la misma base</h3>
          <p className="mt-1 max-w-3xl text-sm text-slate-400">No se rehace el producto. Se abre camino para crecer por verticales con módulos que cuelgan del mismo núcleo de tickets, incidencias, historial y reportería.</p>
        </div>
        <div className="rounded-xl border border-slate-700 bg-slate-900/40 px-4 py-3 text-xs text-slate-300">Estado: base preparada para siguientes iteraciones</div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {modules.map((module) => {
          const Icon = module.icon;
          return (
            <article key={module.title} className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="rounded-xl border border-[#00FF85]/20 bg-[#00FF85]/10 p-3 text-[#00FF85]">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-200">Roadmap activo</span>
              </div>
              <h4 className="mt-4 text-base font-semibold text-white">{module.title}</h4>
              <p className="mt-2 text-sm leading-6 text-slate-400">{module.description}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
