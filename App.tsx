
import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import { 
  AdType, AdArchetype, PromptResult, 
  CampaignDetails, AvatarDetails, SavedConcept, Project 
} from './types';
import { engineerAdPrompt, generateSuggestion } from './services/geminiService';

const App: React.FC = () => {
  // Input States
  const [projectName, setProjectName] = useState('New Project');
  const [campaign, setCampaign] = useState<CampaignDetails>({ offer: '', offerType: '', productType: '' });
  const [avatar, setAvatar] = useState<AvatarDetails>({ identity: '', painPoints: '', ageRange: '', sex: '' });
  const [concept, setConcept] = useState('');
  const [adType, setAdType] = useState<AdType>(AdType.STATIC_DISPLAY);
  const [archetype, setArchetype] = useState<AdArchetype>(AdArchetype.FREESTYLE);
  
  // UI States
  const [isLoading, setIsLoading] = useState(false);
  const [isSuggestingAvatar, setIsSuggestingAvatar] = useState(false);
  const [isSuggestingConcept, setIsSuggestingConcept] = useState(false);
  const [result, setResult] = useState<PromptResult | null>(null);
  const [editablePrompt, setEditablePrompt] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  
  const [showAdvancedOffer, setShowAdvancedOffer] = useState(false);
  const [showAdvancedAvatar, setShowAdvancedAvatar] = useState(false);
  const [expandedProject, setExpandedProject] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('adcraft_projects');
    if (stored) {
      try { setProjects(JSON.parse(stored)); } catch (e) { console.error(e); }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!concept || !campaign.offer || !avatar.identity) return;

    setIsLoading(true);
    setError(null);
    setEditablePrompt(null);
    try {
      const data = await engineerAdPrompt(campaign, avatar, concept, adType, archetype);
      setResult(data);
      
      let parsed;
      try {
        const cleanJson = data.engineeredPrompt.replace(/```json|```/g, '').trim();
        parsed = JSON.parse(cleanJson);
      } catch (e) {
        parsed = {
          layout_engine: { composition: "Dynamic Layout" },
          visual_core: { subject: data.engineeredPrompt },
          text_stack: [{ id: "headline", content: "Headline Here", location: "Top", style: "Bold" }]
        };
      }
      setEditablePrompt(parsed);
    } catch (err) {
      setError('Generation failed. Verify API configuration.');
    } finally {
      setIsLoading(false);
    }
  };

  const saveToProject = () => {
    if (!result || !editablePrompt) return;
    
    const newConcept: SavedConcept = {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      concept, adType, archetype, result, editablePrompt, campaign, avatar
    };

    const projectIndex = projects.findIndex(p => p.name === projectName);
    let updatedProjects = [...projects];

    if (projectIndex > -1) {
      updatedProjects[projectIndex].concepts = [newConcept, ...updatedProjects[projectIndex].concepts];
    } else {
      updatedProjects = [{ id: crypto.randomUUID(), name: projectName, concepts: [newConcept] }, ...updatedProjects];
    }

    setProjects(updatedProjects);
    localStorage.setItem('adcraft_projects', JSON.stringify(updatedProjects));
    setExpandedProject(projectName);
  };

  const loadConcept = (projName: string, item: SavedConcept) => {
    setProjectName(projName);
    setCampaign(item.campaign);
    setAvatar(item.avatar);
    setConcept(item.concept);
    setAdType(item.adType);
    setArchetype(item.archetype);
    setResult(item.result);
    setEditablePrompt(item.editablePrompt);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const copyToClipboard = (text: any) => {
    const str = typeof text === 'object' ? JSON.stringify(text, null, 2) : text;
    navigator.clipboard.writeText(str);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      <Header />
      
      <main className="max-w-[1400px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 pb-24">
        
        {/* LEFT: NESTED PROJECT ARCHIVE (FOLDER STYLE) */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="glass rounded-3xl p-6 h-fit sticky top-8 max-h-[85vh] overflow-y-auto custom-scrollbar">
            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 mb-6 flex items-center justify-between">
              Project Library
              <span className="bg-white/5 px-2 py-0.5 rounded text-blue-400 font-mono">{projects.length}</span>
            </h3>
            
            <div className="space-y-2">
              {projects.length === 0 ? (
                <p className="text-zinc-600 text-xs italic px-2">No projects started.</p>
              ) : (
                projects.map((proj) => (
                  <div key={proj.id} className="border border-white/5 rounded-2xl overflow-hidden bg-white/[0.01] transition-colors hover:border-white/10">
                    <button 
                      onClick={() => setExpandedProject(expandedProject === proj.name ? null : proj.name)}
                      className="w-full flex items-center justify-between p-4 hover:bg-white/[0.03] transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <svg className={`w-4 h-4 transition-transform duration-300 ${expandedProject === proj.name ? 'rotate-90 text-blue-400' : 'text-zinc-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                        <span className="text-xs font-bold text-zinc-300 tracking-tight">{proj.name}</span>
                      </div>
                      <span className="text-[10px] text-zinc-700 font-mono">{proj.concepts.length} items</span>
                    </button>
                    
                    {expandedProject === proj.name && (
                      <div className="p-2 space-y-1 animate-in bg-black/20 border-t border-white/5">
                        {proj.concepts.map((c) => (
                          <div 
                            key={c.id} 
                            onClick={() => loadConcept(proj.name, c)}
                            className="group flex items-center justify-between p-3 rounded-xl hover:bg-white/5 transition-all cursor-pointer border border-transparent hover:border-white/5"
                          >
                            <div className="truncate flex-1 pr-2">
                              <div className="text-[9px] text-zinc-500 font-mono leading-none mb-1 flex items-center gap-2">
                                <span className="w-1 h-1 bg-zinc-700 rounded-full"></span>
                                {new Date(c.timestamp).toLocaleDateString()}
                              </div>
                              <div className="text-[11px] text-zinc-300 font-medium truncate italic">
                                "{c.concept.substring(0, 40)}..."
                              </div>
                            </div>
                            <button 
                              onClick={(e) => { e.stopPropagation(); copyToClipboard(c.editablePrompt); alert('Quick Copy Success'); }}
                              className="opacity-0 group-hover:opacity-100 p-2 bg-blue-600/10 text-blue-400 rounded-lg hover:bg-blue-600 hover:text-white transition-all shadow-lg"
                            >
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>

        {/* CENTER: BUILDER FORM */}
        <section className="lg:col-span-5 space-y-6">
          <div className="glass rounded-[2.5rem] p-8 border-white/10 shadow-3xl bg-white/[0.01]">
            <form onSubmit={handleSubmit} className="space-y-8">
              
              {/* PROJECT HEADER */}
              <div className="pb-6 border-b border-white/5">
                <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 block mb-2">Project Workspace</label>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full bg-transparent text-2xl font-black text-white outline-none focus:text-blue-400 transition-all placeholder:text-zinc-800"
                  placeholder="Untitled Project"
                />
              </div>

              {/* CORE OFFER CARD */}
              <div className="space-y-4 p-6 bg-white/[0.02] rounded-3xl border border-white/5 transition-all">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-[0.15em] text-zinc-600">Core Offer / Headline</label>
                  <input
                    type="text"
                    value={campaign.offer}
                    onChange={(e) => setCampaign({...campaign, offer: e.target.value})}
                    placeholder="Enter main offer..."
                    className="w-full bg-transparent border-b border-zinc-800 p-2 text-base text-white focus:border-blue-500 outline-none transition-all placeholder:text-zinc-700"
                    required
                  />
                </div>
                
                <button 
                  type="button" 
                  onClick={() => setShowAdvancedOffer(!showAdvancedOffer)}
                  className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest hover:text-white transition-colors flex items-center gap-2"
                >
                  {showAdvancedOffer ? 'Collapse Details' : 'Expand Offer Specs'}
                  <svg className={`w-3 h-3 transition-transform ${showAdvancedOffer ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                </button>

                {showAdvancedOffer && (
                  <div className="grid grid-cols-2 gap-4 pt-2 animate-in">
                    <div className="space-y-1">
                      <label className="text-[9px] text-zinc-600 uppercase font-black">Offer Type</label>
                      <input 
                        className="w-full bg-black/40 text-xs text-zinc-300 p-3 rounded-xl border border-white/5 outline-none focus:border-blue-500 transition-all"
                        value={campaign.offerType} onChange={(e) => setCampaign({...campaign, offerType: e.target.value})}
                        placeholder="e.g. Lead Magnet"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] text-zinc-600 uppercase font-black">Product Type</label>
                      <input 
                        className="w-full bg-black/40 text-xs text-zinc-300 p-3 rounded-xl border border-white/5 outline-none focus:border-blue-500 transition-all"
                        value={campaign.productType} onChange={(e) => setCampaign({...campaign, productType: e.target.value})}
                        placeholder="e.g. SaaS Solution"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* TARGET AVATAR CARD */}
              <div className="space-y-4 p-6 bg-white/[0.02] rounded-3xl border border-white/5 transition-all">
                <div className="flex justify-between items-end">
                  <div className="space-y-1 flex-1">
                    <label className="text-[10px] font-black uppercase tracking-[0.15em] text-zinc-600">Target Avatar</label>
                    <input
                      type="text"
                      value={avatar.identity}
                      onChange={(e) => setAvatar({...avatar, identity: e.target.value})}
                      placeholder="e.g. Solo Founder"
                      className="w-full bg-transparent border-b border-zinc-800 p-2 text-base text-white focus:border-blue-500 outline-none transition-all placeholder:text-zinc-700"
                      required
                    />
                  </div>
                  <button 
                    type="button" 
                    onClick={async () => {
                      setIsSuggestingAvatar(true);
                      const s = await generateSuggestion('avatar', { campaign, archetype });
                      setAvatar({...avatar, identity: s});
                      setIsSuggestingAvatar(false);
                    }} 
                    className="ml-4 mb-2 text-[9px] text-blue-400 font-black uppercase tracking-widest px-3 py-1.5 bg-blue-500/10 rounded-lg hover:bg-blue-500 hover:text-white transition-all disabled:opacity-50 shadow-sm"
                  >
                    {isSuggestingAvatar ? '...' : 'Suggest'}
                  </button>
                </div>

                <button 
                  type="button" 
                  onClick={() => setShowAdvancedAvatar(!showAdvancedAvatar)}
                  className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest hover:text-white transition-colors flex items-center gap-2"
                >
                  {showAdvancedAvatar ? 'Collapse Details' : 'Expand Avatar Psychographics'}
                  <svg className={`w-3 h-3 transition-transform ${showAdvancedAvatar ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                </button>

                {showAdvancedAvatar && (
                  <div className="space-y-4 pt-2 animate-in">
                    <div className="space-y-1">
                      <label className="text-[9px] text-zinc-600 uppercase font-black">Primary Pain Points</label>
                      <input 
                        className="w-full bg-black/40 text-xs text-zinc-300 p-3 rounded-xl border border-white/5 outline-none focus:border-blue-500 transition-all"
                        value={avatar.painPoints} onChange={(e) => setAvatar({...avatar, painPoints: e.target.value})}
                        placeholder="What pains them?"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[9px] text-zinc-600 uppercase font-black">Age Range</label>
                        <input className="w-full bg-black/40 text-xs text-zinc-300 p-3 rounded-xl border border-white/5 outline-none focus:border-blue-500" value={avatar.ageRange} onChange={(e) => setAvatar({...avatar, ageRange: e.target.value})} placeholder="e.g. 30-45" />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] text-zinc-600 uppercase font-black">Sex</label>
                        <input className="w-full bg-black/40 text-xs text-zinc-300 p-3 rounded-xl border border-white/5 outline-none focus:border-blue-500" value={avatar.sex} onChange={(e) => setAvatar({...avatar, sex: e.target.value})} placeholder="Any/Male/Female" />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* ENGINE CONFIG (MOVED ABOVE CONCEPT) */}
              <div className="grid grid-cols-2 gap-6 p-1">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-zinc-600 tracking-tighter">Format</label>
                  <select 
                    value={adType} 
                    onChange={(e) => setAdType(e.target.value as AdType)} 
                    className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-xs font-bold text-white outline-none focus:border-blue-500 appearance-none cursor-pointer transition-colors hover:bg-white/[0.08]"
                  >
                    {Object.values(AdType).map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-zinc-600 tracking-tighter">Archetype</label>
                  <select 
                    value={archetype} 
                    onChange={(e) => setArchetype(e.target.value as AdArchetype)} 
                    className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-xs font-bold text-white outline-none focus:border-blue-500 appearance-none cursor-pointer transition-colors hover:bg-white/[0.08]"
                  >
                    {Object.values(AdArchetype).map(a => <option key={a} value={a}>{a}</option>)}
                  </select>
                </div>
              </div>

              {/* VISUAL CONCEPT AREA */}
              <div className="space-y-3">
                <div className="flex justify-between items-center px-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Visual Concept</label>
                  <button 
                    type="button" 
                    onClick={async () => {
                      setIsSuggestingConcept(true);
                      const s = await generateSuggestion('concept', { campaign, avatar, archetype });
                      setConcept(s);
                      setIsSuggestingConcept(false);
                    }} 
                    className="text-[9px] text-purple-400 font-black uppercase tracking-widest hover:text-white transition-all bg-purple-500/10 px-3 py-1.5 rounded-lg disabled:opacity-50"
                  >
                    {isSuggestingConcept ? 'Brainstorming...' : 'Brainstorm Concept'}
                  </button>
                </div>
                <textarea
                  value={concept}
                  onChange={(e) => setConcept(e.target.value)}
                  placeholder="The scene, layout, and lighting details..."
                  className="w-full h-36 bg-white/5 border border-white/10 rounded-[2rem] p-6 text-sm text-white focus:ring-1 focus:ring-blue-500 outline-none transition-all resize-none shadow-inner leading-relaxed placeholder:text-zinc-800"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className={`w-full py-5 rounded-[2rem] font-black text-xs tracking-[0.2em] uppercase transition-all shadow-2xl group ${
                  isLoading ? 'bg-zinc-800 text-zinc-600 cursor-wait' : 'bg-white text-black hover:bg-blue-50 hover:-translate-y-1 active:scale-95'
                }`}
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                    Synthesizing Andromeda Prompt...
                  </span>
                ) : 'Engineer Master Prompt'}
              </button>
            </form>
          </div>
        </section>

        {/* RIGHT: EDITOR & OUTPUT (CLEANER VIEW) */}
        <section className="lg:col-span-4 space-y-6">
          {!editablePrompt && !isLoading ? (
            <div className="h-full min-h-[500px] glass rounded-[2.5rem] border-dashed border-2 border-white/5 flex flex-col items-center justify-center text-center p-12 space-y-4 opacity-30 select-none">
              <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-2">
                <svg className="w-8 h-8 text-zinc-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
              </div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-600">Archived outputs will populate here</p>
            </div>
          ) : (editablePrompt) && (
            <div className="animate-in space-y-6">
              <div className="glass rounded-[2.5rem] overflow-hidden border border-white/10 shadow-3xl bg-white/[0.01]">
                <div className="px-8 py-6 border-b border-white/5 bg-white/[0.02] flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-[9px] bg-blue-600 text-white font-black px-2 py-1 rounded tracking-widest">OUTPUT</span>
                    <h3 className="text-sm font-bold text-white">Active JSON Editor</h3>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={saveToProject} className="p-2 bg-zinc-800 hover:bg-zinc-700 rounded-xl transition-all shadow-lg" title="Archive to Folder">
                      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" /></svg>
                    </button>
                    <button onClick={() => { copyToClipboard(editablePrompt); alert('Master Prompt Copied'); }} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-xl text-[10px] font-black uppercase tracking-widest text-white shadow-xl shadow-blue-500/20 active:scale-95 transition-all">
                      Copy
                    </button>
                  </div>
                </div>
                
                <div className="p-8 space-y-8">
                  {/* VISUAL CORE DESCRIPTION */}
                  <div className="p-6 bg-black/60 rounded-3xl border border-white/5 space-y-3 group hover:border-blue-500/20 transition-all">
                    <h4 className="text-[9px] text-zinc-600 font-black uppercase tracking-[0.2em] group-hover:text-blue-500/60 transition-colors">Visual Core</h4>
                    <textarea
                      className="w-full bg-transparent text-xs text-zinc-300 outline-none resize-none leading-relaxed custom-scrollbar font-medium"
                      rows={5}
                      value={editablePrompt.visual_core?.subject || ''}
                      onChange={(e) => {
                        const p = {...editablePrompt};
                        p.visual_core.subject = e.target.value;
                        setEditablePrompt(p);
                      }}
                    />
                  </div>

                  {/* LAYERED COPY STACK */}
                  <div className="space-y-4">
                    <h4 className="text-[9px] text-zinc-700 font-black uppercase tracking-[0.2em] px-1">Layered Typography</h4>
                    {(Array.isArray(editablePrompt.text_stack) ? editablePrompt.text_stack : []).map((t: any, idx: number) => (
                      <div key={idx} className="p-5 bg-white/[0.02] rounded-2xl border border-white/5 group hover:bg-white/[0.04] transition-all">
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-[9px] font-black text-blue-400 uppercase tracking-tighter bg-blue-400/5 px-2 py-0.5 rounded">{t.id}</span>
                          <span className="text-[9px] text-zinc-600 font-mono tracking-tighter uppercase">{t.location}</span>
                        </div>
                        <input 
                          className="w-full bg-transparent text-xs font-semibold text-white outline-none focus:text-blue-200 transition-all"
                          value={t.content}
                          onChange={(e) => {
                            const p = {...editablePrompt};
                            p.text_stack[idx].content = e.target.value;
                            setEditablePrompt(p);
                          }}
                        />
                      </div>
                    ))}
                  </div>

                  {/* PSYCHOLOGY FOOTER */}
                  <div className="pt-6 border-t border-white/5 space-y-3">
                    <h4 className="text-[9px] text-zinc-700 font-black uppercase tracking-widest px-1">Strategic Architecture</h4>
                    <div className="p-5 bg-blue-500/5 rounded-2xl border border-blue-500/10">
                      <p className="text-[10px] text-zinc-500 leading-relaxed italic">"{result?.strategicReasoning}"</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default App;
