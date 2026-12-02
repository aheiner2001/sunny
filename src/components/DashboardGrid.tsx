'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GridLayout, useContainerWidth, type Layout } from 'react-grid-layout';
import { GripVertical, Check } from 'lucide-react';
import { DASHBOARD_CARD_COLORS, dashboardCardPalette, GRID_COLUMNS, GRID_WIDGET_META, mergeVisibleGridLayout, type DashboardCardColor, type DashboardGridState, type GridBreakpoint, type GridWidgetId, type GridWidgetPosition } from '@/lib/dashboardGridLayout';

const DEFAULT_CARD_COLORS: Record<GridWidgetId, DashboardCardColor> = {
  total_vehicles: 'white', inspections_today: 'mist', open_issue_count: 'white',
  vehicles_in_use_count: 'slate', equipment_due_count: 'ivory',
  today_issues: 'white', open_issues: 'white', in_use: 'white', recent_inspections: 'white',
  activity: 'mist', calendar: 'white', lifespan: 'ivory', safety: 'white',
};

type Props = {
  children: React.ReactNode;
  userId: string;
  state: DashboardGridState;
  colorful: boolean;
  customize: boolean;
  onChange: (next: DashboardGridState) => void;
  onColorChange: (id: GridWidgetId, color: DashboardCardColor) => void;
  canEditColors: boolean;
};

function DashboardCardContent({ children, label, header }: { children: React.ReactNode; label: string; header: React.ReactNode }) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [hasOverflow, setHasOverflow] = useState(false);
  const [scrollCard, setScrollCard] = useState(false);

  useEffect(() => {
    const body = bodyRef.current;
    const content = contentRef.current;
    if (!body || !content) return;
    const measure = () => {
      const overflowing = body.scrollHeight > body.clientHeight + 2;
      setHasOverflow(overflowing);
      if (!overflowing) setScrollCard(false);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    observer.observe(content);
    return () => observer.disconnect();
  }, [children]);

  return <>
    <header className="dashboard-card-header flex flex-wrap items-center justify-between gap-2 px-2 py-1">
      {header}
      {hasOverflow && <button type="button" className="dashboard-card-scroll-toggle shrink-0 rounded-lg px-2 text-xs underline underline-offset-2" aria-label={`${scrollCard ? 'Scroll page over' : 'Scroll inside'} ${label}`} aria-pressed={scrollCard} onClick={() => {
        setScrollCard(value => !value);
        if (!scrollCard) requestAnimationFrame(() => bodyRef.current?.focus());
      }}>{scrollCard ? 'Scroll page' : 'Scroll card'}</button>}
    </header>
    <div ref={bodyRef} className={`dashboard-card-body min-h-0 min-w-0 flex-1 ${scrollCard ? 'dashboard-card-scroll-enabled' : ''}`} tabIndex={scrollCard ? 0 : undefined} aria-label={scrollCard ? `${label} content` : undefined}>
      <div ref={contentRef}>{children}</div>
    </div>
  </>;
}

