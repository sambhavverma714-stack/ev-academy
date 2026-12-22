type FigureSpec = { type?: string; title?: string; caption?: string };

function Box({ x, y, w, h, label }: { x:number;y:number;w:number;h:number;label:string }) {
  return <g><rect x={x} y={y} width={w} height={h} rx={10} fill="#F8FAFC" stroke="#1E3A5F" strokeWidth="2"/><text x={x+w/2} y={y+h/2+5} textAnchor="middle" fontSize="16" fill="#0F172A" fontFamily="Arial, sans-serif">{label}</text></g>;
}
function Arrow({ x1,y1,x2,y2 }: {x1:number;y1:number;x2:number;y2:number}) {
  return <g stroke="#2563EB" strokeWidth="2.5" fill="none"><line x1={x1} y1={y1} x2={x2} y2={y2} /><polygon points={`${x2},${y2} ${x2-8},${y2-5} ${x2-8},${y2+5}`} fill="#2563EB" stroke="none" /></g>;
}

export function ArticleFigure({ figure }: { figure?: FigureSpec | null }) {
  if (!figure?.type) return null;
  const type = figure.type;
  let title = figure.title || 'Diagram';
  let svg: any = null;
  if (type === 'ev-power-flow') {
    title = figure.title || 'EV power flow (high level)';
    svg = (<svg viewBox="0 0 900 180" role="img" aria-label={title} className="w-full h-auto"><Box x={30} y={55} w={200} h={70} label="Battery pack" /><Arrow x1={230} y1={90} x2={350} y2={90} /><Box x={350} y={55} w={200} h={70} label="Inverter" /><Arrow x1={550} y1={90} x2={670} y2={90} /><Box x={670} y={55} w={200} h={70} label="Electric motor" /></svg>);
  } else if (type === 'charging-ac-dc') {
    title = figure.title || 'AC vs DC charging (high level)';
    svg = (<svg viewBox="0 0 900 260" role="img" aria-label={title} className="w-full h-auto">
      <text x="20" y="35" fontSize="15" fill="#334155" fontFamily="Arial, sans-serif">AC charging</text>
      <Box x={20} y={50} w={180} h={60} label="Grid / AC supply" /><Arrow x1={200} y1={80} x2={300} y2={80} /><Box x={300} y={50} w={200} h={60} label="Onboard charger" /><Arrow x1={500} y1={80} x2={600} y2={80} /><Box x={600} y={50} w={180} h={60} label="Battery" />
      <text x="20" y="165" fontSize="15" fill="#334155" fontFamily="Arial, sans-serif">DC fast charging</text>
      <Box x={20} y={180} w={260} h={60} label="DC fast charger" /><Arrow x1={280} y1={210} x2={600} y2={210} /><Box x={600} y={180} w={180} h={60} label="Battery" />
    </svg>);
  } else if (type === 'learning-path') {
    title = figure.title || 'EV Academy learning path';
    const steps=['Enrol','Study lessons','Take assessment','Lab session','Certificate'];
    svg = (<svg viewBox="0 0 980 140" role="img" aria-label={title} className="w-full h-auto">{steps.map((s,i)=>{const x=20+i*190; return <g key={s}><Box x={x} y={40} w={150} h={60} label={s} />{i<steps.length-1?<Arrow x1={x+150} y1={70} x2={x+190} y2={70}/>:null}</g>;})}</svg>);
  } else if (type === 'certificate-verify') {
    title = figure.title || 'How certificate verification works';
    const steps=['Get certificate details','Open verify page','See result'];
    svg = (<svg viewBox="0 0 900 140" role="img" aria-label={title} className="w-full h-auto">{steps.map((s,i)=>{const x=40+i*290; return <g key={s}><Box x={x} y={40} w={220} h={60} label={s} />{i<steps.length-1?<Arrow x1={x+220} y1={70} x2={x+290} y2={70}/>:null}</g>;})}</svg>);
  } else if (type === 'safety-icons') {
    title = figure.title || 'Safety reminders (training overview)';
    const items = (figure.caption || 'PPE,Isolate,Verify,Get help').split(',').map(s=>s.trim()).filter(Boolean).slice(0,4);
    svg = (<svg viewBox="0 0 900 140" role="img" aria-label={title} className="w-full h-auto">{items.map((s,i)=>{const x=30+i*215; return <g key={s+i}><rect x={x} y={30} width={190} height={80} rx={10} fill="#FFF7ED" stroke="#C2410C" strokeWidth="2"/><circle cx={x+30} cy={70} r={14} fill="#FDBA74" /><text x={x+55} y={75} fontSize="15" fill="#7C2D12" fontFamily="Arial, sans-serif">{s}</text></g>;})}</svg>);
  } else {
    return null;
  }
  return (
    <figure className="my-8 border border-gray-200 rounded-lg bg-white p-4">
      <div className="text-xs uppercase tracking-wide text-gray-500 mb-3">Figure</div>
      {svg}
      <figcaption className="mt-3 text-sm text-gray-600">{figure.caption || title}. High-level training illustration.</figcaption>
    </figure>
  );
}
