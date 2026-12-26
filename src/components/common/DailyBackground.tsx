import { lazy, Suspense, useMemo } from 'react';

// De achtergrond rouleert per kalenderdag langs elf varianten. Vijf zijn shaders
// in Three.js (tegels, getij, polder, lucht, vuurtoren), zes tekenen in Canvas 2D
// (kavels, netwerk, regels, regen, sterren, alineas). Alles is lazy, zodat de
// pagina direct rendert en three.js alleen laadt op een dag die het nodig heeft.
const DashboardBackground = lazy(() => import('@/components/three/DashboardBackground'));
const PromptLinesBackground = lazy(() => import('@/components/common/PromptLinesBackground'));
const KavelsBackground = lazy(() => import('@/components/common/KavelsBackground'));
const NetwerkBackground = lazy(() => import('@/components/common/NetwerkBackground'));
const RegenBackground = lazy(() => import('@/components/common/RegenBackground'));
const SterrenBackground = lazy(() => import('@/components/common/SterrenBackground'));
const AlineasBackground = lazy(() => import('@/components/common/AlineasBackground'));

// Zoveel mogelijk shader en canvas om en om, en wat op elkaar lijkt niet naast
// elkaar (regen en lucht, regels en alinea's, vuurtoren en sterren). Elf is geen
// veelvoud van zeven, dus de achtergrond schuift elke week een weekdag op.
const VARIANTS = [
  'tegels',
  'regen',
  'polder',
  'alineas',
  'getij',
  'kavels',
  'vuurtoren',
  'netwerk',
  'lucht',
  'sterren',
  'regels',
] as const;
type Variant = (typeof VARIANTS)[number];

// Grondkleur, zichtbaar zolang de achtergrond nog laadt.
const BASE_CLASS: Record<Variant, string> = {
  tegels: 'bg-rijksblauw-700',
  kavels: 'bg-rijksblauw-900',
  getij: 'bg-rijksblauw-900',
  netwerk: 'bg-rijksblauw-900',
  polder: 'bg-rijksblauw-900',
  regels: 'bg-rijksblauw-900',
  lucht: 'bg-rijksblauw-800',
  vuurtoren: 'bg-rijksblauw-900',
  regen: 'bg-rijksblauw-800',
  sterren: 'bg-rijksblauw-900',
  alineas: 'bg-rijksblauw-800',
};

function variantForToday(): Variant {
  // Alleen tijdens het ontwikkelen: ?achtergrond=getij toont die variant.
  if (import.meta.env.DEV) {
    const forced = new URLSearchParams(window.location.search).get('achtergrond');
    if ((VARIANTS as readonly string[]).includes(forced ?? '')) return forced as Variant;
  }
  const now = new Date();
  const dayNumber = Math.floor(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000,
  );
  return VARIANTS[dayNumber % VARIANTS.length];
}

function Background({ variant }: { variant: Variant }) {
  switch (variant) {
    case 'regels':
      return <PromptLinesBackground />;
    case 'kavels':
      return <KavelsBackground />;
    case 'netwerk':
      return <NetwerkBackground />;
    case 'regen':
      return <RegenBackground />;
    case 'sterren':
      return <SterrenBackground />;
    case 'alineas':
      return <AlineasBackground />;
    default:
      return <DashboardBackground variant={variant} />;
  }
}

/**
 * De bewegende achtergrond van de dag, over de hele pagina.
 *
 * Staat `fixed` op de grootte van het venster en niet op de hoogte van de
 * pagina: de inhoud schuift eroverheen, en de shader hoeft nooit een canvas te
 * vullen dat vele malen hoger is dan wat je ziet. `-z-10` legt hem achter de
 * kopbalk en de voetbalk; die hebben geen eigen stapelvolgorde.
 *
 * De ondergrond is altijd donkerblauw, ook in de lichte modus. Zet de inhoud
 * er daarom op een dekkend paneel, zoals op de pagina Prompt maken.
 */
export default function DailyBackground() {
  const variant = useMemo(variantForToday, []);
  return (
    <div className={`fixed inset-0 -z-10 ${BASE_CLASS[variant]}`} aria-hidden="true">
      <Suspense fallback={null}>
        <Background variant={variant} />
      </Suspense>
    </div>
  );
}
