import { useEffect, useMemo, useRef, useState, memo } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react'
import {
  Activity, ArrowDownRight, ArrowRight, BookOpen, Boxes, ChevronDown,
  ChevronRight, CircleDot, Command, FileText, Filter, GitBranch,
  HeartPulse, Menu, Network, Search, Shield, X, Zap,
} from 'lucide-react'
import categoriesData from '../content/categories.json'
import systemsData from '../content/systems.json'
import relationsData from '../content/relations.json'
import roadmapData from '../content/roadmap.json'
import specsData from '../content/specs.json'
import '@xyflow/react/dist/style.css'

type Status = 'concept' | 'specified' | 'developing' | 'implemented'
type Category = (typeof categoriesData)[number]
type System = (typeof systemsData)[number]
type Spec = (typeof specsData)[number]
type SystemNodeData = { title: string; categoryId: string; status: Status; summary: string; selected: boolean; color: string; specId: string }
type SystemNode = Node<SystemNodeData, 'system'>

const categories = categoriesData as Category[]
const systems = systemsData as System[]
const specs = specsData as Spec[]
const relations = relationsData as { source: string; target: string; label: string }[]
const roadmap = roadmapData as { id: string; title: string; status: Status; summary: string; items: string[] }[]
const specFiles = import.meta.glob('../content/specs/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const flowFiles = import.meta.glob('../content/flows/*.mmd', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

const statusLabels: Record<Status, string> = {
  concept: '構想段階', specified: '仕様確定', developing: '開発中', implemented: '実装済み',
}
const categoryColor: Record<string, string> = {
  yellow: '#f5d547', cyan: '#47d9e8', red: '#ff5261',
}

function getSpecText(spec?: Spec) {
  if (!spec) return ''
  return Object.entries(specFiles).find(([path]) => path.endsWith(`/${spec.file}`))?.[1] ?? ''
}

function StatusBadge({ status }: { status: Status }) {
  return <span className={`status status-${status}`}><span className="status-dot" />{statusLabels[status]}</span>
}

const SystemCardNode = memo(({ data }: NodeProps<SystemNode>) => {
  const category = categories.find((item) => item.id === data.categoryId)
  return (
    <div className={`system-node node-${category?.color ?? 'cyan'}${data.selected ? ' node-selected' : ''}`}>
      <div className="node-topline"><span>{category?.short ?? 'SYSTEM'}</span><CircleDot size={13} /></div>
      <div className="node-title">{data.title}</div>
      <div className="node-summary">{data.summary}</div>
      <div className="node-status"><StatusBadge status={data.status} /><span className="node-open">詳細を見る <ArrowRight size={12} /></span></div>
    </div>
  )
})
SystemCardNode.displayName = 'SystemCardNode'

const nodeTypes = { system: SystemCardNode }

function MermaidChart({ chart }: { chart: string }) {
  const [svg, setSvg] = useState('')
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let current = true
    setSvg('')
    setFailed(false)
    const render = async () => {
      const mermaid = (await import('mermaid')).default
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: 'base',
        themeVariables: {
          background: '#111516', primaryColor: '#181d1e', primaryTextColor: '#f4f4f1',
          primaryBorderColor: '#47d9e8', lineColor: '#657174', secondaryColor: '#1b2020',
          tertiaryColor: '#171b1c', fontFamily: 'Noto Sans JP, sans-serif',
        },
      })
      try {
        const { svg: rendered } = await mermaid.render(`open77-${Math.random().toString(36).slice(2)}`, chart)
        if (current) setSvg(rendered)
      } catch {
        if (current) setFailed(true)
      }
    }
    void render()
    return () => { current = false }
  }, [chart])

  if (failed) return <pre className="flow-fallback">{chart}</pre>
  if (!svg) return <div className="chart-loading"><span className="loading-dot" />図を読み込み中</div>
  return <div className="mermaid-canvas" dangerouslySetInnerHTML={{ __html: svg }} />
}

function SpecContent({ spec }: { spec: Spec }) {
  const body = getSpecText(spec)
  return <div className="markdown-body"><ReactMarkdown remarkPlugins={[remarkGfm]}>{body || '仕様書がまだありません。'}</ReactMarkdown></div>
}

function App() {
  const [section, setSection] = useState('overview')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [selectedSpecId, setSelectedSpecId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const [flowIndex, setFlowIndex] = useState(0)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= 780)

  useEffect(() => {
    const updateViewport = () => setIsMobile(window.innerWidth <= 780)
    window.addEventListener('resize', updateViewport)
    return () => window.removeEventListener('resize', updateViewport)
  }, [])

  useEffect(() => {
    const handleSearchShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchInputRef.current?.focus()
        setSearchOpen(true)
      }
      if (event.key === 'Escape') setSearchOpen(false)
    }
    window.addEventListener('keydown', handleSearchShortcut)
    return () => window.removeEventListener('keydown', handleSearchShortcut)
  }, [])

  const visibleSystems = useMemo(() => systems.filter((item) => categoryFilter === 'all' || item.categoryId === categoryFilter), [categoryFilter])
  const activeSpecs = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('ja')
    const scoped = categoryFilter === 'all' ? specs : specs.filter((spec) => spec.categoryId === categoryFilter)
    if (!query) return scoped
    return scoped.filter((spec) => {
      const category = categories.find((item) => item.id === spec.categoryId)
      return [spec.title, spec.summary, category?.title, getSpecText(spec)].join(' ').toLocaleLowerCase('ja').includes(query)
    })
  }, [search, categoryFilter])
  const searchResults = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('ja')
    if (query.length < 2) return []
    return specs.filter((spec) => {
      const category = categories.find((item) => item.id === spec.categoryId)
      return [spec.title, spec.summary, category?.title, getSpecText(spec)].join(' ').toLocaleLowerCase('ja').includes(query)
    }).slice(0, 5)
  }, [search])
  const selectedSpec = specs.find((spec) => spec.id === selectedSpecId) ?? null

  const desktopPositions = [
    { x: 380, y: 40 }, { x: 40, y: 225 }, { x: 380, y: 225 }, { x: 720, y: 225 },
    { x: 720, y: 435 }, { x: 380, y: 645 }, { x: 40, y: 435 }, { x: 40, y: 645 },
    { x: 720, y: 645 }, { x: 380, y: 435 },
  ]
  const initialNodes: SystemNode[] = systems.map((system, index) => {
    const category = categories.find((item) => item.id === system.categoryId)
    return {
      id: system.id, type: 'system', position: isMobile ? { x: 20, y: 25 + index * 166 } : desktopPositions[index] ?? { x: 0, y: index * 180 },
      data: { title: system.title, categoryId: system.categoryId, status: system.status as Status, summary: system.summary, selected: system.id === selectedSpecId, color: categoryColor[category?.color ?? 'cyan'], specId: system.specId },
    }
  })
  const [nodes, setNodes, onNodesChange] = useNodesState<SystemNode>(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(relations.map((relation, index) => ({
    id: `edge-${index}`, source: relation.source, target: relation.target, label: relation.label,
    type: 'smoothstep', animated: false,
    style: { stroke: '#475255', strokeWidth: 1.3 },
    labelStyle: { fill: '#969f9e', fontSize: 10, fontFamily: 'Noto Sans JP, sans-serif' },
    labelBgStyle: { fill: '#111516', fillOpacity: 0.94 },
  })))

  useEffect(() => {
    let visibleIndex = 0
    setNodes((current) => current.map((node, index) => {
      const hidden = categoryFilter !== 'all' && node.data.categoryId !== categoryFilter
      const mobilePosition = { x: 20, y: 25 + (hidden ? index : visibleIndex++) * 166 }
      return {
        ...node,
        hidden,
        position: isMobile ? mobilePosition : desktopPositions[index],
        data: { ...node.data, selected: node.id === selectedSpecId },
      }
    }))
    setEdges((current) => current.map((edge) => {
      const hidden = categoryFilter !== 'all' && edge.source !== categoryFilter && edge.target !== categoryFilter
      return { ...edge, hidden }
    }))
  }, [categoryFilter, selectedSpecId, isMobile, setNodes, setEdges])

  const openSpec = (specId: string) => {
    setSelectedSpecId(specId)
    setSearchOpen(false)
    setSection('docs')
    setMobileMenuOpen(false)
  }

  const selectNav = (id: string) => {
    setSection(id)
    setSelectedSpecId(null)
    setMobileMenuOpen(false)
  }

  const navItems = [
    { id: 'overview', label: 'ダッシュボード', icon: Boxes },
    { id: 'map', label: 'システム相関図', icon: Network },
    { id: 'flows', label: '体験フロー', icon: GitBranch },
    { id: 'roadmap', label: '開発ロードマップ', icon: Activity },
    { id: 'docs', label: '仕様書ライブラリ', icon: BookOpen },
  ]
  const flowTabs = [
    { title: '自由と代償の循環', key: 'world-loop.mmd', kicker: 'CORE EXPERIENCE', note: '行動を制限するのではなく、行動と結果が循環する体験を目指す。各システムの具体的な処理はこれから検討します。' },
    { title: '事件と救助の関係', key: 'incident-response.mmd', kicker: 'SYSTEM RELATION', note: 'NCPD・MAXTAC・医療の役割を整理するための概念図です。発動条件や具体的な手順は未確定です。' },
  ]
  const chart = Object.entries(flowFiles).find(([path]) => path.endsWith(`/${flowTabs[flowIndex].key}`))?.[1] ?? ''
  const statusCounts = systems.reduce<Record<Status, number>>((counts, system) => { counts[system.status as Status] += 1; return counts }, { concept: 0, specified: 0, developing: 0, implemented: 0 })

  return (
    <div className="app-shell">
      <aside className={`sidebar${mobileMenuOpen ? ' sidebar-open' : ''}`}>
        <div className="brand-lockup">
          <div className="brand-mark"><span>77</span></div>
          <div><div className="brand-name">OPEN<span>77</span></div><div className="brand-subtitle">SERVER DESIGN / NIGHT CITY</div></div>
          <button className="mobile-close icon-button" onClick={() => setMobileMenuOpen(false)} aria-label="メニューを閉じる"><X size={19} /></button>
        </div>
        <div className="server-chip"><span className="live-indicator" />CONCEPT ARCHIVE<span className="chip-version">v0.1</span></div>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="primary-nav" aria-label="メインナビゲーション">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-item${section === id ? ' nav-active' : ''}`} onClick={() => selectNav(id)}>
              <Icon size={17} strokeWidth={1.8} /><span>{label}</span>{section === id && <span className="nav-active-mark" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-section-title"><span>システムカテゴリ</span><ChevronDown size={14} /></div>
        <div className="category-nav">
          {categories.map((category) => (
            <button key={category.id} className={`category-nav-item${categoryFilter === category.id ? ' category-nav-active' : ''}`} onClick={() => { setCategoryFilter(category.id); setSection('map'); setMobileMenuOpen(false) }}>
              <span className={`category-marker marker-${category.color}`} />{category.title}<span className="category-count">{systems.filter((system) => system.categoryId === category.id).length}</span>
            </button>
          ))}
          {categoryFilter !== 'all' && <button className="show-all-categories" onClick={() => setCategoryFilter('all')}>すべて表示 <ArrowRight size={13} /></button>}
        </div>
        <div className="sidebar-bottom">
          <div className="build-card"><div className="build-icon"><Zap size={15} /></div><div><strong>自由と代償。</strong><span>仕組みで物語をつくる。</span></div><ArrowDownRight size={14} /></div>
          <div className="repository-link"><span>OPEN77 / DESIGN NOTES</span><span className="repository-meta">CONTENT / JSON + MD</span></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu icon-button" onClick={() => setMobileMenuOpen(true)} aria-label="メニューを開く"><Menu size={20} /></button>
          <div className="breadcrumbs"><span>OPEN77</span><ChevronRight size={13} /><strong>{navItems.find((item) => item.id === section)?.label}</strong></div>
          <div className="topbar-right">
            <div className="global-search-wrap">
              <Search size={16} />
              <input ref={searchInputRef} value={search} onFocus={() => setSearchOpen(true)} onChange={(event) => { setSearch(event.target.value); setSearchOpen(true) }} onKeyDown={(event) => { if (event.key === 'Enter' && searchResults[0]) openSpec(searchResults[0].id); if (event.key === 'Escape') setSearchOpen(false) }} placeholder="仕様書を検索..." aria-label="仕様書を検索" />
              <kbd><Command size={11} /> K</kbd>
              {searchOpen && search.trim().length > 0 && <div className="search-results">{searchResults.length ? searchResults.map((spec) => <button key={spec.id} onMouseDown={(event) => event.preventDefault()} onClick={() => openSpec(spec.id)}><FileText size={15} /><span><strong>{spec.title}</strong><small>{categories.find((item) => item.id === spec.categoryId)?.title}</small></span><ChevronRight size={14} /></button>) : <div className="search-empty">一致する仕様書はありません</div>}</div>}
            </div>
            <div className="topbar-divider" />
            <div className="avatar">77</div>
          </div>
        </header>

        <div className="page-content" onClick={() => searchOpen && setSearchOpen(false)}>
          {section === 'overview' && <>
            <section className="overview-hero">
              <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line" />NIGHT CITY / SERVER CONCEPT <span className="eyebrow-id">DESIGN FILE 001</span></div>
                <h1>自由を、<span>システム</span>にする。</h1>
                <p>FiveMのロールプレイとRustの自由度・緊張感を組み合わせた、Open77サーバーの構想ノート。</p>
                <button className="primary-button" onClick={() => selectNav('map')}>構想を探索する <ArrowRight size={16} /></button>
              </div>
              <div className="hero-art" aria-hidden="true"><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="hero-crosshair" /><span className="hero-coordinate">NC-77 / 2077</span><span className="hero-number">77</span><span className="hero-art-tag">PLAY FREE<br />LIVE WITH CONSEQUENCE</span></div>
              <div className="hero-index"><span>01 / 04</span><span className="index-bars"><i /><i /><i /><i /></span></div>
            </section>

            <section className="principle-strip">
              <div className="principle-label"><span className="section-kicker">THE PREMISE</span><span>設計の起点</span></div>
              <div className="principle-statement">運営のルールで縛らず、<em>ゲーム内の仕組み</em>で自由と代償を描く。</div>
              <div className="principle-footnote">行動は自由に。結果は世界に残る。</div>
            </section>

            <section className="section-block">
              <div className="section-heading"><div><span className="section-kicker">SYSTEM OVERVIEW</span><h2>構想の全体像</h2></div><button className="text-button" onClick={() => selectNav('map')}>相関図を開く <ArrowRight size={15} /></button></div>
              <div className="stat-grid">
                <button className="stat-card stat-highlight" onClick={() => selectNav('map')}><div className="stat-card-top"><span>システムカテゴリ</span><Network size={16} /></div><strong>{categories.length}<small> SYSTEMS</small></strong><span className="stat-foot">互いに影響する10の領域 <ArrowRight size={13} /></span></button>
                <button className="stat-card" onClick={() => selectNav('docs')}><div className="stat-card-top"><span>仕様書</span><FileText size={16} /></div><strong>{specs.length}<small> NOTES</small></strong><span className="stat-foot">すべて構想段階 <ArrowRight size={13} /></span></button>
                <button className="stat-card" onClick={() => selectNav('roadmap')}><div className="stat-card-top"><span>開発フェーズ</span><Activity size={16} /></div><strong>{roadmap.length}<small> PHASES</small></strong><span className="stat-foot">構想から公開準備まで <ArrowRight size={13} /></span></button>
                <div className="status-summary-card"><div className="stat-card-top"><span>ステータス分布</span><Filter size={15} /></div><div className="status-summary-numbers"><span><i className="legend-dot dot-concept" />{statusCounts.concept} <small>構想</small></span><span><i className="legend-dot dot-specified" />{statusCounts.specified} <small>確定</small></span><span><i className="legend-dot dot-developing" />{statusCounts.developing} <small>開発</small></span><span><i className="legend-dot dot-implemented" />{statusCounts.implemented} <small>実装</small></span></div><span className="status-summary-note">仕様の進行に合わせて随時更新</span></div>
              </div>
            </section>

            <section className="section-block lower-overview">
              <div className="section-heading"><div><span className="section-kicker">DESIGN PILLARS</span><h2>構想を支える3つの視点</h2></div></div>
              <div className="pillar-grid">
                <article className="pillar-card"><div className="pillar-index">01</div><div className="pillar-icon pillar-yellow"><Zap size={18} /></div><h3>行動の自由</h3><p>プレイヤーの選択肢を狭めず、街の仕組みと他者の反応が展開を生む。</p><span>PLAYER AGENCY</span></article>
                <article className="pillar-card"><div className="pillar-index">02</div><div className="pillar-icon pillar-red"><Shield size={18} /></div><h3>世界に残る結果</h3><p>危険な行動には、発覚や損失など納得できる代償が生まれることを目指す。</p><span>CONSEQUENCE</span></article>
                <article className="pillar-card"><div className="pillar-index">03</div><div className="pillar-icon pillar-cyan"><HeartPulse size={18} /></div><h3>相互につながる</h3><p>経済、治安、医療などのシステムが独立せず、街の出来事をつくる。</p><span>CONNECTED SYSTEMS</span></article>
              </div>
            </section>

            <section className="section-block category-overview-block"><div className="section-heading"><div><span className="section-kicker">10 SYSTEM DOMAINS</span><h2>設計する領域</h2></div><button className="text-button" onClick={() => selectNav('docs')}>仕様書を見る <ArrowRight size={15} /></button></div><div className="category-grid">{categories.map((category) => <button className="category-tile" key={category.id} onClick={() => { setCategoryFilter(category.id); selectNav('map') }}><span className={`category-marker marker-${category.color}`} /><span>{category.title}</span><ArrowRight size={14} /></button>)}</div></section>
          </>}

          {section === 'map' && <section className="section-block map-page">
            <div className="page-title-row"><div><span className="section-kicker">SYSTEM ARCHITECTURE / 01</span><h1>システム相関図</h1><p>カテゴリを選択し、各ノードをクリックすると仕様の詳細を確認できます。</p></div><div className="map-counter"><span className="live-indicator" />{visibleSystems.length} SYSTEMS</div></div>
            <div className="filter-row"><span className="filter-label"><Filter size={14} />カテゴリ</span><button className={`filter-chip${categoryFilter === 'all' ? ' filter-active' : ''}`} onClick={() => setCategoryFilter('all')}>すべて <span>{systems.length}</span></button>{categories.map((category) => <button key={category.id} className={`filter-chip${categoryFilter === category.id ? ' filter-active' : ''}`} onClick={() => setCategoryFilter(category.id)}><i className={`category-marker marker-${category.color}`} />{category.title}</button>)}</div>
            <div className="map-frame"><div className="map-toolbar"><span><span className="live-indicator" />RELATION MAP <span className="map-toolbar-muted">/ クリックして仕様を確認</span></span><span className="map-shortcut">スクロールでズーム　ドラッグで移動</span></div>
              <div className="map-canvas"><ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onNodeClick={(_, node) => setSelectedSpecId((node.data as SystemNodeData).specId)} fitView={!isMobile} fitViewOptions={{ padding: 0.15 }} minZoom={0.25} maxZoom={1.6} proOptions={{ hideAttribution: true }}><Background color="#252d2e" gap={24} size={1} variant={BackgroundVariant.Dots} /><Controls showInteractive={false} /><MiniMap pannable zoomable nodeColor={(node) => { const data = node.data as SystemNodeData; return data.color }} maskColor="rgba(5, 8, 8, 0.75)" /></ReactFlow></div>
              <div className="map-legend"><span><i className="legend-dot dot-concept" />構想段階</span><span className="map-legend-note">線は現時点の概念的な関係を示します</span></div>
            </div>
          </section>}

          {section === 'flows' && <section className="section-block flow-page">
            <div className="page-title-row"><div><span className="section-kicker">PLAYER EXPERIENCE / 02</span><h1>体験フロー</h1><p>システム同士の関係を、構想段階のフローチャートで可視化しています。</p></div><span className="concept-note"><CircleDot size={13} />すべて構想段階</span></div>
            <div className="flow-layout"><div className="flow-selector">{flowTabs.map((tab, index) => <button key={tab.key} className={`flow-select-card${flowIndex === index ? ' flow-select-active' : ''}`} onClick={() => setFlowIndex(index)}><span className="flow-select-index">0{index + 1}</span><span className="flow-select-copy"><small>{tab.kicker}</small><strong>{tab.title}</strong></span><ChevronRight size={17} /></button>)}<div className="flow-side-note"><span className="section-kicker">READING THE DIAGRAM</span><p>矢印は現時点の考え方を表します。具体的な条件・数値・例外は仕様確定まで未決事項として扱います。</p><span className="flow-side-tag"><span className="live-indicator" />DESIGN IN PROGRESS</span></div></div>
              <div className="flow-detail"><div className="flow-detail-head"><div><span className="section-kicker">{flowTabs[flowIndex].kicker}</span><h2>{flowTabs[flowIndex].title}</h2></div><span className="flow-file">MERMAID / .MMD</span></div><div className="flow-note"><span className="note-symbol">i</span>{flowTabs[flowIndex].note}</div><div className="flow-chart"><MermaidChart chart={chart} /></div><div className="flow-detail-foot"><span><CircleDot size={13} />コンセプトフロー</span><span>詳細は仕様書ライブラリで確認できます</span></div></div></div>
          </section>}

          {section === 'roadmap' && <section className="section-block roadmap-page">
            <div className="page-title-row"><div><span className="section-kicker">SERVER DEVELOPMENT / 03</span><h1>開発ロードマップ</h1><p>構想の共有から公開準備まで、今後検討する作業の見取り図です。</p></div><span className="concept-note"><CircleDot size={13} />計画はすべて構想段階</span></div>
            <div className="roadmap-note"><div className="note-symbol">i</div><p>これは現時点の計画案です。開始時期、優先順位、公開時期は未確定です。仕様の具体化に合わせて更新します。</p></div>
            <div className="roadmap-track">{roadmap.map((phase, index) => <article key={phase.id} className={`roadmap-card${index === 0 ? ' roadmap-first' : ''}`}><div className="roadmap-marker"><span>{String(index + 1).padStart(2, '0')}</span><i /></div><div className="roadmap-card-content"><div className="roadmap-card-top"><span className="phase-label">PHASE {String(index + 1).padStart(2, '0')}</span><StatusBadge status={phase.status} /></div><h2>{phase.title}</h2><p>{phase.summary}</p><ul>{phase.items.map((item) => <li key={item}><span className="roadmap-check" />{item}</li>)}</ul></div><div className="roadmap-card-footer"><span>時期未定</span><span>計画中 <ArrowRight size={13} /></span></div></article>)}</div>
          </section>}

          {section === 'docs' && <section className="section-block docs-page">
            <div className="page-title-row"><div><span className="section-kicker">DESIGN DOCUMENTATION / 04</span><h1>仕様書ライブラリ</h1><p>仕様の現状と、これから決めることをカテゴリ別に整理しています。</p></div><span className="doc-total"><BookOpen size={15} />{activeSpecs.length} DOCS</span></div>
            <div className="docs-toolbar"><div className="docs-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="タイトル・本文・カテゴリから検索..." /><kbd>⌘ K</kbd></div><div className="docs-filter"><Filter size={14} /><select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="all">すべてのカテゴリ</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.title}</option>)}</select><ChevronDown size={13} /></div></div>
            <div className="docs-results-caption"><span>{search.trim() ? `「${search.trim()}」の検索結果` : categoryFilter === 'all' ? 'すべての仕様書' : categories.find((item) => item.id === categoryFilter)?.title}</span><span>{activeSpecs.length}件</span></div>
            <div className="docs-grid">{activeSpecs.map((spec, index) => { const category = categories.find((item) => item.id === spec.categoryId); return <button className={`doc-card${selectedSpecId === spec.id ? ' doc-card-selected' : ''}`} key={spec.id} onClick={() => setSelectedSpecId(spec.id)}><div className="doc-card-top"><span className={`doc-category-label label-${category?.color ?? 'cyan'}`}><i className={`category-marker marker-${category?.color ?? 'cyan'}`} />{category?.title}</span><span className="doc-number">DOC / {String(index + 1).padStart(2, '0')}</span></div><div className="doc-card-title-row"><h2>{spec.title}</h2><ChevronRight size={17} /></div><p>{spec.summary}</p><div className="doc-card-footer"><StatusBadge status={spec.status as Status} /><span className="doc-updated">{spec.updated}</span></div></button> })}</div>
            {activeSpecs.length === 0 && <div className="no-docs"><Search size={20} /><strong>仕様書が見つかりません</strong><span>検索語またはカテゴリを変更してください。</span></div>}
          </section>}

          <footer className="page-footer"><span>OPEN77 DESIGN NOTES <i>•</i> BUILDING A WORLD, SYSTEM BY SYSTEM</span><span>CONCEPT ARCHIVE / 2026</span></footer>
        </div>
      </main>

      {selectedSpec && <>
        <button className="drawer-scrim" aria-label="詳細を閉じる" onClick={() => setSelectedSpecId(null)} />
        <aside className="spec-drawer"><div className="drawer-header"><span className="section-kicker">SPECIFICATION / {selectedSpec.id.toUpperCase()}</span><button className="icon-button" onClick={() => setSelectedSpecId(null)} aria-label="閉じる"><X size={18} /></button></div><div className="drawer-category">{categories.find((item) => item.id === selectedSpec.categoryId)?.title}</div><h2>{selectedSpec.title}</h2><p className="drawer-summary">{selectedSpec.summary}</p><StatusBadge status={selectedSpec.status as Status} /><div className="drawer-divider" /><div className="drawer-content"><SpecContent spec={selectedSpec} /></div><button className="drawer-action" onClick={() => { setSection('docs'); setSelectedSpecId(null) }}>仕様書ライブラリで一覧を見る <ArrowRight size={15} /></button></aside>
      </>}
    </div>
  )
}

export default App