export function DashboardGrid({ children, userId, state, colorful, customize, onChange, onColorChange, canEditColors }: Props) {
  const { width, mounted, containerRef } = useContainerWidth({ measureBeforeMount: true });
  const breakpoint: GridBreakpoint = width >= 1000 ? 'desktop' : width >= 640 ? 'tablet' : 'phone';
  const columns = GRID_COLUMNS[breakpoint];
  const widgets = useMemo(() => React.Children.toArray(children)
    .filter((element): element is React.ReactElement<{ 'data-dashboard-widget': GridWidgetId; children: React.ReactNode }> => React.isValidElement(element))
    .map(element => ({ id: element.props['data-dashboard-widget'], content: element.props.children }))
    .filter(widget => widget.id in GRID_WIDGET_META && !state.hidden.includes(widget.id)), [children, state.hidden]);
  const visibleIds=widgets.map(widget=>widget.id).join(',');
  const [working, setWorking]=useState<GridWidgetPosition[] | null>(null);
  const active=useRef(false);
  useEffect(()=>{ if (!active.current) setWorking(null); },[userId,breakpoint,visibleIds,state]);
  const saved=state.layouts[breakpoint];
  const current=working ?? saved;
  const layout: Layout=widgets.map(widget=>{
    const entry=current.find(item=>item.i===widget.id) ?? saved.find(item=>item.i===widget.id)!;
    return {...entry,minW:1,minH:GRID_WIDGET_META[widget.id].minH,maxW:columns,maxH:30};
  });
  const commit=useCallback((next: Layout)=>{
    active.current=false;
    setWorking(null);
    const visible=next.filter(item=>item.i in GRID_WIDGET_META).map(item=>({i:item.i as GridWidgetId,x:item.x,y:item.y,w:item.w,h:item.h}));
    onChange(mergeVisibleGridLayout(state,breakpoint,visible));
  },[state,breakpoint,onChange]);
  return <div ref={containerRef as React.Ref<HTMLDivElement>} className={`dashboard-grid ${colorful?'dashboard-grid-colorful':''}`} aria-label="Dashboard widgets" data-manager={userId}>
    {mounted && width>0 && <GridLayout width={width} layout={layout} gridConfig={{cols:columns,rowHeight:56,margin:[16,16],containerPadding:[0,0]}}
      dragConfig={{enabled:true,handle:'.dashboard-drag-handle',cancel:'a,button:not(.dashboard-drag-handle),input,select,textarea,.dashboard-card-body'}}
      resizeConfig={{enabled:customize,handles:['e','s','se']}}
      onDragStart={()=>{ active.current=true; }} onResizeStart={()=>{ active.current=true; }}
      onDrag={next=>setWorking(next as GridWidgetPosition[])} onResize={next=>setWorking(next as GridWidgetPosition[])}
      onDragStop={commit} onResizeStop={commit}>
      {widgets.map(widget=>{
        const meta=GRID_WIDGET_META[widget.id];
        const cardColor=state.colors[widget.id] ?? DEFAULT_CARD_COLORS[widget.id];
        const palette=dashboardCardPalette(cardColor);
        return <section key={widget.id} className={`dashboard-grid-card min-w-0 flex flex-col rounded-2xl border border-line shadow-sm ${colorful?'dashboard-card-custom':'bg-surface'}`} style={colorful ? {'--dashboard-card-background':palette.background,'--dashboard-card-foreground':palette.foreground,'--dashboard-card-muted':palette.muted,'--dashboard-card-border':palette.border,'--dashboard-card-accent':palette.accent} as React.CSSProperties : undefined} data-dashboard-widget={widget.id}>
          <DashboardCardContent label={meta.label} header={<>
            <button type="button" className="dashboard-drag-handle shrink-0 inline-flex items-center gap-1 min-h-[44px] min-w-[44px] rounded-lg px-2 text-left text-xs font-bold cursor-grab active:cursor-grabbing touch-none select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-surge-700" aria-label={`Drag ${meta.label}`}><GripVertical className="w-4 h-4 shrink-0" aria-hidden="true"/>{meta.label}</button>
            {customize && canEditColors && <div className="dashboard-color-control shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-white/85 border border-line px-2 py-1" role="group" aria-label={`Background color for ${meta.label}`}>
              {DASHBOARD_CARD_COLORS.map(swatch => {
                const swatchPalette = dashboardCardPalette(swatch);
                const selected = cardColor === swatch;
                return <button
                  key={swatch}
                  type="button"
                  onClick={() => onColorChange(widget.id, swatch)}
                  aria-label={`${swatchPalette.label} color for ${meta.label}`}
                  aria-pressed={selected}
                  title={swatchPalette.label}
                  className={`h-6 w-6 rounded-full border inline-flex items-center justify-center transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-surge-700 ${selected ? 'ring-2 ring-slate-900 ring-offset-1' : ''}`}
                  style={{ backgroundColor: swatchPalette.background, borderColor: swatchPalette.accent, color: swatchPalette.foreground }}
                >
                  {selected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                </button>;
              })}
            </div>}
          </>}>{widget.content}</DashboardCardContent>
        </section>;
      })}
    </GridLayout>}
  </div>;
}
